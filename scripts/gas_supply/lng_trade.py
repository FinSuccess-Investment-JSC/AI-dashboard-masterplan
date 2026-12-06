#!/usr/bin/env python3
"""Nhập khẩu LNG của Việt Nam (HS 271111) từ UN Comtrade -> lng_imports_monthly / lng_imports_by_origin (incremental, idempotent).

Truy vấn: reporter 704, flow M, cmdCode 271111 (không dùng 2711 gộp), partner = World + từng nước (danh sách nước lấy động từ dữ liệu),
netWgt (kg -> tấn) + primaryValue (USD). API preview công khai không cần khóa (giới hạn 1 kỳ/lần gọi, tần suất thấp).
Chỉ lấy dòng customsCode C00, motCode 0, partner2Code 0. Tháng/kỳ Comtrade không có dữ liệu thì KHÔNG phát sinh observation (không bằng 0, không nội suy);
mức bao phủ thực tế (VN có báo cáo kỳ đó cho tổng thương mại không) lưu ở data/raw/gas-supply/comtrade/vn_total_probe.json.
Unit value = value USD / net weight tấn (Derived from reported data). Dòng khối lượng bị Comtrade đánh dấu ước tính được ghi trong measurement_basis.

    python scripts/gas_supply/lng_trade.py [--since 2015] [--no-fetch]
"""
import argparse, datetime as dt, json, sys, time, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
RAW = ROOT / 'data/raw/gas-supply/comtrade'
OUT = ROOT / 'data/gas-supply'
API = 'https://comtradeapi.un.org/public/v1/preview/C/{f}/HS?reporterCode=704&period={p}&cmdCode={c}&flowCode=M&maxRecords=500'
AREAS = 'https://comtradeapi.un.org/files/v1/app/reference/partnerAreas.json'
SRC_URL = 'https://comtradeplus.un.org/'
SLEEP = 3.5
NOW = dt.datetime.now(dt.timezone.utc).replace(microsecond=0)


