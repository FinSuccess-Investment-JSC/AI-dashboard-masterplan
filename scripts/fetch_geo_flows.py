#!/usr/bin/env python3
"""Dòng chảy thương mại / Geopolitical Energy Monitor (Dầu khí › Dòng dầu thô & LNG).

Nguồn công khai, không bịa số; không có nguồn thì ghi `unavailable` kèm lý do.
  (a) WTO + AXSMarine "Strait of Hormuz Trade Tracker": CSV hằng ngày trên Azure blob mà trang dùng
      (voy_intake_index_curde_oil_export.csv, voy_intake_index_lng_export.csv). Chỉ số khối lượng
      xuất hàng qua Hormuz ra ngoài Vịnh Ba Tư, tàu bật AIS, 2025 trung bình = 100.
  (b) EIA "World Oil Transit Chokepoints" (HTML, bảng 1-8 + xlsx hình 5): mb/d dầu thô+condensate / sản phẩm /
      tổng và LNG (Bcf/d) theo năm 2020-2024 + 1H25. KHÔNG nội suy thành ngày.

    python3 scripts/fetch_geo_flows.py     # ghi data/raw/public/geo-wto.json, geo-eia.json, data/geo-flows.js

Lỗi nguồn nào thì giữ raw cũ của nguồn đó (đánh dấu stale), không nuốt im lặng: in ::warning:: và thoát mã 1
chỉ khi không có dữ liệu nào (cả raw cũ).
"""
import datetime as dt
import html
import io
import json
import re
import subprocess
import sys
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW_WTO = ROOT / 'data/raw/public/geo-wto.json'
RAW_EIA = ROOT / 'data/raw/public/geo-eia.json'
OUT_JS = ROOT / 'data/geo-flows.js'
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0 Safari/537.36'

WTO_PAGE = 'https://datalab.wto.org/Strait-of-Hormuz-Trade-Tracker'
WTO_BASE = 'https://wtomais.blob.core.windows.net/strait-of-hormuz-tracker/'
WTO_SERIES = {
    'crude': ('voy_intake_index_curde_oil_export.csv', 'WTO/AXSMarine · Hormuz crude oil outbound voyage intake index',
              'Crude Oil Outbound Shipments through the Strait of Hormuz to Destinations outside the Persian Gulf (AIS-Traceable Vessels Only)'),
    'lng': ('voy_intake_index_lng_export.csv', 'WTO/AXSMarine · Hormuz LNG outbound voyage intake index',
            'LNG Outbound Shipments through the Strait of Hormuz to Destinations outside the Persian Gulf (AIS-Traceable Vessels Only)'),
}
EIA_PAGE = 'https://www.eia.gov/international/analysis/special-topics/World_Oil_Transit_Chokepoints'
EIA_F5 = 'https://www.eia.gov/international/content/analysis/special_topics/World_Oil_Transit_Chokepoints/excel/Chokepoints_FY2026_F5.xlsx'


def curl(url, binary=False, headers=False):
    last = None
    for i in range(3):
        try:
            args = ['curl', '-sfL', '--compressed', '-m', '60', '-A', UA]
            if headers:
                args += ['-D', '-']
            r = subprocess.run(args + [url], check=True, capture_output=True)
            return r.stdout if binary or headers else r.stdout.decode('utf-8', 'replace')
        except Exception as e:  # noqa: BLE001
            last = e
    raise RuntimeError(f'curl {url}: {last}')


for _s in (sys.stdout, sys.stderr):
    try:
        _s.reconfigure(encoding='utf-8')
    except Exception:  # noqa: BLE001
        pass


def warn(msg):
    print(f'::warning::fetch_geo_flows: {msg}')


