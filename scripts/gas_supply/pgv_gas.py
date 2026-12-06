#!/usr/bin/env python3
"""PGV (EVNGENCO3) bản tin nhà đầu tư -> dataset khí (regional_gas_availability, regional_gas_deliveries).

Nguồn: https://www.genco3.com/quan-he-nha-dau-tu/ban-tin-nha-dau-tu.html (PDF công khai, không cần đăng nhập).
Không dựng lại pipeline PGV nào khác: repo chưa có pipeline bản tin PGV cho khí (chỉ có FMP nhập tay), nên script này là
adapter riêng cho khí và chỉ ĐỌC các file PGV khác.

Phạm vi chỉ tiêu (giữ nguyên theo bản tin, KHÔNG phải tổng cung khí toàn vùng):
  * pgv_se_gas_availability_for_power  Khả năng cấp khí (nội địa) khu vực Đông Nam Bộ cho sản xuất điện
  * pgv_phu_my_domestic_gas_consumption  Tiêu thụ khí nội địa của các NMĐ Phú Mỹ (EVNGENCO3)
  * pgv_phu_my_lng_gas_consumption       Tiêu thụ khí LNG tái hóa của các NMĐ Phú Mỹ (EVNGENCO3)
  * pgv_se_power_plants_gas_consumption  Tiêu thụ khí các NMĐ khu vực ĐNB (khi bản tin nêu)
Đơn vị gốc có thể là triệu m3/ngày (bình quân ngày) hoặc triệu m3 (tổng tháng): giữ nguyên ở original_unit; tổng tháng được
chia thêm cho số ngày thực tế thành series .perday (Derived from reported data). Khoảng giá trị (a ÷ b) lưu value=None +
value_low/value_high. Không nội suy tháng thiếu.

    python scripts/gas_supply/pgv_gas.py            # tải PDF mới, parse, ghi dataset
    python scripts/gas_supply/pgv_gas.py --no-fetch # chỉ parse file đã có
"""
import argparse, calendar, datetime as dt, html, json, os, re, sys, urllib.parse, urllib.request
from pathlib import Path

try:
    import fitz  # PyMuPDF
except ImportError:
    sys.exit('Cần PyMuPDF: pip install pymupdf')

ROOT = Path(__file__).resolve().parents[2]
RAW = ROOT / 'data/raw/gas-supply/pgv'
PDF = RAW / 'pdf'
OUT = ROOT / 'data/gas-supply'
INDEX_URL = 'https://www.genco3.com/quan-he-nha-dau-tu/ban-tin-nha-dau-tu.html'
BASE = 'https://www.genco3.com'
SRC_ID = 'pgv_investor_bulletin'
NOW = dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')

METRICS = {
    'avail': ('pgv_se_gas_availability_for_power', 'region_dong_nam_bo', 'regional_gas_availability',
              'Khả năng cấp khí nội địa khu vực Đông Nam Bộ cho sản xuất điện (theo PGV)',
              'Khí nội địa cấp cho sản xuất điện khu vực ĐNB; không phải tổng khí cấp cho mọi hộ tiêu thụ ĐNB'),
    'pm_dom': ('pgv_phu_my_domestic_gas_consumption', 'pgv_phu_my_plants', 'regional_gas_deliveries',
               'Tiêu thụ khí nội địa các NMĐ Phú Mỹ (EVNGENCO3)', 'Chỉ các NMĐ Phú Mỹ của EVNGENCO3 (PGV)'),
    'pm_lng': ('pgv_phu_my_lng_gas_consumption', 'pgv_phu_my_plants', 'regional_gas_deliveries',
               'Tiêu thụ khí LNG tái hóa các NMĐ Phú Mỹ (EVNGENCO3)', 'Chỉ NMĐ Phú Mỹ của EVNGENCO3; LNG tái hóa, không phải khí nội địa'),
    'se_plants': ('pgv_se_power_plants_gas_consumption', 'region_dong_nam_bo', 'regional_gas_deliveries',
                  'Tiêu thụ khí các NMĐ khu vực ĐNB (theo PGV)', 'Các nhà máy điện ĐNB do PGV tổng hợp; không gồm hộ tiêu thụ phi điện'),
}


def num(s):
    s = s.strip().lstrip('~').strip()
    if re.fullmatch(r'\d{1,3}(\.\d{3})+', s):
        return float(s.replace('.', ''))
    return float(s.replace(',', '.'))


def norm(s):
    return re.sub(r'\s+', ' ', s or '').strip()


