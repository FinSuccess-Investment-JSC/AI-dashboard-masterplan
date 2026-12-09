#!/usr/bin/env python3
"""Đường · Bản đồ ngành (09/12/2026): data/sugar/value-chain.json → data/sugar-value-chain.js (window.SUGAR_VC)
+ đồng bộ bằng chứng vào data/sugar/evidence.json (block 'sugar-map', thay toàn bộ dòng cũ của block này).

Dừng (exit 1) khi:
  - số không có url/quote, hoặc chữ số của 'ev' (mặc định = 'v') không nằm trong quote;
  - mã/mắt xích sai: mỗi doanh nghiệp đúng 7 mắt xích, lv ∈ core|support|none|unverified;
  - ô cốt lõi/bổ trợ thiếu cả số lẫn căn cứ (note/src); ô 'unverified' không có lý do;
  - mắt xích trỏ tới số không có.
Không tự tính tỷ trọng, không quy đổi đơn vị: chữ hiển thị là chữ nhập tay, chỉ kiểm khớp với đoạn gốc.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'data/sugar/value-chain.json'
OUT = ROOT / 'data/sugar-value-chain.js'
EVID = ROOT / 'data/sugar/evidence.json'
BLOCK = 'sugar-map'
LEVELS = {'core', 'support', 'none', 'unverified'}
PUBLIC = ('label', 'short_label', 'v', 'u', 'short_u', 'period', 'period_short', 'src', 'note')


def digits(text):
    return [re.sub(r'[.,\s]', '', t) for t in re.findall(r'\d[\d.,\s]*\d|\d', str(text))]


def check(d):
    errors = []
    metrics = d.get('metrics', {})
    for k, m in metrics.items():
        for f in ('label', 'v', 'period', 'src', 'url', 'quote'):
            if not str(m.get(f) or '').strip():
                errors.append(f'{k}: thiếu {f}')
        q = digits(m.get('quote', ''))
        for n in digits(m.get('ev', m.get('v', ''))):
            if not any(n in x for x in q):
                errors.append(f'{k}: số {n} không có trong quote')
    links = d.get('links', [])
    if len(links) != 7:
        errors.append(f'links: cần 7 mắt xích, có {len(links)}')
    for c in d.get('companies', []):
        t = c.get('t', '?')
        if len(c.get('links', [])) != len(links):
            errors.append(f'{t}: cần {len(links)} ô, có {len(c.get("links", []))}')
        for i, l in enumerate(c.get('links', []), 1):
            lv = l.get('lv')
            if lv not in LEVELS:
                errors.append(f'{t}/{i}: lv lạ {lv!r}')
            for mid in l.get('m', []):
                if mid not in metrics:
                    errors.append(f'{t}/{i}: không có số {mid}')
            if lv in ('core', 'support') and not (l.get('m') or l.get('note') or l.get('src')):
                errors.append(f'{t}/{i}: ô {lv} thiếu số và căn cứ')
            if lv == 'unverified' and not l.get('note'):
                errors.append(f'{t}/{i}: ô chưa xác minh thiếu lý do')
    return errors


def main():
    d = json.loads(SRC.read_text(encoding='utf-8'))
    errors = check(d)
    if errors:
        print('build_sugar_value_chain: lỗi\n  ' + '\n  '.join(errors))
        sys.exit(1)
    pub = {k: d[k] for k in ('updated', 'chain_src', 'co_src', 'co_note', 'gaps', 'links', 'companies') if k in d}
    pub['metrics'] = {k: {f: m[f] for f in PUBLIC if m.get(f) not in (None, '')} for k, m in d['metrics'].items()}
    OUT.write_text('// Sinh tự động từ data/sugar/value-chain.json bằng scripts/build_sugar_value_chain.py — không sửa tay.\n'
                   'window.SUGAR_VC = ' + json.dumps(pub, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8', newline='\n')
    old = json.loads(EVID.read_text(encoding='utf-8')) if EVID.exists() else []
    rows = [e for e in old if e.get('block') != BLOCK]
    for k, m in d['metrics'].items():
        rows.append({'block': BLOCK, 'claim': f"{m['label']} · {m['period']}", 'value': m.get('ev', m['v']), 'url': m['url'],
                     'opened_at': m.get('opened_at', d.get('updated')), 'quote': m['quote'], 'status': 'match', 'note': m.get('note', '')})
    EVID.write_text(json.dumps(rows, ensure_ascii=False, indent=1) + '\n', encoding='utf-8', newline='\n')
    n = sum(len(c['links']) for c in d['companies'])
    print(f"build_sugar_value_chain: {len(d['metrics'])} số, {len(d['companies'])} doanh nghiệp × {len(d['links'])} mắt xích ({n} ô); "
          f"{len(d['metrics'])} dòng bằng chứng block '{BLOCK}'")


if __name__ == '__main__':
    main()
