#!/usr/bin/env python3
"""Hibiscus Petroleum CBU -> PM3-CAA quarterly gas dataset (incremental, idempotent).

Nguon: danh sach CBU tren https://ir2.chartnexus.com/hibiscuspetroleum/corporate-business-updates.php (iframe cua trang IR).
Moi CBU co bang "PM3 CAA PSC: Production Operations" cho quy hien tai + 3 quy truoc (hoac 2 thang 02-03/2022).
Giu moi phien ban (revision_id = tai lieu cong bo); is_current=true cho phien ban cua tai lieu cong bo moi nhat.
Khong noi suy; "-" trong nguon = khong co gia tri (bo qua, khong thanh 0).

    python scripts/gas_supply/hibiscus_pm3.py [--no-fetch]
"""
import json, re, subprocess, sys, datetime as dt
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parents[2]
RAW = ROOT / 'data/raw/gas-supply/hibiscus'
OUT = ROOT / 'data/gas-supply'
BASE = 'https://ir2.chartnexus.com/hibiscuspetroleum/'
LIST_URL = BASE + 'corporate-business-updates.php'
MONTHS = {m: i + 1 for i, m in enumerate('January February March April May June July August September October November December'.split())}
MON_RX = '(' + '|'.join(MONTHS) + '|Sep|Dec|Jun|Mar)'
ABBR = {k[:3]: v for k, v in MONTHS.items()}
MONTHS.update({'Sep': 9, 'Dec': 12, 'Jun': 6, 'Mar': 3})
# metric_id: (regex nhan, don vi goc, dataset, measurement_basis)
METRICS = {
    'pm3_avg_uptime_pct': (r'Average uptime', '%', 'gas_field_operational_uptime', 'Operational uptime of PM3 CAA asset (Hibiscus-reported)'),
    'pm3_gross_gas_export_rate': (r'Average gross gas export rate', 'boe/day', 'pm3_caa_quarterly', 'Gross asset-level gas export rate (100% PSC), not Hibiscus entitlement'),
    'pm3_net_gas_export_rate': (r'Average net gas export rate', 'boe/day', 'pm3_caa_quarterly', 'Net to Hibiscus economic interest (35% PI, after PSC entitlement)'),
    'pm3_total_gas_sold_net': (r'Total gas sold', 'MMscf', 'pm3_caa_quarterly', 'Gas sold attributable to Hibiscus interest (net); gross gas sales not published'),
    'pm3_realised_gas_price': (r'Average realised gas price', 'USD/Mscf', 'pm3_caa_quarterly', 'Average realised gas price (Hibiscus-reported)'),
}


def sh(*a):
    return subprocess.run(a, capture_output=True)


def fetch_list():
    r = sh('curl', '-sfL', '-m', '60', LIST_URL)
    if r.returncode:
        return []
    return sorted(set(re.findall(r'href="(docs/(?:business|press)/[^"]*CBU[^"]*\.pdf)"', r.stdout.decode('utf8', 'ignore'), flags=re.I)))


def download(paths):
    RAW.mkdir(parents=True, exist_ok=True)
    for p in paths:
        f = RAW / Path(p).name.replace(' ', '_')
        if f.exists() and f.stat().st_size > 1000:
            continue
        r = sh('curl', '-sfL', '-m', '120', '-o', str(f), BASE + quote(p, safe='/'))
        print('download', f.name, 'FAIL' if r.returncode else 'ok')


def pub_date(pdf, text):
    head = '\n'.join(text.splitlines()[:25])
    m = re.search(r'Kuala Lumpur,?\s+(\d{1,2})\s+' + MON_RX + r'\s+(20\d\d)', head)
    if m:
        return dt.date(int(m.group(3)), MONTHS[m.group(2)], int(m.group(1))), 'document header (Kuala Lumpur dateline)'
    return None, None


def nums(s):
    return [None if t == '-' else float(t.replace(',', '')) for t in re.findall(r'(?<![\w.])-(?![\w.\d])|\d[\d,]*\.?\d*', s)]


