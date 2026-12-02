#!/usr/bin/env python3
"""Dựng data/dairy-supply.js (window.DAIRY_SUPPLY) cho Sữa › Bức tranh ngành › Nguồn sữa nguyên liệu (02/12/2026).

  python scripts/build_dairy_supply.py

Đầu vào nhập tay: data/dairy/supply/*.json
  herd_milk.json         đàn bò sữa (nghìn con) và sản lượng sữa bò tươi (nghìn tấn) theo năm — FAOSTAT qua WiData
  imports.json           nhập khẩu "Sữa và sản phẩm sữa" theo tháng, tổng và theo nước — Hải quan qua WiData (triệu USD)
  self_sufficiency.json  mức tự chủ sữa tươi nguyên liệu: mức hiện nay (báo chí dẫn hội thảo Bộ Công Thương) và mục tiêu QĐ 309/QĐ-TTg
  farms.json             đàn bò tại trang trại doanh nghiệp (báo cáo thường niên Vinamilk, VCCI cho TH true MILK)
Mỗi chuỗi / quan sát có source_name, source_url (https), period, scope, last_verified.
Kiểm tra (lỗi thì dừng, không ghi đè bản cũ): khóa trùng, thiếu nguồn, link không https, kỳ sai định dạng, giá trị không phải số
(không chấp nhận trống/0 điền thay), last_verified sai ngày. Số dẫn xuất (tổng năm, tỷ trọng, năng suất) tính ở trang từ số gốc.
"""
import datetime as dt, json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
IN = ROOT / 'data/dairy/supply'
OUT_JS = ROOT / 'data/dairy-supply.js'
FILES = ('herd_milk', 'imports', 'self_sufficiency', 'farms')
RE_PERIOD = {'year': re.compile(r'^(19|20)\d\d$'), 'month': re.compile(r'^(19|20)\d\d-(0[1-9]|1[0-2])$')}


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
    if o.get('published') and not iso(o['published']):
        errs.append(f'{tag}: published sai ngày')


def check_obs(tag, obs, kind, errs):
    seen = set()
    for x in obs:
        p, v = x.get('period'), x.get('value')
        if not RE_PERIOD[kind].match(str(p)):
            errs.append(f'{tag}: kỳ sai {p!r}')
        if p in seen:
            errs.append(f'{tag}: kỳ trùng {p}')
        seen.add(p)
        if not isinstance(v, (int, float)) or isinstance(v, bool) or v <= 0:
            errs.append(f'{tag} {p}: giá trị không hợp lệ {v!r}')


def build():
    d = {n: json.loads((IN / f'{n}.json').read_text(encoding='utf-8')) for n in FILES}
    errs = []
    keys = set()
    for s in d['herd_milk']['series']:
        if s['key'] in keys:
            errs.append(f'chuỗi trùng {s["key"]}')
        keys.add(s['key'])
        check_src(s['key'], s, errs); check_obs(s['key'], s['observations'], 'year', errs)
    t = d['imports']['total']
    check_src('import_total', t, errs); check_obs('import_total', t['observations'], 'month', errs)
    for s in d['imports']['markets']:
        if s['key'] in keys:
            errs.append(f'chuỗi trùng {s["key"]}')
        keys.add(s['key'])
        check_src(s['key'], s, errs); check_obs(s['key'], s['observations'], 'month', errs)
        tot = {o['period']: o['value'] for o in t['observations']}
        for o in s['observations']:
            if o['period'] in tot and o['value'] > tot[o['period']] + 1e-6:
                errs.append(f'{s["key"]} {o["period"]}: một nước lớn hơn tổng')
    seen = set()
    for o in d['self_sufficiency']['observations']:
        tag = 'tự chủ ' + o.get('key', '?')
        check_src(tag, o, errs)
        if o.get('key') in seen:
            errs.append(f'{tag}: khóa trùng')
        seen.add(o.get('key'))
        if not RE_PERIOD['year'].match(str(o.get('period'))) or not (0 < o.get('low', 0) <= o.get('high', 0) <= 100):
            errs.append(f'{tag}: kỳ hoặc khoảng % sai')
    seen = set()
    for o in d['farms']['observations']:
        tag = f'trang trại {o.get("key")} {o.get("period")}'
        check_src(tag, o, errs)
        if (o.get('key'), o.get('period')) in seen:
            errs.append(f'{tag}: khóa trùng')
        seen.add((o.get('key'), o.get('period')))
        check_obs(tag, [o], 'year', errs)
    return d, errs


def main():
    d, errs = build()
    if errs:
        print('build_dairy_supply: dữ liệu không đạt, giữ bản cũ:', '; '.join(errs))
        return 1
    payload = {'schema': 1, 'built_at': dt.date.today().isoformat(), **d}
    body = lambda p: json.dumps({k: v for k, v in p.items() if k != 'built_at'}, ensure_ascii=False, sort_keys=True)
    if OUT_JS.exists():
        m = re.search(r'window\.DAIRY_SUPPLY = (\{.*\});\s*$', OUT_JS.read_text(encoding='utf-8'), re.S)
        if m:
            old = json.loads(m.group(1))
            if body(old) == body(payload):
                payload['built_at'] = old.get('built_at', payload['built_at'])
    OUT_JS.write_text('/* Sinh bởi scripts/build_dairy_supply.py từ data/dairy/supply/*.json — không sửa tay. */\nwindow.DAIRY_SUPPLY = '
                      + json.dumps(payload, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8', newline='\n')
    n = sum(len(s['observations']) for s in d['herd_milk']['series']) + len(d['imports']['total']['observations']) \
        + sum(len(s['observations']) for s in d['imports']['markets']) + len(d['self_sufficiency']['observations']) + len(d['farms']['observations'])
    print(f'build_dairy_supply: {n} quan sát')
    return 0


if __name__ == '__main__':
    sys.exit(main())
