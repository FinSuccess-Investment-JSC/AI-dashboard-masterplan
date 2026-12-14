import json, glob, os, re, sys, collections
base = sys.argv[1]  # sector-presentation-audit
order = ["Cang-bien", "Van-tai-bien", "Hang-khong", "Nong-nghiep", "Cao-su", "Det-may", "Ca-tra", "Tom", "Phan-bon", "Xut-clo",
         "Sugar", "Sua", "Bia", "Chan-nuoi", "Duoc", "Vien-thong"]
STD = ['sector', 'old_id', 'old_route', 'old_title', 'old_visibility', 'source_files', 'binding', 'existing_series', 'period_unit', 'filters',
       'method_ref', 'new_route', 'new_section', 'new_question', 'value_chain_stage', 'business_driver', 'related_existing_chart_ids',
       'legacy_anchor', 'preservation_status']

def cls(s):
    s = str(s or '').lower()
    if 'out_of_scope' in s or 'not_touched' in s or 'ngoài phạm vi' in s: return 'untouched_out_of_scope'
    if s.startswith('new') or 'new_reference_instance' == s[:22] or s.startswith('new reference'): return 'new_reference_only'
    if 'archive' in s: return 'preserved_archived_legacy_commentary'
    if 'moved' in s or 'dời' in s: return 'preserved_moved_same_node'
    if 'hidden' in s or 'ẩn' in s: return 'preserved_hidden_as_before'
    if 'preserved' in s or 'giữ' in s or 'không đụng' in s or 'không điền' in s: return 'preserved_in_place'
    return 'other'

out = {"title": "SECTOR_PRESENTATION_MANIFEST — ánh xạ old→new trình bày Tổng quan ngành + Bức tranh ngành (16 ngành)",
       "generated": "2026-12-14", "baseline_commit": "0f69b37ce", "branch": "sector-presentation-16",
       "note": "Gộp nguyên văn từ sector-presentation-audit/sectors/<Folder>.manifest.json. Trường 'preservation_class' do bước gộp thêm (chuẩn hóa 'preservation_status' tự do của từng agent); mọi trường khác giữ nguyên. Không phải data schema; không dùng làm nguồn số liệu.",
       "fields_master_s6": STD, "driver_taxonomy": ["demand", "supply/capacity", "operations", "pricing", "input cost", "competition", "unit economics", "earnings", "forward", "policy"],
       "totals": {}, "sectors": {}}
for f in order:
    d = json.load(open(os.path.join(base, 'sectors', f + '.manifest.json'), encoding='utf-8'))
    items = d if isinstance(d, list) else (d.get('items') or d.get('entries') or [])
    meta = {} if isinstance(d, list) else {k: v for k, v in d.items() if k not in ('items', 'entries')}
    for it in items:
        it.setdefault('sector', f)
        it['preservation_class'] = cls(it.get('preservation_status'))
    c = collections.Counter(it['preservation_class'] for it in items)
    out['totals'][f] = {"items": len(items), **dict(sorted(c.items()))}
    out['sectors'][f] = {"source": f"sectors/{f}.manifest.json", "meta": meta, "items": items}
allc = collections.Counter()
for v in out['totals'].values():
    for k, n in v.items(): allc[k] += n
out['totals']['_all'] = dict(allc)
json.dump(out, open(os.path.join(base, 'SECTOR_PRESENTATION_MANIFEST.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(json.dumps(out['totals'], ensure_ascii=False, indent=0))
