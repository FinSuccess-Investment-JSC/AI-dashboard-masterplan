"""Thép › tab Thép Trung Quốc: dựng data/steel/china/china-steel.js (window.STEEL_CN) từ tệp gốc đã lưu.

Chạy:  PYTHONUTF8=1 python scripts/build_china_steel.py
Nguồn (chỉ đọc, không gõ lại số):
  data/raw/wi/china-steel/*.json      kết quả WiMCP nguyên văn ({tool, input, captured_at, response}), xem data/steel/china/wi-contract.json
  data/raw/public/cisa_tenday_long.csv CISA báo cáo 10 ngày, trang công khai MacroDataHub (scripts/fetch_mdh_page_table.py, tích lũy dần)
  data/raw/public/gacc_trade_YYYY.csv  Hải quan TQ bảng (13)(14) theo lượng và giá trị (scripts/fetch_gacc_commodity.py)
Chuẩn hóa: tấn → triệu tấn, USD → triệu/tỷ USD; giữ đúng kỳ công bố (NBS không có số tháng 1, 2 → để trống, không chia, không điền 0);
không nội suy; mỗi chuỗi có metadata series_id, name, unit, freq, source, coverage, method, status, last_updated, captured_at.
Thiếu tệp gốc hoặc tệp hỏng: giữ chuỗi cũ trong china-steel.js (nếu có), ghi vào missing; không dựng chuỗi rỗng.
"""
import csv
import glob
import json
import os
import re
import sys
from datetime import datetime, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = lambda *a: os.path.join(ROOT, *a)
RAW = P('data', 'raw', 'wi', 'china-steel')
OUT = P('data', 'steel', 'china', 'china-steel.js')
NBS = 'Cục Thống kê Trung Quốc (NBS) · WiData'
GACC = 'Hải quan Trung Quốc (GACC) · WiData'
WS = 'worldsteel · WiData'
VNC = 'Tổng cục Hải quan Việt Nam · WiData'
CISA = 'CISA · MacroDataHub (CC BY 4.0)'

