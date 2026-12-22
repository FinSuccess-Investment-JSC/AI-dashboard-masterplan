#!/usr/bin/env python3
"""Dựng data/dairy-trend.js (window.DAIRY_TREND) cho trang Sữa bản mới (finsuccess-sector/Sua-moi) · Bức tranh ngành, 22/12/2026.

  python scripts/build_dairy_trend.py

Đầu vào nhập tay: data/dairy/trend/*.json, mỗi file {"note", "series": [chuỗi…]}; mỗi chuỗi có key, title, unit, scope,
source_name, source_url (https), last_verified, observations [{period, value, (source_url, published, quote)}]; chuỗi có
"signed": true mới được âm. Kỳ: YYYY, YYYY-Qn, YYYY-H1, YYYY-9T (lũy kế 9 tháng), YYYY-MM hoặc YYYY-MM-DD; mỗi chuỗi một kiểu kỳ, trừ chuỗi khai
"irregular": true (điểm rời từ nhiều bài công bố, trang vẽ dạng cột theo nhóm).
  industry_growth.json   tăng trưởng giá trị ngành sữa theo quý (NielsenIQ, Vinamilk dẫn trong bản tin nhà đầu tư)
  nso_herd_milk.json     đàn bò sữa và sản lượng sữa bò tươi theo Cục Thống kê (năm, quý)
  ecom.json              doanh số ngành hàng sữa trên sàn thương mại điện tử (Metric.vn, YouNet) theo quý hoặc năm
  gdt.json               Global Dairy Trade: chỉ số giá và giá WMP, SMP từng phiên đấu giá
  company_herds.json     đàn bò theo doanh nghiệp theo năm (TH, Nutifood, Vinamilk tổng đàn…)
  market.json            thị phần toàn ngành theo năm, quy mô thị trường, tiêu thụ bình quân
  product_mix.json       cơ cấu doanh thu theo nhóm sản phẩm (3 nhóm Euromonitor theo năm; 5 nhóm hai mốc; CAGR tiểu nhóm)
  channels.json          cơ cấu kênh bán lẻ theo năm (Euromonitor qua CTCK), kênh của Vinamilk
  targets.json           chỉ tiêu chiến lược ngành sữa, chăn nuôi và số thực hiện (ngoài QĐ 309 đã có ở overview/targets.json)
Kiểm tra (lỗi thì dừng, giữ bản cũ): khóa trùng, thiếu nguồn, link không https, kỳ sai hoặc trùng, giá trị không phải số.
Số dẫn xuất (so cùng kỳ, tỷ trọng) tính ở trang.
"""
import datetime as dt, json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
IN = ROOT / 'data/dairy/trend'
OUT_JS = ROOT / 'data/dairy-trend.js'
FILES = ('industry_growth', 'nso_herd_milk', 'ecom', 'gdt', 'company_herds', 'market', 'product_mix', 'channels', 'targets')
RE_PERIOD = {'year': re.compile(r'^(19|20)\d\d$'), 'quarter': re.compile(r'^(19|20)\d\d-Q[1-4]$'),
             'half': re.compile(r'^(19|20)\d\d-H[12]$'), 'ytd': re.compile(r'^(19|20)\d\d-([1-9]|1[0-2])T$'),
             'month': re.compile(r'^(19|20)\d\d-(0[1-9]|1[0-2])$'), 'day': re.compile(r'^(19|20)\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$')}


def iso(s):
    try:
        dt.date.fromisoformat(s); return True
    except (TypeError, ValueError):
        return False


def kind(p):
    return next((k for k, r in RE_PERIOD.items() if r.match(str(p))), None)


def check_series(s, errs):
    tag = s.get('key', '?')
    for k in ('key', 'title', 'unit', 'scope', 'source_name', 'source_url', 'last_verified'):
        if not s.get(k):
            errs.append(f'{tag}: thiếu {k}')
    if s.get('source_url') and not str(s['source_url']).startswith('https://'):
        errs.append(f'{tag}: link nguồn không https')
    if s.get('last_verified') and not iso(s['last_verified']):
        errs.append(f'{tag}: last_verified sai ngày')
    obs = s.get('observations') or []
    if not obs:
        errs.append(f'{tag}: không có quan sát')
    kinds, seen = set(), set()
    for o in obs:
        p, v = o.get('period'), o.get('value')
        k = kind(p)
        if not k:
            errs.append(f'{tag}: kỳ sai {p!r}')
        kinds.add(k)
        if p in seen:
            errs.append(f'{tag}: kỳ trùng {p}')
        seen.add(p)
        if not isinstance(v, (int, float)) or isinstance(v, bool):
            errs.append(f'{tag} {p}: giá trị không phải số {v!r}')
        elif v < 0 and not s.get('signed'):
            errs.append(f'{tag} {p}: âm nhưng chuỗi không khai signed')
        if o.get('source_url') and not str(o['source_url']).startswith('https://'):
            errs.append(f'{tag} {p}: link nguồn không https')
        if o.get('published') and not iso(o['published']):
            errs.append(f'{tag} {p}: published sai ngày')
    if len(kinds) > 1 and not s.get('irregular'):
        errs.append(f'{tag}: lẫn nhiều kiểu kỳ {sorted(k for k in kinds if k)}')
    s['observations'] = sorted(obs, key=lambda o: str(o.get('period')))


def build():
    d, errs, keys = {}, [], set()
    for n in FILES:
        f = IN / f'{n}.json'
        d[n] = json.loads(f.read_text(encoding='utf-8')) if f.exists() else {'note': 'chưa có file', 'series': []}
        for s in d[n].get('series', []):
            if s.get('key') in keys:
                errs.append(f'chuỗi trùng {s.get("key")}')
            keys.add(s.get('key'))
            check_series(s, errs)
    return d, errs


def main():
    d, errs = build()
    if errs:
        print('build_dairy_trend: dữ liệu không đạt, giữ bản cũ:', '; '.join(errs))
        return 1
    payload = {'schema': 1, 'built_at': dt.date.today().isoformat(), **d}
    body = lambda p: json.dumps({k: v for k, v in p.items() if k != 'built_at'}, ensure_ascii=False, sort_keys=True)
    if OUT_JS.exists():
        m = re.search(r'window\.DAIRY_TREND = (\{.*\});\s*$', OUT_JS.read_text(encoding='utf-8'), re.S)
        if m:
            old = json.loads(m.group(1))
            if body(old) == body(payload):
                payload['built_at'] = old.get('built_at', payload['built_at'])
    OUT_JS.write_text('/* Sinh bởi scripts/build_dairy_trend.py từ data/dairy/trend/*.json — không sửa tay. */\nwindow.DAIRY_TREND = '
                      + json.dumps(payload, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8', newline='\n')
    n = sum(len(s['observations']) for f in d.values() for s in f.get('series', []))
    print(f'build_dairy_trend: {n} quan sát, {sum(len(f.get("series", [])) for f in d.values())} chuỗi')
    return 0


if __name__ == '__main__':
    sys.exit(main())
