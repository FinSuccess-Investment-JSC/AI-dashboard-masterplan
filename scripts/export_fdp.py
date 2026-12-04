#!/usr/bin/env python3
"""Xuất dữ liệu dashboard ngành thành bảng chuẩn cho FDP (FinSuccess Data Platform, Postgres của IT).

Đọc file đã có trong data/ (không gọi mạng):
  data/<ngành>-financials.json        → dim_sector_company, fact_sector_fs (BCTC từng DN theo quý + LCTT năm)
  data/*-public-data.json (+ shipping-daily) → dim_sector_series, fact_sector_series (chuỗi vĩ mô/hàng hóa/ngành)
  data/company-valuation.json          → fact_company_valuation (giá, P/E, P/B, vốn hóa theo phiên)
Mặc định KHÔNG xuất chuỗi lấy từ Wi (wi_filled, via Wi) và file *-wi-*.json; --include-wi để xuất kèm cờ.
Ghi CSV + catalog.json + schema.sql (schema fdp_sector) vào fdp-export/sector/.

  python3 scripts/export_fdp.py [--out DIR] [--include-wi]
"""
import argparse, csv, glob, hashlib, json, re
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'data'

SECTOR_LABELS = {
    'agri': 'Nông nghiệp', 'auto': 'Ô tô', 'aviation': 'Hàng không', 'beer': 'Bia – đồ uống', 'construction': 'Xây dựng – VLXD',
    'dairy': 'Sữa', 'insurance': 'Bảo hiểm', 'kcn': 'BĐS khu công nghiệp', 'livestock': 'Chăn nuôi', 'oil': 'Dầu khí',
    'pharma': 'Dược', 'plastic': 'Nhựa', 'port': 'Cảng biển', 'power': 'Điện', 're': 'Bất động sản', 'realestate': 'Bất động sản',
    'retail': 'Bán lẻ', 'seafood': 'Thủy sản', 'ship': 'Vận tải biển', 'shipping': 'Vận tải biển', 'shipping-daily': 'Vận tải biển',
    'steel': 'Thép', 'sugar': 'Đường', 'telecom': 'Viễn thông – công nghệ', 'textile': 'Dệt may',
}
SECTOR_CODE = {'realestate': 're', 'shipping': 'ship', 'shipping-daily': 'ship'}  # gom tên file khác nhau về một mã ngành

TABLES = {
    'dim_sector_company': {
        'desc': 'Doanh nghiệp trong từng ngành theo dashboard ngành (nhóm, ghi chú phạm vi).',
        'key': ['sector', 'ticker'],
        'cols': {'sector': 'Mã ngành', 'sector_name': 'Tên ngành', 'ticker': 'Mã', 'group_id': 'Mã nhóm trong ngành',
                 'group_name': 'Tên nhóm', 'mixed': 'DN đa ngành (true/false)', 'note': 'Ghi chú phạm vi'},
    },
    'fact_sector_fs': {
        'desc': 'BCTC từng doanh nghiệp trong dashboard ngành: KQKD/bảng cân đối riêng từng quý, LCTT theo năm. Đơn vị tỷ VND.',
        'key': ['sector', 'ticker', 'period', 'item'],
        'cols': {'sector': 'Mã ngành', 'ticker': 'Mã', 'period_type': 'Q = quý, Y = năm', 'period': 'Kỳ (2026Q3, 2025)',
                 'year': 'Năm', 'quarter': 'Quý (trống nếu năm)', 'item': 'Mã chỉ tiêu', 'item_name': 'Tên chỉ tiêu',
                 'kind': 'flow = phát sinh kỳ, stock = số dư cuối kỳ', 'value': 'Giá trị', 'unit': 'Đơn vị', 'source': 'Nguồn'},
    },
    'dim_sector_series': {
        'desc': 'Danh mục chuỗi vĩ mô, hàng hóa, số liệu ngành của dashboard ngành.',
        'key': ['series_id'],
        'cols': {'series_id': 'Khóa chuỗi (ngành.khối.mã)', 'sector': 'Mã ngành', 'sector_name': 'Tên ngành', 'block': 'Khối',
                 'series_key': 'Mã chuỗi trong khối', 'name': 'Tên chuỗi', 'unit': 'Đơn vị', 'frequency': 'Tần suất (daily/weekly/monthly/quarterly/yearly)',
                 'source': 'Nguồn', 'source_url': 'URL nguồn công khai', 'via_wi': 'Lấy qua Wi (true/false)',
                 'first_date': 'Ngày đầu', 'last_date': 'Ngày cuối', 'n_obs': 'Số quan sát'},
    },
    'fact_sector_series': {
        'desc': 'Giá trị theo ngày của các chuỗi trong dim_sector_series.',
        'key': ['series_id', 'date'],
        'cols': {'series_id': 'Khóa chuỗi', 'date': 'Ngày quan sát (YYYY-MM-DD)', 'value': 'Giá trị (đơn vị theo dim_sector_series)'},
    },
    'fact_company_valuation': {
        'desc': 'Giá đóng cửa, P/E, P/B, vốn hóa theo phiên của các DN trong dashboard ngành.',
        'key': ['ticker', 'date'],
        'cols': {'ticker': 'Mã', 'date': 'Ngày phiên', 'close': 'Giá đóng cửa (nghìn đồng)', 'pe': 'P/E (lần)',
                 'pb': 'P/B (lần)', 'market_cap': 'Vốn hóa (tỷ VND)', 'source': 'Nguồn'},
    },
}
NUM = {'value', 'close', 'pe', 'pb', 'market_cap', 'n_obs'}
INT = {'year', 'quarter'}
DATE = {'date', 'first_date', 'last_date'}
WI_RE = re.compile(r'\bwi(data|feed|mcp)?\b', re.I)