# ---------------------------------------------------------------- WTO
def fetch_wto_series(key):
    fname, name, title = WTO_SERIES[key]
    url = WTO_BASE + fname
    raw = curl(url, headers=True)
    head, _, body = raw.decode('utf-8', 'replace').partition('\r\n\r\n')
    # curl -D - có thể kèm nhiều khối header (redirect): lấy khối cuối
    body = raw.decode('utf-8', 'replace')
    m = re.search(r'(?is)(date,|voy_load_date).*', body)
    csv_text = body[body.lower().find('voy_load_date'):]
    lm = re.findall(r'(?im)^last-modified:\s*(.+)$', body)
    last_mod = None
    if lm:
        try:
            from email.utils import parsedate_to_datetime
            last_mod = parsedate_to_datetime(lm[-1].strip()).astimezone(dt.timezone.utc).isoformat(timespec='seconds')
        except Exception:  # noqa: BLE001
            last_mod = None
    lines = csv_text.strip().splitlines()
    header = [h.strip() for h in lines[0].split(',')]
    if header[:2] != ['voy_load_date', 'voy_intake_index']:
        raise ValueError(f'{fname}: header lạ {header}')
    rows = []
    for ln in lines[1:]:
        if not ln.strip():
            continue
        d, v = ln.split(',')[:2]
        dt.date.fromisoformat(d.strip())
        rows.append((d.strip(), round(float(v), 4)))
    rows.sort()
    dates = [d for d, _ in rows]
    if len(set(dates)) != len(dates):
        raise ValueError(f'{fname}: ngày trùng')
    vals = [v for _, v in rows]
    if len(rows) < 300 or any(v < 0 or v > 2000 for v in vals):
        raise ValueError(f'{fname}: số dòng/giá trị bất thường ({len(rows)} dòng, max {max(vals)})')
    # kiểm gap
    d0, d1 = dt.date.fromisoformat(dates[0]), dt.date.fromisoformat(dates[-1])
    gaps = (d1 - d0).days + 1 - len(dates)
    y25 = [v for d, v in rows if d.startswith('2025')]
    nz = [d for d, v in rows if v > 0]
    return {
        'series_id': 'wto_axs_hormuz_' + ('crude_oil' if key == 'crude' else 'lng') + '_outbound_intake_index',
        'name': name, 'title_on_page': title,
        'file': fname, 'source_url': url, 'page_url': WTO_PAGE,
        'unit': 'index (2025 average = 100)', 'base_period': '2025 average = 100',
        'definition': ('Daily voyage intake index, by volume, of ' + ('crude oil' if key == 'crude' else 'LNG') +
                       ' cargoes leaving the Persian Gulf through the Strait of Hormuz to destinations outside the Gulf, dated by voyage LOAD date '
                       '(voy_load_date). Trang WTO ghi "Index, by volume, 2025 average = 100".'),
        'method': ('AXSMarine (Signal Group) vessel tracking; chỉ tính giai đoạn tàu đang phát AIS (AIS-traceable vessels only) nên có thể '
                   'thấp hơn khối lượng thực (tàu tắt AIS không được ghi). Trang cập nhật hằng ngày; 7-day MA tính trên trình duyệt từ CSV này.'),
        'frequency': 'daily', 'publication_date': (last_mod or '')[:10] or None, 'last_modified_utc': last_mod,
        'start': dates[0], 'asof': dates[-1], 'last_nonzero_date': nz[-1] if nz else None,
        'n': len(dates), 'missing_days_in_range': gaps,
        'check_2025_mean': round(sum(y25) / len(y25), 2) if y25 else None,
        'dates': dates, 'values': vals,
    }


def build_wto(old):
    out, errs = {}, {}
    for k in WTO_SERIES:
        try:
            out[k] = fetch_wto_series(k)
        except Exception as e:  # noqa: BLE001
            errs[k] = str(e)
            warn(f'WTO {k} lỗi, giữ dữ liệu cũ nếu có: {e}')
            if old.get('series', {}).get(k):
                out[k] = dict(old['series'][k], stale=True)
    return {'fetched': dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds'), 'series': out, 'errors': errs}


# ---------------------------------------------------------------- EIA
def cells(row):
    return [re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '', c))).strip().replace('\xa0', ' ')
            for c in re.findall(r'(?s)<t[hd].*?</t[hd]>', row)]


def num(s):
    s = s.strip()
    if s in ('', '-', '–'):
        return None
    if s.startswith('<'):
        return {'lt': float(s[1:])}
    return float(s)