# indicator_id → (khóa, tên hiển thị, đơn vị đích, hệ số nhân, nguồn, phạm vi, ghi chú)
MAP = {
    196303: ('cn_crude', 'Sản lượng thép thô', 'triệu tấn', .01, NBS, 'Toàn quốc', ''),
    196302: ('cn_pig', 'Sản lượng gang', 'triệu tấn', .01, NBS, 'Toàn quốc', ''),
    196304: ('cn_rolled', 'Sản lượng thép thành phẩm (thép cán)', 'triệu tấn', .01, NBS, 'Toàn quốc', 'Thép cán gồm cả phần cán lại từ phôi, bán thành phẩm nên có thể lớn hơn thép thô; không cộng với thép thô hay gang.'),
    196305: ('cn_rebar', 'Sản lượng thép thanh vằn', 'triệu tấn', .01, NBS, 'Toàn quốc', ''),
    196306: ('cn_wire', 'Sản lượng thép dây', 'triệu tấn', .01, NBS, 'Toàn quốc', ''),
    196307: ('cn_crc', 'Sản lượng thép tấm cán nguội', 'triệu tấn', .01, NBS, 'Toàn quốc', 'Chỉ tiêu NBS "tấm thép cán nguội" (cold rolled steel plate).'),
    196308: ('cn_strip', 'Sản lượng thép băng khổ vừa', 'triệu tấn', .01, NBS, 'Toàn quốc', 'Chỉ tiêu NBS "medium wide steel strip".'),
    196309: ('cn_pipe', 'Sản lượng ống thép hàn', 'triệu tấn', .01, NBS, 'Toàn quốc', ''),
    196264: ('cn_ore', 'Sản lượng quặng sắt thô nội địa', 'triệu tấn', .01, NBS, 'Toàn quốc', 'Quặng thô (chưa tuyển), hàm lượng sắt thấp hơn quặng nhập khẩu nên không cộng trực tiếp với quặng nhập khẩu.'),
    249802: ('cn_coke', 'Sản lượng than cốc', 'triệu tấn', .01, NBS, 'Toàn quốc', ''),
    196340: ('cn_auto', 'Sản lượng xe cơ giới', 'triệu xe', .01, NBS, 'Toàn quốc', ''),
    196297: ('cn_cement', 'Sản lượng xi măng', 'triệu tấn', .01, NBS, 'Toàn quốc', ''),
    193820: ('cn_exp_val', 'Giá trị xuất khẩu sắt thép', 'tỷ USD', .001, GACC, 'Toàn quốc', 'Giá trị USD theo nhóm hàng hải quan "sắt và thép".'),
    226028: ('cn_imp_val', 'Giá trị nhập khẩu sắt thép', 'tỷ USD', .001, GACC, 'Toàn quốc', ''),
    195343: ('cn_ore_scrap_val', 'Giá trị nhập khẩu quặng kim loại và phế liệu', 'tỷ USD', .001, GACC, 'Toàn quốc', 'Nhóm hàng hải quan gộp quặng kim loại (chủ yếu quặng sắt) và phế liệu; không tách riêng thép phế.'),
    226012: ('cn_coal_val', 'Giá trị nhập khẩu than (than đá, than cốc, than viên)', 'tỷ USD', .001, GACC, 'Toàn quốc', 'Gồm cả than nhiệt và than luyện cốc; không mặc định toàn bộ là than luyện cốc.'),
    193968: ('re_start_yoy', 'Diện tích khởi công nhà, lũy kế', '%', 1, NBS, 'Toàn quốc', 'Lũy kế từ đầu năm so cùng kỳ.'),
    193967: ('re_uc_yoy', 'Diện tích đang xây dựng, lũy kế', '%', 1, NBS, 'Toàn quốc', 'Lũy kế từ đầu năm so cùng kỳ.'),
    193969: ('re_comp_yoy', 'Diện tích hoàn công, lũy kế', '%', 1, NBS, 'Toàn quốc', 'Lũy kế từ đầu năm so cùng kỳ.'),
    196970: ('re_inv_yoy', 'Đầu tư phát triển bất động sản, lũy kế', '%', 1, NBS, 'Toàn quốc', 'Lũy kế từ đầu năm so cùng kỳ.'),
    231304: ('infra_yoy', 'Đầu tư hạ tầng công cộng, lũy kế', '%', 1, NBS, 'Toàn quốc', 'FAI quản lý hạ tầng công cộng, lũy kế từ đầu năm so cùng kỳ.'),
    232970: ('iip_yoy', 'Sản xuất công nghiệp', '%', 1, NBS, 'Toàn quốc', 'So cùng kỳ; NBS không công bố riêng tháng 1, 2.'),
    197245: ('pmi', 'PMI sản xuất', 'điểm', 1, NBS, 'Khảo sát NBS', 'Trên 50 là mở rộng.'),
    195101: ('auto_iip_yoy', 'Sản xuất ô tô (IIP)', '%', 1, NBS, 'Toàn quốc', 'So cùng kỳ.'),
    195471: ('cn_crude_yoy', 'Sản lượng thép thô (NBS)', '%', 1, NBS, 'Toàn quốc', 'So cùng kỳ do NBS công bố.'),
    193944: ('re_start', 'Diện tích khởi công nhà, lũy kế', 'triệu m²', .01, NBS, 'Toàn quốc', 'Lũy kế từ đầu năm; so sánh giữa các tháng trong năm không phải số phát sinh từng tháng.'),
    193943: ('re_uc', 'Diện tích đang xây dựng, lũy kế', 'triệu m²', .01, NBS, 'Toàn quốc', 'Lũy kế từ đầu năm.'),
    193945: ('re_comp', 'Diện tích hoàn công, lũy kế', 'triệu m²', .01, NBS, 'Toàn quốc', 'Lũy kế từ đầu năm.'),
    196954: ('re_inv', 'Đầu tư phát triển bất động sản, lũy kế', 'tỷ CNY', 1, NBS, 'Toàn quốc', 'Lũy kế từ đầu năm.'),
    1273179: ('ws_cn_crude', 'Trung Quốc: sản lượng thép thô', 'triệu tấn', 1, WS, 'worldsteel, 70 nước báo cáo', ''),
    1273299: ('ws_world_crude', 'Thế giới: sản lượng thép thô', 'triệu tấn', 1, WS, 'worldsteel, 70 nước báo cáo', ''),
    1273479: ('ws_cn_pig', 'Trung Quốc: sản lượng gang', 'triệu tấn', 1, WS, 'worldsteel', ''),
    1273575: ('ws_world_pig', 'Thế giới: sản lượng gang', 'triệu tấn', 1, WS, 'worldsteel', ''),
    97252: ('vn_imp_cn', 'Việt Nam nhập khẩu sắt thép từ Trung Quốc', 'triệu USD', 1, VNC, 'Số Việt Nam báo cáo', 'Số hải quan Việt Nam; khác số Trung Quốc báo cáo xuất sang Việt Nam.'),
    92755: ('vn_imp_tot', 'Việt Nam nhập khẩu sắt thép, tổng', 'triệu USD', 1, VNC, 'Số Việt Nam báo cáo', ''),
}
HS_VN = {841641: ('7207', 'Phôi thép (HS 7207)'), 841648: ('7208', 'Cán nóng dạng phẳng (HS 7208)'), 841655: ('7209', 'Cán nguội dạng phẳng (HS 7209)'),
         841662: ('7210', 'Phủ, mạ dạng phẳng (HS 7210)'), 841676: ('7213', 'Thép dây cán nóng (HS 7213)'), 841683: ('7214', 'Thép thanh (HS 7214)')}