def load(p):
    return json.load(open(p, encoding='utf-8'))


def num(v):
    return v if isinstance(v, (int, float)) and not isinstance(v, bool) else None


def sector_of(path, suffix):
    pre = Path(path).name[:-len(suffix)]
    return SECTOR_CODE.get(pre, pre)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default=str(ROOT / 'fdp-export' / 'sector'))
    ap.add_argument('--include-wi', action='store_true')
    a = ap.parse_args()
    rows = {k: [] for k in TABLES}
    skipped_wi = 0

    # 1. Tài chính ngành
    for f in sorted(glob.glob(str(DATA / '*-financials.json'))):
        d = load(f)
        if not all(k in d for k in ('periods', 'companies', 'items', 'data')):
            continue
        sec = sector_of(f, '-financials.json')
        groups = {g['id']: g.get('label') for g in d.get('groups') or []}
        for c in d['companies']:
            rows['dim_sector_company'].append({'sector': sec, 'sector_name': SECTOR_LABELS.get(sec, sec), 'ticker': c['ticker'],
                                               'group_id': c.get('group'), 'group_name': groups.get(c.get('group')),
                                               'mixed': bool(c.get('mixed')), 'note': c.get('note')})
        items = {i['id']: i for i in d['items']}
        unit = 'tỷ VND' if d.get('unit') in ('tỷ đồng', 'tỷ VND') else d.get('unit')
        src = d.get('source') or 'BCTC hợp nhất (VNDirect finfo)'
        for t, series in d['data'].items():
            for iid, vals in (series or {}).items():
                meta = items.get(iid, {})
                for p, v in zip(d['periods'], vals or []):
                    if num(v) is None:
                        continue
                    m = re.fullmatch(r'(\d{4})Q([1-4])', p)
                    rows['fact_sector_fs'].append({'sector': sec, 'ticker': t, 'period_type': 'Q', 'period': p,
                                                   'year': int(m[1]) if m else None, 'quarter': int(m[2]) if m else None,
                                                   'item': iid, 'item_name': meta.get('name', iid), 'kind': meta.get('kind'),
                                                   'value': v, 'unit': unit, 'source': src})
        for t, series in (d.get('cf_annual') or {}).items():
            for iid, vals in (series or {}).items():
                for y, v in zip(d.get('years') or [], vals or []):
                    if num(v) is None:
                        continue
                    rows['fact_sector_fs'].append({'sector': sec, 'ticker': t, 'period_type': 'Y', 'period': str(y),
                                                   'year': int(y), 'quarter': None, 'item': iid,
                                                   'item_name': items.get(iid, {}).get('name', iid), 'kind': 'flow',
                                                   'value': v, 'unit': unit, 'source': src})

    # 2. Chuỗi vĩ mô / hàng hóa / ngành
    files = sorted(set(glob.glob(str(DATA / '*-public-data.json'))) | {str(DATA / 'shipping-daily-public-data.json')})
    for f in files:
        if not Path(f).exists():
            continue
        d = load(f)
        sec = sector_of(f, '-public-data.json')
        wi_filled = set(d.get('wi_filled') or [])
        for bname, block in (d.get('blocks') or {}).items():
            if not isinstance(block, dict):
                continue
            block_via = ' '.join(str(block.get(k) or '') for k in ('via', 'source', 'provider'))
            for skey, s in (block.get('series') or {}).items():
                if not isinstance(s, dict) or not isinstance(s.get('records'), list):
                    continue
                via_wi = f'{bname}.{skey}' in wi_filled or bool(WI_RE.search(block_via + ' ' + str(s.get('source') or '')))
                if via_wi and not a.include_wi:
                    skipped_wi += 1
                    continue
                sid = f'{sec}.{bname}.{skey}'
                recs = [(r.get('date'), num(r.get('value'))) for r in s['records'] if isinstance(r, dict) and r.get('date')]
                recs = [(dt, v) for dt, v in recs if v is not None]
                if not recs:
                    continue
                seen = {}
                for dt, v in recs:
                    seen[dt[:10]] = v
                for dt, v in sorted(seen.items()):
                    rows['fact_sector_series'].append({'series_id': sid, 'date': dt, 'value': v})
                url = s.get('url') or block.get('url')
                rows['dim_sector_series'].append({
                    'series_id': sid, 'sector': sec, 'sector_name': SECTOR_LABELS.get(sec, sec), 'block': bname, 'series_key': skey,
                    'name': s.get('name'), 'unit': s.get('unit'), 'frequency': s.get('time_type'),
                    'source': s.get('source') or block.get('source'), 'source_url': url if isinstance(url, str) and url.startswith('http') else None,
                    'via_wi': via_wi, 'first_date': min(seen), 'last_date': max(seen), 'n_obs': len(seen)})

    # 3. Định giá theo phiên
    cv = DATA / 'company-valuation.json'
    if cv.exists():
        d = load(cv)
        src = d.get('provider') or 'VNDirect'
        for t, hist in (d.get('history') or {}).items():
            for r in hist or []:
                if len(r) >= 5 and r[0]:
                    rows['fact_company_valuation'].append({'ticker': t, 'date': r[0], 'close': num(r[1]), 'pe': num(r[2]),
                                                           'pb': num(r[3]), 'market_cap': num(r[4]), 'source': src})

    # Một mã có thể nằm trong nhiều ngành: giữ một dòng mỗi (ngành, mã); BCTC cùng mã lặp ở nhiều ngành là bình thường.
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    now = datetime.now(timezone.utc).astimezone().isoformat(timespec='seconds')
    catalog = {'platform': 'FDP — FinSuccess Data Platform', 'domain': 'sector', 'generated_at': now,
               'wi_series_excluded': 0 if a.include_wi else skipped_wi, 'tables': {}}
    ddl = ['-- FDP — bảng ngành (sinh bởi scripts/export_fdp.py)', 'CREATE SCHEMA IF NOT EXISTS fdp_sector;', '']
    for name, spec in TABLES.items():
        cols = list(spec['cols'])
        dedup = {}
        for r in rows[name]:
            dedup[tuple(r.get(k) for k in spec['key'])] = r
        rows[name] = list(dedup.values())
        with open(out / f'{name}.csv', 'w', newline='', encoding='utf-8') as fh:
            w = csv.DictWriter(fh, fieldnames=cols)
            w.writeheader()
            w.writerows(rows[name])
        catalog['tables'][name] = {'file': f'{name}.csv', 'description': spec['desc'], 'primary_key': spec['key'],
                                   'rows': len(rows[name]), 'columns': spec['cols']}
        defs = [f"  {c} {'numeric' if c in NUM else 'integer' if c in INT else 'date' if c in DATE else 'boolean' if c in ('mixed', 'via_wi') else 'text'}"
                for c in cols]
        defs += ['  loaded_at timestamptz NOT NULL DEFAULT now()', f"  PRIMARY KEY ({', '.join(spec['key'])})"]
        ddl += [f'-- {spec["desc"]}', f'CREATE TABLE IF NOT EXISTS fdp_sector.{name} (\n' + ',\n'.join(defs) + '\n);']
        ddl += [f"COMMENT ON COLUMN fdp_sector.{name}.{c} IS '{desc.replace(chr(39), chr(39) * 2)}';" for c, desc in spec['cols'].items()]
        ddl.append('')
        print(f'{name:24s} {len(rows[name]):>9,} dòng')
    (out / 'schema.sql').write_text('\n'.join(ddl), encoding='utf-8')
    json.dump(catalog, open(out / 'catalog.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
    if not a.include_wi:
        print(f'Bỏ {skipped_wi} chuỗi lấy qua Wi (dùng --include-wi để xuất kèm cờ via_wi).')
    print(f'→ {out}')


if __name__ == '__main__':
    main()
