#!/usr/bin/env python3
"""Dựng data/dairy-market.js (window.DAIRY_MARKET) cho Sữa › Bức tranh ngành › Thị trường & tiêu dùng (02/12/2026).

  python scripts/build_dairy_market.py

Đầu vào nhập tay: data/dairy/market/*.json
  demography.json     tỷ suất sinh thô, tổng tỷ suất sinh, dân số, GDP bình quân đầu người — World Bank WDI
  consumption.json    tiêu thụ sản phẩm sữa tươi bình quân đầu người, 8 nước châu Á — OECD-FAO Agricultural Outlook 2026–2035
  market_growth.json  tăng trưởng giá trị ngành sữa (NielsenIQ) do Vinamilk dẫn trong báo cáo thường niên
  vnm_geo.json        doanh thu thuần Vinamilk trong nước / nước ngoài / tổng — BCTC kiểm toán, báo cáo thường niên
Kiểm tra (lỗi thì dừng, giữ bản cũ): khóa trùng, kỳ trùng, thiếu nguồn, link không https, kỳ sai, giá trị không phải số
(chuỗi không đánh dấu signed thì phải > 0), last_verified sai ngày. Số dẫn xuất tính ở trang.
"""
import datetime as dt, json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
IN = ROOT / 'data/dairy/market'
OUT_JS = ROOT / 'data/dairy-market.js'
FILES = ('demography', 'consumption', 'market_growth', 'vnm_geo')
RE_YEAR = re.compile(r'^(19|20)\d\d$')


def iso(s):
    try:
        dt.date.fromisoformat(s); return True
    except (TypeError, ValueError):
        return False


def check_src(tag, o, errs):
    for k in ('source_name', 'source_url', 'last_verified', 'scope'):
        if not o.get(k):
            errs.append(f'{tag}: thiếu {k}')
    if o.get('source_url') and not str(o['source_url']).startswith('https://'):
        errs.append(f'{tag}: link nguồn không https')
    if o.get('last_verified') and not iso(o['last_verified']):
        errs.append(f'{tag}: last_verified sai ngày')


def check_obs(tag, obs, signed, errs):
    seen = set()
    for x in obs:
        p, v = x.get('period'), x.get('value')
        if not RE_YEAR.match(str(p)):
            errs.append(f'{tag}: kỳ sai {p!r}')
        if p in seen:
            errs.append(f'{tag}: kỳ trùng {p}')
        seen.add(p)
        if not isinstance(v, (int, float)) or isinstance(v, bool) or (not signed and v <= 0):
            errs.append(f'{tag} {p}: giá trị không hợp lệ {v!r}')
        if x.get('source_url') and not str(x['source_url']).startswith('https://'):
            errs.append(f'{tag} {p}: link nguồn không https')


def build():
    d = {n: json.loads((IN / f'{n}.json').read_text(encoding='utf-8')) for n in FILES}
    errs, keys = [], set()
    for n in FILES:
        for s in d[n]['series']:
            if s['key'] in keys:
                errs.append(f'chuỗi trùng {s["key"]}')
            keys.add(s['key'])
            check_src(s['key'], s, errs)
            check_obs(s['key'], s['observations'], bool(s.get('signed')), errs)
    g = {s['key']: {o['period']: o['value'] for o in s['observations']} for s in d['vnm_geo']['series']}
    for p, v in g.get('overseas', {}).items():
        t, dm = g['total'].get(p), g['domestic'].get(p)
        if t is None or dm is None or abs(dm + v - t) > 1:
            errs.append(f'vnm_geo {p}: trong nước + nước ngoài lệch tổng')
    return d, errs


def main():
    d, errs = build()
    if errs:
        print('build_dairy_market: dữ liệu không đạt, giữ bản cũ:', '; '.join(errs))
        return 1
    payload = {'schema': 1, 'built_at': dt.date.today().isoformat(), **d}
    body = lambda p: json.dumps({k: v for k, v in p.items() if k != 'built_at'}, ensure_ascii=False, sort_keys=True)
    if OUT_JS.exists():
        m = re.search(r'window\.DAIRY_MARKET = (\{.*\});\s*$', OUT_JS.read_text(encoding='utf-8'), re.S)
        if m:
            old = json.loads(m.group(1))
            if body(old) == body(payload):
                payload['built_at'] = old.get('built_at', payload['built_at'])
    OUT_JS.write_text('/* Sinh bởi scripts/build_dairy_market.py từ data/dairy/market/*.json — không sửa tay. */\nwindow.DAIRY_MARKET = '
                      + json.dumps(payload, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8', newline='\n')
    print(f'build_dairy_market: {sum(len(s["observations"]) for n in FILES for s in d[n]["series"])} quan sát')
    return 0


if __name__ == '__main__':
    sys.exit(main())