def parse_eia_tables(text):
    tabs = re.findall(r'(?s)<table.*?</table>', text)
    parsed = []
    for tb in tabs:
        rows = [cells(r) for r in re.findall(r'(?s)<tr.*?</tr>', tb)]
        hdr = next((r for r in rows if len(r) == 7 and r[1].strip().replace('FY ', '') == '2020'), None)
        if not hdr:
            continue
        periods = [p.replace('FY ', 'FY') for p in hdr[1:]]
        body = []  # giữ thứ tự + nhãn trùng (vd. 'Crude oil and condensate' lặp ở bảng gộp 2 điểm nghẽn)
        for r in rows:
            if len(r) == 7 and r is not hdr:
                body.append((r[0], [num(x) for x in r[1:]]))
        parsed.append((periods, body))
    return parsed


def pick(body, *prefixes):
    """Hàng đầu tiên có nhãn bắt đầu bằng một trong prefixes; theo thứ tự xuất hiện của body."""
    for p in prefixes:
        for k, v in body:
            if k.lower().startswith(p.lower()):
                return v
    return None


def after(body, anchor, prefix):
    """Hàng `prefix` đầu tiên NGAY SAU hàng bắt đầu bằng `anchor` (bảng gộp 2 điểm nghẽn)."""
    for i, (k, _) in enumerate(body):
        if k.lower().startswith(anchor.lower()):
            for k2, v2 in body[i + 1:]:
                if k2.lower().startswith(prefix.lower()):
                    return v2
            return None
    return None


def parse_eia(text):
    tabs = parse_eia_tables(text)
    if len(tabs) < 8:
        raise ValueError(f'EIA: chỉ tìm thấy {len(tabs)} bảng (cần ≥8), có thể trang đổi bố cục')
    t1, t_mal, t_hor, t_sue, t_dan, t_tur, t_pan, t_cap = tabs[:8]
    periods = t1[0]
    if periods != ['2020', '2021', '2022', '2023', '2024', '1H25'] and not periods[:5] == ['2020', '2021', '2022', '2023', '2024']:
        raise ValueError(f'EIA: kỳ bảng 1 lạ {periods}')
    n = len(periods)
    cp = {}  # key -> {crude, products, total, lng}
    b = t_mal[1]
    cp['malacca'] = dict(total=pick(b, 'Total oil flows'), crude=pick(b, 'Crude oil'), products=pick(b, 'Petroleum products'), lng=pick(b, 'LNG'))
    b = t_hor[1]
    cp['hormuz'] = dict(total=pick(b, 'Total oil flows'), crude=pick(b, 'Crude oil'), products=pick(b, 'Petroleum products'), lng=pick(b, 'LNG'))
    b = t_sue[1]
    cp['suez_sumed'] = dict(total=pick(b, 'Total oil flows through the Suez'),
                            crude=after(b, 'Total oil flows through the Suez', 'Crude oil'),
                            products=after(b, 'Total oil flows through the Suez', 'Petroleum products'),
                            lng=pick(b, 'LNG flows through the Suez'))
    cp['bab_el_mandeb'] = dict(total=pick(b, 'Total oil flows through Bab'),
                               crude=after(b, 'Total oil flows through Bab', 'Crude oil'),
                               products=after(b, 'Total oil flows through Bab', 'Petroleum products'),
                               lng=pick(b, 'LNG flows through Bab'))
    b = t_dan[1]
    cp['danish_straits'] = dict(total=pick(b, 'Total oil flows through the Danish'),
                                crude=after(b, 'Total oil flows through the Danish', 'Crude oil'),
                                products=after(b, 'Total oil flows through the Danish', 'Petroleum products'),
                                lng=pick(b, 'LNG'))
    b = t_tur[1]
    cp['turkish_straits'] = dict(total=pick(b, 'Total oil flows through the Dardanelles'),
                                 crude=after(b, 'Total oil flows through the Dardanelles', 'Crude oil'),
                                 products=after(b, 'Total oil flows through the Dardanelles', 'Petroleum products'),
                                 lng=pick(b, 'LNG'),
                                 note='Dardanelles; Bosporus: total ' + str(pick(b, 'Total oil flows through the Bosporus')))
    b = t_cap[1]
    cp['cape_of_good_hope'] = dict(total=pick(b, 'Total oil flows'), crude=pick(b, 'Crude oil'), products=pick(b, 'Petroleum products'), lng=pick(b, 'LNG'))
    b = t_pan[1]
    pan_periods = t_pan[0]
    cp['panama'] = dict(total=pick(b, 'Panama Canal total'), crude=after(b, 'Panama Canal total', 'Crude oil'),
                        products=after(b, 'Panama Canal total', 'Refined products'), lng=None,
                        basis='fiscal_year', basis_label='FY2020-FY2025 (1/10-30/9); cột "1H25" = FY2025')
    # Kiểm: tổng bảng 1 khớp tổng bảng chi tiết
    t1b = t1[1]
    t1map = {'hormuz': 'Strait of Hormuz', 'malacca': 'Strait of Malacca', 'suez_sumed': 'Suez Canal', 'bab_el_mandeb': 'Bab el-Mandeb',
             'danish_straits': 'Danish Straits', 'turkish_straits': 'Turkish Straits', 'panama': 'Panama Canal', 'cape_of_good_hope': 'Cape of Good Hope'}
    checks = []
    for k, lab in t1map.items():
        row = pick(t1b, lab)
        tot = cp[k]['total']
        if row is None or tot is None:
            raise ValueError(f'EIA: thiếu hàng tổng {k}')
        for i in range(n):
            a, c = row[i], tot[i]
            if isinstance(a, float) and isinstance(c, float) and abs(a - c) > 0.15:
                raise ValueError(f'EIA: {k} bảng 1 {a} ≠ bảng chi tiết {c} ({periods[i]})')
        checks.append(k)
    world_mar = pick(t1b, 'World maritime')
    world_sup = pick(t1b, 'World total')
    return {'periods': periods, 'chokepoints': cp, 'world_maritime': world_mar, 'world_supply': world_sup, 'checked_rows': checks}


