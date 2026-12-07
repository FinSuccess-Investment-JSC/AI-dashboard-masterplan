#!/usr/bin/env python3
"""Cảng · dữ liệu tháng theo cảng vụ hàng hải (nạp 07/12/2026).

Nguồn người dùng cung cấp (chưa xác minh chỉ tiêu/đơn vị/nguồn gốc):
  data/port/authority-monthly-raw.csv   CSV wide đã chuẩn hóa, giữ nguyên số (ô rỗng = null, không phải 0)
  data/port/authority-catalog.json      danh mục 14 cảng vụ (khóa nội bộ, nhãn gốc)
Đầu ra:
  data/port-authority.json   long format 518 dòng theo schema mục 5 + quality + coverage (kho dữ liệu)
  data/port-authority.js     window.PORT_AUTHORITY, bản gọn cho trình duyệt (chuỗi theo tháng, cờ chất lượng)

Chạy staging trước: validate() chạy toàn bộ checklist nghiệm thu; lỗi thì thoát mã 1 và KHÔNG ghi đè bản trước (last-good).
Không nội suy, không đổi null thành 0, không gắn đơn vị/chỉ tiêu cho tới khi xác minh (sửa META khi có nguồn).
"""
import csv
import datetime as dt
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / 'data' / 'port' / 'authority-monthly-raw.csv'
CATALOG = ROOT / 'data' / 'port' / 'authority-catalog.json'
OUT_JSON = ROOT / 'data' / 'port-authority.json'
OUT_JS = ROOT / 'data' / 'port-authority.js'

META = {
    'dataset_id': 'vietnam_maritime_port_authority_monthly',
    'country': 'VN',
    'frequency': 'monthly',
    'period_start': '2023-12',
    'period_end': '2026-12',
    'reference_date': '2026-12-07',
    'entity_level': 'port_authority',
    'metric_id': 'port_authority_reported_value_unverified',
    'metric_name': None,
    'unit': None,
    'source_type': 'user_provided_table',
    'source_url': None,
    'publication_date': None,
    'verification_status': 'unverified',
    'entity_count': 14,
    'month_count': 37,
    'expected_observations': 518,
    'non_null_observations': 402,
    'missing_observations': 116,
    'latest_closed_calendar_month': '2026-11',
    'open_calendar_month': '2026-12',
}

# Cờ do người cung cấp nêu (mục 7); không xác định nguyên nhân.
DOCUMENTED_FLAGS = [
    {'id': 'HO_CHI_MINH', 'period': '2025-08', 'type': 'level_shift',
     'note': 'Tăng khoảng +133.2% MoM (19,599,534 → 45,716,466) và giữ mặt bằng mới từ đó; cần kiểm tra thay đổi phạm vi thống kê, đơn vị hoặc phương pháp. Không diễn giải là tăng trưởng hữu cơ.'},
    {'id': 'DONG_NAI', 'period': '2026-07', 'type': 'level_shift',
     'note': 'Giảm từ 6,850,656.12 (06/2026) xuống 3,945,038.30 (07/2026); cần kiểm tra tính nhất quán của chuỗi.'},
    {'id': 'NGHE_AN', 'period': '2026-07', 'type': 'series_start',
     'note': 'Chuỗi bắt đầu 07/2026; không suy diễn các tháng trước không có hoạt động. Kiểm tra riêng tháng đầu có số.'},
    {'id': 'THUA_THIEN_HUE', 'period': '2026-07', 'type': 'series_start',
     'note': 'Chuỗi bắt đầu 07/2026; không suy diễn các tháng trước không có hoạt động. Kiểm tra riêng tháng đầu có số.'},
    {'id': 'QUY_NHON', 'period': '2026-07', 'type': 'series_start',
     'note': 'Chuỗi bắt đầu 07/2026; không suy diễn các tháng trước không có hoạt động. Kiểm tra riêng tháng đầu có số.'},
    {'id': 'THAI_BINH', 'period': '2025-10', 'type': 'series_start',
     'note': 'Có số từ 10/2025 đến 11/2026; 12/2026 và các kỳ trước 10/2025 là null.'},
]

MOM_SCAN_THRESHOLD = 0.5  # quét tự động: |MoM| >= 50% giữa hai tháng đóng liên tiếp đều có số