def pub_date(name):
    m = re.search(r'data_files_(\d{4})(\d{2})(\d{2})_', name) or re.search(r'(20\d\d)_(\d{2})_(\d{2})_', name)
    return f'{m.group(1)}-{m.group(2)}-{m.group(3)}' if m else None


def fetch(no_fetch):
    PDF.mkdir(parents=True, exist_ok=True)
    if no_fetch:
        return
    req = urllib.request.Request(INDEX_URL, headers={'User-Agent': 'Mozilla/5.0'})
    page = urllib.request.urlopen(req, timeout=60).read().decode('utf8', 'ignore')
    (RAW / 'bulletin_index.html').write_text(page, encoding='utf8')
    urls = sorted(set(re.findall(r'["\'](/(?:Data/Sites/1/media/ban-tin-nha-dau-tu|data/files)/[^"\']+\.pdf)["\']', page, re.I)))
    new = 0
    for u in urls:
        p = PDF / u.strip('/').replace('/', '_')
        if p.exists() and p.stat().st_size > 1000:
            continue
        try:
            d = urllib.request.urlopen(urllib.request.Request(BASE + urllib.parse.quote(u), headers={'User-Agent': 'Mozilla/5.0'}), timeout=90).read()
            p.write_bytes(d); new += 1
        except Exception as e:
            print('WARN tải lỗi', u, e)
    print(f'index: {len(urls)} PDF, tải mới {new}')


def bulletin_period(text, name):
    for pat in (r'Bản tin Nhà đầu tư\s*(?:tháng\s*)?T?(\d{1,2})\s*[-/ ]\s*(20\d\d)', r'Tháng\s*(\d{1,2})\s*-\s*(20\d\d)'):
        for m in re.finditer(pat, text):
            if 1 <= int(m.group(1)) <= 12:
                return int(m.group(2)), int(m.group(1))
    m = re.search(r'[-_]t(\d{1,2})-(20\d\d)', name) or re.search(r'/?(\d{2})-(20\d\d)-ib-vn', name)
    if m:
        return int(m.group(2)), int(m.group(1))
    return None


def obs(key, period, value, original_value, unit, original_unit, basis, status, doc, page, pubd, sfx='', freq='monthly',
        extra=None, ym=None, annual=False):
    mid, asset, ds, name, scope = METRICS[key]
    if annual:
        y = period
        ps, pe, od = f'{y}-01-01', f'{y}-12-31', f'{y}-12-31'
        freq = 'annual'
    else:
        y, m = period
        ps = f'{y}-{m:02d}-01'
        pe = f'{y}-{m:02d}-{calendar.monthrange(y, m)[1]:02d}'
        od = pe
    o = {
        'series_id': f'{mid}{sfx}.{freq}', 'asset_id': asset, 'metric_id': mid + sfx, 'observation_date': od,
        'period_start': ps, 'period_end': pe, 'original_fiscal_period': None, 'frequency': freq,
        'value': value, 'original_value': original_value, 'unit': unit, 'original_unit': original_unit,
        'measurement_basis': basis, 'scope': scope, 'data_status': status, 'source_id': SRC_ID,
        'source_url': INDEX_URL, 'source_document': doc, 'source_page': page,
        'publication_date': pubd, 'publication_date_note': 'ngày trong đường dẫn file PGV (ngày đăng), không phải ngày công bố chính thức',
        'retrieved_at': NOW, 'revision_id': 'r1', 'dataset': ds, 'metric_name': name,
    }
    if extra:
        o.update(extra)
    return o


def add_value(out, key, period, raw, unit_raw, doc, page, pubd, approx=False):
    """raw: '8,8' | '~7,7 - 9,4' | '210'. unit_raw: chuỗi đơn vị trong bản tin."""
    raw = norm(raw)
    u = unit_raw.lower().replace(' ', '')
    per_day = 'ngày' in u
    unit = 'triệu m3/ngày' if per_day else ('tỷ m3' if 'tỷ' in u else 'triệu m3')
    basis = 'trung bình ngày trong tháng (PGV)' if per_day else 'tổng tháng (PGV)'
    if 'sm3' in u or 'sm³' in u:
        unit = unit.replace('m3', 'Sm3')
    rng = re.fullmatch(r'~?\s*([\d.,]+)\s*[-÷–]\s*([\d.,]+)', raw)
    ex = {}
    if raw.startswith('~'):
        ex['approximate'] = True
    if rng:
        lo, hi = num(rng.group(1)), num(rng.group(2))
        ex.update({'value_low': lo, 'value_high': hi, 'range_note': 'PGV công bố khoảng; không lấy trung điểm'})
        val = None
    else:
        val = num(raw)
    out.append(obs(key, period, val, raw, unit, unit_raw, basis, 'Reported actual', doc, page, pubd, extra=ex))
    if val is not None and not rng and 'tỷ' not in u:
        y, m = period
        days = calendar.monthrange(y, m)[1]
        pdu = unit.replace('/ngày', '') + '/ngày'
        if per_day:
            out.append(obs(key, period, val, raw, pdu, unit_raw, 'trung bình ngày trong tháng (PGV, số gốc)', 'Reported actual',
                           doc, page, pubd, sfx='_perday', extra=ex))
        else:
            out.append(obs(key, period, round(val / days, 4), raw, pdu, unit_raw, f'tổng tháng / {days} ngày thực tế',
                           'Derived from reported data', doc, page, pubd, sfx='_perday', extra=ex))


