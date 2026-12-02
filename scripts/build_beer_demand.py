#!/usr/bin/env python3
"""Dựng data/beer-demand.js (window.BEER_DEMAND) cho Bia › Bức tranh ngành › Thị trường & tiêu dùng (02/12/2026).

  python scripts/build_beer_demand.py

Đầu vào nhập tay: data/beer/demand/*.json (mỗi file một bộ dữ liệu) + sources.json.
  consumption.json         tổng tiêu thụ Việt Nam theo Kirin (nghìn kl), năm thiếu để trống
  rank.json                thứ hạng tiêu thụ của Việt Nam trên thế giới (Kirin)
  asia_2024.json           tổng tiêu thụ một số nước châu Á 2024 (Kirin)
  population_2024.json     dân số 2024 (World Bank) để tính lít/người cùng một cách cho mọi nước
  percap_kirin_2024.json   lít/người Kirin tự công bố (đối chiếu)
  production.json          sản lượng SẢN XUẤT cả năm (NSO), không phải tiêu thụ
  trade.json               xuất, nhập khẩu HS 2203 (UN Comtrade, Việt Nam báo cáo), triệu USD
  trade_partners_2023.json đối tác xuất, nhập khẩu lớn nhất 2023
Kiểm (lỗi thì dừng, không ghi): khóa (bộ, kỳ, đối tượng) trùng; thiếu nguồn / nguồn không https / thiếu last_verified;
kỳ sai định dạng (yyyy); giá trị không phải số dương. Số dẫn xuất (lít/người, % so năm trước) tính ở trang, không lưu sẵn.
"""
import datetime as dt, json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
IN = ROOT / 'data/beer/demand'
OUT_JS = ROOT / 'data/beer-demand.js'
TODAY = dt.date.today().isoformat()


def main():
    src = json.loads((IN / 'sources.json').read_text(encoding='utf-8'))
    errs, sets = [], {}
    for k, s in src.items():
        if not str(s.get('url', '')).startswith('https://'):
            errs.append(f'nguồn {k}: url không https')
        if not re.fullmatch(r'\d{4}-\d{2}-\d{2}', s.get('last_verified', '')):
            errs.append(f'nguồn {k}: thiếu last_verified')
    for p in sorted(IN.glob('*.json')):
        if p.name == 'sources.json':
            continue
        d = json.loads(p.read_text(encoding='utf-8'))
        name = d.get('dataset')
        if not name or name in sets:
            errs.append(f'{p.name}: thiếu hoặc trùng tên bộ dữ liệu'); continue
        for f in ('title', 'unit', 'scope'):
            if not d.get(f):
                errs.append(f'{p.name}: thiếu {f}')
        seen, obs = set(), []
        for o in d.get('observations', []):
            key = (o.get('period'), o.get('entity'))
            if key in seen:
                errs.append(f'{p.name}: trùng {key}')
            seen.add(key)
            if not re.fullmatch(r'\d{4}', str(o.get('period', ''))):
                errs.append(f'{p.name}: kỳ sai {o.get("period")}')
            v = o.get('value')
            if not isinstance(v, (int, float)) or isinstance(v, bool) or v <= 0:
                errs.append(f'{p.name} {key}: giá trị không hợp lệ {v!r}')
            s = src.get(o.get('source'))
            if not s:
                errs.append(f'{p.name} {key}: nguồn {o.get("source")!r} không có trong sources.json'); continue
            obs.append({'period': o['period'], 'entity': o['entity'], 'value': v, 'source': o['source'],
                        'source_name': s['name'], 'source_url': s['url'], 'last_verified': s['last_verified']})
        obs.sort(key=lambda o: (o['period'], o['entity']))
        sets[name] = {'title': d['title'], 'unit': d['unit'], 'scope': d['scope'], 'observations': obs}
    if errs:
        print('Lỗi dữ liệu, không ghi:\n  ' + '\n  '.join(errs), file=sys.stderr)
        return 1
    out = {'schema': 1, 'built_at': TODAY, 'sources': src, 'datasets': sets}
    OUT_JS.write_text('/* Sinh bởi scripts/build_beer_demand.py từ data/beer/demand/*.json — không sửa tay. */\nwindow.BEER_DEMAND = '
                      + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8', newline='\n')
    print(f'Đã ghi {OUT_JS.relative_to(ROOT)}: {len(sets)} bộ, {sum(len(s["observations"]) for s in sets.values())} quan sát')
    return 0


if __name__ == '__main__':
    sys.exit(main())
