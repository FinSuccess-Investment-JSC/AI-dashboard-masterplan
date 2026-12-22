#!/usr/bin/env python3
"""Mỹ, Nhật Bản và Hàn Quốc nhập khẩu may mặc (HS 61 + 62) theo nước xuất xứ, theo tháng (Dệt may › Bức tranh xuất khẩu, 22/12/2026).

Nguồn: UN Comtrade, API preview công khai (không cần khóa; mỗi lần gọi chỉ một kỳ, tối đa 500 dòng; nghỉ >= 6 giây giữa các lần).
Người nhập: Hoa Kỳ (842), Nhật Bản (392), Hàn Quốc (410); đối tác: thế giới (0) và Việt Nam, Trung Quốc, Bangladesh, Ấn Độ,
Indonesia, Campuchia, Mexico (thị phần các nước xuất khẩu tại từng thị trường; EU lấy từ Eurostat); nhóm HS 61 (dệt kim)
và HS 62 (không dệt kim); chiều nhập (flow M); trị giá USD (CIF theo quy ước Comtrade) và khối lượng tịnh kg.

Lưu số gốc của Comtrade (không quy đổi, không nội suy). Kỳ chưa có trên Comtrade thì không có khóa: Hàn Quốc nộp số tháng
chậm (12/2026 mới có đến 12/2025), Nhật Bản chậm khoảng 2 tháng. Danh sách kỳ đã công bố lấy từ getDA nên không gọi kỳ chưa có.

    python3 scripts/fetch_comtrade_apparel.py [--since 2018-01] [--max-calls 40]   # ghi data/raw/public/comtrade-apparel.json

Chạy lại an toàn: kỳ đã có trong file thì bỏ qua, trừ 3 kỳ mới nhất của mỗi nước (nước báo cáo có thể sửa số).
Đổi danh sách đối tác thì mọi kỳ được tải lại (file ghi danh sách đối tác đã dùng).
--max-calls giới hạn số lần gọi mỗi lượt (CI); lấp lịch sử lần đầu chạy tay với --max-calls 0 (không giới hạn).
"""
import argparse
import datetime as dt
import json
import ssl
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'data/raw/public/comtrade-apparel.json'
BASE = 'https://comtradeapi.un.org/public/v1'
PAGE = 'https://comtradeplus.un.org/'
UA = {'User-Agent': 'FinSuccess-sector-dashboard/1.0 (public data research script)'}
SLEEP = 6  # preview trả 429 khi gọi dày hơn
REPORTERS = {'842': ('us', 'Hoa Kỳ'), '392': ('jp', 'Nhật Bản'), '410': ('kr', 'Hàn Quốc')}
PARTNERS = {'0': ('ext', 'Thế giới (tổng nhập khẩu)'), '704': ('vn', 'Việt Nam'), '156': ('cn', 'Trung Quốc'), '50': ('bd', 'Bangladesh'),
            '699': ('in', 'Ấn Độ'), '360': ('id', 'Indonesia'), '116': ('kh', 'Campuchia'), '484': ('mx', 'Mexico')}
PRODUCTS = {'61': 'HS 61 · quần áo dệt kim', '62': 'HS 62 · quần áo không dệt kim'}
RECHECK = 3  # kỳ mới nhất của mỗi nước luôn tải lại


def ctx():
    try:  # máy Mac thiếu chứng chỉ gốc trong Python; CI (Linux) không cần
        import certifi
        return ssl.create_default_context(cafile=certifi.where())
    except Exception:  # noqa: BLE001
        return ssl.create_default_context()


CTX = ctx()


def get(url, tries=6):
    wait = 10
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=90, context=CTX) as r:
                return json.loads(r.read())
        except urllib.error.HTTPError as e:
            if e.code in (403, 429) and i < tries - 1:
                ra = int(e.headers.get('Retry-After') or (60 if e.code == 429 else 900))
                print(f'quota/limit {e.code}, chờ {ra}s', file=sys.stderr, flush=True)
                time.sleep(min(ra + 5, 1800)); continue
            if e.code >= 500 and i < tries - 1:
                time.sleep(wait); wait *= 2; continue
            raise
        except (urllib.error.URLError, TimeoutError):
            if i < tries - 1:
                time.sleep(wait); wait *= 2; continue
            raise
    return None


def available(since):
    """Kỳ tháng đã công bố trên Comtrade cho từng nước (getDA), từ since (YYYY-MM)."""
    d = get(f'{BASE}/getDA/C/M/HS?reporterCode={",".join(REPORTERS)}')
    time.sleep(SLEEP)
    out = {k: [] for k in REPORTERS}
    for r in (d or {}).get('data') or []:
        rc, p = str(r.get('reporterCode')), str(r.get('period'))
        if rc in out and len(p) == 6 and p >= since.replace('-', ''):
            out[rc].append(p)
    return {k: sorted(set(v)) for k, v in out.items()}


