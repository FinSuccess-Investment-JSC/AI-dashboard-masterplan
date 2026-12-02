#!/usr/bin/env python3
"""Dựng data/retail-policy.js (window.RETAIL_POLICY_DB) cho tab Bán lẻ › Bức tranh ngành › 06 Chính sách & thuế (Policy Monitor).

  python scripts/build_retail_policy.py

Database nhập tay trong data/retail/policy/ (mỗi bảng một file, quan hệ qua khóa):
  config.json      groups (6 nhóm cơ chế, thông số nổi bật), subsectors (cột ma trận), visuals (khối 6.2), indicators (6.5)
  documents.json   văn bản pháp luật: document_id, document_number, document_title, issuing_authority, publication_date,
                   effective_date, expiry_date, legal_status, amended_document_id, replaced_document_id, related_clauses,
                   source_url, source_name, last_verified_date
  policies.json    policy master: policy_id, policy_name, short_name, mechanism_group, mechanism_tags, policy_category,
                   policy_description, regulated_variable, applicable_subjects, applicable_conditions, exemptions,
                   legal_status, effective_date, expiry_date, document_ids, last_verified_date
  parameters.json  thông số điều tiết (không ghi đè lịch sử: mỗi lần đổi một dòng mới)
  milestones.json  mốc lộ trình
  exposure.json    phạm vi áp dụng theo phân ngành (direct | conditional | none | unknown), mã niêm yết theo hoạt động thực tế
  modules.json     trình bày theo flow Điện (02/12/2026): nhóm (2–4, theo chỗ chính sách đánh vào chuỗi giá trị) → module câu hỏi
                   (tổng 5–10): insight 1 dòng, chart (viz.type), chip tác động (dir up|down|flat), kênh tài chính, mã, phần gập
Giao diện: Ban-le/app/retail-policy.js + retail-policy.css (thay Policy Monitor 6 khối 01/12/2026).
Kiểm tra (lỗi thì dừng, không ghi): khóa trùng, khóa tham chiếu không tồn tại, nhóm/trạng thái/phạm vi lạ, ngày sai định dạng,
trường đánh giá (bullish, bearish, impact_score, investment_rating) bị cấm.
"""
import datetime as dt, json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'data/retail/policy'
OUT = ROOT / 'data/retail-policy.js'
STATUS = {'in_force', 'issued', 'expired', 'amended', 'draft'}
SCOPE = {'direct', 'conditional', 'none', 'unknown'}
MTYPE = {'issue', 'effective', 'apply', 'change', 'expire', 'end_incentive', 'step'}
BANNED = {'bullish', 'bearish', 'impact_score', 'investment_rating', 'rating', 'sentiment'}
DATE = re.compile(r'^\d{4}-\d{2}-\d{2}$')


def load(name):
    return json.loads((SRC / name).read_text(encoding='utf-8'))


