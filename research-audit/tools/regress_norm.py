"""So manifest trước/sau với khóa chuẩn hóa (bỏ ⓘ/i cuối tiêu đề do nút ghi chú nguồn/liên kết).
Ghép theo (page, tab, subtab, id) nếu có id, rồi theo tiêu đề chuẩn hóa + thứ tự. In các thay đổi thật."""
import json, re, sys, collections
def norm(t): return re.sub(r'[\sⓘ]+$|(?<=\))i$|(?<=[^\W\d])i$', '', (t or '').strip()).strip()
def load(p):
    d = json.load(open(p, encoding='utf-8')); out = collections.defaultdict(list)
    for page, r in d['pages'].items():
        for c in r['charts']:
            out[page].append(c)
    return d, out
def ident(c):
    return (c['tab'], c.get('subtab'), c['id']) if c.get('id') else None
B, b = load(sys.argv[1]); A, a = load(sys.argv[2])
rep = collections.defaultdict(list)
for page in sorted(set(b) | set(a)):
    bl, al = b.get(page, []), a.get(page, [])
    used = set(); pairs = []
    byid = collections.defaultdict(list)
    for i, c in enumerate(al):
        if ident(c): byid[ident(c)].append(i)
    bytitle = collections.defaultdict(list)
    for i, c in enumerate(al): bytitle[(c['tab'], norm(c['title']), c['kind'])].append(i)
    unmatched = []
    for c in bl:
        j = None
        for cand in byid.get(ident(c), []) if ident(c) else []:
            if cand not in used: j = cand; break
        if j is None:
            for cand in bytitle.get((c['tab'], norm(c['title']), c['kind']), []):
                if cand not in used: j = cand; break
        if j is None: unmatched.append(c); continue
        used.add(j); pairs.append((c, al[j]))
    added = [al[i] for i in range(len(al)) if i not in used]
    # ghép lần 3: cùng tab+subtab+kind+id rỗng, theo số dataset giống nhau (đổi tiêu đề)
    still = []
    for c in unmatched:
        cand = [x for x in added if x['tab'] == c['tab'] and x.get('subtab') == c.get('subtab') and x['kind'] == c['kind'] and len(x.get('datasets', [])) >= len(c.get('datasets', [])) and x.get('x_first') == c.get('x_first')]
        if cand:
            x = cand[0]; added.remove(x); pairs.append((c, x)); rep['retitled'].append(f"{page} [{c['tab']}] '{c['title']}' -> '{x['title']}'")
        else: still.append(c)
    for c in still: rep['MISSING'].append(f"{page} [{c['tab']}|{c.get('subtab')}] {c['title']} (id={c.get('id')}, ds={len(c.get('datasets',[]))})")
    for x in added: rep['added'].append(f"{page} [{x['tab']}] {x['title']}")
    for c, x in pairs:
        bd = {d['label']: d for d in c.get('datasets', [])}; ad = {d['label']: d for d in x.get('datasets', [])}
        for lab in bd:
            if lab not in ad: rep['ds_missing'].append(f"{page} [{c['tab']}] {norm(c['title'])} :: '{lab}' (sau có: {list(ad)[:6]})")
            elif ad[lab]['points'] < bd[lab]['points']: rep['points_reduced'].append(f"{page} [{c['tab']}] {norm(c['title'])} :: '{lab}' {bd[lab]['points']}->{ad[lab]['points']} x:{c.get('x_first')}..{c.get('x_last')} -> {x.get('x_first')}..{x.get('x_last')}")
        if c.get('x_first') != x.get('x_first'): rep['x_first_changed'].append(f"{page} [{c['tab']}] {norm(c['title'])} {c.get('x_first')} -> {x.get('x_first')} (n {c.get('labels')}->{x.get('labels')})")
        cb, ca = c.get('controls', {}), x.get('controls', {})
        for k in ('selects', 'inputs', 'buttons', 'legends'):
            if ca.get(k, 0) < cb.get(k, 0): rep['controls_reduced'].append(f"{page} [{c['tab']}] {norm(c['title'])} {k} {cb.get(k)}->{ca.get(k)}")
for page in A['pages']:
    eb = set(B['pages'].get(page, {}).get('errors', [])); ea = A['pages'][page].get('errors', [])
    for e in ea:
        if e not in eb: rep['new_errors'].append(f"{page}: {str(e)[:200]}")
for k in ['MISSING', 'ds_missing', 'points_reduced', 'x_first_changed', 'controls_reduced', 'new_errors', 'retitled', 'added']:
    print(f'== {k}: {len(rep[k])}')
    for s in rep[k]: print('  ', s)
