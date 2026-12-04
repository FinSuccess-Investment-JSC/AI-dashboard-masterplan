"""Lịch sử giá sản phẩm Singapore và Dubai từ KNOC Opinet (2015 → nay) cho tab Lọc dầu.

Dùng lại hàm query() của scripts/opinet_cracks.py (cùng nguồn, cùng form) nhưng lấy đủ cột:
RON 95, RON 92, kerosene (Jet), gasoil 0,001%S, gasoil 0,05%S, dầu FO, naphtha; Dubai, Brent, WTI.
Ghi data/oil/refinery/refinery_crack_spreads.json (cột song song, USD/thùng), rồi chạy build_oil_refinery.py để gói lại.
Chạy: python -X utf8 scripts/build_oil_crack_history.py [YYYY-MM-DD đầu]
"""
import datetime as dt, json, re, sys
from pathlib import Path
import requests
from bs4 import BeautifulSoup
sys.path.insert(0, str(Path(__file__).parent))
import opinet_cracks as o

OUT = Path(__file__).resolve().parents[1] / 'data' / 'oil' / 'refinery' / 'refinery_crack_spreads.json'
COLS = {'product': {1: 'ron95', 2: 'ron92', 3: 'kerosene', 4: 'gasoil_001', 5: 'gasoil_005', 6: 'fuel_oil', 7: 'naphtha'},
        'crude': {1: 'dubai', 2: 'brent', 3: 'wti'}}
KIND = {'v': None}


def parse_all(html, kind):
    soup = BeautifulSoup(html, 'html.parser')
    form = soup.find('form', id=o.FORMS[kind]); body = form.find('tbody', id='tbody2') if form else None
    if body is None or '$/Bbl' not in soup.get_text(' ', strip=True):
        raise ValueError('Opinet USD/barrel table missing')
    out = {}
    for tr in body.find_all('tr'):
        cells = [td.get_text(' ', strip=True) for td in tr.find_all('td')]
        m = cells and o.DATE_RE.fullmatch(cells[0])
        if not m:
            continue
        row = {}
        for i, name in COLS[kind].items():
            try:
                v = float(cells[i].replace(',', ''))
            except (IndexError, ValueError):
                continue
            if 0 < v < 1000:
                row[name] = v
        if row:
            out[f'20{m[1]}-{m[2]}-{m[3]}'] = row
    return out


def main():
    start = dt.date.fromisoformat(sys.argv[1]) if len(sys.argv) > 1 else dt.date(2015, 1, 1)
    today = dt.date.today(); rows = {}
    with requests.Session() as s:
        s.headers.update({'User-Agent': 'FinSuccessDashboard/2.0 (public data research)'})
        cur = start
        while cur <= today:
            end = min(cur + dt.timedelta(days=89), today)
            for kind in ('product', 'crude'):
                o.parse_table = lambda html, k=kind: parse_all(html, k)
                data, _ = o.query(s, kind, cur, end)
                for d, v in data.items():
                    rows.setdefault(d, {}).update(v)
            cur = end + dt.timedelta(days=1)
    dates = sorted(d for d, v in rows.items() if 'dubai' in v)
    names = ['dubai', 'brent', 'wti', 'ron95', 'ron92', 'kerosene', 'gasoil_001', 'gasoil_005', 'fuel_oil', 'naphtha']
    doc = {'dataset': 'refinery_crack_spreads', 'last_updated': dates[-1], 'frequency': 'daily (ngày giao dịch)', 'unit': 'USD/thùng',
           'metric_definition': 'Giá sản phẩm lọc dầu Singapore và dầu thô (Dubai, Brent, WTI) theo bảng USD/thùng của KNOC Opinet',
           'calculation_method': 'Crack = giá sản phẩm Singapore − Dubai cùng ngày (tính ở trình duyệt); không ghép với crack Mỹ (Brent)',
           'geographic_coverage': 'Singapore', 'source': 'KNOC Opinet', 'source_url': 'https://www.opinet.co.kr/glopopdSelect.do',
           'data_status': 'thực hiện (số công bố hằng ngày)', 'dates': dates, **{n: [rows[d].get(n) for d in dates] for n in names}}
    OUT.write_text(json.dumps(doc, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print(len(dates), dates[0], dates[-1], {n: sum(v is not None for v in doc[n]) for n in names})


if __name__ == '__main__':
    main()
