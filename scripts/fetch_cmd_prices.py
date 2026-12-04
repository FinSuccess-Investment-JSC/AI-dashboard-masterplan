"""Tải bảng giá hàng hóa của trang Vĩ mô FinSuccess (repo stock-dashboard, bản công khai trên Vercel) cho dashboard ngành.

Chạy:  python scripts/fetch_cmd_prices.py           → data/raw/public/cmd-prices.json
Nguồn: https://bank-dashboard-kappa-seven.vercel.app/data/cmd-data.js (window.CMD_DATA; repo GitLab finsuccess/stock-dashboard,
       scripts/fetch_cmd.py + build_cmd.py cập nhật hằng ngày). Không cần khóa.
Chỉ giữ các chuỗi build_sector_public.py dùng (CMD_MAP); không sửa số. Tải lỗi, tệp hỏng, hoặc bản dựng cũ hơn tệp đang có
→ giữ nguyên tệp cũ (exit 0 để CI chạy tiếp).
"""
import json
import os
import sys
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'https://bank-dashboard-kappa-seven.vercel.app/data/cmd-data.js'
OUT = os.path.join(ROOT, 'data', 'raw', 'public', 'cmd-prices.json')
KEEP = ('hrc_shfe', 'rebar_shfe', 'hrc_us', 'brent_spot', 'wti_spot', 'bdi', 'bdti', 'bcti', 'sugar', 'hog', 'pangasius', 'pang_fry')


def main():
    try:
        req = urllib.request.Request(URL, headers={'User-Agent': 'finsuccess-sector-dashboard/1.0'})
        txt = urllib.request.urlopen(req, timeout=90).read().decode('utf-8')
        d = json.loads(txt[txt.index('{'):txt.rstrip().rstrip(';').rindex('}') + 1])
        items = {it['k']: it for it in d['items'] if it['k'] in KEEP}
        bad = [k for k, it in items.items() if len(it['d']) != len(it['v']) or not it['d']]
        if bad or not items:
            raise ValueError(f'chuỗi hỏng/thiếu: {bad or "không có chuỗi"}')
    except Exception as e:  # giữ tệp cũ
        print('fetch_cmd_prices: bỏ qua, giữ tệp cũ —', e)
        return 0
    if os.path.exists(OUT):
        try:
            old = json.load(open(OUT, encoding='utf-8'))
            if old.get('built', '') > d.get('built', ''):
                print('fetch_cmd_prices: bản tải về cũ hơn tệp đang có, giữ tệp cũ')
                return 0
        except Exception:
            pass
    out = {'built': d.get('built'), 'url': URL, 'about': 'Bảng giá hàng hóa trang Vĩ mô FinSuccess (stock-dashboard), chuỗi ngày; build_sector_public.py quy về phiên cuối tháng.',
           'items': {k: {'n': it['n'], 'u': it['u'], 'src': it['src'], 'd': it['d'], 'v': it['v']} for k, it in sorted(items.items())}}
    tmp = OUT + '.tmp'
    with open(tmp, 'w', encoding='utf-8', newline='\n') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
        f.write('\n')
    os.replace(tmp, OUT)
    print('fetch_cmd_prices:', d.get('built'), {k: it['d'][-1] for k, it in sorted(items.items())})
    return 0


if __name__ == '__main__':
    sys.exit(main())
