#!/usr/bin/env python3
"""Thương mại dầu khí Việt Nam cho dashboard Dầu khí (08/12/2026): ghi data/oil-trade.json và data/oil-trade.js (window.OIL_TRADE).

Đầu vào (đều là file thô đã có, không tải mạng):
  data/raw/public/customs-monthly.json     scripts/fetch_customs.py      tổng tháng 2N/2X (bot dùng chung)
  data/raw/public/customs-country-oil.json scripts/fetch_customs_country.py  5N/5X theo nước + 2N/2X đọc bằng pdfplumber (bù tháng thiếu)
  data/raw/public/oil-comtrade.json        scripts/fetch_oil_comtrade.py     UN Comtrade HS 6 số (Việt Nam báo cáo + mirror)

Nguyên tắc: số chép nguyên như nguồn; đơn vị chuẩn tấn và triệu USD; không nội suy; phần "chưa tách theo nước" = tổng 2N/2X
− tổng các nước trong 5N/5X, chỉ ghi khi không âm (âm do bản sơ bộ/chính thức lệch nhau thì để trống và đếm vào qa).

    python scripts/build_oil_trade.py
"""
import datetime as dt
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / 'data/raw/public'
OUT_JSON = ROOT / 'data/oil-trade.json'
OUT_JS = ROOT / 'data/oil-trade.js'
SINCE = '2019-01'
CUS_URL = 'https://www.customs.gov.vn/index.jsp?pageId=4&cid=1294'

# tên nước trong biểu Hải quan (in hoa, phiên âm) -> tên hiển thị
NAMES = {
    'CÔOÉT': 'Kuwait', 'CÔ OÉT': 'Kuwait', 'MALAIXIA': 'Malaysia', 'ARẬP XÊÚT': 'Ả Rập Xê Út', 'HÀN QUỐC': 'Hàn Quốc', 'SINGAPO': 'Singapore',
    'TRUNG QUỐC': 'Trung Quốc', 'THÁI LAN': 'Thái Lan', 'ĐÀI LOAN': 'Đài Loan', 'NGA': 'Nga', 'NHẬT BẢN': 'Nhật Bản', 'HOA KỲ': 'Mỹ',
    'QUATA': 'Qatar', 'CATA': 'Qatar', 'ÔXTRÂYLIA': 'Úc', 'INĐÔNÊXIA': 'Indonesia', 'BRUNÂY': 'Brunei', 'NIGIÊRIA': 'Nigeria',
    'TIỂU VƯƠNG QUỐC ARẬP THỐNG NHẤT': 'UAE', 'ẤN ĐỘ': 'Ấn Độ', 'CAMPUCHIA': 'Campuchia', 'HÀ LAN': 'Hà Lan', 'PHILIPPIN': 'Philippines',
    'LÀO': 'Lào', 'HỒNG KÔNG': 'Hồng Kông', 'TÔGÔ': 'Togo', 'ANH': 'Anh', 'ĐỨC': 'Đức', 'PHÁP': 'Pháp', 'BỈ': 'Bỉ', 'ITALIA': 'Italia',
    'TÂY BAN NHA': 'Tây Ban Nha', 'BRAXIN': 'Brazil', 'CANAĐA': 'Canada', 'MÊHICÔ': 'Mexico', 'ẮCHENTINA': 'Argentina', 'ÁCHENTINA': 'Argentina',
    'IRẮC': 'Iraq', 'ÔMAN': 'Oman', 'IRAN': 'Iran', 'ANGIÊRI': 'Algeria', 'ANGÔLA': 'Angola', 'ADÉCBAIGIAN': 'Azerbaijan',
}
MIDEAST = {'Kuwait', 'Ả Rập Xê Út', 'UAE', 'Qatar', 'Iraq', 'Oman', 'Iran', 'Bahrain'}
COMTRADE_VI = {  # tên Comtrade -> tên hiển thị
    'Australia': 'Úc', 'Brunei Darussalam': 'Brunei', 'Indonesia': 'Indonesia', 'Malaysia': 'Malaysia', 'USA': 'Mỹ', 'Qatar': 'Qatar',
    'Nigeria': 'Nigeria', 'Oman': 'Oman', 'United Arab Emirates': 'UAE', 'Singapore': 'Singapore', 'Papua New Guinea': 'Papua New Guinea',
    'Angola': 'Angola', 'Algeria': 'Algeria', 'Egypt': 'Ai Cập', 'Equatorial Guinea': 'Guinea Xích Đạo', 'Peru': 'Peru', 'Trinidad and Tobago': 'Trinidad và Tobago',
    'Norway': 'Na Uy', 'China': 'Trung Quốc', 'Rep. of Korea': 'Hàn Quốc', 'Japan': 'Nhật Bản', 'Thailand': 'Thái Lan', 'Philippines': 'Philippines',
    'Saudi Arabia': 'Ả Rập Xê Út', 'Kuwait': 'Kuwait', 'Canada': 'Canada', 'Russian Federation': 'Nga', 'Cameroon': 'Cameroon', 'Other Asia, nes': 'Đài Loan',
    'China, Hong Kong SAR': 'Hồng Kông', 'Iran': 'Iran', 'Iraq': 'Iraq', 'Bahrain': 'Bahrain', 'India': 'Ấn Độ', 'World': 'Thế giới',
}
GOOD = {'crude_imp': ('5N', '2N', 'crude', 'imp_crude'), 'crude_exp': ('5X', '2X', 'crude', 'exp_crude'),
        'fuel_imp': ('5N', '2N', 'fuel', 'imp_fuel'), 'fuel_exp': ('5X', '2X', 'fuel', 'exp_fuel'), 'gas_imp': ('5N', '2N', 'gas2711', 'imp_lpg')}


