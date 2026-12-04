#!/usr/bin/env python3
"""Xuất khẩu phân bón của Trung Quốc và nhập khẩu phân bón của Ấn Độ theo tháng (HS 31, trị giá USD) từ UN Comtrade (API preview công khai,
không cần khóa; chỉ có trị giá, không có khối lượng). Ghi data/raw/public/fertilizer-comtrade.json. Tháng chưa có thì bỏ trống, không nội suy.

  python scripts/fetch_fertilizer_comtrade.py [--since 2019]
"""
import argparse, datetime as dt, json, sys, time, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'data/raw/public/fertilizer-comtrade.json'
SERIES = {'cn_exp': (156, 'X', 'Trung Quốc · xuất khẩu phân bón (HS 31)'), 'in_imp': (699, 'M', 'Ấn Độ · nhập khẩu phân bón (HS 31)')}


def call(rep, flow, per):
    u = f'https://comtradeapi.un.org/public/v1/preview/C/M/HS?reporterCode={rep}&period={per}&partnerCode=0&cmdCode=31&flowCode={flow}&maxRecords=20'
    for k in range(6):
        try:
            d = json.loads(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=90).read())
            return d.get('data', [])
        except Exception as e:  # noqa: BLE001
            if k == 5:
                print('lỗi', per, e, file=sys.stderr); return None
            time.sleep(40 if '429' in str(e) else 10)


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--since', type=int, default=2019); a = ap.parse_args()
    today = dt.date.today(); res = {'captured': today.isoformat(), 'url': 'https://comtradeplus.un.org/', 'unit': 'USD', 'series': {}}
    old = json.loads(OUT.read_text(encoding='utf-8')) if OUT.exists() else {}
    for key, (rep, flow, name) in SERIES.items():
        s = dict(old.get('series', {}).get(key, {}).get('data', {})); miss = 0
        for y in range(a.since, today.year + 1):
            if miss >= 12 and s:
                break
            for m in range(1, 13):
                if dt.date(y, m, 1) >= today.replace(day=1):
                    continue
                k = f'{y}-{m:02d}'
                if k in s:
                    continue
                if miss >= 12 and s:  # nguồn chưa có các tháng mới hơn
                    break
                time.sleep(2); d = call(rep, flow, f'{y}{m:02d}')
                if d:
                    s[k] = round(d[0]['primaryValue'] / 1e6, 2); miss = 0
                else:
                    miss += 1
            res['series'][key] = {'name': name, 'unit': 'triệu USD', 'data': dict(sorted(s.items()))}
            OUT.write_text(json.dumps(res, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8', newline='\n')
        print(key, len(s), min(s) if s else None, max(s) if s else None)


if __name__ == '__main__':
    sys.exit(main())
