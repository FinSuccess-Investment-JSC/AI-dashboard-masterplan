#!/usr/bin/env python3
"""Gộp dữ liệu BOT (data/bot/sources/*.json, do các nguồn nghiên cứu ghi theo cùng lược đồ) thành data/bot/bot-data.json
và data/bot-data.js (window.BOT_DATA) cho tab 04 Đầu tư & khai thác BOT của trang Xây dựng.

Quy tắc: không bịa, không nội suy; thiếu = None (không bao giờ thay bằng 0); mỗi dự án một project_id; doanh thu quy về tỷ đồng;
số liệu hai nguồn khác nhau cho cùng trường thì lấy nguồn ưu tiên cao hơn và ghi vào build report (data/bot/build_report.json).
Chạy: PYTHONUTF8=1 python scripts/build_bot_data.py
"""
import json, re, sys, math
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'data' / 'bot' / 'sources'
OUT_JSON = ROOT / 'data' / 'bot' / 'bot-data.json'
OUT_JS = ROOT / 'data' / 'bot-data.js'
REPORT = ROOT / 'data' / 'bot' / 'build_report.json'

# thứ tự ưu tiên khi hai nguồn khác nhau ở cùng một trường (nguồn doanh nghiệp > cơ quan quản lý > địa lý)
PRIORITY = ['hhv', 'cii', 'others', 'drvn', 'geo']
STATUS = {'preparing', 'under_construction', 'completed_not_tolling', 'tolling', 'toll_suspended', 'being_transferred', 'transferred', 'concession_ended'}
DATA_STATUS = {'reported_actual', 'management_guidance', 'contractual_plan', 'calculated', 'missing'}
VAT = {'incl_vat', 'excl_vat', 'unknown', None}
PERIOD_TYPES = {'month', 'quarter', 'year', 'ytd'}
SCOPES = {'project', 'station', 'consolidated', 'company_total'}
COMPANY_ORDER = ['HHV', 'CII', 'CTI', 'LGC', 'HUT', 'HTI', 'VCG']
COMPANY_COLORS = {'HHV': '#1D2678', 'CII': '#2a9fa3', 'CTI': '#c2703a', 'LGC': '#7b4fb0', 'HUT': '#a8842c', 'HTI': '#d1507b', 'VCG': '#4d8f3a'}
EXTRA_COLORS = ['#3a6fd1', '#8a6f5a', '#5c6b7a', '#b0412e', '#6a9a3a']

NORTH = ['Hà Nội', 'Hải Phòng', 'Quảng Ninh', 'Bắc Ninh', 'Bắc Giang', 'Lạng Sơn', 'Cao Bằng', 'Hà Giang', 'Tuyên Quang', 'Lào Cai', 'Yên Bái', 'Thái Nguyên', 'Bắc Kạn', 'Phú Thọ', 'Vĩnh Phúc', 'Hưng Yên', 'Hải Dương', 'Thái Bình', 'Nam Định', 'Hà Nam', 'Ninh Bình', 'Hòa Bình', 'Sơn La', 'Điện Biên', 'Lai Châu']
CENTRAL = ['Thanh Hóa', 'Nghệ An', 'Hà Tĩnh', 'Quảng Bình', 'Quảng Trị', 'Thừa Thiên', 'Huế', 'Đà Nẵng', 'Quảng Nam', 'Quảng Ngãi', 'Bình Định', 'Phú Yên', 'Khánh Hòa', 'Ninh Thuận', 'Bình Thuận', 'Kon Tum', 'Gia Lai', 'Đắk Lắk', 'Đắk Nông', 'Lâm Đồng']
SOUTH = ['Hồ Chí Minh', 'TP.HCM', 'TP HCM', 'Bình Dương', 'Đồng Nai', 'Bà Rịa', 'Vũng Tàu', 'Tây Ninh', 'Bình Phước', 'Long An', 'Tiền Giang', 'Bến Tre', 'Vĩnh Long', 'Trà Vinh', 'Đồng Tháp', 'An Giang', 'Kiên Giang', 'Cần Thơ', 'Hậu Giang', 'Sóc Trăng', 'Bạc Liêu', 'Cà Mau']
VN_BBOX = (8.0, 102.0, 23.6, 110.0)  # lat min, lng min, lat max, lng max