def parse(pdf):
    text = sh('pdftotext', '-raw', str(pdf), '-').stdout.decode('utf8', 'ignore')
    i = text.find('PM3 CAA PSC: Production Operations')
    if i < 0:
        return None
    sec = text[i:]
    j = sec.find('Average production OPEX')
    sec = sec[: j + 120] if j > 0 else sec[:3000]
    k = sec.find('Unit')
    hdr = re.sub(r'\s+', ' ', sec[k:sec.find('Average uptime')])
    periods = []
    for m in re.finditer(MON_RX + ' to ' + MON_RX + r' (20\d\d)', hdr):
        y = int(m.group(3)); a, b = MONTHS[m.group(1)], MONTHS[m.group(2)]
        ys = y if a <= b else y - 1
        end = dt.date(y + (b == 12), b % 12 + 1, 1) - dt.timedelta(days=1)
        periods.append((dt.date(ys, a, 1), end))
    rows = {}
    for mid, (rx, unit, _, _) in METRICS.items():
        m = re.search(r'^' + rx + r'[^\n]*', sec, flags=re.M)
        if not m:
            continue
        rest = re.sub(r'^' + rx, '', m.group(0)).replace(unit, '', 1)
        rows[mid] = nums(rest)
    pd_, src = pub_date(pdf, text)
    return periods, rows, pd_, src


def fiscal(start):
    return start.year + (1 if start.month >= 7 else 0), ((start.month - 7) % 12) // 3 + 1


def main():
    if '--no-fetch' not in sys.argv:
        download(fetch_list())
    now = dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds')
    obs, ndocs = [], 0
    for pdf in sorted(RAW.glob('*.pdf')):
        r = parse(pdf)
        if not r:
            continue
        periods, rows, pd_, src = r
        ndocs += 1
        for mid, vals in rows.items():
            if len(vals) != len(periods):
                print('SKIP size mismatch', pdf.name, mid, len(vals), len(periods))
                continue
            rx, unit, ds, basis = METRICS[mid]
            for (ps, pe), v in zip(periods, vals):
                if v is None:
                    continue
                full_q = ps.month in (1, 4, 7, 10) and (pe.month - ps.month) == 2
                fy, q = fiscal(ps)
                obs.append({
                    'series_id': f'hibiscus.{mid}', 'asset_id': 'pm3_caa', 'metric_id': mid, 'dataset': ds,
                    'observation_date': pe.isoformat(), 'period_start': ps.isoformat(), 'period_end': pe.isoformat(),
                    'original_fiscal_period': f'Q{q} FY{fy}' if full_q else f'{ps:%b}-{pe:%b %Y} (partial, FY{fy})',
                    'calendar_period': f'{ps.year}-Q{(ps.month - 1) // 3 + 1}' if full_q else None,
                    'frequency': 'quarterly' if full_q else 'partial_period',
                    'value': v, 'original_value': v, 'unit': unit, 'original_unit': unit,
                    'measurement_basis': basis, 'scope': 'PM3 CAA PSC (Hibiscus-reported)',
                    'data_status': 'Reported actual', 'source_id': 'hibiscus_cbu',
                    'source_url': LIST_URL, 'source_document': pdf.name, 'source_page': None,
                    'publication_date': pd_.isoformat() if pd_ else None, 'publication_date_basis': src,
                    'retrieved_at': now, 'revision_id': pdf.stem,
                })
    best = {}
    for o in obs:
        key = (o['metric_id'], o['period_start'], o['period_end'])
        if key not in best or (o['publication_date'] or '') >= (best[key]['publication_date'] or ''):
            best[key] = o
    for o in obs:
        o['is_current'] = best[(o['metric_id'], o['period_start'], o['period_end'])] is o
    OUT.mkdir(parents=True, exist_ok=True)
    for ds in ('pm3_caa_quarterly', 'gas_field_operational_uptime'):
        sel = sorted([o for o in obs if o['dataset'] == ds], key=lambda o: (o['metric_id'], o['period_start'], o['publication_date'] or ''))
        (OUT / f'{ds}.json').write_text(json.dumps({
            'dataset': ds, 'generated_at': now, 'source_script': 'scripts/gas_supply/hibiscus_pm3.py',
            'notes': ['Fiscal year Hibiscus ket thuc 30/06: Q1 FY = Jul-Sep. calendar_period = quy duong lich tuong ung.',
                      'Giu moi revision; chart dung is_current=true. Ky 02-03/2022 (2 thang) la partial_period, khong phai quy.',
                      'gross gas export rate = cap tai san (100%); net = phan loi ich kinh te Hibiscus. Khong cong/so truc tiep.',
                      'CBU khong co so lieu phan bo khi Viet Nam/Malaysia -> khong co dataset E6.'],
            'observations': sel}, ensure_ascii=False, indent=1), encoding='utf8')
        print(ds, len(sel), 'obs')
    print('docs', ndocs, 'total', len(obs), 'current', sum(o['is_current'] for o in obs))


if __name__ == '__main__':
    main()
