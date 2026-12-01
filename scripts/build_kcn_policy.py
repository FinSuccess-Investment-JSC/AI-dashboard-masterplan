#!/usr/bin/env python3
"""Chính sách ngành KCN (Bat-dong-san-KCN › Bức tranh ngành › Chính sách), 02/12/2026.

  python scripts/build_kcn_policy.py            # dựng data/kcn-policy.js
  python scripts/build_kcn_policy.py --check    # chỉ kiểm

Đầu vào: data/kcn/policy.json (văn bản, chủ đề theo 5 khâu, mốc timeline — nhập tay, ngày chưa xác minh để null);
         data/kcn/lease-history.json + data/kcn/parks.json cho ví dụ MOU/hợp đồng/bàn giao (SZC Châu Đức) ở chủ đề "Điều kiện bên cho thuê lại".
Đầu ra:  data/kcn-policy.js (window.KCN_POLICY). Trạng thái hiệu lực tính ở trình duyệt theo ngày người xem chọn.
"""
import datetime as dt, json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'data/kcn/policy.json'
OUT = ROOT / 'data/kcn-policy.js'
DATE = re.compile(r'^\d{4}-\d{2}-\d{2}$')
DOC_ROLE = {'current', 'upcoming', 'previous'}
VIEWS = {'payment', 'delay', 'mou', 'revenue'}


def mou_example():
    """SZC Châu Đức: số MOU + hợp đồng theo công bố, phần hợp đồng chính thức, sẵn sàng bàn giao (null nếu chưa công bố)."""
    lh = json.loads((ROOT / 'data/kcn/lease-history.json').read_text(encoding='utf-8'))
    S = {s['id']: s for s in lh['series']}
    pk = json.loads((ROOT / 'data/kcn/parks.json').read_text(encoding='utf-8'))
    mou, off = S.get('szc-cd'), S.get('szc-cd-contract')
    if not mou: return None
    rows = []
    for p in mou['points']:
        o = next((q for q in (off or {}).get('points', []) if q['year'] == p['year']), None)
        rows.append({'year': p['year'], 'mou_contract_ha': p.get('value'), 'mou_note': p.get('note'), 'contract_ha': o.get('value') if o else None, 'doc': p.get('doc')})
    ready = next((ph.get('areas', {}).get('ready_to_handover_ha') for ph in pk['phases'] if ph['park_id'] == 'chau-duc'), None)
    docs = {d['id']: d for d in lh.get('docs', [])} if isinstance(lh.get('docs'), list) else lh.get('docs', {})
    src = docs.get(rows[-1]['doc'], {}) if rows else {}
    return {'ticker': 'SZC', 'project': mou['project'], 'rows': rows, 'ready_to_handover_ha': ready,
            'source': (src.get('title') or src.get('name') or rows[-1]['doc']) if rows else None}


def build(check_only=False):
    d = json.loads(SRC.read_text(encoding='utf-8'))
    err = []
    stages = [s['id'] for s in d['stages']]
    docs = {x['id']: x for x in d['docs']}
    for x in d['docs']:
        for k in ('passed', 'issued', 'effective', 'expired'):
            if x.get(k) is not None and not DATE.match(x[k]): err.append(f"{x['id']}.{k}: ngày sai dạng")
        for k in ('prev', 'next'):
            if x.get(k) and x[k] not in docs: err.append(f"{x['id']}.{k}: văn bản lạ {x[k]}")
        if x.get('url') and not x.get('url_checked'): err.append(f"{x['id']}: URL chưa kiểm (url_checked)")
    ids = [t['id'] for t in d['topics']]
    if len(ids) != len(set(ids)): err.append('topic id trùng')
    for t in d['topics']:
        if t['stage'] not in stages: err.append(f"{t['id']}: khâu lạ")
        if any(s not in stages for s in t['related']): err.append(f"{t['id']}: khâu liên quan lạ")
        if not set(t['aud']) <= set(d['audiences']): err.append(f"{t['id']}: đối tượng lạ")
        if not 1 <= len(t['apply']) <= 4: err.append(f"{t['id']}: nội dung áp dụng cần 1–4 ý")
        for ref in t['docs']:
            if ref[0] not in docs: err.append(f"{t['id']}: văn bản lạ {ref[0]}")
            if ref[1] not in DOC_ROLE: err.append(f"{t['id']}: vai trò văn bản lạ {ref[1]}")
        if t.get('view') and t['view'] not in VIEWS: err.append(f"{t['id']}: view lạ")
    for e in d['events'] + d['transitions']:
        for k in ('date', 'from', 'to'):
            if e.get(k) and not DATE.match(e[k]): err.append(f"mốc {e.get('label')}: ngày sai dạng")
        if any(x not in docs for x in e['docs']): err.append(f"mốc {e['label']}: văn bản lạ")
        if any(x not in ids for x in e['topics']): err.append(f"mốc {e['label']}: chủ đề lạ")
    cnt = {s: sum(1 for t in d['topics'] if t['stage'] == s) for s in stages}
    if any(not 2 <= n <= 3 for n in cnt.values()): err.append(f'mỗi khâu cần 2–3 chủ đề: {cnt}')
    if err:
        print('LỖI:\n  ' + '\n  '.join(err)); sys.exit(1)
    if check_only:
        print(f"OK: {len(d['docs'])} văn bản, {len(d['topics'])} chủ đề, {len(d['events'])} mốc"); return
    d['example_mou'] = mou_example()
    d['built'] = dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    OUT.write_text('/* Dựng bởi scripts/build_kcn_policy.py từ data/kcn/policy.json — không sửa tay. */\nwindow.KCN_POLICY=' +
                   json.dumps(d, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8', newline='\n')
    print(f"{OUT.relative_to(ROOT)}: {len(d['docs'])} văn bản, {len(d['topics'])} chủ đề, {len(d['events'])} mốc")


if __name__ == '__main__':
    build('--check' in sys.argv)