report = {'conflicts': [], 'dropped': [], 'warnings': []}


def num(v):
    if v is None or isinstance(v, bool):
        return None
    if isinstance(v, (int, float)):
        return None if (isinstance(v, float) and (math.isnan(v) or math.isinf(v))) else v
    return None


def s(v):
    if v is None:
        return None
    v = str(v).strip()
    return v or None


# Khu vực suy từ địa danh trong tên dự án (dùng khi nguồn không ghi tỉnh); chỉ dùng cho bộ lọc khu vực
ID_REGION = [
    ('north', ['ha-noi', 'hai-phong', 'bac-giang', 'lang-son', 'dong-dang', 'huu-nghi', 'bac-ninh', 'hai-duong', 'uong-bi', 'ha-long', 'thai-nguyen', 'vinh-yen', 'viet-tri', 'ba-vi', 'hac-tri', 'yen-lenh', 'phu-ly', 'phap-van', 'thai-ha', 'ql18', 'ql38', 'ql2-']),
    ('central', ['nghi-son', 'vinh-ha-tinh', 'quang-binh', 'dong-hoi', 'quang-tri', 'dong-ha', 'quang-nam', 'quang-ngai', 'binh-dinh', 'phu-yen', 'khanh-hoa', 'cam-thinh', 'ninh-thuan', 'ca-na', 'binh-thuan', 'dak-lak', 'dak-nong', 'lam-dong', 'pleiku', 'gia-lai', 'ql26', 'ql19', 'ql14', 'nha-trang', 'cam-lam', 'deo-ca', 'phuoc-tuong', 'my-loi', 'diên', 'dien-chau', 'chuoi-ham']),
    ('south', ['bien-hoa', 'dong-nai', 'phan-thiet', 'dong-xoai', 'can-tho', 'phung-hiep', 'soc-trang', 'bac-lieu', 'cai-lay', 'rach-mieu', 'co-chien', 'qa-lo-91', 'hcm', 'ql20', 'ql51', 'trung-luong', 'xa-lo', 'binh-duong', 'dt741', 'an-suong']),
]


def region_from_id(pid):
    for key, words in ID_REGION:
        if any(w in pid for w in words):
            return key
    return None


def region_of(prov):
    if not prov:
        return None
    for key, names in (('north', NORTH), ('central', CENTRAL), ('south', SOUTH)):
        if any(n.lower() in prov.lower() for n in names):
            return key
    return None


def to_ty(value, unit):
    """Quy doanh thu về tỷ đồng theo đơn vị nguồn ghi ở meta.unit."""
    v = num(value)
    if v is None:
        return None
    u = (unit or '').lower()
    if 'triệu' in u or 'trieu' in u or 'million' in u:
        return v / 1000.0
    if 'nghìn tỷ' in u or 'nghin ty' in u:
        return v * 1000.0
    if 'tỷ' in u or 'ty' in u or 'billion' in u:
        return v
    if 'đồng' in u and 'tỷ' not in u and 'triệu' not in u:
        return v / 1e9
    return None  # đơn vị không rõ: không đoán


def fm(rec, field):
    """Metadata nguồn của một trường: field_meta[field] nếu có, nếu không thì meta chung."""
    fmeta = (rec.get('field_meta') or {}).get(field)
    m = fmeta or rec.get('meta') or {}
    return {k: m.get(k) for k in ('source_id', 'source_url', 'source_document', 'source_page', 'reporting_date', 'publication_date', 'unit', 'data_definition', 'data_status') if m.get(k) is not None}


def load():
    files = sorted(SRC.glob('*.json'))
    data = {}
    for f in files:
        d = json.loads(f.read_text(encoding='utf-8'))
        data[d.get('agent') or f.stem] = d
    # gộp mã dự án trùng giữa các nguồn (cùng một dự án vật lý) theo data/bot/overrides.json: idmap
    ov_path = ROOT / 'data' / 'bot' / 'overrides.json'
    idmap = (json.loads(ov_path.read_text(encoding='utf-8')) if ov_path.exists() else {}).get('idmap') or {}
    for d in data.values():
        for table in ('bot_projects', 'bot_ownership', 'bot_toll_stations', 'bot_operations', 'bot_financing', 'bot_pipeline'):
            for r in d.get(table, []):
                if r.get('project_id') in idmap:
                    r['project_id'] = idmap[r['project_id']]
        for f in (d.get('features') or []):
            if f.get('project_id') in idmap:
                f['project_id'] = idmap[f['project_id']]
    return data