def load(name):
    p = RAW / name
    return json.loads(p.read_text(encoding='utf-8')) if p.exists() else {}


def disp(c):
    return NAMES.get(c) or c.title()


def r(x, d=1):
    return None if x is None else round(x, d)


def main():
    cm, cc, ct = load('customs-monthly.json'), load('customs-country-oil.json'), load('oil-comtrade.json')
    S, D = cm.get('series', {}), cc.get('data', {})
    qa = {'fallback_months': {}, 'neg_residual': {}, 'check_vs_bot': {}}
    out = {'generated': dt.date.today().isoformat(), 'totals': {}, 'by_country': {}, 'meta': {}}
    for key, (rep_c, rep_t, good, bot) in GOOD.items():
        tot, fb = {}, []
        months = sorted(set(S.get(bot, {})) | set(D.get(rep_t, {})) | set(D.get(rep_c, {})))
        for m in months:
            if m < SINCE:
                continue
            v, q = S.get(bot, {}).get(m), S.get(bot + '_q', {}).get(m)
            alt = D.get(rep_t, {}).get(m, {}).get(good, {}).get('ALL')
            if v is not None:
                tot[m] = [q, v]
                if alt and alt[1]:
                    diff = abs(alt[1] / 1e6 - v) / v if v else 0
                    if diff > 0.002:
                        qa['check_vs_bot'].setdefault(key, []).append([m, v, round(alt[1] / 1e6, 4)])
                if q is None and alt and alt[0] is not None and alt[1] and abs(alt[1] / 1e6 - v) / v < 0.002:
                    tot[m][0] = alt[0]
                    fb.append(m)
            elif alt and alt[1]:
                tot[m] = [alt[0], alt[1] / 1e6]
                fb.append(m)
        if fb:
            qa['fallback_months'][key] = fb
        out['totals'][key] = {m: [r(q, 0), r(v, 3)] for m, (q, v) in sorted(tot.items())}
        # theo nước
        byc = {}
        for m, cell in D.get(rep_c, {}).items():
            if m < SINCE:
                continue
            for c, (q, v) in (cell.get(good) or {}).items():
                byc.setdefault(disp(c), {})[m] = [q, round(v / 1e6, 3)]
        resid = {}
        for m, (q, v) in tot.items():
            if m not in D.get(rep_c, {}):
                continue
            sq = sum((byc[c].get(m) or [0, 0])[0] or 0 for c in byc)
            sv = sum((byc[c].get(m) or [0, 0])[1] or 0 for c in byc)
            rq = None if q is None else q - sq
            rv = v - sv
            if rv < -0.005 * max(v, 1) or (rq is not None and rq < -0.005 * max(q, 1)):
                qa['neg_residual'].setdefault(key, []).append(m)
                continue
            resid[m] = [None if rq is None else max(round(rq), 0), max(round(rv, 3), 0)]
        out['by_country'][key] = {'countries': {c: dict(sorted(v.items())) for c, v in sorted(byc.items())}, 'residual': dict(sorted(resid.items())),
                                  'months': sorted(m for m in D.get(rep_c, {}) if m >= SINCE)}
        out['meta'][key] = {'reporter': 'Việt Nam (Cục Hải quan)', 'partner': 'nước/vùng lãnh thổ trong biểu ' + rep_c, 'trade_flow': 'nhập khẩu' if rep_c == '5N' else 'xuất khẩu',
                            'group': {'crude': 'Dầu thô (HS 2709)', 'fuel': 'Xăng dầu các loại (nhóm hàng Hải quan, thuộc HS 2710)',
                                      'gas2711': 'Khí đốt hóa lỏng (nhóm hàng Hải quan = cả HS 2711: LPG + LNG)'}[good],
                            'hs_code': {'crude': '2709', 'fuel': '2710 (một phần)', 'gas2711': '2711'}[good], 'hs_version': 'danh mục nhóm hàng chủ yếu của Hải quan',
                            'unit': 'tấn; triệu USD (nhập khẩu CIF, xuất khẩu FOB)', 'freq': 'tháng', 'status': 'reported', 'source': 'Cục Hải quan · biểu ' + rep_t + ' (tổng) và ' + rep_c + ' (theo nước)', 'url': CUS_URL}
    # files (trạng thái bản) theo tháng
    out['files'] = {m: {k: v.get('status') for k, v in f.items()} for m, f in cc.get('files', {}).items() if m >= SINCE}
    # Comtrade
    names = ct.get('names', {})
    nm = lambda code: COMTRADE_VI.get(names.get(str(code), str(code)), names.get(str(code), str(code)))  # noqa: E731
    vn = {}
    for p, rows in ct.get('vn_m', {}).items():
        m = f'{p[:4]}-{p[4:]}'
        for x in rows:
            if x.get('kg') is None and not x.get('usd'):
                continue
            vn.setdefault(x['hs'], {}).setdefault(nm(x['partnerCode']), {})[m] = [r(x['kg'] / 1000 if x.get('kg') is not None else None, 1), r((x.get('usd') or 0) / 1e6, 4), 1 if x.get('kg_est') else 0]
    mir_m, mir_a = {}, {}
    for p, rows in ct.get('mir_m', {}).items():
        m = f'{p[:4]}-{p[4:]}'
        for x in rows:
            mir_m.setdefault(x['hs'], {}).setdefault(nm(x['reporterCode']), {})[m] = [r(x['kg'] / 1000 if x.get('kg') is not None else None, 1), r((x.get('usd') or 0) / 1e6, 4), 1 if x.get('kg_est') else 0]
    for y, rows in ct.get('mir_a', {}).items():
        for x in rows:
            mir_a.setdefault(x['hs'], {}).setdefault(nm(x['reporterCode']), {})[y] = [r(x['kg'] / 1000 if x.get('kg') is not None else None, 1), r((x.get('usd') or 0) / 1e6, 4), 1 if x.get('kg_est') else 0]
    out['comtrade'] = {'vn_m': vn, 'mir_m': mir_m, 'mir_a': mir_a, 'hs': ct.get('hs', {}), 'vn_avail': ct.get('vn_avail'), 'captured': ct.get('captured'),
                       'meta': {'vn_m': {'reporter': 'Việt Nam', 'partner': 'nước xuất xứ (khai báo nhập khẩu của Việt Nam)', 'trade_flow': 'M (nhập khẩu, CIF)', 'hs_version': 'HS2017 (H5) đến 2021, HS2022 (H6) từ 2022', 'unit': 'tấn (khối lượng tịnh), triệu USD', 'status': 'reported'},
                                'mir_m': {'reporter': 'nước xuất khẩu', 'partner': 'Việt Nam (704)', 'trade_flow': 'X (xuất khẩu, FOB) — số mirror', 'unit': 'tấn, triệu USD', 'status': 'reported (mirror)', 'note': 'chỉ các nước nộp số tháng cho Comtrade; không phải tổng nhập khẩu Việt Nam'},
                                'mir_a': {'reporter': 'mọi nước báo cáo', 'partner': 'Việt Nam (704)', 'trade_flow': 'X (xuất khẩu, FOB) — số mirror', 'unit': 'tấn, triệu USD', 'status': 'reported (mirror)'}},
                       'url': 'https://comtradeplus.un.org/'}
    out['qa'] = qa
    OUT_JSON.write_bytes((json.dumps(out, ensure_ascii=False, separators=(',', ':')) + '\n').encode('utf-8'))
    OUT_JS.write_bytes(('window.OIL_TRADE = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n').encode('utf-8'))
    print('oil-trade', {k: len(v) for k, v in out['totals'].items()}, {k: len(v['countries']) for k, v in out['by_country'].items()},
          {k: len(v) for k, v in qa.items()})


if __name__ == '__main__':
    main()