ROW_KEYS = [('khả năng cấp khí', 'avail'), ('tiêu thụ khí lng', 'pm_lng'), ('tiêu thụ khí nội khu vực', 'se_plants'),
            ('tiêu thụ khí nội địa', 'pm_dom'), ('tiêu thụ khí các nmnđ phú mỹ', 'pm_dom'), ('lượng khí tiêu thụ các nmnđ phú mỹ', 'pm_dom')]


def row_key(label):
    l = norm(label).lower().replace('khảnăng', 'khả năng').replace('thụkhí', 'thụ khí').replace('nộikhu', 'nội khu')
    for k, v in ROW_KEYS:
        if k in l:
            return v
    return None


def parse_tables(doc, name, pubd, period, out):
    n = 0
    for pi, page in enumerate(doc):
        if 'khí' not in page.get_text():
            continue
        try:
            tabs = page.find_tables().tables
        except Exception:
            continue
        for t in tabs:
            rows = t.extract()
            if not rows or not rows[0] or norm(rows[0][0]).lower() != 'nhiên liệu khí':
                continue
            hdr = norm(rows[0][-1])
            annual = re.fullmatch(r'(?:Năm\s*)?(20\d\d)', hdr)
            for r in rows[1:]:
                k = row_key(r[0])
                if not k or not r[-1]:
                    continue
                unit = norm(r[1])
                try:
                    if annual:
                        a = obs(k, int(annual.group(1)), num(r[-1]), norm(r[-1]), 'tỷ m3' if 'tỷ' in unit.lower() else 'triệu m3',
                                unit, 'tổng năm (PGV)', 'Reported actual', name, pi + 1, pubd, annual=True)
                        out.append(a)
                    else:
                        add_value(out, k, period, r[-1], unit, name, pi + 1, pubd)
                    n += 1
                except ValueError:
                    pass
    return n


def parse_text_2026(text_pages, name, pubd, period, out):
    """Định dạng 2026: nhãn + (đơn vị) + giá trị trong khối 'Tình hình cấp khí'. Đơn vị mặc định triệu m3/ngày cho 2 dòng đầu."""
    n = 0
    for pi, t in enumerate(text_pages):
        s = norm(t)
        m = re.search(r'Khả năng cấp khí nội địa khu vực ĐNB\s*(?:\(([^)]*)\))?\s*(~?\s*[\d.,]+(?:\s*[-–]\s*[\d.,]+)?)', s)
        if not m:
            continue
        unit = m.group(1) or 'triệu m3/ngày'
        add_value(out, 'avail', period, m.group(2), unit if 'ngày' in unit else 'triệu m3/ngày', name, pi + 1, pubd); n += 1
        m2 = re.search(r'Tiêu thụ khí nội địa\s*-\s*(?:CTNĐ|NMNĐ) Phú Mỹ\s*(?:\(([^)]*)\))?\s*(~?\s*[\d.,]+)', s)
        if m2:
            add_value(out, 'pm_dom', period, m2.group(2), 'triệu m3/ngày', name, pi + 1, pubd); n += 1
        m3 = re.search(r'Tiêu thụ khí LNG[^()]{0,12}-\s*(?:CTNĐ|NMNĐ) Phú Mỹ\s*(?:\(([^)]*)\))?\s*(~?\s*\d[\d.,]*)', s)
        if m3:
            u = (m3.group(1) or 'triệu m3').strip()
            add_value(out, 'pm_lng', period, m3.group(2), 'triệu m3' if 'ngày' not in u else u, name, pi + 1, pubd,); n += 1
        return n
    return n


