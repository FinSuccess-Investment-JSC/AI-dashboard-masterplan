#!/usr/bin/env python3
"""LNG mirror trade (xuất khẩu của đối tác sang Việt Nam) -> lng_mirror_exports (incremental, idempotent). Series riêng, KHÔNG cộng vào nhập khẩu của VN.

Nguồn kích hoạt (truy xuất được theo mã hàng/tháng/đích Việt Nam):
- UN Comtrade (reporter = nước xuất khẩu, partner = 704, flow X, HS 271111). Phát hiện reporter có số liệu bằng cách quét theo năm trên một danh sách quét
  (universe) các nước có thể xuất LNG; chỉ reporter thật sự có dữ liệu mới được kéo theo tháng. Danh sách đầu ra do dữ liệu quyết định.
- EIA Mỹ (xuất khẩu LNG sang Việt Nam, MMcf theo tháng + giá $/Mcf): file xls công khai.
- ABS Úc (MERCH_EXP, SITC 343 "natural gas, whether or not liquefied", đích Việt Nam, A$ nghìn): KHÔNG phải mã HS 271111, ghi riêng metric/scope.
Không kích hoạt: DOSM Malaysia (open data chỉ có SITC 1 chữ số, không có đối tác/mã hàng).

    python scripts/gas_supply/lng_mirror.py [--no-fetch]
"""
import argparse, datetime as dt, json, subprocess, sys, time, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
RAW = ROOT / 'data/raw/gas-supply'
OUT = ROOT / 'data/gas-supply'
NOW = dt.datetime.now(dt.timezone.utc).replace(microsecond=0)
CT = 'https://comtradeapi.un.org/public/v1/preview/C/{f}/HS?reporterCode={r}&partnerCode=704&period={p}&cmdCode=271111&flowCode=X&maxRecords=500'
AREAS = 'https://comtradeapi.un.org/files/v1/app/reference/partnerAreas.json'
# Universe QUÉT (không phải danh sách kết quả): các nước có xuất khẩu LNG đáng kể, theo mã M49 của Comtrade.
UNIVERSE = [36, 96, 360, 458, 512, 566, 598, 634, 643, 702, 780, 842, 784, 12, 31, 120, 682, 226, 818, 266, 508, 32, 76, 124, 578, 48, 276, 251,
            724, 380, 528, 826, 392, 410, 156, 356, 764, 608, 364, 862, 604, 288, 266, 24, 180, 232, 862]
UNIVERSE = sorted(set(UNIVERSE))
BATCH = 10
SLEEP = 3.5


