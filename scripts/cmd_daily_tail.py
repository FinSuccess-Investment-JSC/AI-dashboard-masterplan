"""Nối phần đuôi giá dầu giao ngay từ bảng giá trang Vĩ mô FinSuccess vào data/daily-data.js (Dầu khí, Cao su dùng).

Chạy sau scripts/fetch_cmd_prices.py, trước build_rubber.py:  python scripts/cmd_daily_tail.py
Brent/WTI giao ngay ở daily-data.js lấy thẳng từ EIA (cập nhật theo tuần); bảng Vĩ mô lấy cùng chuỗi EIA qua FRED nên mới hơn
vài ngày. Đối chiếu 03/12/2026: ~980 phiên trùng, lệch 0%. Chỉ thêm các phiên SAU phiên cuối của EIA, không sửa số cũ;
latest_observation theo phiên cuối đã nối (trang ghi "Kỳ cuối"), mốc EIA giữ ở eia_latest để update_daily.py so khi tải lại
(lần tải EIA sau ghi đè phần đuôi bằng số gốc, bước này chạy lại sau đó trong cùng lượt CI).
Không nối Brent tương lai (bản Vĩ mô lệch tới ~7% quanh ngày chuyển hợp đồng) và các chuỗi khác định nghĩa.
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CMD = os.path.join(ROOT, 'data', 'raw', 'public', 'cmd-prices.json')
PAIRS = {'brent': 'brent_spot', 'wti': 'wti_spot'}
PREFIX = 'window.SECTOR_DAILY = '


def tail(bundle, items):
    done = {}
    for key, ck in PAIRS.items():
        s, it = bundle.get('sources', {}).get(key), items.get(ck)
        if not s or not s.get('records') or not it:
            continue
        base = [r for r in s['records'] if not r.get('via')]  # bỏ phần đuôi lần trước, nối lại từ đầu
        last = base[-1]['date']
        add = [{'date': d, 'value': v, 'via': 'cmd'} for d, v in zip(it['d'], it['v']) if d > last and v is not None]
        s['records'] = base + add
        s['eia_latest'] = last  # update_daily.py so kỳ EIA mới với mốc này, không với phần đuôi
        s['latest_observation'] = (add[-1] if add else base[-1])['date']
        if add:
            s['cmd_tail'] = {'from': add[0]['date'], 'to': add[-1]['date'], 'source': 'EIA qua FRED · bảng giá hàng hóa Vĩ mô FinSuccess'}
        else:
            s.pop('cmd_tail', None)
        done[key] = len(add)
    return done


def main():
    if not os.path.exists(CMD):
        print('cmd_daily_tail: chưa có cmd-prices.json, bỏ qua')
        return 0
    items = json.load(open(CMD, encoding='utf-8')).get('items', {})
    path = os.path.join(ROOT, 'data', 'daily-data.js')
    text = open(path, encoding='utf-8').read()
    if not text.startswith(PREFIX):
        print('cmd_daily_tail: daily-data.js lạ, bỏ qua')
        return 0
    bundle = json.loads(text[len(PREFIX):].strip().removesuffix(';'))
    done = tail(bundle, items)
    out = json.dumps(bundle, ensure_ascii=False, separators=(',', ':'))
    open(path, 'w', encoding='utf-8', newline='\n').write(PREFIX + out.replace('<', '\\u003c') + ';\n')
    cache = os.path.join(ROOT, 'data', 'daily.json')  # bộ đệm cục bộ của update_daily.py (không commit)
    if os.path.exists(cache):
        open(cache, 'w', encoding='utf-8', newline='\n').write(out + '\n')
    print('cmd_daily_tail:', done)
    return 0


if __name__ == '__main__':
    sys.exit(main())