def fetch(rc, period):
    q = f'reporterCode={rc}&period={period}&partnerCode={",".join(PARTNERS)}&cmdCode={",".join(PRODUCTS)}&flowCode=M'
    d = get(f'{BASE}/preview/C/M/HS?{q}')
    time.sleep(SLEEP)
    if d is None or d.get('error'):
        raise RuntimeError(f'{rc} {period}: {d and d.get("error")}')
    rows = []
    for r in d.get('data') or []:
        # Giữ dòng tổng: customs C00, mọi phương thức vận tải, partner2 = 0
        if r.get('customsCode') not in (None, 'C00') or r.get('motCode') not in (None, 0) or r.get('partner2Code') not in (None, 0):
            continue
        rows.append(r)
    return rows


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--since', default='2018-01')
    ap.add_argument('--max-calls', type=int, default=40, help='0 = không giới hạn')
    a = ap.parse_args()
    old = json.loads(OUT.read_text(encoding='utf-8')) if OUT.exists() else {}
    series = old.get('series') or {}
    if set((old.get('partners') or {}).keys()) != {v[0] for v in PARTNERS.values()}:
        series = {}  # đối tác đổi: tải lại từ đầu để mọi kỳ có đủ nước
    try:
        avail = available(a.since)
    except Exception as e:  # noqa: BLE001
        print('comtrade-apparel: không lấy được danh sách kỳ, giữ dữ liệu cũ:', e, file=sys.stderr)
        return 1
    todo = []
    for rc, (code, _) in REPORTERS.items():
        have = {m for h in series.get(code, {}).values() for m in h.get('usd', {})}
        recent = set(avail[rc][-RECHECK:])
        todo += [(rc, p) for p in avail[rc] if p not in recent and f'{p[:4]}-{p[4:]}' not in have] + [(rc, p) for p in sorted(recent)]
    if a.max_calls:
        todo = todo[:a.max_calls]
    n_ok = 0
    for rc, p in todo:
        try:
            rows = fetch(rc, p)
        except Exception as e:  # noqa: BLE001
            print('comtrade-apparel: lỗi', rc, p, e, file=sys.stderr)
            break
        code = REPORTERS[rc][0]
        m = f'{p[:4]}-{p[4:]}'
        for r in rows:
            pc, hs = str(r.get('partnerCode')), str(r.get('cmdCode'))
            if pc not in PARTNERS or hs not in PRODUCTS:
                continue
            h = series.setdefault(code, {}).setdefault(hs, {})
            v = r.get('primaryValue')
            if v is not None:
                h.setdefault('usd', {}).setdefault(PARTNERS[pc][0], {})[m] = round(float(v), 2)
            kg = r.get('netWgt')
            if kg:
                h.setdefault('kg', {}).setdefault(PARTNERS[pc][0], {})[m] = round(float(kg), 1)
        n_ok += 1
    if not n_ok and todo:
        print('comtrade-apparel: không tải được kỳ nào, giữ dữ liệu cũ', file=sys.stderr)
        return 1
    for code in series.values():
        for h in code.values():
            for ind in h.values():
                for p in ind:
                    ind[p] = dict(sorted(ind[p].items()))
    last = {REPORTERS[rc][0]: (avail[rc][-1][:4] + '-' + avail[rc][-1][4:] if avail[rc] else None) for rc in REPORTERS}
    OUT.parent.mkdir(parents=True, exist_ok=True)
    doc = {'source': 'UN Comtrade (API preview công khai), nhập khẩu HS 61 và 62 theo nước xuất xứ', 'url': PAGE, 'api': BASE,
           'checked': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
           'reporters': {v[0]: v[1] for v in REPORTERS.values()}, 'partners': {v[0]: v[1] for v in PARTNERS.values()}, 'products': PRODUCTS,
           'units': {'usd': 'USD (nhập khẩu CIF theo quy ước Comtrade)', 'kg': 'kg khối lượng tịnh'}, 'last_month': last, 'series': series}
    with open(OUT, 'w', encoding='utf-8', newline='\n') as f:
        f.write(json.dumps(doc, ensure_ascii=False, indent=0) + '\n')
    print('comtrade-apparel:', last, 'tải', n_ok, '/', len(todo), 'kỳ;',
          {c: len(series.get(c, {}).get('61', {}).get('usd', {}).get('ext', {})) for c in ('jp', 'kr')})
    return 0


if __name__ == '__main__':
    sys.exit(main())