def main():
    cfg = load('config.json')
    db = {'groups': cfg['groups'], 'subsectors': cfg['subsectors'], 'visuals': cfg['visuals'], 'indicators': cfg['indicators'],
          'documents': load('documents.json'), 'policies': load('policies.json'), 'parameters': load('parameters.json'),
          'milestones': load('milestones.json'), 'exposure': load('exposure.json')}
    pres = load('modules.json')
    errs = []

    def uniq(rows, key, tab):
        seen = set()
        for r in rows:
            k = r.get(key)
            if not k: errs.append(f'{tab}: thiếu {key}')
            elif k in seen: errs.append(f'{tab}: trùng {key} {k}')
            seen.add(k)
        return seen

    def walk(o, where):
        if isinstance(o, dict):
            for k, v in o.items():
                if k in BANNED: errs.append(f'{where}: trường cấm {k}')
                if (k.endswith('_date') or k in ('effective_from', 'effective_to')) and v not in (None, '') and not DATE.match(str(v)):
                    errs.append(f'{where}: {k}={v} không phải YYYY-MM-DD')
                walk(v, where)
        elif isinstance(o, list):
            for v in o: walk(v, where)

    for t, rows in db.items(): walk(rows, t)
    G = uniq(db['groups'], 'id', 'groups'); S = uniq(db['subsectors'], 'id', 'subsectors')
    D = uniq(db['documents'], 'document_id', 'documents'); P = uniq(db['policies'], 'policy_id', 'policies')
    PA = uniq(db['parameters'], 'parameter_id', 'parameters'); M = uniq(db['milestones'], 'milestone_id', 'milestones')
    uniq(db['visuals'], 'id', 'visuals'); uniq(db['indicators'], 'indicator_id', 'indicators')
    for d in db['documents']:
        if d.get('legal_status') not in STATUS: errs.append(f"document {d['document_id']}: legal_status {d.get('legal_status')}")
        for k in ('amended_document_id', 'replaced_document_id'):
            if d.get(k) and d[k] not in D: errs.append(f"document {d['document_id']}: {k} {d[k]} không có")
        if not d.get('source_url'): errs.append(f"document {d['document_id']}: thiếu source_url")
    for p in db['policies']:
        if p.get('mechanism_group') not in G: errs.append(f"policy {p['policy_id']}: nhóm {p.get('mechanism_group')}")
        for t in p.get('mechanism_tags', []):
            if t not in G: errs.append(f"policy {p['policy_id']}: tag {t}")
        if p.get('legal_status') not in STATUS: errs.append(f"policy {p['policy_id']}: legal_status {p.get('legal_status')}")
        for d in p.get('document_ids', []):
            if d not in D: errs.append(f"policy {p['policy_id']}: văn bản {d} không có")
        if not p.get('document_ids'): errs.append(f"policy {p['policy_id']}: không có văn bản gốc")
    for x in db['parameters']:
        if x.get('policy_id') not in P: errs.append(f"parameter {x['parameter_id']}: policy {x.get('policy_id')}")
        if x.get('legal_document_id') not in D: errs.append(f"parameter {x['parameter_id']}: văn bản {x.get('legal_document_id')}")
    for m in db['milestones']:
        if m.get('policy_id') not in P: errs.append(f"milestone {m['milestone_id']}: policy {m.get('policy_id')}")
        if m.get('legal_document_id') not in D: errs.append(f"milestone {m['milestone_id']}: văn bản {m.get('legal_document_id')}")
        if m.get('milestone_type') not in MTYPE: errs.append(f"milestone {m['milestone_id']}: loại {m.get('milestone_type')}")
        if m.get('legal_status') not in STATUS: errs.append(f"milestone {m['milestone_id']}: legal_status {m.get('legal_status')}")
    seen = set()
    for e in db['exposure']:
        k = (e.get('policy_id'), e.get('subsector_id'))
        if k in seen: errs.append(f'exposure trùng {k}')
        seen.add(k)
        if e.get('policy_id') not in P: errs.append(f'exposure: policy {k[0]}')
        if e.get('subsector_id') not in S: errs.append(f'exposure: phân ngành {k[1]}')
        if e.get('applicable_scope') not in SCOPE: errs.append(f"exposure {k}: phạm vi {e.get('applicable_scope')}")
        if e.get('legal_basis') and e['legal_basis'] not in D: errs.append(f"exposure {k}: văn bản {e['legal_basis']}")
    for g in db['groups']:
        for h in g.get('highlights', []):
            if h.get('parameter_id') and h['parameter_id'] not in PA: errs.append(f"group {g['id']}: thông số {h['parameter_id']}")
    for v in db['visuals']:
        if v.get('group') not in G: errs.append(f"visual {v['id']}: nhóm {v.get('group')}")
        for p in v.get('policy_ids', []):
            if p not in P: errs.append(f"visual {v['id']}: policy {p}")
        for c in v.get('chain', []):
            if c.get('doc') and c['doc'] not in D: errs.append(f"visual {v['id']}: văn bản {c['doc']}")
    for i in db['indicators']:
        if i.get('policy_group') not in G: errs.append(f"indicator {i['indicator_id']}: nhóm {i.get('policy_group')}")
        for m in i.get('markers', []):
            if m not in M: errs.append(f"indicator {i['indicator_id']}: mốc {m}")
        ref = i.get('series_ref', '')
        if ref.startswith('param:') and ref.split(':')[1] not in P: errs.append(f"indicator {i['indicator_id']}: {ref}")
    check_modules(pres, db, D, P, PA, M, errs)
    db['presentation'] = pres
    if errs:
        print('build_retail_policy: dữ liệu không đạt:\n  ' + '\n  '.join(errs)); return 1
    db['meta'] = {'sector': 'retail', 'built_at': dt.date.today().isoformat(),
                  'last_verified': max((d.get('last_verified_date') or '') for d in db['documents'])}
    OUT.write_text('/* Sinh bởi scripts/build_retail_policy.py từ data/retail/policy/*.json — không sửa tay. */\nwindow.RETAIL_POLICY_DB = '
                   + json.dumps(db, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8', newline='\n')
    print(f"build_retail_policy: {len(db['documents'])} văn bản, {len(db['policies'])} chính sách, {len(db['parameters'])} thông số, "
          f"{len(db['milestones'])} mốc, {len(db['exposure'])} ô phạm vi")
    return 0


VIZ = {'pit', 'vat', 'excise', 'bands', 'ecomtax', 'timeline', 'wage', 'capital', 'pharmacy'}
DIRS = {'up', 'down', 'flat'}
TK = {'direct', 'indirect', 'potential'}
NOTE_WORDS = ('cần xác minh', 'thiếu dữ liệu', 'nội bộ', 'model FISC', 'đối chiếu')


def check_modules(pres, db, D, P, PA, M, errs):
    """Khuôn Điện: 2–4 nhóm, mỗi nhóm 2–4 module, tổng 5–10; khóa tham chiếu tồn tại; block id duy nhất tiền tố bl-cs-."""
    mods = {m.get('id'): m for m in pres.get('modules', [])}
    if len(mods) != len(pres.get('modules', [])): errs.append('modules: trùng id')
    if not 2 <= len(pres.get('groups', [])) <= 4: errs.append('modules: cần 2–4 nhóm')
    if not 5 <= len(mods) <= 10: errs.append('modules: cần tổng 5–10 module')
    used, blocks = [], set()
    for g in pres.get('groups', []):
        if not 2 <= len(g.get('modules', [])) <= 4: errs.append(f"nhóm {g.get('id')}: cần 2–4 module")
        for i in g.get('modules', []):
            if i not in mods: errs.append(f"nhóm {g.get('id')}: module {i} không có")
            used.append(i)
    for i, m in mods.items():
        w = f'module {i}'
        if used.count(i) != 1: errs.append(f'{w}: phải thuộc đúng một nhóm')
        b = m.get('block', '')
        if not b.startswith('bl-cs-') or b in blocks: errs.append(f'{w}: block {b} sai tiền tố hoặc trùng')
        blocks.add(b)
        if not m.get('title', '').endswith('?'): errs.append(f'{w}: tiêu đề phải là câu hỏi')
        if not m.get('insight') or not any(c.isdigit() for c in m['insight']): errs.append(f'{w}: insight cần con số')
        txt = json.dumps(m, ensure_ascii=False)
        for k in NOTE_WORDS:
            if k in txt: errs.append(f'{w}: chữ ghi chú nội bộ "{k}"')
        if m.get('viz', {}).get('type') not in VIZ: errs.append(f"{w}: viz {m.get('viz', {}).get('type')}")
        for x in m.get('impacts', []):
            if x.get('dir') not in DIRS: errs.append(f"{w}: hướng tác động {x.get('dir')}")
        for t in m.get('tickers', []):
            if t.get('k') not in TK: errs.append(f"{w}: loại mã {t.get('k')}")
        for s in m.get('sources', []):
            if s.get('doc') and s['doc'] not in D: errs.append(f"{w}: nguồn {s['doc']} không có")
            if not s.get('doc') and not str(s.get('url', '')).startswith('https://'): errs.append(f'{w}: nguồn thiếu link')
        if not m.get('sources'): errs.append(f'{w}: thiếu nguồn')
        for p in m.get('policies', []):
            if p not in P: errs.append(f'{w}: policy {p} không có')
        v = m.get('viz', {})
        if v.get('policy') and v['policy'] not in P: errs.append(f"{w}: viz policy {v['policy']}")
        for k in v.get('milestones', []):
            if k not in M: errs.append(f'{w}: mốc {k} không có')
        for lane in v.get('lanes', []):
            for c in lane.get('cells', []):
                if c[2] not in PA: errs.append(f'{w}: thông số {c[2]} không có')
        for r in v.get('rows', []):
            if r.get('param') and r['param'] not in PA: errs.append(f"{w}: thông số {r['param']} không có")
        if v.get('insurance') and v['insurance'] not in PA: errs.append(f"{w}: thông số {v['insurance']}")
        if v.get('indicator') and v['indicator'] not in {x['indicator_id'] for x in db['indicators']}: errs.append(f"{w}: chỉ báo {v['indicator']}")


if __name__ == '__main__':
    sys.exit(main())