def get(url):
    for k in range(7):
        try:
            return json.loads(urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0', 'Accept': 'application/json'}), timeout=90).read())
        except Exception as e:  # noqa: BLE001
            time.sleep(20 if '429' in str(e) else 6 * (k + 1))
    return None


def load(f):
    return json.loads(f.read_text(encoding='utf-8')) if f.exists() else None


def save(f, o):
    f.parent.mkdir(parents=True, exist_ok=True)
    f.write_text(json.dumps(o, ensure_ascii=False, indent=1) + '\n', encoding='utf-8', newline='\n')


def clean(rows):
    return [{'reporter_code': x.get('reporterCode'), 'net_kg': x.get('netWgt'), 'usd': x.get('primaryValue'), 'wgt_est': x.get('isNetWgtEstimated'), 'period': x.get('period')}
            for x in rows if x.get('customsCode') == 'C00' and x.get('motCode') == 0 and x.get('partner2Code') in (0, None)]


def ct_call(freq, reporters, period):
    d = get(CT.format(f=freq, r=','.join(map(str, reporters)), p=period))
    time.sleep(SLEEP)
    if d is None or 'data' not in d:
        return None
    return clean(d['data'])


def areas():
    f = RAW / 'comtrade/partnerAreas.json'
    a = load(f)
    if a is None:
        a = get(AREAS)
        if a:
            save(f, a)
    return {int(x['id']): x for x in (a or {}).get('results', [])}


def months(y0, y1):
    today = dt.date.today()
    for y in range(y0, y1 + 1):
        for m in range(1, 13):
            if (y, m) < (today.year, today.month):
                yield f'{y}{m:02d}'


def ct_collect(since):
    """Phát hiện reporter theo năm (cache), rồi kéo tháng cho reporter có dữ liệu năm đó."""
    today = dt.date.today()
    disc = load(RAW / 'comtrade/mirror_discovery.json') or {'years': {}}
    for y in range(today.year - 1, since - 1, -1):  # năm gần nhất trước (tiết kiệm quota)
        ys = str(y)
        old = disc['years'].get(ys)
        if old and old['complete'] and y < today.year - 1:
            continue
        found, ok = {}, True
        for i in range(0, len(UNIVERSE), BATCH):
            rows = ct_call('A', UNIVERSE[i:i + BATCH], ys)
            if rows is None:
                ok = False
                continue
            for r in rows:
                found[str(r['reporter_code'])] = {'net_kg': r['net_kg'], 'usd': r['usd']}
        disc['years'][ys] = {'complete': ok, 'reporters': found, 'checked_at': NOW.isoformat()}
        save(RAW / 'comtrade/mirror_discovery.json', disc)
    active = sorted({int(c) for y in disc['years'].values() for c in y['reporters']})
    first_year = min((int(y) for y, v in disc['years'].items() if v['reporters']), default=None)
    if not active:
        return disc
    mo = list(months(max(first_year, since), today.year))
    cache = {}
    for p in mo:
        c = load(RAW / f'comtrade/mirror_M_{p}.json')
        if c:
            cache[p] = c
    nonempty = sorted(p for p, c in cache.items() if c['rows'])
    redo = set(nonempty[-3:]) | set(mo[-12:])
    for p in mo:
        yrep = [r for r in active if str(r) in disc['years'].get(p[:4], {}).get('reporters', {})] if p[:4] in disc['years'] else active
        if p[:4] not in disc['years']:
            yrep = active  # năm hiện tại chưa có số năm: thử mọi reporter đã từng có dữ liệu
        if not yrep or (p in cache and p not in redo and set(yrep) <= set(cache[p].get('reporters', []))):
            continue
        rows = ct_call('M', yrep, p)
        if rows is None:
            continue
        save(RAW / f'comtrade/mirror_M_{p}.json', {'period': p, 'reporters': yrep, 'fetched_at': NOW.isoformat(), 'rows': rows})
    return disc


def ct_build(nm):
    out = []
    for f in sorted((RAW / 'comtrade').glob('mirror_M_*.json')):
        c = load(f)
        for r in c['rows']:
            code = r['reporter_code']
            iso = (nm.get(code, {}).get('PartnerCodeIsoAlpha3') or str(code)).lower()
            label = nm.get(code, {}).get('text', str(code))
            p = c['period']
            y, m = int(p[:4]), int(p[4:])
            end = dt.date(y + (m == 12), m % 12 + 1, 1) - dt.timedelta(days=1)
            doc = f'comtrade preview API HS271111 reporter={code} partner=704 flow=X period={p}'
            base = dict(asset_id=f'partner_{iso}', observation_date=end.isoformat(), period_start=dt.date(y, m, 1).isoformat(), period_end=end.isoformat(),
                        original_fiscal_period=None, frequency='monthly', scope=f'{label}-reported HS 271111 exports to Vietnam (mirror; not added to Vietnam imports)',
                        data_status='Reported actual', source_id='un_comtrade_mirror', source_url='https://comtradeplus.un.org/', source_document=doc, source_page=None,
                        publication_date=None, publication_date_basis='không có ngày công bố trong API', retrieved_at=c['fetched_at'],
                        revision_id='comtrade-preview-' + c['fetched_at'][:10], partner_code=code, partner_name=label)
            basis = 'Exporter customs-basis export, net weight / FOB value USD' + (' (khối lượng ước tính)' if r.get('wgt_est') else '')
            if r['net_kg']:
                out.append({**base, 'series_id': f'comtrade.mirror.{iso}.lng_mirror_export_volume', 'metric_id': 'lng_mirror_export_volume', 'value': round(r['net_kg'] / 1e6, 4),
                            'original_value': r['net_kg'], 'unit': 'kt', 'original_unit': 'kg', 'measurement_basis': basis})
            if r['usd'] is not None:
                out.append({**base, 'series_id': f'comtrade.mirror.{iso}.lng_mirror_export_value', 'metric_id': 'lng_mirror_export_value', 'value': round(r['usd'] / 1e6, 4),
                            'original_value': r['usd'], 'unit': 'musd', 'original_unit': 'usd', 'measurement_basis': basis})
    return out


def eia():
    f = RAW / 'eia/NG_MOVE_POE2_DCU_NUS-NVM_M.xls'
    f.parent.mkdir(parents=True, exist_ok=True)
    url = 'https://www.eia.gov/dnav/ng/xls/NG_MOVE_POE2_DCU_NUS-NVM_M.xls'
    r = subprocess.run(['curl', '-sfL', '-m', '90', '-A', 'Mozilla/5.0', '-o', str(f), url])
    return r.returncode == 0 and f.exists()


def eia_build():
    f = RAW / 'eia/NG_MOVE_POE2_DCU_NUS-NVM_M.xls'
    if not f.exists():
        return []
    import xlrd
    b = xlrd.open_workbook(str(f))
    s = b.sheet_by_name('Data 1')
    stamp = dt.datetime.fromtimestamp(f.stat().st_mtime, dt.timezone.utc).replace(microsecond=0).isoformat()
    out = []
    for r in range(3, s.nrows):
        d, vol, price = s.row_values(r)[:3]
        if not isinstance(d, float):
            continue
        dd = xlrd.xldate_as_datetime(d, b.datemode).date()
        end = dt.date(dd.year + (dd.month == 12), dd.month % 12 + 1, 1) - dt.timedelta(days=1)
        base = dict(asset_id='partner_usa', observation_date=end.isoformat(), period_start=dd.replace(day=1).isoformat(), period_end=end.isoformat(),
                    original_fiscal_period=None, frequency='monthly', scope='US-reported LNG exports to Vietnam (EIA; mirror; not added to Vietnam imports)',
                    data_status='Reported actual', source_id='eia_ng_move_poe2', source_url='https://www.eia.gov/dnav/ng/ng_move_poe2_dcu_nus-nvm_m.htm',
                    source_document='NG_MOVE_POE2_DCU_NUS-NVM_M.xls', source_page='Data 1', publication_date=None, publication_date_basis='EIA ghi Release Date trên trang, không có trong xls',
                    retrieved_at=stamp, revision_id='eia-xls-' + stamp[:10], partner_code=842, partner_name='United States')
        if isinstance(vol, float):
            out.append({**base, 'series_id': 'eia.us_lng_export_to_vietnam.volume', 'metric_id': 'lng_mirror_export_volume_mmcf', 'value': vol, 'original_value': vol,
                        'unit': 'MMcf', 'original_unit': 'MMcf', 'measurement_basis': 'Volume in MMcf gas-equivalent; not converted to tonnes (no verified factor)'})
        if isinstance(price, float):
            out.append({**base, 'series_id': 'eia.us_lng_export_to_vietnam.price', 'metric_id': 'lng_mirror_export_price_usd_per_mcf', 'value': price, 'original_value': price,
                        'unit': 'usd/mcf', 'original_unit': 'usd/mcf', 'measurement_basis': 'EIA export price, USD per thousand cubic feet'})
    return out


def abs_fetch():
    d = get('https://data.api.abs.gov.au/rest/data/ABS,MERCH_EXP/343.VIET.TOT.M?startPeriod=2015-01&dimensionAtObservation=AllDimensions')
    if d:
        save(RAW / 'abs/merch_exp_sitc343_viet_tot_M.json', d)
    return bool(d)


def abs_build():
    d = load(RAW / 'abs/merch_exp_sitc343_viet_tot_M.json')
    if not d:
        return []
    s = d['structure']
    dim = {x['id']: [v['id'] for v in x['values']] for x in s['dimensions']['observation']}
    ds = {a['id']: a['values'][0]['id'] for a in s['attributes']['dataSet'] if a.get('values')}
    mult = 10 ** int(ds.get('UNIT_MULT', 0))
    stamp = d['header']['prepared']
    out = []
    for k, v in d['dataSets'][0]['observations'].items():
        t = dim['TIME_PERIOD'][int(k.split(':')[-1])]
        y, m = int(t[:4]), int(t[5:7])
        end = dt.date(y + (m == 12), m % 12 + 1, 1) - dt.timedelta(days=1)
        out.append(dict(series_id='abs.merch_exp.sitc343.vietnam.value', asset_id='partner_aus', metric_id='mirror_export_value_sitc343_aud',
                        observation_date=end.isoformat(), period_start=dt.date(y, m, 1).isoformat(), period_end=end.isoformat(), original_fiscal_period=None, frequency='monthly',
                        value=v[0] * mult / 1e6, original_value=v[0], unit='maud', original_unit='AUD thousand',
                        measurement_basis='SITC 343 natural gas whether or not liquefied (NOT HS 271111; may include non-LNG gas); AUD, total all states',
                        scope='Australia-reported SITC 343 exports to Vietnam (mirror; not added to Vietnam imports)', data_status='Reported actual', source_id='abs_merch_exp',
                        source_url='https://www.abs.gov.au/', source_document='ABS Data API MERCH_EXP 343.VIET.TOT.M', source_page=None, publication_date=None,
                        publication_date_basis='ABS không trả ngày công bố từng kỳ', retrieved_at=stamp, revision_id='abs-api-' + stamp[:10], partner_code=36,
                        partner_name='Australia'))
    return out


WITS = 'https://wits.worldbank.org/trade/comtrade/en/country/All/year/{y}/tradeflow/Exports/partner/VNM/product/271111'
WITS_ISO = {'Qatar': 'qat', 'Indonesia': 'idn', 'Brunei': 'brn', 'Malaysia': 'mys', 'Australia': 'aus', 'United States': 'usa', 'Russian Federation': 'rus',
            'Nigeria': 'nga', 'United Arab Emirates': 'are', 'Oman': 'omn', 'Papua New Guinea': 'png', 'Norway': 'nor', 'Trinidad and Tobago': 'tto'}


def wits_fetch(years):
    """Tải trang WITS (UN Comtrade, năm, HS 271111, xuất khẩu sang VNM) vào raw/wits; bỏ qua năm lỗi. Không giả User-Agent."""
    (RAW / 'wits').mkdir(parents=True, exist_ok=True)
    for y in years:
        f = RAW / 'wits' / f'exports_to_vnm_271111_{y}.html'
        try:
            with urllib.request.urlopen(WITS.format(y=y), timeout=60) as r:
                f.write_bytes(r.read())
        except Exception as e:
            print('wits', y, 'lỗi', e)


def wits_build():
    """Số NĂM do nước xuất khẩu báo (WITS/UN Comtrade) -> series riêng source_id=wits_comtrade_annual (không cộng với dòng tháng của un_comtrade_mirror)."""
    import re
    out = []
    for f in sorted((RAW / 'wits').glob('exports_to_vnm_271111_*.html')):
        y = int(f.stem[-4:])
        cells = [re.sub(r'<[^>]+>|&nbsp;|\s+', ' ', x).strip() for x in re.findall(r'<td[^>]*>(.*?)</td>', f.read_text(encoding='utf-8', errors='replace'), re.S)]
        stamp = dt.datetime.fromtimestamp(f.stat().st_mtime, dt.timezone.utc).replace(microsecond=0).isoformat()
        for i, c in enumerate(cells):
            if c != '271111' or cells[i - 1] != 'Export' or cells[i + 2] != str(y) or cells[i + 3] != 'Vietnam':
                continue
            label, usd_k, kg = cells[i - 2], float(cells[i + 4].replace(',', '')), int(cells[i + 5].replace(',', ''))
            iso = WITS_ISO.get(label, label.lower().replace(' ', '_'))
            base = dict(asset_id=f'partner_{iso}', observation_date=f'{y}-12-31', period_start=f'{y}-01-01', period_end=f'{y}-12-31', original_fiscal_period=None,
                        frequency='annual', scope=f'{label}-reported HS 271111 exports to Vietnam, calendar year (mirror; not added to Vietnam imports)',
                        data_status='Reported actual', source_id='wits_comtrade_annual', source_url=WITS.format(y=y),
                        source_document=f'WITS (World Bank) / UN Comtrade, trang tổng hợp năm {y}, hàng {label} -> Vietnam, HS 271111', source_page=None,
                        publication_date=None, publication_date_basis='trang WITS không nêu ngày công bố', retrieved_at=stamp, revision_id='wits-' + stamp[:10],
                        partner_name=label, measurement_basis='Exporter customs-basis annual export, net weight kg / value 1000 USD (WITS)')
            out.append({**base, 'series_id': f'wits.mirror.{iso}.lng_mirror_export_volume_annual', 'metric_id': 'lng_mirror_export_volume', 'value': round(kg / 1e6, 4),
                        'original_value': kg, 'unit': 'kt', 'original_unit': 'kg'})
            out.append({**base, 'series_id': f'wits.mirror.{iso}.lng_mirror_export_value_annual', 'metric_id': 'lng_mirror_export_value', 'value': round(usd_k / 1e3, 4),
                        'original_value': usd_k, 'unit': 'musd', 'original_unit': '1000usd'})
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--no-fetch', action='store_true')
    ap.add_argument('--wits-only', action='store_true', help='chỉ cập nhật dòng WITS năm trong file hiện có (không gọi API Comtrade/EIA/ABS)')
    ap.add_argument('--since', type=int, default=2015)
    a = ap.parse_args()
    if a.wits_only:
        f = OUT / 'lng_mirror_exports.json'
        doc = load(f)
        if not a.no_fetch:
            wits_fetch(range(2023, NOW.year + 1))
        doc['observations'] = [r for r in doc['observations'] if r['source_id'] != 'wits_comtrade_annual'] + wits_build()
        wn = 'WITS (World Bank) năm: source_id wits_comtrade_annual, tần suất năm, cùng gốc UN Comtrade nên Indonesia 2024 (131,173 kt) và Malaysia 2025 (154,058 kt) trùng với tổng các dòng tháng; Brunei 2024/2025 và Qatar 2024 chỉ có số năm. Không cộng dòng năm với dòng tháng, không cộng với nhập khẩu VN.'
        doc['notes'] = [n for n in doc['notes'] if not n.startswith('WITS (World Bank)')] + [wn]
        save(f, doc)
        print('wits_comtrade_annual', sum(r['source_id'] == 'wits_comtrade_annual' for r in doc['observations']), 'obs')
        return
    disc = load(RAW / 'comtrade/mirror_discovery.json') or {'years': {}}
    if not a.no_fetch:
        disc = ct_collect(a.since)
        eia_ok, abs_ok = eia(), abs_fetch()
    nm = areas()
    if not a.no_fetch:
        wits_fetch(range(2023, NOW.year + 1))
    rows = ct_build(nm) + eia_build() + abs_build() + wits_build()
    ct = [r for r in rows if r['source_id'] == 'un_comtrade_mirror']
    by_src = {}
    for r in rows:
        if r['metric_id'].endswith('volume') or r['metric_id'].endswith('mmcf') or r['metric_id'].endswith('aud'):
            by_src.setdefault(r['source_id'], set()).add(r['period_end'][:7])
    rep = sorted({r['partner_name'] for r in ct})
    notes = ['Mirror trade: xuất khẩu do nước đối tác báo cáo sang Việt Nam. Series riêng, không cộng vào nhập khẩu của Việt Nam; cơ sở ghi nhận khác (FOB/CIF, thời điểm hải quan, thời gian vận chuyển) nên có thể lệch kỳ và lệch giá trị.',
             'Comtrade: reporter có số liệu phát hiện động qua quét theo năm trên danh sách quét; reporter đang có dữ liệu: ' + (', '.join(rep) or 'không có') + '.',
             'EIA: volume MMcf giữ nguyên đơn vị gốc, không quy đổi sang tấn. ABS: SITC 343, không phải HS 271111 (metric riêng, đơn vị AUD).',
             'WITS (World Bank) năm: source_id wits_comtrade_annual, tần suất năm, cùng gốc UN Comtrade nên Indonesia 2024 (131,173 kt) và Malaysia 2025 (154,058 kt) trùng với tổng các dòng tháng; Brunei 2024/2025 và Qatar 2024 chỉ có số năm. Không cộng dòng năm với dòng tháng, không cộng với nhập khẩu VN.',
             'Không kích hoạt DOSM Malaysia: open.dosm.gov.my chỉ công bố thương mại SITC 1 chữ số, không có đối tác/mã hàng LNG.',
             'Kỳ không có dữ liệu = không có observation (không phải 0).']
    save(OUT / 'lng_mirror_exports.json', {'dataset': 'lng_mirror_exports', 'generated_at': NOW.isoformat(), 'source_script': 'scripts/gas_supply/lng_mirror.py',
                                           'notes': notes, 'observations': rows})
    print('lng_mirror_exports', len(rows), 'obs', {k: (min(v), max(v), len(v)) for k, v in by_src.items()})
    rg = load(OUT / 'registry/comtrade.json') or {}
    pers = sorted({r['period_end'][:7] for r in ct})
    rg['mirror'] = {'source_name': 'UN Comtrade mirror (đối tác xuất khẩu HS 271111 sang VN)', 'dataset': 'lng_mirror_exports', 'expected_frequency': 'monthly',
                    'historical_start_date': pers[0] if pers else None, 'latest_observation_date': pers[-1] if pers else None, 'last_successful_retrieval': NOW.isoformat(),
                    'typical_publication_lag': 'Không xác định (API không trả ngày công bố)', 'coverage': f'{len(pers)} kỳ tháng; reporter: ' + ', '.join(rep),
                    'access_method': 'Tự động (API preview công khai)', 'license_status': 'Công khai'}
    save(OUT / 'registry/comtrade.json', rg)
    em = sorted({r['period_end'][:7] for r in rows if r['source_id'] == 'eia_ng_move_poe2'})
    save(OUT / 'registry/eia.json', {'source_name': 'EIA – U.S. LNG Exports to Vietnam', 'source_url': 'https://www.eia.gov/dnav/ng/ng_move_poe2_dcu_nus-nvm_m.htm', 'dataset': 'lng_mirror_exports',
                                      'expected_frequency': 'monthly', 'historical_start_date': em[0] if em else None, 'latest_observation_date': em[-1] if em else None,
                                      'last_successful_retrieval': NOW.isoformat(), 'typical_publication_lag': 'Trang ghi Release Date 30/11/2026 cho kỳ 2026-09 (~2 tháng); chỉ một lần quan sát nên chưa đủ để kết luận',
                                      'coverage': f'{len(em)} tháng; chuỗi EIA chỉ có dữ liệu từ ' + (em[0] if em else 'n/a'), 'access_method': 'Tự động (xls công khai)', 'license_status': 'Công khai (US Gov)'})
    am = sorted({r['period_end'][:7] for r in rows if r['source_id'] == 'abs_merch_exp'})
    save(OUT / 'registry/abs.json', {'source_name': 'ABS – Merchandise Exports by SITC, Country (MERCH_EXP)', 'source_url': 'https://www.abs.gov.au/', 'dataset': 'lng_mirror_exports',
                                      'expected_frequency': 'monthly', 'historical_start_date': am[0] if am else None, 'latest_observation_date': am[-1] if am else None,
                                      'last_successful_retrieval': NOW.isoformat(), 'typical_publication_lag': None,
                                      'coverage': f'{len(am)} tháng; SITC 343 (không phải HS 271111), chỉ giá trị AUD', 'access_method': 'Tự động (SDMX API công khai)', 'license_status': 'Công khai (CC BY 4.0)'})
    save(OUT / 'registry/dosm.json', {'source_name': 'DOSM Malaysia open data', 'source_url': 'https://open.dosm.gov.my/', 'dataset': 'lng_mirror_exports (không kích hoạt)',
                                       'expected_frequency': 'monthly', 'historical_start_date': None, 'latest_observation_date': None, 'last_successful_retrieval': None,
                                       'typical_publication_lag': None, 'coverage': 'Không có: catalogue thương mại chỉ có SITC 1 chữ số, không có quốc gia đối tác/mã LNG (trade_sitc_1d)',
                                       'access_method': 'Không dùng được', 'license_status': 'CC BY 4.0'})


if __name__ == '__main__':
    sys.exit(main())