def parse_narrative(text_pages, name, pubd, period, out):
    """Định dạng 2020-2023 (bullet/câu văn, đơn vị tr.m3/ngày). Chỉ lấy số ĐÃ THỰC HIỆN trong tháng, bỏ 'dự kiến'."""
    n = 0
    num_r = r'(~?\s*\d+(?:,\d+)?(?:\s*[÷–-]\s*\d+(?:,\d+)?)?)'
    unit_r = r'\s?(?:triệu|tr\.)\s?m3/ngày'
    pats = [
        ('avail', r'Khả\s?năng\s?(?:cấp|cung cấp)\s?khí(?:\s?khu vực)?\s?Đông Nam Bộ(?:\s?từ phía thượng nguồn)?[^.]{0,70}?(?:đạt|đạt bình quân)\s?(?:khoảng)?:?\s?' + num_r + unit_r),
        ('avail', r'Khả\s?năng\s?cấp\s?khí\s?đạt\s?~?\s?' + num_r + unit_r),
        ('pm_dom', r'Sản lượng tiêu thụ\s?khí trung bình:\s?' + num_r + unit_r),
        ('pm_dom', r'Sản lượng khí tiêu thụ\s?của các NMĐ Phú Mỹ\s?trung bình đạt(?: khoảng)?\s?' + num_r + unit_r),
        ('pm_dom', r'NMĐ Phú Mỹ\s?trung bình đạt(?: khoảng)?\s?' + num_r + unit_r),
        ('pm_dom', r'các NMĐ Phú Mỹ\s?đạt\s?' + num_r + unit_r),
        ('pm_dom', r'Khí cấp cho các nhà máy Phú Mỹ\s?trong tháng \d+ [^.]{0,30}?(?:khoảng|bình quân)\s?' + num_r + unit_r),
        ('se_plants', r'Sản lượng khí tiêu thụ\s?các nhà máy điện tại Đông Nam Bộ\s?đạt\s?' + num_r + unit_r),
        ('se_plants', r'Lượng khí tiêu thụ\s?của các NMĐ ĐNB trung bình khoảng\s?' + num_r + unit_r),
        ('se_plants', r'Khí cấp cho SXĐ khu vực ĐNB trong tháng \d+ năm 20\d\d [^.]{0,20}?trung bình\s?' + num_r + unit_r),
    ]
    seen = set()
    for key, p in pats:
        if key in seen:
            continue
        for pi, t in enumerate(text_pages):
            s = norm(t)
            m = re.search(p, s, re.I)
            if not m or 'ự kiến' in s[max(0, m.start() - 40):m.start() + 12]:
                continue
            raw = m.group(1).replace(' ', '')
            try:
                add_value(out, key, period, raw, 'triệu m3/ngày', name, pi + 1, pubd)
            except ValueError:
                continue
            seen.add(key); n += 1
            break
    return n


