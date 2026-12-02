#!/usr/bin/env python3
"""Dựng database Policy Monitor cho tab Chính sách & thuế của các gói ngành (bản tổng quát của build_retail_policy.py, 02/12/2026).

  python scripts/build_sector_policy.py beer     # data/beer/policy/*.json  → data/beer-policy.js  (window.BEER_POLICY_DB)
  python scripts/build_sector_policy.py dairy    # data/dairy/policy/*.json → data/dairy-policy.js (window.DAIRY_POLICY_DB)
  python scripts/build_sector_policy.py          # dựng tất cả

Database nhập tay trong data/<ngành>/policy/ (mỗi bảng một file, quan hệ qua khóa):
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
Giao diện: <Gói>/app/policy-monitor.js (bản chép từ Bán lẻ, có opts.prefix và khối 'bars') + Bia/app/beer-policy.js, Sua/app/dairy-policy.js.
Kiểm tra (lỗi thì dừng, không ghi): khóa trùng, khóa tham chiếu không tồn tại, nhóm/trạng thái/phạm vi lạ, ngày sai định dạng,
trường đánh giá (bullish, bearish, impact_score, investment_rating) bị cấm; văn bản, chỉ báo phải có nguồn https.
"""
import datetime as dt, json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SECTORS = {'beer': ('data/beer/policy', 'data/beer-policy.js', 'BEER_POLICY_DB'),
           'dairy': ('data/dairy/policy', 'data/dairy-policy.js', 'DAIRY_POLICY_DB')}
STATUS = {'in_force', 'issued', 'expired', 'amended', 'draft'}
SCOPE = {'direct', 'conditional', 'none', 'unknown'}
MTYPE = {'issue', 'effective', 'apply', 'change', 'expire', 'end_incentive', 'step'}
BANNED = {'bullish', 'bearish', 'impact_score', 'investment_rating', 'rating', 'sentiment'}
DATE = re.compile(r'^\d{4}-\d{2}-\d{2}$')


def build(key):
    src, out, var = SECTORS[key]
    SRC, OUT = ROOT / src, ROOT / out
    load = lambda name: json.loads((SRC / name).read_text(encoding='utf-8'))
    cfg = load('config.json')
    db = {'groups': cfg['groups'], 'subsectors': cfg['subsectors'], 'visuals': cfg['visuals'], 'indicators': cfg['indicators'],
          'documents': load('documents.json'), 'policies': load('policies.json'), 'parameters': load('parameters.json'),
          'milestones': load('milestones.json'), 'exposure': load('exposure.json')}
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
        if not str(d.get('source_url') or '').startswith('https://'): errs.append(f"document {d['document_id']}: thiếu source_url https")
        if not d.get('last_verified_date'): errs.append(f"document {d['document_id']}: thiếu last_verified_date")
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
        if not i.get('source_name') or not str(i.get('source_url') or '').startswith('https://'): errs.append(f"indicator {i['indicator_id']}: thiếu nguồn https")
        ref = i.get('series_ref', '')
        if ref.startswith('param:') and ref.split(':')[1] not in P: errs.append(f"indicator {i['indicator_id']}: {ref}")
    if errs:
        print(f'build_sector_policy {key}: dữ liệu không đạt:\n  ' + '\n  '.join(errs)); return 1
    db['meta'] = {'sector': key, 'built_at': dt.date.today().isoformat(),
                  'last_verified': max((d.get('last_verified_date') or '') for d in db['documents'])}
    OUT.write_text(f'/* Sinh bởi scripts/build_sector_policy.py {key} từ {src}/*.json — không sửa tay. */\nwindow.{var} = '
                   + json.dumps(db, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8', newline='\n')
    print(f"build_sector_policy {key}: {len(db['documents'])} văn bản, {len(db['policies'])} chính sách, {len(db['parameters'])} thông số, "
          f"{len(db['milestones'])} mốc, {len(db['exposure'])} ô phạm vi")
    return 0


def main(argv=None):
    keys = (argv if argv is not None else sys.argv[1:]) or list(SECTORS)
    bad = [k for k in keys if k not in SECTORS]
    if bad:
        print('build_sector_policy: ngành không có trong SECTORS:', ', '.join(bad)); return 2
    return max(build(k) for k in keys)


if __name__ == '__main__':
    sys.exit(main())
