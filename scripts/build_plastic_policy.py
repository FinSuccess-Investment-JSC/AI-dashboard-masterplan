#!/usr/bin/env python3
"""Dựng data/plastic-policy.js (window.PLASTIC_POLICY) cho tab Chính sách ngành Nhựa từ data/plastic/policy.json (02/12/2026, theo khuôn Điện).

Khuôn mỗi module (Bức tranh ngành › 03 Chính sách, Nhua/app/plastic-policy.js vẽ):
- id "n.m" thuộc đúng một nhóm (groups[].modules), block "nh-cs-NN" duy nhất (trùng data-block-id trong Nhua/index.html);
- title dạng câu hỏi, insight 1 câu có số; chart.type ∈ bars | hbar | step | cum | ranges | roadmap, có source;
- effects: dir ∈ up/down/flat; tickers: k ∈ direct/indirect/potential; sources: https.
Văn bản mới: sửa data/plastic/policy.json rồi chạy

    python scripts/build_plastic_policy.py
"""
import json, re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'data/plastic/policy.json'
OUT = ROOT / 'data/plastic-policy.js'
DAY = re.compile(r'^\d{4}-\d{2}-\d{2}$')
TYPES = {'bars', 'hbar', 'step', 'cum', 'ranges', 'roadmap'}
# Không ghi chú nội bộ / chú thích thiếu dữ liệu lên trang (quy tắc trình bày đã chốt).
BANNED = re.compile(r'cần xác minh|thiếu dữ liệu|chưa xác minh|nội bộ|model FISC|đối chiếu', re.I)


def texts(o):
    if isinstance(o, str):
        yield o
    elif isinstance(o, dict):
        for k, v in o.items():
            if k not in ('url', 'color'):
                yield from texts(v)
    elif isinstance(o, list):
        for v in o:
            yield from texts(v)


def check(d):
    assert DAY.match(d['as_of']), 'as_of'
    mods = {m['id']: m for m in d['modules']}
    assert len(mods) == len(d['modules']), 'trùng id module'
    blocks = [m['block'] for m in d['modules']]
    assert len(set(blocks)) == len(blocks), 'trùng block'
    grouped = [i for g in d['groups'] for i in g['modules']]
    assert sorted(grouped) == sorted(mods), 'module phải thuộc đúng một nhóm'
    assert 2 <= len(d['groups']) <= 4, 'số nhóm 2–4'
    assert 5 <= len(mods) <= 10, 'tổng 5–10 module'
    for g in d['groups']:
        assert g.get('label') and 1 <= len(g['modules']) <= 4, g['id']
    for m in d['modules']:
        i = m['id']
        assert re.match(r'^nh-cs-\d{2}$', m['block']), (i, m['block'])
        assert m['title'].endswith('?'), (i, 'tiêu đề phải là câu hỏi')
        assert re.search(r'\d', m['insight']), (i, 'nhận định phải có số')
        assert m.get('short'), i
        c = m['chart']
        assert c['type'] in TYPES, (i, c['type'])
        assert c.get('title') and c.get('source'), (i, 'chart thiếu tiêu đề/nguồn')
        if c['type'] in ('bars', 'step', 'cum'):
            n = len(c['categories'])
            assert c['series'] and all(len(s['values']) == n for s in c['series']), (i, 'độ dài chuỗi')
        if c['type'] == 'hbar':
            assert all(isinstance(r['value'], (int, float)) for r in c['rows']), i
        if c['type'] == 'ranges':
            assert all(r['low'] <= r['high'] and r['status'] in ('on', 'draft', 'off') for r in c['rows']), i
        if c['type'] == 'roadmap':
            for ln in c['lanes']:
                for b in ln.get('bars', []):
                    assert DAY.match(b['from']) and DAY.match(b['to']) and b['from'] < b['to'], (i, b)
                for k in ln.get('marks', []):
                    assert DAY.match(k['d']) and k['kind'] in ('on', 'draft'), (i, k)
        assert m['effects'] and all(e['dir'] in ('up', 'down', 'flat') for e in m['effects']), i
        assert all(t['k'] in ('direct', 'indirect', 'potential') for t in m.get('tickers', [])), i
        assert m['channels'], i
        assert m['sources'] and all(s['url'].startswith('https://') and s.get('label') for s in m['sources']), i
        ex = m['explain']
        assert ex.get('quick') and ex.get('legal'), i
        if m.get('badge'):
            assert m['badge']['kind'] in ('draft', 'soon'), i
        for t in texts(m):
            assert not BANNED.search(t), (i, t)
    return d


def rng_text(lo, hi):
    f = lambda v: f'{v:g}'.replace('.', ',')
    return f'{f(hi)}%' if lo == hi else f'{f(lo)}–{f(hi)}%'


def month(d, end=False):
    y, m = int(d[:4]), int(d[5:7])
    if end and d[8:10] == '01':  # ngày 01 là mốc bắt đầu của giai đoạn sau
        y, m = (y, m - 1) if m > 1 else (y - 1, 12)
    return f'{y:04d}-{m:02d}'