def get(url):
    for k in range(7):
        try:
            return json.loads(urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'}), timeout=90).read())
        except Exception as e:  # noqa: BLE001
            time.sleep(20 if '429' in str(e) else 6 * (k + 1))
    return None


def months(since):
    today = dt.date.today()
    y, m = since, 1
    while (y, m) < (today.year, today.month):
        yield f'{y}{m:02d}'
        m += 1
        if m == 13:
            y, m = y + 1, 1


def load(f):
    return json.loads(f.read_text(encoding='utf-8')) if f.exists() else None


def save(f, o):
    f.parent.mkdir(parents=True, exist_ok=True)
    f.write_text(json.dumps(o, ensure_ascii=False, indent=1) + '\n', encoding='utf-8', newline='\n')


def clean(rows):
    return [{'partner_code': x.get('partnerCode'), 'net_kg': x.get('netWgt'), 'usd': x.get('primaryValue'), 'wgt_est': x.get('isNetWgtEstimated'),
             'qty': x.get('qty'), 'qty_unit': x.get('qtyUnitCode'), 'hs': x.get('classificationCode'), 'ref_period_id': x.get('refPeriodId')}
            for x in rows if x.get('customsCode') == 'C00' and x.get('motCode') == 0 and x.get('partner2Code') in (0, None)]


def fetch_period(freq, p, cmd='271111'):
    """-> dict(rows, fetched_at) hoặc None khi lỗi mạng."""
    d = get(API.format(f=freq, p=p, c=cmd))
    time.sleep(SLEEP)
    if d is None or 'data' not in d:
        return None
    return {'period': p, 'freq': freq, 'fetched_at': NOW.isoformat(), 'count': d.get('count'), 'rows': clean(d['data'])}


def collect(since):
    """Kéo dữ liệu; cache theo kỳ. Kỳ đã có dữ liệu giữ nguyên trừ 3 kỳ có dữ liệu mới nhất (revision); kỳ rỗng chỉ kiểm lại trong 12 kỳ cuối."""
    mo = list(months(since))
    pr = {}
    for p in mo:
        c = load(RAW / f'vn_imp_M_{p}.json')
        if c:
            pr[p] = c
    nonempty = sorted(p for p, c in pr.items() if c['rows'])
    redo = set(nonempty[-3:]) | set(mo[-12:])
    for p in mo:
        if p in pr and p not in redo:
            continue
        r = fetch_period('M', p)
        if r is None:
            print('lỗi mạng', p, file=sys.stderr)
            continue
        pr[p] = r
        save(RAW / f'vn_imp_M_{p}.json', r)
    # Bao phủ báo cáo của Việt Nam (tổng thương mại) cho 2023 -> nay: phân biệt "VN không báo cáo" với "không có LNG"
    probe = load(RAW / 'vn_total_probe.json') or {'periods': {}}
    for p in [x for x in mo if x >= '202301']:
        if p in probe['periods'] and p not in mo[-12:]:
            continue
        d = get(API.format(f='M', p=p, c='TOTAL'))
        time.sleep(SLEEP)
        if d is not None and 'data' in d:
            probe['periods'][p] = {'vn_reported': bool(d['data']), 'checked_at': NOW.isoformat()}
    save(RAW / 'vn_total_probe.json', probe)
    # Dữ liệu năm
    ann = {}
    for y in range(since, dt.date.today().year):
        c = load(RAW / f'vn_imp_A_{y}.json')
        if c and c['rows'] and str(y) not in [str(dt.date.today().year - 1)]:
            ann[str(y)] = c
            continue
        r = fetch_period('A', str(y))
        if r is None:
            continue
        ann[str(y)] = r
        save(RAW / f'vn_imp_A_{y}.json', r)
    return pr, ann, probe


def load_cached(since):
    pr, ann = {}, {}
    for p in months(since):
        c = load(RAW / f'vn_imp_M_{p}.json')
        if c:
            pr[p] = c
    for y in range(since, dt.date.today().year):
        c = load(RAW / f'vn_imp_A_{y}.json')
        if c:
            ann[str(y)] = c
    return pr, ann, load(RAW / 'vn_total_probe.json') or {'periods': {}}


def areas():
    f = RAW / 'partnerAreas.json'
    a = load(f)
    if a is None:
        a = get(AREAS)
        if a:
            save(f, a)
    return {int(x['id']): x for x in (a or {}).get('results', [])}


def obs(asset, metric, p, freq, value, orig, unit, ounit, basis, scope, doc, pub_basis, fetched, status='Reported actual'):
    if freq == 'monthly':
        y, m = int(p[:4]), int(p[4:])
        end = (dt.date(y + (m == 12), m % 12 + 1, 1) - dt.timedelta(days=1))
        start = dt.date(y, m, 1)
    else:
        start, end = dt.date(int(p), 1, 1), dt.date(int(p), 12, 31)
    return {'series_id': f'comtrade.vn_import.hs271111.{asset}.{metric}', 'asset_id': asset, 'metric_id': metric,
            'observation_date': end.isoformat(), 'period_start': start.isoformat(), 'period_end': end.isoformat(),
            'original_fiscal_period': None, 'frequency': freq, 'value': value, 'original_value': orig, 'unit': unit, 'original_unit': ounit,
            'measurement_basis': basis, 'scope': scope, 'data_status': status, 'source_id': 'un_comtrade',
            'source_url': SRC_URL, 'source_document': doc, 'source_page': None, 'publication_date': None,
            'publication_date_basis': pub_basis, 'retrieved_at': fetched, 'revision_id': f'comtrade-preview-{fetched[:10]}'}


def build(pr, ann, nm):
    world, origin = [], []
    for freq, src in (('monthly', pr), ('annual', ann)):
        for p, c in sorted(src.items()):
            doc = f'comtrade preview API HS271111 reporter=704 flow=M period={p}'
            for r in c['rows']:
                code = r['partner_code']
                isw = code == 0
                asset = 'vn_total' if isw else 'partner_' + (nm.get(code, {}).get('PartnerCodeIsoAlpha3') or str(code)).lower()
                label = 'World' if isw else nm.get(code, {}).get('text', str(code))
                scope = 'Vietnam imports of HS 271111 LNG, partner=' + label
                est = ' (khối lượng do Comtrade đánh dấu ước tính)' if r.get('wgt_est') else ''
                basis = 'Customs-basis import, net weight / CIF value USD' + est
                f = c['fetched_at']
                rows = []
                kg, usd = r['net_kg'], r['usd']
                if kg:
                    rows.append(obs(asset, 'lng_import_volume', p, freq, round(kg / 1e6, 4), kg, 'kt', 'kg', basis, scope, doc, 'không có ngày công bố trong API', f))
                if usd is not None:
                    rows.append(obs(asset, 'lng_import_value', p, freq, round(usd / 1e6, 4), usd, 'musd', 'usd', basis, scope, doc, 'không có ngày công bố trong API', f))
                if kg and usd:
                    uv = usd / (kg / 1000)
                    rows.append(obs(asset, 'lng_import_unit_value', p, freq, round(uv, 2), None, 'usd/t', 'usd/t',
                                    'Derived: import value USD / net weight tonnes (not spot/JKM price)' + est, scope, doc, 'tính từ value và net weight cùng kỳ',
                                    f, 'Derived from reported data'))
                for o in rows:
                    o['partner_code'] = code
                    o['partner_name'] = label
                    (world if isw else origin).append(o)
    return world, origin


def span(obs_):
    d = sorted({o['period_end'][:7] for o in obs_ if o['frequency'] == 'monthly' and o['metric_id'] == 'lng_import_volume'})
    return d[0] if d else None, d[-1] if d else None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--since', type=int, default=2015)
    ap.add_argument('--no-fetch', action='store_true')
    a = ap.parse_args()
    pr, ann, probe = load_cached(a.since) if a.no_fetch else collect(a.since)
    nm = areas()
    world, origin = build(pr, ann, nm)
    mon_with = sorted(p for p, c in pr.items() if c['rows'])
    probed = probe['periods']
    notes = ['HS 271111 (LNG) reporter Việt Nam (704), flow import, nguồn UN Comtrade preview API.',
             'Kỳ không có dữ liệu = không có observation (Missing), không phải 0. Không nội suy.',
             f'Kỳ tháng quét: {min(pr) if pr else None} -> {max(pr) if pr else None}; kỳ tháng có dữ liệu LNG: {", ".join(mon_with) or "không"}.',
             'Việt Nam báo cáo tổng thương mại tháng cho Comtrade tới: ' + (max((p for p, v in probed.items() if v['vn_reported']), default='không có') ) +
             ' (từ 2023-01); các kỳ sau đó VN chưa có trong Comtrade nên LNG 2024+ thiếu do nguồn, không phải do nhập khẩu bằng 0.',
             'Dòng frequency=annual là số năm của Comtrade (tách khỏi chuỗi tháng; không cộng với dòng monthly).',
             'Unit value là giá trị nhập khẩu bình quân, không phải giá spot LNG/JKM.',
             'Danh sách nước lấy động từ dữ liệu (partner_code -> ISO3 theo partnerAreas.json).']
    for name, rows, extra in (('lng_imports_monthly', world, 'asset_id=vn_total (partner World).'), ('lng_imports_by_origin', origin, 'asset_id=partner_<iso3> theo nước xuất xứ/đối tác.')):
        first, last = span(rows)
        OUT.mkdir(parents=True, exist_ok=True)
        (OUT / f'{name}.json').write_text(json.dumps({'dataset': name, 'generated_at': NOW.isoformat(), 'source_script': 'scripts/gas_supply/lng_trade.py',
                                                       'notes': notes + [extra], 'observations': rows}, ensure_ascii=False, indent=1) + '\n', encoding='utf-8', newline='\n')
        print(name, len(rows), 'obs; tháng', first, '->', last)
    # registry
    reg = {'source_name': 'UN Comtrade (Việt Nam nhập khẩu HS 271111)', 'source_url': 'https://comtradeplus.un.org/', 'dataset': 'lng_imports_monthly, lng_imports_by_origin',
           'expected_frequency': 'monthly', 'historical_start_date': min(mon_with) if mon_with else None,
           'latest_observation_date': max(mon_with) if mon_with else None, 'last_successful_retrieval': NOW.isoformat(),
           'typical_publication_lag': 'Không xác định: API không cung cấp ngày công bố; VN có trong Comtrade tới ' + (max((p for p, v in probed.items() if v['vn_reported']), default='n/a')),
           'coverage': f'{len(mon_with)} kỳ tháng có LNG; VN không có dữ liệu Comtrade theo tháng từ 2023-08 và theo năm từ 2024 tại thời điểm kiểm tra',
           'access_method': 'Tự động (API preview công khai, không khóa, ~1 gọi/3,5 giây)', 'license_status': 'Công khai (điều khoản UN Comtrade)'}
    old = load(OUT / 'registry/comtrade.json') or {}
    if 'mirror' in old:
        reg['mirror'] = old['mirror']  # do lng_mirror.py ghi
    save(OUT / 'registry/comtrade.json', reg)
    cu = {'source_name': 'Hải quan Việt Nam (customs.gov.vn)', 'source_url': 'https://www.customs.gov.vn/', 'dataset': 'lng_imports_monthly (không dùng)',
          'expected_frequency': 'monthly', 'historical_start_date': None, 'latest_observation_date': None, 'last_successful_retrieval': None,
          'typical_publication_lag': None, 'coverage': 'Bản tin tháng chỉ có nhóm hàng (khí đốt hóa lỏng = LPG); không tách HS 271111 / LNG; không nhập vào dataset LNG',
          'access_method': 'Bán tự động (pipeline fetch_customs.py chỉ lấy nhóm hàng gộp)', 'license_status': 'Công khai'}
    save(OUT / 'registry/customs.json', cu)


if __name__ == '__main__':
    sys.exit(main())