def read_xlsx(data):
    z = zipfile.ZipFile(io.BytesIO(data))
    ns = {'m': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
    ss = []
    if 'xl/sharedStrings.xml' in z.namelist():
        for si in ET.fromstring(z.read('xl/sharedStrings.xml')).findall('m:si', ns):
            ss.append(''.join(t.text or '' for t in si.iter('{%s}t' % ns['m'])))
    wbx = ET.fromstring(z.read('xl/workbook.xml'))
    rels = ET.fromstring(z.read('xl/_rels/workbook.xml.rels'))
    rid = {r.get('Id'): r.get('Target') for r in rels}
    sheets = {}
    for s in wbx.find('m:sheets', ns):
        tgt = rid[s.get('{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id')]
        tgt = tgt.lstrip('/')
        p = tgt if tgt.startswith('xl/') else 'xl/' + tgt
        rows = []
        for r in ET.fromstring(z.read(p)).iter('{%s}row' % ns['m']):
            vals = []
            for c in r.findall('m:c', ns):
                v = c.find('m:v', ns)
                if v is None:
                    vals.append(None)
                elif c.get('t') == 's':
                    vals.append(ss[int(v.text)])
                else:
                    try:
                        vals.append(float(v.text))
                    except ValueError:
                        vals.append(v.text)
            rows.append(vals)
        sheets[s.get('name')] = rows
    return sheets


def parse_f5(data):
    sh = read_xlsx(data)
    out = {}
    for name, rows in sh.items():
        kind = 'origin' if 'Origin' in name else 'destination' if 'Destination' in name else None
        if not kind:
            continue
        hdr = next(r for r in rows if r and r[0] == 'million barrels per day')
        periods = [str(int(x)) if isinstance(x, float) else str(x) for x in hdr[1:] if x is not None]
        d = {}
        for r in rows:
            if r and isinstance(r[0], str) and len(r) > 1 and isinstance(r[1], float) and r is not hdr:
                d[r[0]] = [round(x, 3) if isinstance(x, float) else None for x in r[1:1 + len(periods)]]
        out[kind] = {'periods': periods, 'values': d}
    if set(out) != {'origin', 'destination'}:
        raise ValueError('EIA F5: thiếu tab origin/destination')
    return out


def build_eia(old):
    try:
        page = curl(EIA_PAGE)
        upd = re.search(r'Last Updated:\s*(?:<[^>]+>|\s)*([A-Z][a-z]+ \d{1,2}, \d{4})', page)
        parsed = parse_eia(page)
        parsed['page_last_updated'] = upd.group(1) if upd else None
        try:
            parsed['hormuz_crude_od'] = parse_f5(curl(EIA_F5, binary=True))
        except Exception as e:  # noqa: BLE001
            warn(f'EIA F5 xlsx lỗi: {e}')
            parsed['hormuz_crude_od'] = old.get('data', {}).get('hormuz_crude_od')
        return {'fetched': dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds'), 'data': parsed, 'error': None}
    except Exception as e:  # noqa: BLE001
        warn(f'EIA lỗi, giữ dữ liệu cũ nếu có: {e}')
        if old.get('data'):
            return dict(old, stale=True, error=str(e))
        return {'fetched': None, 'data': None, 'error': str(e)}


# ---------------------------------------------------------------- tổng hợp data/geo-flows.js
PERIOD_LABEL = {'1H25': '1H 2025 (nửa đầu năm)'}
PERIOD_PUB = {'default': None}


def val(x):
    """Số hoặc {lt: x} từ nguồn ('<0.1') → giữ nguyên dạng chuỗi '<0.1' để không bịa số."""
    if isinstance(x, dict):
        return '<%s' % x['lt']
    return x


def assemble(wto, eia):
    unavailable = {}
    wto_block = None
    ser = (wto or {}).get('series') or {}
    if ser:
        wto_block = {'data_status': 'source_estimated', 'source_url': WTO_PAGE,
                     'note': 'Chỉ số khối lượng từ AIS (AXSMarine) do WTO công bố; không phải số liệu hải quan. Vài ngày cuối có thể được '
                             'điều chỉnh khi nguồn cập nhật; giá trị 0 liên tiếp ở cuối là quan sát của nguồn (Hormuz gần như đóng từ 28/02/2026 theo ghi chú trang), '
                             'không phải thiếu số.'}
        for k in ('crude', 'lng'):
            wto_block[k] = ser.get(k)
            if not ser.get(k):
                unavailable['wto_' + k] = f'WTO CSV lỗi: {(wto.get("errors") or {}).get(k)}'
    else:
        unavailable['wto'] = 'Không tải được CSV WTO/AXSMarine và không có dữ liệu cũ: ' + str((wto or {}).get('errors'))

    eia_block = lng_block = None
    pipelines = None
    od = None
    d = (eia or {}).get('data')
    if d:
        per = d['periods']
        periods = []
        lng_periods = []
        for i, p in enumerate(per):
            chokes, lngs = {}, {}
            for k, c in d['chokepoints'].items():
                row = {'crude': val(c['crude'][i]) if c['crude'] else None, 'products': val(c['products'][i]) if c['products'] else None,
                       'total': val(c['total'][i]) if c['total'] else None, 'unit': 'mb/d'}
                if k == 'panama':
                    row['basis'] = 'fiscal_year'
                    if p == '1H25':
                        row['basis_label'] = 'FY2025 (1/10/2024-30/9/2025), không phải 1H25'
                chokes[k] = row
                if c.get('lng'):
                    lngs[k] = val(c['lng'][i])
            half = p.startswith('1H')
            periods.append({'period': p, 'label': PERIOD_LABEL.get(p, p), 'frequency': 'half-year' if half else 'annual',
                            'publication_date': '2026-02', 'page_last_updated': d.get('page_last_updated'),
                            'source_url': EIA_PAGE, 'chokepoints': chokes,
                            'world_maritime_oil_trade': d['world_maritime'][i] if d.get('world_maritime') else None,
                            'world_total_oil_supply': d['world_supply'][i] if d.get('world_supply') else None})
            lng_periods.append({'period': p, 'label': PERIOD_LABEL.get(p, p), 'chokepoints': lngs})
        eia_block = {'data_status': 'source_estimated', 'source_url': EIA_PAGE, 'unit': 'mb/d (triệu thùng/ngày)',
                     'method': 'EIA phân tích dựa trên Vortexa tanker tracking (+ Panama Canal Authority; STEO 2/2026), quy đổi theo hệ số EIA; '
                               'tính theo ngày bốc hàng. Kỳ năm/bán niên, KHÔNG phải chuỗi ngày. Số liệu dừng ở 1H25, trước khi Hormuz đóng.',
                     'page_last_updated': d.get('page_last_updated'), 'periods': periods,
                     'note_world': 'world_maritime_oil_trade loại trừ dòng nội địa trừ phần đi qua các điểm nghẽn/Cape.'}
        lng_block = {'data_status': 'source_estimated', 'source_url': EIA_PAGE, 'unit': 'Bcf/d (tỷ feet khối/ngày)',
                     'method': 'EIA/Vortexa như trên. Hormuz 1H25 = 11.4 Bcf/d, hơn 20% thương mại LNG toàn cầu, chủ yếu Qatar (văn bản EIA).',
                     'periods': lng_periods,
                     'unavailable_chokepoints': {'malacca_note': None, 'panama': 'EIA không công bố LNG qua Panama trong báo cáo'}}
        lng_block.pop('unavailable_chokepoints')
        lng_block['unavailable'] = {'panama': 'EIA không công bố LNG qua kênh Panama trong báo cáo này'}
        # Hormuz marginals
        f5 = d.get('hormuz_crude_od')
        if f5:
            od = {'data_status': 'source_estimated', 'matrix': None,
                  'matrix_unavailable': 'EIA/WTO chỉ công bố phân bổ biên (theo nước xuất xứ và theo điểm đến), KHÔNG có ma trận O-D. '
                                        'Không ghép chéo để dựng Sankey (sẽ là số bịa).',
                  'source_url': EIA_PAGE, 'unit': 'mb/d', 'scope': 'crude oil & condensate qua Hormuz (Figure 5)',
                  'periods': f5['origin']['periods'],
                  'by_origin': f5['origin']['values'], 'by_destination': f5['destination']['values'],
                  'note': 'Hai bảng biên độc lập; Saudi Arabia ở "destination" là dòng nội Ả Rập (Ras Tanura → cảng Biển Đỏ). '
                          'Dùng được cho bar/stacked theo xuất xứ và theo điểm đến, không dùng làm Sankey O-D.'}
        else:
            unavailable['od'] = 'Không tải được xlsx Figure 5 của EIA'
        pipelines = [
            {'name': 'Saudi East-West (Petroline) + UAE Abu Dhabi (ADCOP/Habshan-Fujairah) — gộp', 'design_capacity': None,
             'available_capacity': 4.7, 'actual_throughput': None, 'unit': 'mb/d', 'role': 'bypass Hormuz',
             'data_status': 'source_estimated', 'source_url': EIA_PAGE, 'as_of': 'EIA, 3/2026',
             'note': 'EIA: hai đường ống "together could provide about 4.7 million b/d of capacity to bypass the strait"; không tách từng đường ống, '
                     'không công bố design capacity hay throughput thực tế.'},
            {'name': 'UAE Jebel Dhanna → Fujairah (kế hoạch)', 'design_capacity': 1.5, 'available_capacity': None, 'actual_throughput': None,
             'unit': 'mb/d', 'role': 'bypass Hormuz (dự kiến 2027)', 'data_status': 'source_estimated', 'source_url': EIA_PAGE,
             'as_of': 'EIA, 3/2026', 'note': 'Kế hoạch đến 2027, chưa vận hành.'},
            {'name': 'Iran Goreh-Jask', 'design_capacity': None, 'available_capacity': 0.3, 'actual_throughput': None, 'unit': 'mb/d',
             'role': 'bypass Hormuz', 'data_status': 'source_estimated', 'source_url': EIA_PAGE, 'as_of': 'EIA, 3/2026',
             'note': '"effective capacity remains around 0.3 million b/d"; chỉ vài chuyến nhỏ cuối 2024.'},
            {'name': 'SUMED (Ain Sukhna-Sidi Kerir, Ai Cập)', 'design_capacity': 2.5, 'available_capacity': None, 'actual_throughput': None,
             'unit': 'mb/d', 'role': 'bypass Suez (không phải Hormuz)', 'data_status': 'source_estimated', 'source_url': EIA_PAGE,
             'as_of': 'EIA, 3/2026', 'note': 'EIA gọi là "capacity of 2.5 million b/d"; throughput gộp vào Suez/SUMED ở khối eia.'},
        ]
        unavailable['pipelines_split'] = ('Design capacity vs available capacity vs actual throughput riêng cho Saudi East-West và ADCOP: EIA chỉ nêu '
                                          '4.7 mb/d gộp; số liệu từng đường ống nằm ngoài nguồn đã dùng, chưa có nguồn công khai kiểm được → để null.')
    else:
        unavailable['eia'] = 'Không tải được EIA và không có dữ liệu cũ: ' + str((eia or {}).get('error'))
        unavailable['lng_chokepoints'] = 'phụ thuộc EIA'
        unavailable['pipelines'] = 'phụ thuộc EIA'
        unavailable['od'] = 'phụ thuộc EIA'
    unavailable.setdefault('od_matrix', 'Không nguồn nào (WTO/EIA) công bố ma trận O-D Hormuz; chỉ có phân bổ biên theo xuất xứ và điểm đến (xem od).')
    unavailable['eia_post_2025'] = 'EIA chưa có số theo chokepoint cho 2H25-2026 (báo cáo cập nhật 3/2026 dừng ở 1H25). Giai đoạn sau 28/02/2026 chỉ có chỉ số WTO.'
    unavailable['wto_volume_units'] = 'WTO chỉ cung cấp chỉ số (2025=100), không có mb/d hay số chuyến; không quy đổi sang mb/d.'

    meta = {'generated': dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds'),
            'script': 'scripts/fetch_geo_flows.py',
            'sources': {'wto': WTO_PAGE, 'eia': EIA_PAGE},
            'wto_asof': {k: (ser.get(k) or {}).get('asof') for k in ('crude', 'lng')},
            'wto_stale': {k: bool((ser.get(k) or {}).get('stale')) for k in ('crude', 'lng')},
            'eia_stale': bool((eia or {}).get('stale')),
            'note': 'data_status: observed | source_estimated | derived | provisional. WTO và EIA đều là số ước tính của nguồn từ theo dõi tàu (AIS/Vortexa), '
                    'không phải thống kê hải quan; KHÔNG nội suy EIA kỳ năm/bán niên thành chuỗi ngày.'}
    return {'meta': meta, 'wto': wto_block, 'eia': eia_block, 'lng': lng_block, 'pipelines': pipelines, 'od': od, 'unavailable': unavailable}


def main():
    old_w = json.loads(RAW_WTO.read_text(encoding='utf-8')) if RAW_WTO.exists() else {}
    old_e = json.loads(RAW_EIA.read_text(encoding='utf-8')) if RAW_EIA.exists() else {}
    wto = build_wto(old_w)
    eia = build_eia(old_e)
    RAW_WTO.parent.mkdir(parents=True, exist_ok=True)
    if wto['series']:
        RAW_WTO.write_text(json.dumps(wto, ensure_ascii=False, indent=0) + '\n', encoding='utf-8')
    if eia.get('data'):
        RAW_EIA.write_text(json.dumps(eia, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    geo = assemble(wto, eia)
    # freshness
    today = dt.date.today()
    for k, v in (geo['wto'] or {}).items():
        if isinstance(v, dict) and v.get('asof'):
            age = (today - dt.date.fromisoformat(v['asof'])).days
            if age > 10:
                warn(f'WTO {k} đã {age} ngày chưa có dữ liệu mới (asof {v["asof"]})')
    if not geo['wto'] and not geo['eia']:
        warn('Không có dữ liệu nào, không ghi data/geo-flows.js')
        return 1
    OUT_JS.write_text('/* Tự sinh bởi scripts/fetch_geo_flows.py, đừng sửa tay. Nguồn: WTO/AXSMarine, EIA. */\nwindow.GEO_FLOWS = '
                      + json.dumps(geo, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
    w = geo['wto'] or {}
    for k in ('crude', 'lng'):
        s = w.get(k)
        if s:
            print(f'WTO {k}: {s["start"]}..{s["asof"]} n={s["n"]} last_nonzero={s["last_nonzero_date"]} 2025mean={s["check_2025_mean"]} pub={s["publication_date"]}')
    if geo['eia']:
        print('EIA periods:', [p['period'] for p in geo['eia']['periods']], 'page updated', geo['eia']['page_last_updated'])
    return 0


if __name__ == '__main__':
    sys.exit(main())