def month_range(first, last):
    y, m = map(int, first.split('-'))
    out = []
    while (y, m) <= tuple(map(int, last.split('-'))):
        out.append(f'{y:04d}-{m:02d}')
        y, m = (y + 1, 1) if m == 12 else (y, m + 1)
    return out


def parse_number(text):
    """Giữ nguyên giá trị: int nếu không có dấu thập phân, ngược lại float. Ô rỗng → None."""
    text = text.strip()
    if text == '':
        return None
    if not re.fullmatch(r'\d+(\.\d+)?', text):
        raise ValueError(f'giá trị không hợp lệ: {text!r}')
    return float(text) if '.' in text else int(text)


def load_wide(path=RAW):
    with open(path, encoding='utf-8', newline='') as fh:
        rows = list(csv.reader(fh))
    header, body = rows[0], rows[1:]
    periods = header[1:]
    data = {}
    for r in body:
        if not r:
            continue
        if len(r) != len(header):
            raise ValueError(f'{r[0]}: {len(r) - 1} cột tháng, cần {len(periods)} (không được bỏ dấu phẩy cuối dòng)')
        if r[0] in data:
            raise ValueError(f'trùng port_authority_id: {r[0]}')
        data[r[0]] = [parse_number(x) for x in r[1:]]
    return periods, data


def to_long(periods, data, catalog, meta=META):
    by_id = {c['id']: c for c in catalog}
    records = []
    for pid, values in data.items():
        c = by_id[pid]
        for period, value in zip(periods, values):
            records.append({
                'port_authority_id': pid,
                'port_authority_name': c['name'],
                'source_entity_label': c['source_label'],
                'period': period,
                'period_start': period + '-01',
                'frequency': meta['frequency'],
                'metric_id': meta['metric_id'],
                'value': value,
                'unit': meta['unit'],
                'data_status': 'missing' if value is None else 'provided',
                'period_status': 'open_month' if period == meta['open_calendar_month'] else 'closed_calendar_month',
                'source_type': meta['source_type'],
                'source_url': meta['source_url'],
                'publication_date': meta['publication_date'],
                'verification_status': meta['verification_status'],
            })
    return records


def coverage(periods, data, catalog):
    out = []
    for c in catalog:
        vals = data[c['id']]
        have = [p for p, v in zip(periods, vals) if v is not None]
        gaps = []
        if have:  # null nằm giữa kỳ đầu và kỳ cuối có số
            lo, hi = periods.index(have[0]), periods.index(have[-1])
            gaps = [periods[i] for i in range(lo, hi + 1) if vals[i] is None]
        out.append({'id': c['id'], 'provided': len(have), 'total': len(periods), 'first': have[0] if have else None,
                    'last': have[-1] if have else None, 'internal_gaps': gaps})
    return out


def scan_mom(periods, data, open_month):
    """Quét điểm đứt gãy theo số học (MoM) trên các tháng đã đóng; chỉ báo cờ, không sửa số."""
    hits = []
    for pid, vals in data.items():
        for i in range(1, len(periods)):
            a, b = vals[i - 1], vals[i]
            if periods[i] == open_month or a is None or b is None or a == 0:
                continue
            mom = b / a - 1
            if abs(mom) >= MOM_SCAN_THRESHOLD:
                hits.append({'id': pid, 'period': periods[i], 'prev': a, 'value': b, 'mom': round(mom, 4)})
    hits.sort(key=lambda h: -abs(h['mom']))
    return hits


