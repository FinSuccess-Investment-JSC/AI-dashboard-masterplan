"""Tải bảng phân ngành ICB và danh sách mã niêm yết từ Widata (API VND, công khai).

Ghi data/raw/sector-intel/icb/{industry_level2,3,4,stocks}.json kèm ngày tải.
Dùng làm nguồn mã bổ sung cho rổ ngành Sector Intelligence (xem data/sector-intel/baskets-icb.json).
"""
import json, sys, datetime as dt
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from build_sector_weekly import http_json  # noqa: E402

OUT = ROOT / 'data' / 'raw' / 'sector-intel' / 'icb'
FINFO = 'https://api-finfo.vndirect.com.vn/v4/'


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    today = dt.date.today().isoformat()
    for lv in (2, 3, 4):
        d = http_json(f'{FINFO}industry_classification?q=industryLevel:{lv}&size=500')
        rows = [{k: r.get(k) for k in ('industryCode', 'industryLevel', 'higherLevelCode', 'vietnameseName', 'englishName', 'codeList')} for r in d.get('data', [])]
        (OUT / f'industry_level{lv}.json').write_text(json.dumps({'retrieved': today, 'source': 'Widata (industry_classification)', 'data': rows}, ensure_ascii=False, indent=0), encoding='utf-8')
        print('level', lv, len(rows))
    rows, page = [], 1
    while True:
        d = http_json(f'{FINFO}stocks?q=type:STOCK~status:LISTED&size=1000&page={page}&fields=code,floor,companyName,shortName,listedDate')
        rows += d.get('data', [])
        if page >= d.get('totalPages', 1):
            break
        page += 1
    (OUT / 'stocks.json').write_text(json.dumps({'retrieved': today, 'source': 'Widata (stocks, status LISTED)', 'data': rows}, ensure_ascii=False, indent=0), encoding='utf-8')
    print('stocks', len(rows))


if __name__ == '__main__':
    main()
