#!/usr/bin/env python3
"""Chụp bảng giá vaccine tiêm lẻ công khai của VNVC (Dược › Bức tranh ngành › Nhà thuốc & dịch vụ y tế › 4.3), 03/12/2026.

Nguồn: https://vnvc.vn/bang-gia-vac-xin/ — trang công khai, không đăng nhập; robots.txt (kiểm 03/12/2026) chỉ chặn /wp-admin/.
Mỗi lần chạy: 1 yêu cầu duy nhất, ghi 1 snapshot theo ngày vào data/raw/public/pharma-care/vnvc-prices/YYYY-MM-DD.json.
Lịch sử giá bắt đầu từ snapshot đầu tiên (không dựng lịch sử trước đó). Lỗi nguồn: giữ các snapshot cũ, không ghi snapshot rỗng.
    python scripts/fetch_vaccine_prices.py
"""
import datetime as dt, html, json, re, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'data/raw/public/pharma-care/vnvc-prices'
URL = 'https://vnvc.vn/bang-gia-vac-xin/'
UA = 'Mozilla/5.0 (compatible; FinSuccessResearchBot/1.0)'


def text(s):
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', s))).strip()


def money(s):
    d = re.sub(r'\D', '', s)
    return int(d) if d else None


def parse(h):
    eff = re.search(r'từ ngày (\d{2})/(\d{2})/(\d{4})', h)
    rows = []
    for tr in re.findall(r'<tr[^>]*>(.*?)</tr>', h, re.S):
        tds = re.findall(r'<td[^>]*>(.*?)</td>', tr, re.S)
        if len(tds) != 7 or not text(tds[0]).isdigit():
            continue
        link = re.search(r'href="([^"]+)"', tds[2])
        rows.append({'stt': int(text(tds[0])), 'disease': text(tds[1]), 'vaccine': text(tds[2]), 'country': text(tds[3]), 'listed_price': money(text(tds[4])),
                     'preorder_price': money(text(tds[5])), 'status': text(tds[6]), 'product_url': link.group(1) if link else None})
    return {'effective_from': f'{eff.group(3)}-{eff.group(2)}-{eff.group(1)}' if eff else None, 'rows': rows}


def main():
    try:
        h = subprocess.run(['curl', '-sfL', '-m', '45', '-A', UA, URL], check=True, capture_output=True).stdout.decode('utf-8')
    except Exception as e:
        print('VNVC lỗi, giữ snapshot cũ:', str(e)[:120], file=sys.stderr)
        return 0
    d = parse(h)
    if len(d['rows']) < 20:
        print('Bảng giá không đọc được (số dòng', len(d['rows']), '), không ghi snapshot', file=sys.stderr)
        return 0
    today = dt.date.today().isoformat()
    snap = {'chain': 'VNVC', 'source_url': URL, 'snapshot_date': today, 'fetched_at': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
            'unit': 'VNĐ/liều', 'effective_from': d['effective_from'], 'n': len(d['rows']), 'rows': d['rows']}
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / f'{today}.json').write_text(json.dumps(snap, ensure_ascii=False, indent=0, separators=(',', ':')) + '\n', encoding='utf-8', newline='')
    print('VNVC bảng giá', today, len(d['rows']), 'dòng, áp dụng từ', d['effective_from'])
    return 0


if __name__ == '__main__':
    sys.exit(main())