# Số liệu năm rút từ Báo cáo thường niên 2025 EVNGENCO3 (mục 2.1 Nhiên liệu khí, tr.63) và bản tin T12/2024: kiểm tra bằng mắt.
ANNUAL = [
    ('avail', 2025, 2.6, '~2,6 tỷ m3 (6,0 – 8,5 triệu m3/ngày)', 'tỷ m3', 'tổng năm (PGV)', 'Báo cáo thường niên 2025 EVNGENCO3', 63,
     'data_files_20260504_639134907794556043_0.pdf', '2026-05-04'),
    ('se_plants', 2025, 2.32, '~2,32 tỷ m3 (TB ~6,35 triệu m3/ngày)', 'tỷ m3', 'tổng năm (PGV)', 'Báo cáo thường niên 2025 EVNGENCO3', 63,
     'data_files_20260504_639134907794556043_0.pdf', '2026-05-04'),
    ('pm_dom', 2025, 1.43, '~1,43 tỷ m3 (TB ~3,9 triệu m3/ngày)', 'tỷ m3', 'tổng năm (PGV)', 'Báo cáo thường niên 2025 EVNGENCO3', 63,
     'data_files_20260504_639134907794556043_0.pdf', '2026-05-04'),
]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--no-fetch', action='store_true')
    a = ap.parse_args()
    fetch(a.no_fetch)
    out, parsed, skipped = [], [], []
    for f in sorted(PDF.glob('*.pdf')):
        try:
            doc = fitz.open(f)
        except Exception as e:
            skipped.append((f.name, f'mở lỗi {e}')); continue
        if doc.page_count > 15:
            skipped.append((f.name, 'tài liệu dài (BCTN/BCTC), xử lý riêng')); continue
        pages = [p.get_text() for p in doc]
        text = '\n'.join(pages)
        if len(text) < 1500:
            skipped.append((f.name, 'PDF ảnh/không có text')); continue
        period = bulletin_period(text, f.name)
        pubd = pub_date(f.name)
        if not period:
            skipped.append((f.name, 'không xác định kỳ bản tin')); continue
        n0 = len(out)
        n = parse_tables(doc, f.name, pubd, period, out)
        if n == 0:
            n = parse_text_2026(pages, f.name, pubd, period, out)
        if n == 0:
            n = parse_narrative(pages, f.name, pubd, period, out)
        parsed.append((f.name, period, n)) if n else skipped.append((f.name, f'kỳ {period}: không có số khí'))
    # dedupe: cùng series+kỳ -> lấy bản đăng muộn nhất (revision)
    for k, y, v, ov, unit, basis, doc, pg, fname, pd_ in ANNUAL:
        out.append(obs(k, y, v, ov, unit, unit, basis, 'Reported actual', doc, pg, pd_, annual=True,
                       extra={'source_url': 'https://petrovietnam.vn/ (n/a)' if False else INDEX_URL, 'source_file': fname,
                              'approximate': True}))
    best = {}
    for o in out:
        key = (o['series_id'], o['period_start'], o['period_end'])
        if key not in best or (o['publication_date'] or '') >= (best[key]['publication_date'] or ''):
            best[key] = o
    out = sorted(best.values(), key=lambda o: (o['dataset'], o['metric_id'], o['period_start']))

    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / 'registry').mkdir(exist_ok=True)
    by_ds = {}
    for o in out:
        by_ds.setdefault(o['dataset'], []).append(o)
    for ds, rows in by_ds.items():
        p = OUT / f'{ds}.json'
        cur = json.loads(p.read_text(encoding='utf8')) if p.exists() else {'dataset': ds, 'observations': [], 'notes': []}
        keep = [o for o in cur.get('observations', []) if o.get('source_id') != SRC_ID]
        cur.update({'dataset': ds, 'generated_at': NOW, 'observations': keep + rows})
        cur.setdefault('notes', [])
        note = ('PGV: chỉ tiêu theo phạm vi bản tin nhà đầu tư EVNGENCO3 (khí cho sản xuất điện khu vực ĐNB / các NMĐ Phú Mỹ); '
                'không cộng với số liệu PV GAS/Petrovietnam; không nội suy tháng thiếu.')
        if note not in cur['notes']:
            cur['notes'].append(note)
        p.write_text(json.dumps(cur, ensure_ascii=False, indent=1), encoding='utf8')
    # registry
    av = [o for o in out if o['metric_id'] == 'pgv_se_gas_availability_for_power' and o['frequency'] == 'monthly']
    lags = sorted((dt.date.fromisoformat(o['publication_date']) - dt.date.fromisoformat(o['period_end'])).days
                  for o in av if o['publication_date'])
    reg = {
        'source_id': SRC_ID, 'source_name': 'EVNGENCO3 (PGV) – Bản tin nhà đầu tư', 'source_url': INDEX_URL,
        'datasets': sorted(by_ds), 'expected_frequency': 'monthly', 'historical_start_date': min(o['period_start'] for o in out) if out else None,
        'latest_observation_date': max(o['period_end'] for o in out) if out else None, 'last_successful_retrieval': NOW,
        'typical_publication_lag_days': {'median': lags[len(lags) // 2] if lags else None, 'min': lags[0] if lags else None,
                                          'max': lags[-1] if lags else None, 'note': 'tính từ ngày trong đường dẫn file tới cuối kỳ'},
        'coverage': {'observations': len(out), 'availability_months': len(av), 'months': sorted(o['period_start'][:7] for o in av)},
        'access_method': 'HTTP công khai (PDF); bán tự động: parse bằng PyMuPDF find_tables + regex theo 3 định dạng bản tin',
        'license_status': 'công bố công khai trên trang IR của PGV; chỉ dùng số liệu, không sao chép nội dung',
        'skipped_files': [{'file': n, 'reason': r} for n, r in skipped],
    }
    (OUT / 'registry/pgv.json').write_text(json.dumps(reg, ensure_ascii=False, indent=1), encoding='utf8')
    print(f'PGV: {len(parsed)} bản tin có số khí, {len(out)} observations, bỏ qua {len(skipped)}')


if __name__ == '__main__':
    main()