COUNTRY = {'Australia': 'Australia', 'Brazil': 'Brazil', 'Nam Phi': 'Nam Phi', 'Canada': 'Canada', 'Peru': 'Peru', 'Ấn Độ': 'Ấn Độ',
           'Liên bang Nga': 'Nga', 'Mông Cổ': 'Mông Cổ', 'Indonesia': 'Indonesia'}


def load_raw():
    out = []
    for f in sorted(glob.glob(os.path.join(RAW, '*.json'))):
        try:
            d = json.load(open(f, encoding='utf-8'))
            data = d['response']['data']
            out.append((os.path.basename(f), d, data))
        except Exception as e:  # tệp hỏng: bỏ, báo
            print('WARN bad raw', f, e)
    return out


def pts_of(values, mult, freq='M'):
    rows = {}
    for x in values:
        v = x.get('value')
        if v is None:
            continue
        d = x['date'][:7] if freq == 'M' else x['date'][:10]
        rows[d] = round(v * mult, 6)
    return sorted(rows.items())


def partner(name):
    m = re.search(r'(?:sang|từ) (.+)$', name)
    p = m.group(1) if m else name
    return COUNTRY.get(p, p)


def main():
    old = {}
    if os.path.exists(OUT):
        try:
            txt = open(OUT, encoding='utf-8').read()
            old = json.loads(txt[txt.index('{'):txt.rstrip().rstrip(';').rindex('}') + 1]).get('series', {})
        except Exception:
            old = {}
    series, ranks, missing = {}, {}, []
    captured = {}
    for fname, d, data in load_raw():
        act = d['input'].get('action')
        cap = d.get('captured_at', '')[:10]
        if act == 'rank':
            hs = d['input'].get('hs_code'); tbl = d['input'].get('table_id')
            rows = [(partner(r['name_vi']), round(r['value'] / 1e6, 3)) for r in data if r.get('value') is not None]
            per = 'Năm ' + data[0]['date'][:4] if data else ''
            flow = 'xuất khẩu' if str(tbl) == '317' else 'nhập khẩu'
            key = f'rank_{hs}'
            ranks[key] = {'name': f'Trung Quốc {flow} HS {hs} theo đối tác', 'unit': 'triệu USD', 'period': per, 'source': GACC, 'rows': rows, 'captured_at': cap,
                          'method': 'Giá trị USD do Trung Quốc báo cáo; xếp theo năm đủ số gần nhất; đối tác chưa có số không có trong bảng.'}
            continue
        for s in data:
            iid = s['indicator_id']
            if iid in MAP:
                k, name, unit, mult, src, cov, note = MAP[iid]
                pts = pts_of(s['values'], mult)
                if not pts:
                    continue
                series[k] = {'series_id': f'wi:{iid}', 'name': name, 'unit': unit, 'freq': 'M', 'source': src, 'coverage': cov, 'method': note,
                             'status': 'actual', 'pts': pts, 'captured_at': cap}
            elif iid in HS_VN:
                code, name = HS_VN[iid]
                pts = pts_of(s['values'], 1e-6)
                if pts:
                    series[f'cn2vn_{code}'] = {'series_id': f'wi:{iid}', 'name': name, 'unit': 'triệu USD', 'freq': 'M', 'source': GACC, 'coverage': 'Trung Quốc báo cáo xuất sang Việt Nam',
                                               'method': 'Giá trị USD do Trung Quốc báo cáo; không ép bằng số nhập khẩu của Việt Nam.', 'status': 'actual', 'pts': pts, 'captured_at': cap}
            elif 'quặng sắt' in s.get('name_vi', '') and '2601' in s.get('name_vi', '') or 'than (HS 2701)' in s.get('name_vi', ''):
                is_ore = '2601' in s['name_vi']
                p = partner(s['name_vi'])
                pts = pts_of(s['values'], 1e-9)
                if pts:
                    k = ('ore_from_' if is_ore else 'coal_from_') + re.sub(r'\W+', '_', p.lower())
                    series[k] = {'series_id': f'wi:{iid}', 'name': p, 'unit': 'tỷ USD', 'freq': 'M', 'source': GACC, 'coverage': 'Trung Quốc báo cáo nhập từ ' + p,
                                 'method': ('Quặng sắt và tinh quặng (HS 2601)' if is_ore else 'Than HS 2701, gồm cả than nhiệt và than luyện cốc') + '; giá trị USD.', 'status': 'actual', 'pts': pts, 'captured_at': cap}
    # Tỷ trọng Trung Quốc trong nhập khẩu thép của Việt Nam (cùng nguồn hải quan Việt Nam, cùng kỳ).
    a, b = series.get('vn_imp_cn'), series.get('vn_imp_tot')
    if a and b:
        bm = dict(b['pts'])
        pts = [(dte, round(v / bm[dte] * 100, 3)) for dte, v in a['pts'] if bm.get(dte)]
        series['vn_share_cn'] = {'series_id': 'calc:97252/92755', 'name': 'Tỷ trọng Trung Quốc trong nhập khẩu sắt thép của Việt Nam', 'unit': '%', 'freq': 'M', 'source': VNC,
                                 'coverage': 'Số Việt Nam báo cáo', 'method': 'Nhập khẩu sắt thép từ Trung Quốc ÷ tổng nhập khẩu sắt thép, cùng tháng, theo giá trị USD.', 'status': 'derived', 'pts': pts, 'captured_at': a['captured_at']}
    # Xuất khẩu ròng = xuất − nhập, cùng nguồn hải quan Trung Quốc, cùng tháng, giá trị USD.
    e, i = series.get('cn_exp_val'), series.get('cn_imp_val')
    if e and i:
        im = dict(i['pts'])
        pts = [(dte, round(v - im[dte], 6)) for dte, v in e['pts'] if dte in im]
        series['cn_net_val'] = {'series_id': 'calc:193820-226028', 'name': 'Xuất khẩu ròng sắt thép', 'unit': 'tỷ USD', 'freq': 'M', 'source': GACC, 'coverage': 'Toàn quốc',
                                'method': 'Giá trị xuất khẩu − giá trị nhập khẩu sắt thép cùng tháng (USD); không phải khối lượng.', 'status': 'derived', 'pts': pts, 'captured_at': e['captured_at']}
    # CISA báo cáo 10 ngày (MacroDataHub, trang công khai, tích lũy dần qua scripts/fetch_mdh_page_table.py).
    cisa = P('data', 'raw', 'public', 'cisa_tenday_long.csv')
    if os.path.exists(cisa):
        with open(cisa, encoding='utf-8') as f:
            rd = list(csv.DictReader(f))
        # series_id MacroDataHub → (khóa, tên, đơn vị đích, hệ số). Gốc: 10.000 tấn/ngày; tồn kho 10.000 tấn.
        meta = {'179660': ('cisa_crude_daily', 'Thép thô bình quân ngày, DN thép trọng điểm CISA', 'nghìn tấn/ngày', 10),
                '179661': ('cisa_pig_daily', 'Gang bình quân ngày, DN thép trọng điểm CISA', 'nghìn tấn/ngày', 10),
                '179662': ('cisa_fin_daily', 'Thép thành phẩm bình quân ngày, DN thép trọng điểm CISA', 'nghìn tấn/ngày', 10),
                '179663': ('cisa_inv', 'Tồn kho thép thành phẩm tại DN thép trọng điểm CISA', 'triệu tấn', .01),
                '179665': ('cisa_nat_crude_daily', 'Thép thô bình quân ngày, ước toàn quốc (CISA)', 'nghìn tấn/ngày', 10)}
        for sid, (k, name, unit, mult) in meta.items():
            pts = sorted((r['date'][:10], round(float(r['value']) * mult, 4)) for r in rd if r['series_id'] == sid and r['value'] not in ('', None))
            if pts:
                series[k] = {'series_id': f'mdh:{sid}', 'name': name, 'unit': unit, 'freq': 'T', 'source': CISA, 'coverage': 'Mẫu doanh nghiệp thép trọng điểm CISA, không phải toàn quốc' if sid != '179665' else 'Ước toàn quốc của CISA',
                             'method': 'Báo cáo 10 ngày của CISA (sản lượng, tồn kho doanh nghiệp trọng điểm). Số khảo sát, không trộn với số toàn quốc NBS. Lịch sử tích lũy từ trang công khai MacroDataHub.', 'status': 'actual', 'pts': pts, 'captured_at': ''}
    # Hải quan Trung Quốc: bảng (13)(14) hàng hóa chủ yếu theo lượng và giá trị (english.customs.gov.cn).
    rows = []
    for f in sorted(glob.glob(P('data', 'raw', 'public', 'gacc_trade_*.csv'))):
        with open(f, encoding='utf-8') as fh:
            rows += list(csv.DictReader(fh))
    GA = 'Hải quan Trung Quốc (GACC)'
    want = {('export', 'Products, of steel or iron'): ('gacc_exp', 'Xuất khẩu thép thành phẩm'), ('import', 'Products, of steel or iron'): ('gacc_imp', 'Nhập khẩu thép thành phẩm'),
            ('import', 'Iron ores and concentrates'): ('gacc_ore', 'Nhập khẩu quặng sắt và tinh quặng'), ('import', 'Coal and lignite'): ('gacc_coal', 'Nhập khẩu than đá và than non'),
            ('export', 'Coke and semi-coke'): ('gacc_coke_exp', 'Xuất khẩu than cốc'),
            ('export', 'Bars and rods, of steel or iron'): ('gacc_exp_bar', 'Thép thanh, que'), ('export', 'Angles, shapes and sections, of steel or iron'): ('gacc_exp_sec', 'Thép góc, hình'),
            ('export', 'Sheets and plates, of steel or iron'): ('gacc_exp_flat', 'Thép tấm, lá'), ('export', 'Wire of steel or iron'): ('gacc_exp_wire', 'Dây thép')}
    norm = lambda x: re.sub(r'[^a-z]', '', x.lower())  # tên hàng các năm lệch dấu phẩy ("Bars and rods of steel or iron")
    want = {(f, norm(c)): v for (f, c), v in want.items()}
    by = {}
    for r in rows:
        if not re.match(r'^\d{4}-\d{2}$', r['date']):  # dòng thiếu năm (bản tải cũ) thì bỏ
            continue
        k = want.get((r['flow'], norm(r['commodity'])))
        if not k or r['value'] in ('', None):
            continue
        by.setdefault(k, {})[r['date']] = r
    for (k, name), recs in by.items():
        years = {}
        for d in recs:
            years.setdefault(d[:4], set()).add(d[5:])
        # Năm không có bảng tháng 1 mà có tháng 2: số tháng 2 là gộp tháng 1–2 (GACC công bố gộp) → đánh dấu.
        jf = sorted(f'{y}-02' for y, ms in years.items() if '02' in ms and '01' not in ms)
        q = sorted((d, round(float(r['value']) / 100, 4)) for d, r in recs.items())
        series[k] = {'series_id': f'gacc:{k}', 'name': name, 'unit': 'triệu tấn', 'freq': 'M', 'source': GA, 'coverage': 'Toàn quốc, Trung Quốc báo cáo',
                     'method': 'Bảng hàng hóa chủ yếu theo lượng và giá trị (bản tiếng Anh, đơn vị gốc 10.000 tấn, làm tròn). Tháng 1–2 công bố gộp ghi ở tháng 2.', 'status': 'actual', 'pts': q, 'jf': jf, 'captured_at': ''}
        if k in ('gacc_exp', 'gacc_imp', 'gacc_ore', 'gacc_coal'):
            up = sorted((d, round(float(r['value_usd_k']) * 1000 / (float(r['value']) * 1e4), 2)) for d, r in recs.items() if r.get('value_usd_k') not in ('', None) and float(r['value']) > 0)
            series[k + '_px'] = {'series_id': f'gacc:{k}:unit_value', 'name': 'Đơn giá bình quân: ' + name.lower(), 'unit': 'USD/tấn', 'freq': 'M', 'source': GA, 'coverage': 'Toàn quốc',
                                 'method': 'Tổng giá trị ÷ tổng khối lượng cùng tháng, cùng bảng hải quan (khối lượng làm tròn 10.000 tấn nên đơn giá có sai số nhỏ).', 'status': 'derived', 'pts': up, 'jf': jf, 'captured_at': ''}
    if 'gacc_exp' in series and 'gacc_imp' in series:
        im = dict(series['gacc_imp']['pts'])
        series['gacc_net'] = {'series_id': 'calc:gacc_exp-gacc_imp', 'name': 'Xuất khẩu ròng thép thành phẩm', 'unit': 'triệu tấn', 'freq': 'M', 'source': GA, 'coverage': 'Toàn quốc',
                              'method': 'Xuất khẩu − nhập khẩu thép thành phẩm cùng tháng (khối lượng).', 'status': 'derived', 'pts': [(d, round(v - im[d], 4)) for d, v in series['gacc_exp']['pts'] if d in im], 'jf': series['gacc_exp'].get('jf', []), 'captured_at': ''}
    # Bổ sung kỳ mới nhất từ nguồn công khai khi WiData chưa chạy (data/steel/china/public-supplement.json); số Wi cùng tháng luôn thắng.
    sup = P('data', 'steel', 'china', 'public-supplement.json')
    if os.path.exists(sup):
        for it in json.load(open(sup, encoding='utf-8')).get('points', []):
            s = series.get(it['key']) or old.get(it['key'])
            if not s:
                continue
            series.setdefault(it['key'], s)
            if it.get('copy_from'):
                src = dict(series.get(it['copy_from'], {}).get('pts', []))
                if it['date'] not in src:
                    continue
                val = round(src[it['date']], it.get('digits', 2))
            else:
                val = it['value']
            if s['pts'] and it['date'] <= s['pts'][-1][0]:
                continue
            s['pts'] = list(s['pts']) + [[it['date'], val]]
            s.setdefault('supplement', []).append({'date': it['date'], 'source': it['source'], 'url': it['url']})
    # Giữ chuỗi cũ khi lần này thiếu tệp gốc.
    for k, s in old.items():
        if k not in series:
            series[k] = s; missing.append(k)
    for k, s in series.items():
        s['last_updated'] = s['pts'][-1][0]
    out = {'schema': 1, 'built_at': datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), 'series': series, 'ranks': ranks, 'missing': missing}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    tmp = OUT + '.tmp'
    with open(tmp, 'w', encoding='utf-8', newline='\n') as f:
        f.write('/* Dựng bởi scripts/build_china_steel.py — không sửa tay. */\nwindow.STEEL_CN = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
    os.replace(tmp, OUT)
    print('series', len(series), 'ranks', len(ranks), 'kept-old', missing)
    for k, s in sorted(series.items()):
        print(f"  {k:22s} {s['pts'][0][0]}..{s['pts'][-1][0]} n={len(s['pts'])} {s['unit']}")
    return 0


if __name__ == '__main__':
    sys.exit(main())