def validate(periods, data, catalog, meta=META):
    """Checklist nghiệm thu mục 8; trả về danh sách lỗi (rỗng = đạt)."""
    errs = []
    ids = [c['id'] for c in catalog]
    if len(set(ids)) != meta['entity_count'] or len(ids) != meta['entity_count']:
        errs.append(f'danh mục cần {meta["entity_count"]} mã duy nhất, có {len(ids)}')
    if set(data) != set(ids):
        errs.append(f'mã CSV khác danh mục: {sorted(set(data) ^ set(ids))}')
    if periods != month_range(meta['period_start'], meta['period_end']):
        errs.append('cột tháng không liên tục từ period_start đến period_end')
    if len(periods) != meta['month_count']:
        errs.append(f'cần {meta["month_count"]} tháng, có {len(periods)}')
    total = sum(len(v) for v in data.values())
    got = sum(1 for v in data.values() for x in v if x is not None)
    if total != meta['expected_observations']:
        errs.append(f'cần {meta["expected_observations"]} dòng, có {total}')
    if got != meta['non_null_observations']:
        errs.append(f'cần {meta["non_null_observations"]} giá trị có số, có {got}')
    if total - got != meta['missing_observations']:
        errs.append(f'cần {meta["missing_observations"]} null, có {total - got}')
    last = periods.index(meta['open_calendar_month']) if meta['open_calendar_month'] in periods else None
    if last is None:
        errs.append('thiếu tháng open_calendar_month')
    else:
        n_open = sum(1 for v in data.values() if v[last] is not None)
        if n_open != 13 or len(data) - n_open != 1:
            errs.append(f'tháng mở cần 13 số + 1 null, có {n_open} số')
    for pid, vals in data.items():
        for p, x in zip(periods, vals):
            if x is not None and x < 0:
                errs.append(f'{pid} {p}: số âm')
    for c in catalog:  # độ phủ khai báo ở mục 3 phải khớp CSV
        cov = next(x for x in coverage(periods, data, [c]))
        if f'{cov["provided"]}/{cov["total"]}' != c['declared_coverage'] or cov['first'] != c['declared_first'] or cov['last'] != c['declared_last']:
            errs.append(f'{c["id"]}: độ phủ CSV {cov["provided"]}/{cov["total"]} {cov["first"]}..{cov["last"]} khác khai báo '
                        f'{c["declared_coverage"]} {c["declared_first"]}..{c["declared_last"]}')
    spot = {('HAI_PHONG', '2023-12'): 11580558, ('HAI_PHONG', '2026-11'): 15927501, ('HAI_PHONG', '2026-12'): 3706172,
            ('THANH_HOA', '2026-11'): 4315006.15, ('THAI_BINH', '2025-10'): 3363.73, ('THAI_BINH', '2026-12'): None,
            ('HO_CHI_MINH', '2025-07'): 19599534, ('HO_CHI_MINH', '2025-08'): 45716466}
    for (pid, p), want in spot.items():
        have = data.get(pid, [None] * len(periods))[periods.index(p)] if p in periods else 'thiếu kỳ'
        if have != want:
            errs.append(f'điểm đối chiếu {pid} {p}: cần {want}, có {have}')
    return errs


def build(write=True):
    catalog = json.loads(CATALOG.read_text(encoding='utf-8'))
    periods, data = load_wide()
    errs = validate(periods, data, catalog)
    if errs:
        return None, errs
    records = to_long(periods, data, catalog)
    keys = [(r['port_authority_id'], r['period'], r['metric_id']) for r in records]
    if len(set(keys)) != len(keys):
        return None, ['trùng khóa (port_authority_id, period, metric_id)']
    cov = coverage(periods, data, catalog)
    quality = {
        'documented_flags': DOCUMENTED_FLAGS,
        'mom_scan': {'threshold': MOM_SCAN_THRESHOLD, 'scope': 'tháng đã đóng, hai kỳ liền nhau cùng có số, mẫu số khác 0; chỉ báo cờ, không điều chỉnh số',
                     'hits': scan_mom(periods, data, META['open_calendar_month'])},
        'internal_gaps': [c for c in cov if c['internal_gaps']],
    }
    built_at = dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    store = {'schema': 1, 'built_at': built_at, 'meta': META, 'catalog': catalog, 'coverage': cov, 'quality': quality, 'records': records}
    bundle = {'schema': 1, 'built_at': built_at, 'meta': META, 'periods': periods,
              'authorities': [{**{k: c[k] for k in ('id', 'name', 'source_label')}, 'values': data[c['id']]} for c in catalog],
              'coverage': cov, 'quality': quality}
    if write:
        OUT_JSON.write_text(json.dumps(store, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
        text = json.dumps(bundle, ensure_ascii=False, separators=(',', ':'))
        OUT_JS.write_text('window.PORT_AUTHORITY = ' + text.replace('<', '\\u003c') + ';\n', encoding='utf-8')
    return (store, bundle), []


def main():
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
    result, errs = build()
    if errs:
        print('KHÔNG NẠP - lỗi staging:', *errs, sep='\n  - ')
        return 1
    store, _ = result
    r = store['records']
    print('built', OUT_JSON.relative_to(ROOT), OUT_JS.relative_to(ROOT), '|', len(r), 'dòng |',
          sum(1 for x in r if x['value'] is not None), 'có số |', sum(1 for x in r if x['value'] is None), 'null')
    return 0


if __name__ == '__main__':
    sys.exit(main())