def viz(c):
    """Đổi chart của JSON sang khuôn vẽ của app/plastic-policy.js (SVG theo bề rộng khung)."""
    base = {'title': c['title'], 'sub': c.get('sub'), 'source': c['source']}
    t = c['type']
    if t == 'bars':
        return {**base, 'kind': 'dumbbell', 'rows': [{'label': k.split(' · ', 1)[-1], 'before': c['series'][0]['values'][i], 'after': c['series'][1]['values'][i]} for i, k in enumerate(c['categories'])]}
    if t == 'hbar':
        return {**base, 'kind': 'hbar', 'legend': [[k, t] for t, k in c.get('legend', [])] or None, 'rows': [{**r, 'text': f"{r['value']:g}".replace('.', ',') + '%'} for r in c['rows']]}
    if t == 'step':
        u = 1000
        base['sub'] = 'nghìn đồng/kg · mức áp dụng theo năm và khung của Luật Thuế bảo vệ môi trường 2010'
        return {**base, 'kind': 'steps', 'digits': 0, 'unit': '', 'categories': c['categories'], 'series': [{**s, 'values': [v / u for v in s['values']]} for s in c['series']]}
    if t == 'cum':
        s0, plan, prev = c['series']
        last = c['categories'][-1]
        return {**base, 'kind': 'hbar', 'sub': f'nghìn tỷ đồng · giải ngân lũy kế đến {last}/2026', 'legend': [['#2938A8', 'Giải ngân 2026'], ['#59C5C8', 'Giải ngân cả năm 2025'], ['#861C52', 'Kế hoạch 2026']],
                'rows': [{'label': f'Giải ngân 2026 đến {last}', 'value': s0['values'][-1], 'color': '#2938A8', 'text': f"{s0['values'][-1]:g}".replace('.', ',')},
                         {'label': 'Giải ngân cả năm 2025', 'value': prev['values'][-1], 'color': '#59C5C8', 'text': f"{prev['values'][-1]:g}".replace('.', ',')},
                         {'label': 'Kế hoạch vốn 2026', 'value': plan['values'][-1], 'color': '#861C52', 'text': f"{plan['values'][-1]:g}".replace('.', ',')}]}
    if t == 'ranges':
        cc = {'on': '#1D2678', 'draft': '#861C52', 'off': '#A8B0BF'}
        return {**base, 'kind': 'hbar', 'legend': [['#1D2678', 'Đang áp'], ['#861C52', 'Đề xuất'], ['#A8B0BF', 'Đã chấm dứt, không áp thuế']],
                'max': c.get('max'), 'rows': [{'label': r['label'], 'value': r['high'], 'color': cc[r['status']], 'text': rng_text(r['low'], r['high'])} for r in c['rows']]}
    if t == 'roadmap':
        cc = {'phase': 'lblue', 'stop': 'navy', 'fee': 'teal'}
        tx = {'phase': 'Giảm dần', 'stop': 'Dừng', 'fee': 'Đóng góp'}
        rows, marks = [], {}
        for ln in c['lanes']:
            rows.append({'label': ln['label'], 'spans': [{'from': month(b['from']), 'to': month(b['to'], True), 'text': tx[b['kind']], 'color': cc[b['kind']], 'tip': b['tip']} for b in ln['bars']]})
            for k in ln.get('marks', []):
                marks.setdefault(month(k['d']), []).append((k['kind'], k['label']))
        return {**base, 'kind': 'regime', 'from': f"{c['from']}-01", 'to': f"{c['to']}-12", 'rows': rows,
                'marks': [{'date': d, 'text': ' · '.join(l for _, l in sorted(set(v), key=lambda x: x[0] == 'draft'))} for d, v in sorted(marks.items())][:3]}
    raise ValueError(t)


def convert(m):
    ex = m['explain']
    return {'id': m['id'], 'block': m['block'], 'short': m['short'], 'title': m['title'], 'insight': m['insight'],
            'badge': (m.get('badge') or {}).get('text'), 'viz': [viz(m['chart'])],
            'impacts': [{'dir': e['dir'], 'who': f"{e['t']} · {e['label']}", 'text': e['tip']} for e in m['effects']],
            'channels': m['channels'], 'tickers': [{'t': t['t'], 'k': t['k']} for t in m.get('tickers', [])],
            'explain': ' '.join(x for x in (ex['quick'], ex.get('mechanism')) if x), 'pitfall': ex.get('pitfall'), 'legal': ex['legal'], 'sources': m['sources']}


def validate(d):
    try:
        check(d)
    except AssertionError as e:
        return [str(e)]
    return []


def main():
    d = check(json.loads(SRC.read_text(encoding='utf-8')))
    d.pop('note', None)
    d = {**d, 'modules': [convert(m) for m in d['modules']]}
    body = json.dumps(d, ensure_ascii=False, separators=(',', ':'))
    js = ('/* Sinh tự động bởi scripts/build_plastic_policy.py từ data/plastic/policy.json — đừng sửa tay. */\n'
          f'window.PLASTIC_POLICY={body};\n')
    OUT.write_bytes(js.encode('utf-8'))
    print(f'{OUT.relative_to(ROOT)}: {len(d["modules"])} module, {len(d["groups"])} nhóm, as_of {d["as_of"]}')


if __name__ == '__main__':
    main()