def build():
    raw = load()
    order = [a for a in PRIORITY if a in raw] + [a for a in raw if a not in PRIORITY]
    sources = {}
    for a in order:
        for src in raw[a].get('sources', []):
            sid = src.get('id')
            if sid and a == 'capital':
                if not src.get('ref_only'):
                    sources[sid] = {k: src.get(k) for k in ('url', 'title', 'publisher', 'publication_date', 'type', 'access_log')}
            elif sid:
                sources[f'{a}:{sid}'] = {k: src.get(k) for k in ('url', 'title', 'publisher', 'publication_date', 'type')}

    def src_key(a, rec, field):
        m = fm(rec, field)
        sid = m.get('source_id')
        return f'{a}:{sid}' if sid and f'{a}:{sid}' in sources else None

    def meta_out(a, rec, field):
        m = fm(rec, field)
        return {'src': src_key(a, rec, field), 'doc': m.get('source_document'), 'page': m.get('source_page'), 'date': m.get('reporting_date'), 'pub': m.get('publication_date'), 'def': m.get('data_definition'), 'status': m.get('data_status')}

    # ---- dự án ----
    projects = {}
    FIELDS = [('name', 'project_name'), ('co', 'project_company'), ('type', 'project_type'), ('prov', 'province'), ('route', 'route_name'), ('km', 'route_length_km'), ('lat', 'latitude'), ('lng', 'longitude'), ('acc', 'coordinate_accuracy'),
              ('inv', 'investment_cost'), ('invDate', 'investment_cost_reporting_date'), ('cs', 'construction_start'), ('op', 'actual_operation_start'), ('opPlan', 'planned_operation_start'),
              ('tollStart', 'toll_start_date'), ('tollEnd', 'toll_expiry_date'), ('dtype', 'concession_date_type'), ('status', 'operational_status')]
    META_FIELDS = {'inv': 'investment_cost', 'tollEnd': 'toll_expiry_date', 'tollStart': 'toll_start_date', 'status': 'operational_status'}
    for a in order:
        for r in raw[a].get('bot_projects', []):
            pid = s(r.get('project_id'))
            if not pid:
                continue
            p = projects.setdefault(pid, {'id': pid, 'aliases': [], 'm': {}, 'agents': []})
            p['agents'].append(a)
            for al in (r.get('project_aliases') or []) + ([r.get('raw_project_name')] if r.get('raw_project_name') else []):
                if al and al not in p['aliases']:
                    p['aliases'].append(al)
            for out, key in FIELDS:
                v = r.get(key)
                v = num(v) if out in ('km', 'lat', 'lng', 'inv') else s(v)
                if v is None:
                    continue
                if out in p and p[out] is not None and p[out] != v:
                    report['conflicts'].append({'project': pid, 'field': out, 'kept': p[out], 'kept_from': p.get(f'_{out}_from'), 'other': v, 'other_from': a})
                    continue
                p[out] = v
                p[f'_{out}_from'] = a
                if out in META_FIELDS:
                    p['m'][out] = meta_out(a, r, META_FIELDS[out])
    for pid, p in projects.items():
        for k in [k for k in p if k.startswith('_')]:
            del p[k]
        p['region'] = region_of(p.get('prov')) or region_from_id(pid)
        if p.get('status') not in STATUS:
            report['warnings'].append(f'{pid}: trạng thái {p.get("status")!r} không hợp lệ -> bỏ')
            p['status'] = None
        if p.get('lat') is not None and p.get('lng') is not None:
            if not (VN_BBOX[0] <= p['lat'] <= VN_BBOX[2] and VN_BBOX[1] <= p['lng'] <= VN_BBOX[3]):
                report['warnings'].append(f'{pid}: tọa độ ngoài lãnh thổ -> bỏ')
                p['lat'] = p['lng'] = None
            elif p.get('acc') in (None, 'unknown'):
                p['lat'] = p['lng'] = None  # tọa độ không rõ độ chính xác: không dùng
        p['owners'] = []

    # ---- sở hữu ----
    for a in order:
        for r in raw[a].get('bot_ownership', []):
            pid, t = s(r.get('project_id')), s(r.get('ticker'))
            if not pid or not t or pid not in projects:
                if pid and pid not in projects:
                    report['warnings'].append(f'ownership {a}: dự án {pid} không có trong bot_projects')
                continue
            own = {'t': t.upper(), 'legal': s(r.get('legal_owner')), 'direct': num(r.get('direct_ownership_pct')), 'indirect': num(r.get('indirect_ownership_pct')), 'econ': num(r.get('economic_ownership_pct')),
                   'cap': num(r.get('invested_capital')), 'capDef': s(r.get('invested_capital_definition')), 'cons': s(r.get('consolidation_method')), 'eff': s(r.get('ownership_effective_date')), 'end': s(r.get('ownership_end_date')),
                   'st': s(r.get('ownership_status')) or 'unknown', 'transfer': r.get('transfer_pending') if isinstance(r.get('transfer_pending'), dict) else None, 'm': meta_out(a, r, 'direct_ownership_pct'), 'agent': a}
            for k in ('direct', 'indirect', 'econ'):
                if own[k] is not None and not (0 <= own[k] <= 100):
                    report['warnings'].append(f'{pid}/{t}: tỷ lệ {k}={own[k]} ngoài 0-100 -> bỏ')
                    own[k] = None
            ex = next((o for o in projects[pid]['owners'] if o['t'] == own['t']), None)
            if ex:
                for k, v in own.items():
                    if ex.get(k) is None and v is not None:
                        ex[k] = v
                    elif v is not None and ex.get(k) != v and k in ('direct', 'indirect', 'econ', 'cap'):
                        report['conflicts'].append({'project': pid, 'owner': t, 'field': k, 'kept': ex[k], 'other': v, 'other_from': a})
            else:
                projects[pid]['owners'].append(own)

    # ---- trạm ----
    stations = {}
    for a in order:
        for r in raw[a].get('bot_toll_stations', []):
            sid, pid = s(r.get('station_id')), s(r.get('project_id'))
            if not sid or pid not in projects:
                continue
            st = stations.setdefault(sid, {'id': sid, 'p': pid, 'name': s(r.get('station_name')) or sid, 'lat': None, 'lng': None, 'acc': None, 'status': None})
            lat, lng, acc = num(r.get('latitude')), num(r.get('longitude')), s(r.get('coordinate_accuracy'))
            if lat is not None and lng is not None and acc in ('exact', 'approx_km') and st['lat'] is None and VN_BBOX[0] <= lat <= VN_BBOX[2] and VN_BBOX[1] <= lng <= VN_BBOX[3]:
                st.update(lat=lat, lng=lng, acc=acc)
            st['status'] = st['status'] or s(r.get('toll_collection_status'))

    # ---- hoạt động ----
    ops = {}
    for a in ['drvn'] + [x for x in order if x != 'drvn']:
        if a not in raw:
            continue
        for r in raw[a].get('bot_operations', []):
            pid = s(r.get('project_id'))
            per, typ, scope_ = s(r.get('reporting_period')), s(r.get('period_type')), s(r.get('observation_scope'))
            if pid not in projects or not per or typ not in PERIOD_TYPES or scope_ not in SCOPES:
                continue
            if r.get('record_kind') not in (None, 'project_total', 'station_total'):
                continue  # dòng chia sẻ doanh thu, dòng khác: không cộng để khỏi tính trùng
            if scope_ in ('consolidated', 'company_total'):
                continue  # không trộn doanh thu hợp nhất với doanh thu dự án
            m = r.get('meta') or {}
            unit = (r.get('field_meta') or {}).get('toll_revenue', {}).get('unit') or m.get('unit')
            rev = to_ty(r.get('toll_revenue'), unit)
            plan = to_ty(r.get('contractual_revenue'), (r.get('field_meta') or {}).get('contractual_revenue', {}).get('unit') or unit)
            if r.get('toll_revenue') is not None and rev is None:
                report['warnings'].append(f'ops {a} {pid} {per}: đơn vị doanh thu không rõ ({unit!r}) -> bỏ doanh thu')
            rec = {'p': pid, 's': s(r.get('station_id')), 'per': per, 'type': typ, 'scope': scope_, 'traffic': num(r.get('traffic_volume')), 'rev': rev, 'vat': r.get('vat_basis') if r.get('vat_basis') in VAT else 'unknown',
                   'plan': plan, 'planVer': s(r.get('contractual_plan_version')), 'trY': num(r.get('traffic_yoy_pct')), 'revY': num(r.get('revenue_yoy_pct')), 'm': meta_out(a, r, 'toll_revenue') if a != 'drvn' else {'src': src_key(a, r, 'toll_revenue')}, 'agent': a}
            if all(rec[k] is None for k in ('traffic', 'rev', 'plan')):
                continue
            key = (pid, rec['s'], per, typ, scope_)
            if key in ops:
                prev = ops[key]
                for k in ('traffic', 'rev', 'plan', 'planVer', 'trY', 'revY'):
                    if prev[k] is None and rec[k] is not None:
                        prev[k] = rec[k]
                    elif rec[k] is not None and prev[k] != rec[k]:
                        if k in ('traffic', 'rev', 'plan') and abs((prev[k] or 0) - rec[k]) > 1e-9 * max(1, abs(rec[k])):
                            report['conflicts'].append({'ops': list(key), 'field': k, 'kept': prev[k], 'kept_from': prev['agent'], 'other': rec[k], 'other_from': a})
                continue
            ops[key] = rec

    # ---- tài trợ vốn ----
    fin = {}
    for a in order:
        for r in raw[a].get('bot_financing', []):
            pid, d = s(r.get('project_id')), s(r.get('reporting_date'))
            if pid not in projects or not d:
                continue
            fu = (r.get('meta') or {}).get('unit') or ''
            def ty(v, _u=fu):
                return to_ty(v, _u) if num(v) is not None else None
            if fu and to_ty(1, fu) is None:
                report['warnings'].append(f'fin {a} {pid} {d}: đơn vị {fu!r} không rõ -> bỏ bản ghi')
                continue
            rec = {'p': pid, 'date': d, 'total': ty(r.get('total_investment')), 'state': ty(r.get('state_capital')), 'equity': ty(r.get('investor_equity')), 'committed': ty(r.get('committed_debt')), 'disb': ty(r.get('debt_disbursed')),
                   'out': ty(r.get('outstanding_debt')), 'prin': ty(r.get('principal_repayment')), 'int': ty(r.get('interest_payment')), 'other': ty(r.get('other_financing')), 'unclass': ty(r.get('unclassified_capital')),
                   'debtOther': ty(r.get('debt_and_other')), 'cfads': ty(r.get('cfads')), 'dscr': num(r.get('dscr')), 'm': meta_out(a, r, 'total_investment'), 'agent': a}
            # vốn vay và vốn khác: nguồn có thể ghi riêng 'debt_and_other' hoặc dùng committed_debt + other_financing
            if rec['debtOther'] is None and (rec['committed'] is not None or rec['other'] is not None):
                rec['debtOther'] = (rec['committed'] or 0) + (rec['other'] or 0)
            key = (pid, d)
            if key in fin:
                report['conflicts'].append({'fin': list(key), 'note': 'hai bản ghi cùng dự án và ngày: giữ bản ghi đầu, không trộn trường', 'dropped_total': rec.get('total'), 'from': a})
                continue
            fin[key] = rec
            sched = r.get('repayment_schedule')
    sched = []
    for a in order:
        for r in raw[a].get('bot_financing', []):
            for it in (r.get('repayment_schedule') or []):
                if s(r.get('project_id')) in projects and num(it.get('year')) is not None:
                    sched.append({'p': r['project_id'], 'y': int(it['year']), 'prin': num(it.get('principal')), 'int': num(it.get('interest'))})

    # ---- dự án mới ----
    pipe = {}
    for a in order:
        for r in raw[a].get('bot_pipeline', []):
            pid = s(r.get('project_id'))
            if pid not in projects:
                continue
            rec = {'p': pid, 'status': s(r.get('project_status')), 'capex': num(r.get('planned_capex')), 'disb': num(r.get('capex_disbursed')), 'prog': num(r.get('construction_progress_pct')), 'site': num(r.get('site_clearance_progress_pct')),
                   'planDone': s(r.get('planned_completion')), 'actDone': s(r.get('actual_completion')), 'planToll': s(r.get('planned_toll_start')), 'actToll': s(r.get('actual_toll_start')), 'm': meta_out(a, r, 'planned_capex')}
            if pid in pipe:
                for k, v in rec.items():
                    if pipe[pid].get(k) is None and v is not None:
                        pipe[pid][k] = v
            else:
                pipe[pid] = rec

    # ---- hình học ----
    geo = []
    ov_geo = (json.loads((ROOT / 'data' / 'bot' / 'overrides.json').read_text(encoding='utf-8')) if (ROOT / 'data' / 'bot' / 'overrides.json').exists() else {}).get('geo') or {}
    if 'geo' in raw:
        for f in raw['geo'].get('features', []):
            pid = s(f.get('project_id'))
            nm = s(f.get('name')) or ''
            if nm in (ov_geo.get('drop') or []) or 'corridor' in (s(f.get('geometry_scope')) or '') or 'not_project' in (s(f.get('geometry_scope')) or ''):
                continue  # tham chiếu, hành lang hoặc phạm vi chưa đối chiếu: không vẽ
            pid = (ov_geo.get('project') or {}).get(nm, pid)
            g = f.get('geometry') or {}
            if pid not in projects or g.get('type') not in ('Point', 'LineString', 'MultiLineString'):
                continue
            ft = s(f.get('feature_type'))
            if ft not in ('route', 'bridge', 'tunnel', 'toll_station', 'construction'):
                continue
            acc = s(f.get('coordinate_accuracy'))
            if acc not in ('exact', 'approx_km'):
                continue
            geo.append({'p': pid, 'type': ft, 'name': s(f.get('name')), 'geom': g, 'acc': acc, 'scope': s(f.get('geometry_scope')), 'src': s(f.get('source_id'))})
    # trạm có tọa độ riêng → thêm điểm
    for st in stations.values():
        if st['lat'] is not None and not any(g['type'] == 'toll_station' and g['name'] == st['name'] and g['p'] == st['p'] for g in geo):
            geo.append({'p': st['p'], 'type': 'toll_station', 'name': st['name'], 'geom': {'type': 'Point', 'coordinates': [st['lng'], st['lat']]}, 'acc': st['acc'], 'scope': None, 'src': None})

    # ---- công ty ----
    tick = {}
    for p in projects.values():
        for o in p['owners']:
            tick[o['t']] = tick.get(o['t'], 0) + 1
    order_t = [t for t in COMPANY_ORDER if t in tick] + sorted([t for t in tick if t not in COMPANY_ORDER], key=lambda t: -tick[t])
    companies, extra = {}, 0
    for t in order_t:
        if t in COMPANY_COLORS:
            col = COMPANY_COLORS[t]
        else:
            col = EXTRA_COLORS[extra % len(EXTRA_COLORS)]
            extra += 1
        companies[t] = {'name': t, 'color': col}

    latest = {}
    for r in ops.values():
        if r['type'] == 'month' and r['scope'] == 'project' and r['rev'] is not None:
            if r['p'] not in latest or r['per'] > latest[r['p']][0]:
                latest[r['p']] = (r['per'], r['rev'])
    for pid, p in projects.items():
        if p.get('status') is None and pid in latest and latest[pid][1] > 0 and latest[pid][0] >= '2026-07':
            p['status'] = 'tolling'
            p['m']['status'] = {'src': None, 'doc': 'Suy ra từ DRVN: có doanh thu thu phí tháng ' + latest[pid][0], 'status': 'calculated'}
    for pid, p in projects.items():
        if p.get('status') == 'tolling' and any(o.get('transfer') and o['st'] == 'owner' for o in p['owners']):
            p['status'] = 'being_transferred'
            t = next(o['transfer'] for o in p['owners'] if o.get('transfer'))
            p['m']['status'] = {'src': None, 'doc': 'Tasco chuyển nhượng cho ' + str(t.get('buyer')) + ' theo ' + str(t.get('board_resolution')) + ': ' + str(t.get('status')), 'status': 'management_guidance'}
    ov_path = ROOT / 'data' / 'bot' / 'overrides.json'
    ov = json.loads(ov_path.read_text(encoding='utf-8')) if ov_path.exists() else {}
    for pid, name in (ov.get('display') or {}).items():
        if pid in projects:
            projects[pid]['name'] = name
    for pid, prov in (ov.get('province') or {}).items():
        if pid in projects and not projects[pid].get('prov'):
            projects[pid]['prov'] = prov
            projects[pid]['region'] = region_of(prov) or projects[pid].get('region')
    gantt = []
    for g in (ov.get('pipeline_gantt') or []):
        if g.get('p') not in projects:
            report['warnings'].append(f"gantt: dự án {g.get('p')} không có -> bỏ")
            continue
        for k in ('build', 'op'):
            for kk in ('start', 'end'):
                v = (g.get(k) or {}).get(kk)
                if v is not None and not re.fullmatch(r'\d{4}(-\d{2}(-\d{2})?)?', str(v)):
                    raise SystemExit(f"gantt {g['p']}: ngày {v!r} sai định dạng")
        gantt.append(g)
    plist = sorted(projects.values(), key=lambda p: (-(p.get('inv') or 0), p['id']))
    for p in plist:
        p.pop('agents', None)
        p['aliases'] = [x for x in p['aliases'] if x and x != p.get('name')]
        if not p.get('name'):
            report['warnings'].append(f'{p["id"]}: thiếu tên dự án')
            p['name'] = p['id']

    # ---- cơ cấu vốn bổ sung (capital.json): lớp D.cap, không thay fin/ops cũ ----
    cap_raw = raw.get('capital') or {}
    CAPMAP = [('total', 'total_funding_bn'), ('state', 'state_capital_bn'), ('equity', 'equity_funding_bn'), ('bcc', 'bcc_funding_bn'), ('other', 'other_funding_bn'),
              ('debtOther', 'debt_and_other_combined_bn'), ('investor', 'investor_funding_total_bn'), ('limit', 'committed_credit_limit_bn'), ('paidEq', 'paid_in_equity_bn'),
              ('eqTarget', 'equity_target_as_reported_bn'), ('totalRef', 'total_reference_bn'), ('outBank', 'outstanding_bank_debt_bn'), ('outBcc', 'outstanding_bcc_bn'),
              ('outBonds', 'outstanding_bonds_bn'), ('charter', 'paid_in_charter_capital_spv_bn'), ('est', 'estimated_outstanding_bcc_bn'), ('round', 'rounding_difference_bn')]
    STACKMAP = {'state_capital_bn': 'state', 'equity_funding_bn': 'equity', 'planned_debt_bn': 'debt', 'debt_funding_bn': 'debt', 'bcc_funding_bn': 'bcc', 'other_funding_bn': 'other',
                'debt_and_other_combined_bn': 'debtOther', 'investor_funding_total_bn': 'investor'}
    cap = []
    for r in cap_raw.get('records', []):
        pid = s(r.get('project_id'))
        if pid not in projects:
            report['warnings'].append(f"cap {r.get('record_id')}: dự án {pid} không có -> bỏ")
            continue
        c = {'id': r.get('record_id'), 'p': pid, 'kind': r.get('record_kind'), 'use': r.get('default_use'), 'version': r.get('version_status'), 'period': r.get('period'),
             'periodLabel': r.get('period_label') or r.get('equity_period_label'), 'planDate': r.get('plan_version_date'), 'disclosed': r.get('disclosure_date'), 'dataType': r.get('data_type'),
             'basis': r.get('basis'), 'entity': r.get('project_entity'), 'scope': r.get('financing_scope'), 'status': r.get('capital_breakdown_status'), 'state_': None}
        c.pop('state_')
        for k, key in CAPMAP:
            c[k] = r.get(key)
        pd_ = r.get('planned_debt_bn')
        c['debt'] = pd_ if pd_ is not None else r.get('debt_funding_bn')
        c['stack'] = [STACKMAP[x] for x in (r.get('stack_fields') or []) if x in STACKMAP]
        for x in (r.get('stack_fields') or []):
            if x not in STACKMAP:
                report['warnings'].append(f"cap {c['id']}: stack_fields {x!r} không nhận diện -> bỏ")
        c['totalQual'] = r.get('total_qualifier')
        c['creditDate'] = r.get('credit_contract_date')
        c['lenders'] = r.get('lenders')
        c['stateParts'] = [{'component': x.get('component'), 'value': x.get('value'), 'use': x.get('use')} for x in r['state_components_bn']] if r.get('state_components_bn') else None
        c['src'] = [x for x in (r.get('source_ids') or []) if x in sources]
        for x in (r.get('source_ids') or []):
            if x not in sources:
                report['warnings'].append(f"cap {c['id']}: nguồn {x} không có trong D.sources (ref_only/thiếu)")
        c['loc'] = r.get('source_locator')
        c['verify'] = r.get('verification_status')
        c['note'] = r.get('notes')
        cap.append(c)
    dc = cap_raw.get('deoca_capex')
    capex = (dict(dc, p=dc.get('project_id')) if isinstance(dc, dict) else dc)
    updates = [dict(u, p=u.get('project_id')) for u in cap_raw.get('project_updates', [])]
    for u in updates:
        p = projects.get(u['p'])
        if not p:
            report['warnings'].append(f"cap update {u.get('update_id')}: dự án {u['p']} không có")
            continue
        if u.get('update_id') == 'P01':
            p['status'] = u.get('project_status') or p.get('status')
            p['m']['status'] = {'src': u.get('source_id') if u.get('source_id') in sources else None, 'doc': 'Trang dự án CII: ' + str(u.get('status_from_source')), 'page': u.get('source_page'), 'date': u.get('construction_start_actual'), 'pub': None, 'def': u.get('notes'), 'status': 'primary_verified'}
            if p.get('km') is None and u.get('length_km') is not None:
                p['km'] = u['length_km']
            if u['p'] in pipe:
                pipe[u['p']]['status'] = 'under_construction'
                pipe[u['p']]['note'] = 'Khởi công 29/08/2026 (thực tế); khai thác đầu 2029 là dự kiến, không lấy khởi công làm ngày bắt đầu thu phí.'
        elif u.get('update_id') == 'P02':
            if u.get('total') is not None:
                p['inv'] = u['total']
            if u.get('length_km') is not None:
                p['km'] = u['length_km']
            p['invNote'] = 'Chỉ phần cầu 1,599 km, không gồm đường dẫn NSNN'
        elif u.get('update_id') == 'P03':
            p.setdefault('invVersions', []).append({'date': u.get('contract_date') or u.get('data_period'), 'total': u.get('total'), 'src': u.get('source_id'), 'note': u.get('notes')})
    out = {'updated': '2026-12-15', 'companyOrder': order_t, 'companies': companies, 'sources': sources, 'projects': plist,
           'stations': list(stations.values()), 'stationName': {k: v['name'] for k, v in stations.items()},
           'ops': [{k: v for k, v in r.items() if k != 'agent'} for r in ops.values()], 'fin': [{k: v for k, v in r.items() if k != 'agent'} for r in fin.values()],
           'sched': sched, 'pipe': list(pipe.values()), 'geo': geo, 'gantt': gantt,
           'cap': cap, 'capex': capex, 'capGaps': cap_raw.get('gaps', []), 'charterNote': cap_raw.get('spv_charter_note'), 'updates': updates}
    for p in plist:
        for o in p['owners']:
            o.pop('agent', None)
    return out


def main():
    out = build()
    OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    OUT_JSON.write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    OUT_JS.write_text('/* Sinh bởi scripts/build_bot_data.py từ data/bot/sources/*.json: không sửa tay. */\nwindow.BOT_DATA = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
    REPORT.write_text(json.dumps(report, ensure_ascii=False, indent=1), encoding='utf-8')
    print(f"projects={len(out['projects'])} stations={len(out['stations'])} ops={len(out['ops'])} fin={len(out['fin'])} pipe={len(out['pipe'])} geo={len(out['geo'])} conflicts={len(report['conflicts'])} warnings={len(report['warnings'])}")


if __name__ == '__main__':
    sys.exit(main())
