#!/usr/bin/env python3
"""RE Company Explorer (Bat-dong-san › Doanh nghiệp & Quỹ đất, BĐS dân dụng).

  python scripts/build_re_explorer.py                  # kiểm QA + ghi data/re-explorer.js, data/re-explorer-qa.json
  python scripts/build_re_explorer.py --check          # chỉ kiểm (vẫn ghi re-explorer-qa.json)
  python scripts/build_re_explorer.py --merge-staging  # gộp data/realestate/explorer/staging/*.json vào các bảng rồi build
  python scripts/build_re_explorer.py --derive-custom  # dựng company_custom_metrics từ segment/sales/debt đã có, rồi build
  python scripts/build_re_explorer.py --seed [--force] # dựng companies/projects/project_ownership/data_sources từ bản đồ

Hợp đồng dữ liệu: data/realestate/explorer/SCHEMA.md. Đặc tả: Bat-dong-san/RE_COMPANY_EXPLORER_SPEC.md (mục VIII).
Đầu ra: data/re-explorer.js (window.RE_EXPLORER = {tables, qa, meta}) + data/re-explorer-qa.json.
Bảng thiếu/rỗng được chấp nhận (do agent khác sở hữu). Có lỗi chặn (error) thì KHÔNG ghi data/re-explorer.js.
"""
import argparse, datetime as dt, json, math, re, sys, unicodedata
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import re_explorer_overlay as overlay  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
DIR = ROOT / 'data/realestate/explorer'
OUT = ROOT / 'data/re-explorer.js'
QA_OUT = ROOT / 'data/re-explorer-qa.json'
MAP_SRC = ROOT / 'data/realestate/map/du-lieu-ban-do-bds-dan-dung.json'
LISTING = ROOT / 'data/realestate/map/listing.json'

TABLES = ['companies', 'projects', 'project_ownership', 'project_inventory_snapshots', 'project_legal_milestones',
          'project_sales_metrics', 'company_financials', 'company_segment_financials', 'company_debt_schedule',
          'company_market_metrics', 'data_sources', 'company_custom_metrics', 'project_products']
AUTO_TABLES = {'company_financials', 'company_market_metrics'}  # sinh tự động: staging chỉ nạp cột nhập tay qua overlay (scripts/re_explorer_overlay.py)
KEYS = {
    'companies': ('ticker',), 'projects': ('project_id',), 'project_ownership': ('project_id', 'ticker', 'entity'),
    'project_inventory_snapshots': ('project_id', 'period', 'source_id', 'definition'),
    'project_legal_milestones': ('project_id', 'milestone', 'date', 'doc_no'),
    'project_sales_metrics': ('ticker', 'project_id', 'period', 'basis', 'metric'),
    'company_financials': ('ticker', 'period', 'basis'),
    'company_segment_financials': ('ticker', 'period', 'basis', 'segment'),
    'company_debt_schedule': ('ticker', 'instrument', 'code', 'maturity_date', 'period'),
    'company_market_metrics': ('ticker', 'as_of'), 'data_sources': ('source_id',),
    'company_custom_metrics': ('ticker', 'period', 'basis', 'metric_key', 'label'),
    'project_products': ('project_id', 'period', 'product_type', 'product_label', 'source_id')}
PRODUCT_TYPES = {'apartment', 'lowrise', 'villa', 'shophouse', 'land_plot', 'condotel', 'social_housing', 'commercial', 'other', 'total'}
PRODUCT_NUM = ['units_total', 'units_launched', 'units_sold', 'units_remaining', 'units_unlaunched', 'nsa_m2', 'avg_price_mn_m2']

CORE21 = ['VHM', 'NVL', 'KDH', 'NLG', 'DXG', 'PDR', 'DIG', 'CEO', 'HDG', 'HDC', 'NTL', 'TCH', 'VPI', 'AGG', 'TAL', 'KOS', 'NRC', 'SCR', 'LDG', 'DPG', 'NBB']
EXTRA = ['SJS', 'IJC', 'KHG', 'HQC', 'HPX', 'NHA', 'TIG', 'CRE', 'DXS', 'VRE', 'QCG']
UNIVERSE = CORE21 + EXTRA
PERIOD_MAX_ACTUAL = '2026-Q3'
DTYPES = {'actual', 'calculated', 'estimate', 'forecast'}
SEGMENTS = {'apartment', 'lowrise', 'township', 'resort', 'social_housing', 'mixed', 'unknown'}
CATS = {'operating', 'legal_ready', 'legal_pending', 'proposed', 'jv'}
STATUSES = {'selling', 'construction', 'legal_pending', 'proposed', 'historical', 'record_only'}
RELATIONS = {'direct', 'subsidiary', 'jv', 'associate', 'bcc', 'registered_developer'}
OWN_SUM = {'direct', 'subsidiary', 'registered_developer'}
SALE_BASIS = {'deposit', 'spa', 'handed_over', 'recognised'}
MILESTONES = {'investment_policy', 'master_plan_1_2000', 'master_plan_1_500', 'land_allocation', 'land_levy', 'construction_permit',
              'groundbreaking', 'eligible_to_sell', 'handover', 'title_deed'}
MSTATUS = {'done', 'in_progress', 'planned', 'blocked'}
SALES_METRICS = {'launch_units', 'presales_bn', 'presales_units', 'handover_units', 'handover_bn', 'unbilled_bn', 'asp_mn_m2',
                 'absorption', 'cash_collected_bn', 'land_levy_paid_bn'}
SEG_NAMES = {'property_sale', 'bulk_sale', 'leasing', 'service', 'construction', 'brokerage', 'other'}
VN_BOX = (8.0, 23.5, 102.0, 110.0)
INV_NUM = ['units_launched', 'units_sold', 'units_remaining', 'units_unlaunched', 'nsa_sold_m2', 'sold_value_bn', 'asp_mn_m2', 'unbilled_bn', 'handed_over_units']
FIN_NUM = ['revenue_bn', 'gross_profit_bn', 'npat_parent_bn', 'total_assets_bn', 'equity_bn', 'cash_bn', 'debt_bank_bn', 'debt_bond_bn',
           'net_debt_bn', 'buyer_prepay_bn', 'inventory_bn', 'inv_wip_bn', 'inv_finished_bn', 'inv_land_bn', 'unearned_rev_bn',
           'cfo_bn', 'cfi_bn', 'capex_bn', 'capitalized_interest_bn', 'roe', 'roa', 'st_invest_bn', 'debt_total_bn', 'fcf_bn', 'net_debt_equity']
FIN_SIGNED = {'revenue_bn', 'capex_bn', 'fcf_bn', 'net_debt_equity', 'gross_profit_bn', 'npat_parent_bn', 'net_debt_bn', 'cfo_bn', 'cfi_bn', 'roe', 'roa', 'equity_bn'}  # được âm
GDV_COLS = ('gdv_bn', 'gdv_data_type', 'gdv_source_id', 'gdv_as_of')
# company_custom_metrics suy ra từ bảng đã có (không nhập số mới). metric_key khớp companies.custom_metrics (spec mục VII).
CM_SEG_RULES = [  # (ticker, segment, metric_key, nhãn, đơn vị)
    ('DXG', 'brokerage', 'brokerage_revenue', 'Doanh thu môi giới', 'tỷ đồng'),
    ('CRE', 'brokerage', 'brokerage_revenue', 'Doanh thu môi giới', 'tỷ đồng'),
    ('DXS', 'brokerage', 'brokerage_revenue', 'Doanh thu môi giới', 'tỷ đồng'),
    ('VHM', 'bulk_sale', 'bulk_sale', 'Doanh thu bán buôn dự án (bulk sale)', 'tỷ đồng'),
    ('HDG', 'other', 'energy_segment', 'Doanh thu mảng năng lượng', 'tỷ đồng'),
    ('DIG', 'other', 'building_materials', 'Doanh thu hàng hóa, vật liệu xây dựng', 'tỷ đồng'),
    ('VRE', 'leasing', 'leasing_revenue', 'Doanh thu cho thuê', 'tỷ đồng')]
CM_SALES_RULES = [  # (ticker, metric trong project_sales_metrics, cấp, metric_key, nhãn, đơn vị)
    ('VHM', 'unbilled_bn', 'company', 'unbilled_bookings', 'Doanh số chưa ghi nhận (cuối kỳ)', 'tỷ đồng'),
    ('KDH', 'land_levy_paid_bn', 'company', 'land_levy_paid', 'Tiền sử dụng đất đã nộp', 'tỷ đồng'),
    ('NVL', 'handover_units', 'project', 'handover_by_project', 'Bàn giao: {project}', 'căn')]


def derive_custom_metrics(d=None):
    """Dựng company_custom_metrics từ company_segment_financials, project_sales_metrics, company_debt_schedule. Không bịa số."""
    d = d or DIR
    name = {p['project_id']: p.get('name') or p['project_id'] for p in load('projects', d)}
    out = []

    def row(r, key, label, unit, **extra):
        out.append({'ticker': r['ticker'], 'period': r['period'], 'basis': r.get('basis'), 'metric_key': key, 'label': label, 'value': extra.pop('value'),
                    'unit': unit, 'data_type': r.get('data_type') or 'actual', 'published': r.get('published'), 'source_id': r.get('source_id'),
                    'definition': r.get('definition'), 'page': r.get('page'), 'quote': r.get('quote'), 'note': extra.pop('note', r.get('note')), **extra})
    for r in load('company_segment_financials', d):
        for t, sg, key, label, unit in CM_SEG_RULES:
            if r.get('ticker') == t and r.get('segment') == sg and r.get('revenue_bn') is not None:
                row(r, key, label, unit, value=r['revenue_bn'])
    for r in load('project_sales_metrics', d):
        if r.get('data_type') == 'forecast' or r.get('value') is None:
            continue
        for t, m, lv, key, label, unit in CM_SALES_RULES:
            if r.get('ticker') == t and r.get('metric') == m and bool(r.get('project_id')) == (lv == 'project'):
                row(r, key, label.format(project=name.get(r.get('project_id'))), unit, value=r['value'], project_id=r.get('project_id') or None)
    nvl = [r for r in load('company_debt_schedule', d) if r.get('ticker') == 'NVL' and r.get('instrument') == 'bond' and r.get('restructured') is True and r.get('outstanding_bn') is not None]
    if nvl:  # chỉ khi nguồn đã gắn cờ tái cơ cấu = true
        for per in sorted({r['period'] for r in nvl}):
            g = [r for r in nvl if r['period'] == per]
            row(g[0], 'restructured_bonds', 'Trái phiếu đã tái cơ cấu (dư nợ)', 'tỷ đồng', value=round(sum(r['outstanding_bn'] for r in g), 3),
                note='Tổng dư nợ các dòng trái phiếu có restructured = true trong company_debt_schedule.')
    cur = {tuple(str(r.get(k)) for k in KEYS['company_custom_metrics']): r for r in load('company_custom_metrics', d)}
    for r in out:
        cur[tuple(str(r.get(k)) for k in KEYS['company_custom_metrics'])] = {k: v for k, v in r.items() if v is not None or k in ('value',)}
    save('company_custom_metrics', list(cur.values()), d)
    print(f'company_custom_metrics: {len(cur)} dòng')


PERIOD_RE = re.compile(r'^(\d{4})(?:-Q([1-4]))?$')


# ---------- tiện ích ----------
def load(name, d=None):
    p = (d or DIR) / f'{name}.json'
    if not p.exists():
        return []
    j = json.loads(p.read_text(encoding='utf-8'))
    rows = j.get('rows', []) if isinstance(j, dict) else j
    return norm_rows(rows) if isinstance(rows, list) else []


PERIOD_ALT = re.compile(r'^(\d{4})\s*Q([1-4])$')


def norm_rows(rows):
    """Chuẩn hóa kỳ '2026Q3' -> '2026-Q3' (bảng sinh tự động có thể dùng dạng không gạch)."""
    for r in rows:
        if isinstance(r, dict) and isinstance(r.get('period'), str):
            m = PERIOD_ALT.match(r['period'])
            if m:
                r['period'] = f'{m[1]}-Q{m[2]}'
    return rows


def load_wrapper_sources(name, d=None):
    """Bảng sinh tự động có thể kèm danh sách `sources` ở cấp bảng: gộp vào data_sources khi dựng."""
    p = (d or DIR) / f'{name}.json'
    if not p.exists():
        return []
    j = json.loads(p.read_text(encoding='utf-8'))
    return [s for s in (j.get('sources') or []) if isinstance(s, dict)] if isinstance(j, dict) else []


def save(name, rows, d=None):
    d = d or DIR
    d.mkdir(parents=True, exist_ok=True)
    (d / f'{name}.json').write_text(json.dumps({'table': name, 'rows': rows}, ensure_ascii=False, indent=1) + '\n', encoding='utf-8', newline='\n')


def fin(v):
    return isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v)


def pkey(p):
    """'2026-Q3' -> (2026, 3); '2026' -> (2026, 4); sai định dạng -> None."""
    m = PERIOD_RE.match(str(p or ''))
    if not m:
        return None
    return int(m[1]), int(m[2]) if m[2] else 4


def period_end(p):
    k = pkey(p)
    if not k:
        return None
    return {1: f'{k[0]}-03-31', 2: f'{k[0]}-06-30', 3: f'{k[0]}-09-30', 4: f'{k[0]}-12-31'}[k[1]]


# ---------- seed từ bản đồ ----------
PROV_FIX = {'TP.HCM': 'Thành phố Hồ Chí Minh', 'Hà Nội': 'Thành phố Hà Nội', 'Hải Phòng': 'Thành phố Hải Phòng', 'Đà Nẵng': 'Thành phố Đà Nẵng',
            'Cần Thơ': 'Thành phố Cần Thơ', 'Huế': 'Thành phố Huế'}
REGION = {}
for _r, _l in (('N', ['Hà Nội', 'Hải Phòng', 'Quảng Ninh', 'Hưng Yên', 'Phú Thọ', 'Bắc Ninh', 'Thái Nguyên', 'Ninh Bình']),
               ('C', ['Thanh Hóa', 'Đà Nẵng', 'Huế', 'Gia Lai', 'Khánh Hòa', 'Lâm Đồng']),
               ('S', ['TP.HCM', 'Đồng Nai', 'Tây Ninh', 'Cần Thơ', 'An Giang'])):
    for _p in _l:
        REGION[_p] = _r
SEG_MAP = [('apartment', r'^Căn hộ$'), ('lowrise', r'thấp tầng'), ('social_housing', r'xã hội'), ('resort', r'nghỉ dưỡng'),
           ('township', r'^Đô thị'), ('mixed', r'hỗn hợp')]
# thứ tự quan trọng; chỉ gán khi nhãn trạng thái của nguồn nói rõ
STATE_MAP = [('historical', r'lịch sử|chuyển nhượng|thay đổi quyền lợi'),
             ('record_only', r'kế hoạch|tồn kho'),
             ('construction', r'thi công|triển khai|đang phát triển|khởi công'),
             ('selling', r'mở bán|bàn giao|doanh thu|doanh số|ra mắt|đưa ra thị trường|gpbh|đủ điều kiện bán|hoàn thành|cấp sổ|vận hành'),
             ('legal_pending', r'gpmb|pháp lý|quy hoạch|chủ trương|hồ sơ đầu tư|lựa chọn nhà đầu tư|chuẩn bị đầu tư|thủ tục|gpxd')]
# (regex vai trò, (relation, consolidated)); vai trò không khớp -> relation null (chưa xác định, không cộng tổng)
REL_MAP = [(r'chủ đầu tư công bố|^danh mục doanh nghiệp$|^danh mục hợp nhất$', ('direct', None)),
           (r'^có trong bctc hợp nhất$|qua pháp nhân', ('subsidiary', True)),
           (r'hợp tác đầu tư|liên danh|chủ đầu tư/hợp tác', ('jv', False)),
           (r'lợi ích kinh tế', ('registered_developer', None))]
GROUP_MAP = {'mega': ['VHM', 'NVL'], 'south': ['KDH', 'NLG', 'DXG', 'PDR', 'AGG', 'HQC', 'SCR'], 'north': ['CEO', 'HDC', 'NTL', 'VPI', 'TCH', 'HDG'],
             'province': ['DIG', 'IJC', 'LDG', 'NBB', 'KHG', 'TAL', 'DPG', 'NRC'], 'brokerage': ['CRE', 'DXS'], 'leasing': ['VRE']}
NAMES = {'VHM': 'Công ty CP Vinhomes', 'NVL': 'Công ty CP Tập đoàn Đầu tư Địa ốc No Va', 'KDH': 'Công ty CP Đầu tư và Kinh doanh Nhà Khang Điền',
         'NLG': 'Công ty CP Đầu tư Nam Long', 'DXG': 'Công ty CP Tập đoàn Đất Xanh', 'PDR': 'Công ty CP Phát triển Bất động sản Phát Đạt',
         'DIG': 'Tổng công ty Cổ phần Đầu tư Phát triển Xây dựng (DIC Corp)', 'CEO': 'Công ty CP Tập đoàn C.E.O', 'HDG': 'Công ty CP Tập đoàn Hà Đô',
         'HDC': 'Công ty CP Phát triển Nhà Bà Rịa - Vũng Tàu (Hodeco)', 'NTL': 'Tổng công ty Cổ phần Từ Liêm', 'TCH': 'Công ty CP Đầu tư Dịch vụ Tài chính Hoàng Huy',
         'VPI': 'Công ty CP Đầu tư Văn Phú - Invest', 'AGG': 'Công ty CP Đầu tư và Phát triển Bất động sản An Gia', 'TAL': 'Công ty CP Tập đoàn Taseco Land',
         'KOS': 'Công ty CP KOSY', 'NRC': 'Công ty CP Tập đoàn Bất động sản Netland', 'SCR': 'Công ty CP Địa ốc Sài Gòn Thương Tín',
         'LDG': 'Công ty CP Đầu tư LDG', 'DPG': 'Công ty CP Tập đoàn Đạt Phương', 'NBB': 'Công ty CP Đầu tư Năm Bảy Bảy', 'DXS': 'Công ty CP Dịch vụ Bất động sản Đất Xanh',
         'VIC': 'Tập đoàn Vingroup - Công ty CP', 'BCM': 'Tổng công ty Đầu tư và Phát triển Công nghiệp (Becamex IDC)', 'HHS': 'Công ty CP Đầu tư Dịch vụ Hoàng Huy',
         'CII': 'Công ty CP Đầu tư Hạ tầng Kỹ thuật TP.HCM', 'HPX': 'Công ty CP Đầu tư Hải Phát', 'QCG': 'Công ty CP Quốc Cường Gia Lai',
         'SJS': 'Công ty CP Đầu tư Phát triển Đô thị và Khu công nghiệp Sông Đà', 'IJC': 'Công ty CP Phát triển Hạ tầng Kỹ thuật (Becamex IJC)',
         'KHG': 'Công ty CP Tập đoàn Khải Hoàn Land', 'HQC': 'Công ty CP Tư vấn - Thương mại - Dịch vụ Địa ốc Hoàng Quân',
         'NHA': 'Tổng công ty Đầu tư Phát triển Nhà và Đô thị Nam Hà Nội', 'TIG': 'Công ty CP Tập đoàn Đầu tư Thăng Long',
         'CRE': 'Công ty CP Bất động sản Thế Kỷ', 'VRE': 'Công ty CP Vincom Retail'}  # KSF, CRV: chưa chắc tên -> null
CUSTOM = {'VHM': ['bulk_sale', 'unbilled_bookings', 'vic_registered_interest'], 'NVL': ['restructured_bonds', 'legal_unblocking', 'handover_by_project'],
          'KDH': ['hcm_landbank', 'land_levy_paid'], 'NLG': ['jv_presales', 'jv_associate_income'], 'DXG': ['brokerage_revenue', 'gem_sky_world'],
          'PDR': ['project_transfer_revenue'], 'DIG': ['resort_projects', 'building_materials'], 'CEO': ['phu_quoc_hanoi_landbank'], 'HDG': ['energy_segment'],
          'VRE': ['leasing_gfa', 'occupancy_rate', 'leasing_revenue'], 'CRE': ['brokerage_transactions', 'brokerage_revenue'], 'DXS': ['brokerage_transactions', 'brokerage_revenue']}
PARENT = {'VHM': 'VIC', 'DXS': 'DXG'}
DOC_TYPES = [('BCTN', r'thường niên'), ('BCTC', r'bctc|báo cáo tài chính'), ('IR', r'earnings|presentation|\bir\b|kết quả kinh doanh|bản tin'),
             ('CBTT', r'cbtt|công bố thông tin|nghị quyết|đhđcđ|kế hoạch kinh doanh|dự thảo')]


def first(rules, text):
    for k, rx in rules:
        if re.search(rx, text or '', re.I):
            return k
    return None


def q_of(date_s):
    m = re.match(r'^(\d{4})-(\d{2})', str(date_s or ''))
    return f'{m[1]}-Q{(int(m[2]) + 2) // 3}' if m else None


def seed(force=False):
    exist = [t for t in ('companies', 'projects', 'project_ownership', 'data_sources') if (DIR / f'{t}.json').exists()]
    if exist and not force:
        print('Đã có', exist, '- dùng --force để ghi đè (sẽ mất dữ liệu gộp từ staging).')
        return 1
    d = json.loads(MAP_SRC.read_text(encoding='utf-8'))
    lst = json.loads(LISTING.read_text(encoding='utf-8'))
    reviewed = d['metadata']['reviewed_on']
    P = {p['id']: p for p in d['projects']}

    def top(pid):
        seen = set()
        while P[pid].get('parent') in P and pid not in seen:
            seen.add(pid)
            pid = P[pid]['parent']
        return pid
    obs_pct = {o['project_id']: o for o in d['observations'] if o['metric'].startswith('Lợi ích kinh tế hiệu dụng') and o['unit'] == '%'}
    rel_by = {}
    for r in d['relations']:
        rel_by.setdefault((r['project_id'], r['ticker']), r)
    projects, own = [], []
    for p in d['projects']:
        pid = p['id']
        prov = PROV_FIX.get(p['province'], p['province']) if p['province'] else None
        segment = first(SEG_MAP, p['segment']) or 'unknown'
        status = first(STATE_MAP, p['state']) or 'record_only'
        has_xy = p.get('latitude') is not None and p.get('longitude') is not None
        coord_status = 'verified' if (has_xy and p.get('coord_source')) else ('unverified' if p.get('province') else 'missing')
        relation, consolidated = None, None
        for rx, rv in REL_MAP:
            if re.search(rx, p['role'], re.I):
                relation, consolidated = rv
                break
        cat = 'jv' if relation in ('jv', 'associate', 'bcc') else ('operating' if status == 'selling' else ('legal_pending' if status == 'legal_pending' else None))
        tid = top(pid)
        projects.append({
            'project_id': pid, 'name': p['name'], 'ticker': p['ticker'], 'parent_id': p.get('parent'), 'top_id': tid, 'is_subproject': tid != pid,
            'segment': segment, 'segment_raw': p['segment'], 'province': prov, 'province_old': None, 'district_old': None, 'locality': p['locality'],
            'region': REGION.get(p['province']), 'category': cat, 'status': status, 'status_raw': p['state'],
            'land_ha': p['area_ha'], 'area_scope': p['area_scope'], 'area_source_id': p.get('area_source_id'),
            'units_total': None, 'nsa_m2': None, 'gfa_m2': None,
            'lat': p.get('latitude'), 'lon': p.get('longitude'), 'coord_status': coord_status, 'coord_source': p.get('coord_source'),
            'coord_note': None if coord_status == 'verified' else f"Bản đồ chỉ xác nhận cấp tỉnh (location_precision={p.get('location_precision')}), chưa xác minh vị trí chính xác",
            'location_precision': p.get('location_precision'), 'handover_expected_year': None, 'as_of': p['as_of'], 'source_ids': p['source_ids'],
            'display_group': p.get('display_group'), 'note': p['note']})
        rel = rel_by.get((pid, p['ticker']))
        ob = obs_pct.get(pid)
        row = {'project_id': pid, 'ticker': p['ticker'], 'entity': p['ticker'], 'relation': relation,
               'interest_pct': ob['value'] if ob else None, 'consolidated': consolidated,
               'period': (ob['period'][:4] + '-' + ob['period'][4:]) if ob and re.match(r'^\d{4}Q\d$', ob['period']) else None,
               'effective_from': None, 'effective_to': None, 'role_raw': p['role'], 'source_id': (p['source_ids'] or [None])[0], 'note': p['note']}
        if rel:
            row['entity'] = rel['legal_or_related_entity']
            row['effective_from'], row['effective_to'] = rel['effective_from'], rel['effective_to']
            row['source_id'] = rel['source_id']
            row['note'] = (row['note'] or '') + ' | Quan hệ: ' + rel['note']
            if 'liên kết' in rel['role'].lower():
                row['relation'], row['consolidated'] = 'associate', False
        own.append(row)
    for r in d['relations']:  # quan hệ của mã khác mã chính của dự án (hồ sơ HDG - NTL NO11)
        if r['ticker'] != P[r['project_id']]['ticker']:
            own.append({'project_id': r['project_id'], 'ticker': r['ticker'], 'entity': r['legal_or_related_entity'], 'relation': 'jv', 'interest_pct': None,
                        'consolidated': None, 'period': None, 'effective_from': r['effective_from'], 'effective_to': r['effective_to'],
                        'role_raw': r['role'], 'source_id': r['source_id'], 'note': r['note']})
    srcs = []
    for s in d['sources']:
        pub = s['publication_or_observation']
        ok = bool(re.match(r'^\d{4}(-\d{2}){0,2}$', pub))
        pre = s['source_id'].split('_')[0]
        srcs.append({'source_id': s['source_id'], 'title': s['source_name'], 'publisher': pre if pre in NAMES else None,
                     'doc_type': first(DOC_TYPES, s['source_name'].lower()) or ('news' if s['tier'] == 'secondary' else None),
                     'tier': s['tier'], 'url': s['url'], 'published': pub if ok else None, 'accessed': reviewed,
                     'note': None if ok else 'Mốc nguồn ghi: ' + pub})
    mapc = {c['ticker']: c for c in d['companies']}
    in_map = {p['ticker'] for p in d['projects']}
    grp = {t: g for g, ts in GROUP_MAP.items() for t in ts}
    companies = []
    for t in list(dict.fromkeys(UNIVERSE + list(mapc))):
        c = mapc.get(t, {})
        companies.append({'ticker': t, 'name': NAMES.get(t), 'exchange': lst['exchange'].get(t), 'group': grp.get(t, 'other'), 'parent_ticker': PARENT.get(t),
                          'report': 'consolidated', 'custom_metrics': CUSTOM.get(t, []), 'in_map': t in in_map, 'in_universe': t in UNIVERSE,
                          'scope': c.get('scope'), 'note': c.get('next_check')})
    save('companies', companies)
    save('projects', projects)
    save('project_ownership', own)
    save('data_sources', srcs)
    print(f'seed: companies {len(companies)}, projects {len(projects)}, project_ownership {len(own)}, data_sources {len(srcs)}')
    return 0


# ---------- gộp staging ----------
def _merge_row(t, old, new):
    """Gộp một dòng staging vào dòng cũ cùng khóa: trường mới khác rỗng ghi đè; projects.source_ids hợp (union) chứ không ghi đè."""
    if old is None:
        return new
    m = {**old, **{x: y for x, y in new.items() if y not in (None, '', [])}}
    if t == 'projects':
        ids = list(old.get('source_ids') or [])
        ids += [i for i in (new.get('source_ids') or []) if i not in ids]
        if ids:
            m['source_ids'] = ids
    return m


def _dedupe_debt(rows, new_rows):
    """Dòng trái phiếu mới có mã thay dòng tổng hợp cũ (code null) trùng ticker, loại công cụ, tháng đáo hạn, dư nợ (sai số 0,5%) và tiền tệ."""
    drop = set()
    for n in new_rows:
        if not n.get('code') or n.get('outstanding_bn') is None:
            continue
        for i, r in enumerate(rows):
            if r is n or r.get('code') or r.get('ticker') != n.get('ticker') or r.get('instrument') != n.get('instrument'):
                continue
            if str(r.get('maturity_date'))[:7] != str(n.get('maturity_date'))[:7] or (r.get('currency') or 'VND') != (n.get('currency') or 'VND'):
                continue
            a, b = r.get('outstanding_bn'), n['outstanding_bn']
            if a is not None and abs(a - b) <= 0.005 * abs(b):
                drop.add(i)
    return [r for i, r in enumerate(rows) if i not in drop], len(drop)


def _fullness(s):
    return sum(1 for v in s.values() if v not in (None, '', []))


def merge_products(files, d):
    """Gộp staging bảng project_products (file dạng {table, rows, data_sources, ...}). Trả (số dòng nạp, danh sách dòng loại, cảnh báo nguồn)."""
    srcs = {s['source_id']: s for s in load('data_sources', d) if s.get('source_id')}
    warns, staged_src, staged_rows = [], {}, []
    for f in files:
        j = json.loads(f.read_text(encoding='utf-8'))
        if not isinstance(j, dict) or j.get('table') != 'project_products':
            continue
        for s in j.get('data_sources') or []:
            sid = s.get('source_id')
            if not sid:
                continue
            if sid in staged_src and staged_src[sid] != s:
                keep = s if _fullness(s) > _fullness(staged_src[sid]) else staged_src[sid]
                warns.append(f'nguồn {sid} khác nội dung giữa các file staging (nay {f.name}); giữ bản đầy đủ hơn')
                staged_src[sid] = keep
            else:
                staged_src.setdefault(sid, s)
        staged_rows += [(f.name, r) for r in j.get('rows') or []]
    for sid, s in staged_src.items():
        old = srcs.get(sid)
        if old is not None and old != s:
            if _fullness(s) > _fullness(old):
                srcs[sid] = s
            warns.append(f'nguồn {sid} đã có trong data_sources với nội dung khác; giữ bản đầy đủ hơn ({"mới" if srcs[sid] is s else "cũ"})')
        elif old is None:
            srcs[sid] = s
    pids = {p.get('project_id') for p in load('projects', d)}
    cur = {tuple(str(r.get(k)) for k in KEYS['project_products']): r for r in load('project_products', d)}
    rejected, ok = [], 0
    norm_rows([x for _, x in staged_rows])
    for fn, r in staged_rows:
        why = []
        if r.get('project_id') not in pids:
            why.append('project_id không có trong projects')
        if not r.get('source_id') or r['source_id'] not in srcs:
            why.append('source_id thiếu hoặc không có trong data_sources')
        if why:
            rejected.append({'file': fn, 'project_id': r.get('project_id'), 'product_label': r.get('product_label'), 'source_id': r.get('source_id'), 'why': '; '.join(why)})
            continue
        cur[tuple(str(r.get(k)) for k in KEYS['project_products'])] = r
        ok += 1
    if staged_src:
        save('data_sources', list(srcs.values()), d)
    if staged_rows or cur:
        save('project_products', list(cur.values()), d)
    return ok, rejected, warns


def merge_staging(d=None, tables=None, only=None):
    d = d or DIR
    files = sorted(f for f in (d / 'staging').glob('*.json') if not only or f.name in only)
    if not files:
        print('Không có file staging.')
        return
    pfiles = [f for f in files if json.loads(f.read_text(encoding='utf-8')).get('table') == 'project_products'] if (not tables or 'project_products' in tables) else []
    if pfiles:
        ok, rej, warns = merge_products(pfiles, d)
        print(f'project_products: nạp {ok} dòng, loại {len(rej)}; cảnh báo nguồn {len(warns)}')
        for x in rej + warns:
            print('  ', x)
    pset = {f.name for f in pfiles}
    files = [f for f in files if f.name not in pset]  # file P12 đã xử lý riêng (kể cả data_sources bên trong)
    for t in TABLES:
        if tables and t not in tables:
            continue
        if t == 'project_products':
            continue
        if t in AUTO_TABLES:  # nạp qua overlay (re_explorer_overlay), không ghi đè bảng sinh tự động
            staged = []
            for f in files:
                j = json.loads(f.read_text(encoding='utf-8'))
                staged += j.get(t) or []
            if staged:
                ok, skipped = overlay.merge_staged(t, staged, d)
                n = overlay.apply_to_file(t, d)
                print(f'{t}: overlay nạp {ok}, bỏ qua {len(skipped)} {skipped if skipped else ""}; bảng {n} dòng')
            continue
        cur = {tuple(str(r.get(k)) for k in KEYS[t]): r for r in load(t, d)}
        newr = []
        for f in files:
            j = json.loads(f.read_text(encoding='utf-8'))
            src = j.get(t) or (j.get('rows') if j.get('table') == t else None) or []
            for r in src:
                k = tuple(str(r.get(x)) for x in KEYS[t])
                cur[k] = _merge_row(t, cur.get(k), r)
                newr.append(cur[k])
        rows = list(cur.values())
        if t == 'company_debt_schedule':
            rows, n_drop = _dedupe_debt(rows, newr)
            print(f'{t}: loại {n_drop} dòng tổng hợp cũ trùng dòng có mã')
        if cur or (d / f'{t}.json').exists():
            save(t, rows, d)
        print(f'{t}: {len(rows)} dòng')


# ---------- QA + build ----------
def build(check_only=False, d=None, out=None, qa_out=None):
    d, out, qa_out = d or DIR, out or OUT, qa_out or QA_OUT
    T = {t: load(t, d) for t in TABLES}
    issues = []

    def err(code, msg, **k): issues.append({'level': 'error', 'code': code, 'msg': msg, **k})
    def warn(code, msg, **k): issues.append({'level': 'warn', 'code': code, 'msg': msg, **k})
    def ident(r): return {k: r.get(k) for k in ('project_id', 'ticker', 'period', 'metric', 'segment') if r.get(k) is not None}

    extra_src = [x for t in TABLES if t != 'data_sources' for x in load_wrapper_sources(t, d)]
    src = {}
    for s in T['data_sources'] + [x for x in extra_src if x.get('source_id') not in {y.get('source_id') for y in T['data_sources']}]:
        sid = s.get('source_id')
        if not sid:
            err('E_SRC_ID', 'data_sources thiếu source_id')
            continue
        if sid in src:
            err('E_SRC_DUP', 'trùng source_id', source_id=sid)
        src[sid] = s
        url = str(s.get('url') or '').strip()
        if not url:
            err('E_URL', 'nguồn không có url', source_id=sid)
        elif not re.match(r'^https?://', url, re.I):
            err('E_URL', 'url không phải http(s)', source_id=sid)
        elif re.search(r'widata', url, re.I):
            err('E_URL_WIDATA', 'url là link Widata (không mở được ngoài)', source_id=sid)
        pub = s.get('published')
        if pub and not re.match(r'^\d{4}(-\d{2}){0,2}$', str(pub)):
            warn('W_SRC_PUB', f'published nguồn sai định dạng: {pub}', source_id=sid)

    def chk_period(r, table, required=True):
        p = r.get('period')
        if p in (None, ''):
            if required:
                err('E_PERIOD', f'{table}: thiếu period', row=ident(r))
            return
        if not pkey(p):
            err('E_PERIOD_FMT', f"{table}: period '{p}' sai định dạng YYYY-Qn / YYYY", row=ident(r))
            return
        if (r.get('data_type') or 'actual') in ('actual', 'calculated') and pkey(p) > pkey(PERIOD_MAX_ACTUAL):
            err('E_PERIOD_FUTURE', f'{table}: số thực tế có kỳ {p} sau {PERIOD_MAX_ACTUAL}', row=ident(r))
        pub, end = r.get('published'), period_end(p)
        if (r.get('data_type') or 'actual') in ('actual', 'calculated') and pub and end and str(pub) < end[:len(str(pub))]:
            # lịch nợ là ảnh chụp tại ngày CBTT nên published trước cuối quý chỉ cảnh báo
            (warn if table == 'company_debt_schedule' else err)('E_PUBLISHED' if table != 'company_debt_schedule' else 'W_PUBLISHED', f'{table}: published {pub} trước cuối kỳ {p} ({end})', row=ident(r))

    def need_src(r, table, required=True):
        sid = r.get('source_id')
        if not sid:
            if required:
                err('E_SRC', f'{table}: thiếu source_id', row=ident(r))
            return
        if sid not in src:
            err('E_SRC_REF', f'{table}: source_id {sid} không có trong data_sources', row=ident(r))
        if r.get('data_type') and r['data_type'] not in DTYPES:
            err('E_DTYPE', f"{table}: data_type lạ {r['data_type']}", row=ident(r))

    def chk_nums(r, keys, table, signed=()):
        for k in keys:
            v = r.get(k)
            if v is None:
                continue
            if not fin(v):
                err('E_NUM', f'{table}.{k} không phải số hữu hạn', row=ident(r))
            elif v < 0 and k not in signed:
                err('E_NEG', f'{table}.{k} âm', row=ident(r))

    comps = {}
    for c in T['companies']:
        t = c.get('ticker')
        if not t:
            err('E_TICKER', 'companies thiếu ticker')
            continue
        if t in comps:
            err('E_TICKER_DUP', 'trùng ticker', ticker=t)
        comps[t] = c
    if T['companies']:
        for t in UNIVERSE:
            if t not in comps:
                warn('W_UNIVERSE', f'ticker {t} trong universe nhưng chưa có hồ sơ', ticker=t)

    proj = {}
    for p in T['projects']:
        for k in GDV_COLS:  # hợp đồng ổn định: cột GDV luôn có mặt, thiếu = null
            p.setdefault(k, None)
        pid = p.get('project_id')
        if not pid:
            err('E_PID', 'dự án thiếu project_id', name=p.get('name'))
            continue
        if pid in proj:
            err('E_DUP_PID', 'trùng project_id', project_id=pid)
        proj[pid] = p
    for pid, p in proj.items():
        if p.get('segment') not in SEGMENTS:
            warn('W_SEGMENT', f"segment lạ: {p.get('segment')}", project_id=pid)
        if p.get('category') is not None and p['category'] not in CATS:
            warn('W_CAT', f"category lạ: {p['category']}", project_id=pid)
        if p.get('status') not in STATUSES:
            warn('W_STATUS', f"status lạ: {p.get('status')}", project_id=pid)
        par = p.get('parent_id')
        if par:
            if par not in proj:
                err('E_PARENT_REF', f'parent_id {par} không có', project_id=pid)
            if not p.get('is_subproject'):
                err('E_SUB_FLAG', 'có parent_id nhưng is_subproject=false (phân khu bị đếm thành dự án)', project_id=pid)
            if p.get('top_id') in (None, pid):
                err('E_TOP', 'phân khu phải có top_id trỏ tới dự án gốc', project_id=pid)
        elif p.get('is_subproject'):
            err('E_SUB_FLAG', 'is_subproject=true nhưng không có parent_id', project_id=pid)
        if p.get('top_id') and p['top_id'] not in proj:
            err('E_TOP_REF', f"top_id {p['top_id']} không có", project_id=pid)
        for k in ('land_ha', 'units_total', 'nsa_m2', 'gfa_m2'):
            v = p.get(k)
            if v is None:
                continue
            if not fin(v) or v < 0:
                err('E_NUM', f'projects.{k} âm hoặc không phải số', project_id=pid)
            elif v == 0:
                err('E_ZERO', f'projects.{k} = 0: không có số thì để null', project_id=pid)
        g = p.get('gdv_bn')  # GDV: luôn estimate/forecast, có nguồn; không cộng vào số thực tế
        if g is not None:
            if not fin(g) or g < 0:
                err('E_NUM', 'projects.gdv_bn âm hoặc không phải số', project_id=pid)
            elif g == 0:
                err('E_ZERO', 'projects.gdv_bn = 0: không có số thì để null', project_id=pid)
            if p.get('gdv_data_type') not in ('estimate', 'forecast'):
                err('E_GDV_TYPE', 'gdv_bn phải gắn gdv_data_type = estimate hoặc forecast', project_id=pid)
            if not p.get('gdv_source_id'):
                err('E_SRC', 'projects.gdv_bn thiếu gdv_source_id', project_id=pid)
            elif p['gdv_source_id'] not in src:
                err('E_SRC_REF', f"projects.gdv_source_id {p['gdv_source_id']} không có trong data_sources", project_id=pid)
        cs, la, lo = p.get('coord_status'), p.get('lat'), p.get('lon')
        has_xy = fin(la) and fin(lo)
        if cs == 'verified':
            if not (has_xy and p.get('coord_source')):
                err('E_COORD', 'verified nhưng thiếu lat/lon hoặc coord_source', project_id=pid)
            elif not (VN_BOX[0] <= la <= VN_BOX[1] and VN_BOX[2] <= lo <= VN_BOX[3]):
                err('E_COORD_BOX', 'tọa độ ngoài Việt Nam', project_id=pid)
            if p.get('location_precision') == 'province_only':
                err('E_COORD_PROV', 'verified nhưng location_precision=province_only', project_id=pid)
        elif cs in ('unverified', 'missing'):
            if p.get('location_precision') == 'province_only' and (la is not None or lo is not None):
                err('E_COORD_PROV', 'province_only không được có lat/lon (không pin tâm tỉnh)', project_id=pid)
            if cs == 'missing' and (la is not None or lo is not None):
                err('E_COORD_MISSING', 'coord_status missing nhưng có lat/lon', project_id=pid)
            if cs == 'unverified' and has_xy and not p.get('coord_note'):
                warn('W_COORD_NOTE', 'tọa độ chưa xác minh không ghi chú cách xác định', project_id=pid)
        else:
            err('E_COORD_STATUS', f'coord_status lạ: {cs}', project_id=pid)
        if p.get('polygon') and not p.get('polygon_source'):
            err('E_POLY', 'polygon không có nguồn', project_id=pid)
        for sid in p.get('source_ids') or []:
            if sid not in src:
                err('E_SRC_REF', f'projects: source_id {sid} không có trong data_sources', project_id=pid)

    for r in T['project_ownership']:
        pid = r.get('project_id')
        if pid not in proj:
            err('E_OWN_REF', 'ownership trỏ tới dự án không có', project_id=pid)
        if not r.get('ticker'):
            err('E_OWN_TICKER', 'ownership thiếu ticker', project_id=pid)
        elif comps and r['ticker'] not in comps:
            warn('W_OWN_TICKER', f"ticker {r['ticker']} chưa có trong companies", project_id=pid)
        if r.get('relation') is not None and r['relation'] not in RELATIONS:
            err('E_OWN_REL', f"relation lạ: {r['relation']}", project_id=pid)
        if r.get('relation') is None:
            warn('W_REL_UNKNOWN', 'quan hệ sở hữu chưa xác định (relation null): không cộng vào tổng', project_id=pid, ticker=r.get('ticker'))
        ip = r.get('interest_pct')
        if ip is not None and not (fin(ip) and 0 < ip <= 100):
            err('E_OWN_PCT', 'interest_pct ngoài (0,100]', project_id=pid, ticker=r.get('ticker'))
        chk_period(r, 'project_ownership', required=False)
        need_src(r, 'project_ownership')
    parent = {c: (v or {}).get('parent_ticker') for c, v in comps.items()}
    by_pid = {}
    for r in T['project_ownership']:
        if r.get('relation') in ('direct', 'subsidiary') and not r.get('effective_to'):
            by_pid.setdefault(r.get('project_id'), set()).add(r.get('ticker'))
    for pid, ts in by_pid.items():
        ts = sorted(x for x in ts if x)
        for i, a in enumerate(ts):
            for b in ts[i + 1:]:
                if parent.get(a) != b and parent.get(b) != a:
                    warn('W_DOUBLE', f'{pid} được {a} và {b} cùng ghi sở hữu trực tiếp/công ty con (không có quan hệ mẹ-con)', project_id=pid)

    for r in T['project_inventory_snapshots']:
        pid = r.get('project_id')
        if pid not in proj:
            err('E_INV_REF', 'snapshot trỏ tới dự án không có', project_id=pid)
            continue
        chk_period(r, 'project_inventory_snapshots')
        need_src(r, 'project_inventory_snapshots')
        chk_nums(r, INV_NUM, 'project_inventory_snapshots')
        if r.get('sale_basis') is not None and r['sale_basis'] not in SALE_BASIS:
            err('E_SALE_BASIS', f"sale_basis lạ: {r['sale_basis']}", row=ident(r))
        ul, us, ur, uu = (r.get(k) for k in ('units_launched', 'units_sold', 'units_remaining', 'units_unlaunched'))
        if fin(ul) and fin(us) and us > ul * 1.0001:
            err('E_ABSORB', f'đã bán {us} > đã mở bán {ul} (hấp thụ > 100%)', row=ident(r))
        tot = proj[pid].get('units_total')
        if fin(tot) and fin(us) and fin(ur) and fin(uu) and tot > 0:
            gap = abs(tot - (us + ur + uu)) / tot
            if gap > 0.02:
                warn('W_RECON', f'units_total {tot} ≠ bán {us} + mở bán còn {ur} + chưa mở {uu} (lệch {gap:.1%}); kiểm cùng kỳ/nguồn/định nghĩa', row=ident(r))
        if fin(ul) and fin(us) and fin(ur) and ul > 0 and abs(ul - us - ur) / ul > 0.02:
            warn('W_RECON', f'đã mở bán {ul} ≠ đã bán {us} + còn lại {ur}', row=ident(r))
        if r.get('data_type') == 'actual' and not r.get('quote'):
            warn('W_QUOTE', 'số actual chưa có đoạn trích', row=ident(r))
        if fin(r.get('unbilled_bn')) and not r.get('definition'):
            warn('W_DEF', 'unbilled_bn thiếu definition (không đánh đồng với người mua trả tiền trước)', row=ident(r))

    seen_pp, grp = set(), {}
    for r in T['project_products']:
        k = tuple(str(r.get(x)) for x in KEYS['project_products'])
        if k in seen_pp:
            err('E_DUP_PRODUCT', 'project_products: trùng khóa project_id+period+product_type+product_label+source_id', row=ident(r))
        seen_pp.add(k)
        if r.get('project_id') not in proj:
            err('E_PRODUCT_PID', f"project_products: project_id {r.get('project_id')} không có trong projects", row=ident(r))
        if r.get('product_type') not in PRODUCT_TYPES:
            err('E_PRODUCT_TYPE', f"project_products: product_type lạ {r.get('product_type')}", row=ident(r))
        if not r.get('product_label'):
            err('E_PRODUCT_LABEL', 'project_products: thiếu product_label', row=ident(r))
        if not r.get('data_type'):
            err('E_DTYPE', 'project_products: thiếu data_type', row=ident(r))
        chk_period(r, 'project_products')
        need_src(r, 'project_products')
        chk_nums(r, PRODUCT_NUM, 'project_products')
        if r.get('sale_basis') is not None and r['sale_basis'] not in SALE_BASIS:
            err('E_SALE_BASIS', f"project_products: sale_basis lạ {r['sale_basis']}", row=ident(r))
        for c in PRODUCT_NUM:
            if r.get(c) == 0:
                err('E_ZERO', f'project_products.{c} = 0: không có số thì để null', row=ident(r))
        ul, us = r.get('units_launched'), r.get('units_sold')
        if fin(ul) and fin(us) and us > ul * 1.0001:
            warn('W_PRODUCT_SOLD', f'project_products: đã bán {us} > đã mở bán {ul}', row=ident(r))
        if r.get('data_type') == 'actual' and not r.get('quote'):
            warn('W_QUOTE', 'project_products: số actual chưa có đoạn trích', row=ident(r))
        if r.get('data_type') in ('estimate', 'forecast') and not r.get('definition'):
            warn('W_PRODUCT_DEF', 'project_products: số estimate/forecast nên có definition', row=ident(r))
        grp.setdefault((r.get('project_id'), r.get('period'), r.get('source_id')), []).append(r)
    for (pid, per, sid), rs in grp.items():  # đối soát cơ cấu với dòng tổng cùng dự án, kỳ, nguồn
        tot = [x['units_total'] for x in rs if x.get('product_type') == 'total' and fin(x.get('units_total'))]
        parts = [x['units_total'] for x in rs if x.get('product_type') != 'total' and fin(x.get('units_total'))]
        if tot and parts and abs(sum(parts) - tot[0]) > 0.02 * tot[0]:
            warn('W_PRODUCT_SUM', f'project_products: tổng các loại {sum(parts):g} ≠ dòng tổng {tot[0]:g} (lệch > 2%), {pid} {per} {sid}', project_id=pid, period=per, source_id=sid)

    for r in T['project_legal_milestones']:
        pid = r.get('project_id')
        if pid not in proj:
            err('E_MILE_REF', 'mốc pháp lý trỏ tới dự án không có', project_id=pid)
        if r.get('milestone') not in MILESTONES:
            warn('W_MILESTONE', f"milestone lạ: {r.get('milestone')}", project_id=pid)
        if r.get('status') not in MSTATUS:
            err('E_MILE_STATUS', f"status mốc lạ: {r.get('status')}", project_id=pid)
        if r.get('date') and not re.match(r'^\d{4}(-\d{2}(-\d{2})?)?$', str(r['date'])):
            err('E_MILE_DATE', f"date sai định dạng: {r['date']}", project_id=pid)
        need_src(r, 'project_legal_milestones', required=bool(r.get('doc_no') or r.get('date')))

    for r in T['project_sales_metrics']:
        pid = r.get('project_id')
        if pid is not None and pid not in proj:
            err('E_SALES_REF', 'sales metric trỏ tới dự án không có', project_id=pid)
        if r.get('metric') not in SALES_METRICS:
            err('E_SALES_METRIC', f"metric lạ: {r.get('metric')}", row=ident(r))
        if r.get('sale_basis') is not None and r['sale_basis'] not in SALE_BASIS:
            err('E_SALE_BASIS', f"sale_basis lạ: {r['sale_basis']}", row=ident(r))
        if r.get('data_type') == 'forecast' and '-Q' in str(r.get('period')):
            err('E_FORECAST_Q', 'dự phóng gắn kỳ quý (không chia kế hoạch năm cho quý)', row=ident(r))
        chk_period(r, 'project_sales_metrics')
        need_src(r, 'project_sales_metrics')
        v = r.get('value')
        if v is not None:
            if not fin(v):
                err('E_NUM', 'value không phải số hữu hạn', row=ident(r))
            elif v < 0 and r.get('metric') != 'unbilled_bn':
                err('E_NEG', 'value âm', row=ident(r))
            elif r.get('metric') == 'absorption' and v > 1.0001:
                err('E_ABSORB', 'absorption phải là tỷ lệ 0-1 (đã bán / đã mở bán)', row=ident(r))
            elif v == 0 and not r.get('quote'):
                warn('W_ZERO', 'value = 0 không có trích dẫn (thiếu số thì null)', row=ident(r))
        if r.get('data_type') == 'actual' and not r.get('quote'):
            warn('W_QUOTE', 'số actual chưa có đoạn trích', row=ident(r))
    snap_abs = {(r['project_id'], r.get('period')): r['units_sold'] / r['units_launched'] for r in T['project_inventory_snapshots']
                if fin(r.get('units_sold')) and fin(r.get('units_launched')) and r['units_launched'] > 0}
    for r in T['project_sales_metrics']:
        k = (r.get('project_id'), r.get('period'))
        if r.get('metric') == 'absorption' and fin(r.get('value')) and k in snap_abs and abs(snap_abs[k] - r['value']) > 0.03:
            warn('W_ABSORB', f"hấp thụ công bố {r['value']:.1%} ≠ đã bán/đã mở bán {snap_abs[k]:.1%}", row=ident(r))

    for r in T['company_financials']:
        t = r.get('ticker')
        if comps and t not in comps:
            warn('W_FIN_TICKER', f'company_financials: ticker {t} chưa có trong companies', ticker=t)
        chk_period(r, 'company_financials')
        need_src(r, 'company_financials', required=False)
        chk_nums(r, FIN_NUM, 'company_financials', signed=FIN_SIGNED)
        if fin(r.get('revenue_bn')) and r['revenue_bn'] < 0 and 'revenue_bn' not in (r.get('manual_cols') or []):  # đã đối chiếu BCTC gốc qua overlay thì không cảnh báo
            warn('W_NEG_REV', 'doanh thu quý âm (thường do tách quý từ lũy kế hoặc điều chỉnh): kiểm lại nguồn', row=ident(r))
    for r in T['company_segment_financials']:
        if r.get('segment') not in SEG_NAMES:
            warn('W_SEGMENT_NAME', f"segment lạ: {r.get('segment')}", row=ident(r))
        chk_period(r, 'company_segment_financials')
        need_src(r, 'company_segment_financials')
        chk_nums(r, ['revenue_bn'], 'company_segment_financials')
        chk_nums(r, ['gross_profit_bn'], 'company_segment_financials', signed=('gross_profit_bn',))
    for r in T['company_debt_schedule']:
        if r.get('instrument') not in ('bank', 'bond'):
            err('E_DEBT_INSTR', f"instrument lạ: {r.get('instrument')}", row=ident(r))
        mt = r.get('maturity_date')
        if mt is not None and not re.match(r'^\d{4}-\d{2}-\d{2}$', str(mt)):
            err('E_DEBT_DATE', f'maturity_date sai định dạng: {mt}', row=ident(r))
        chk_period(r, 'company_debt_schedule')
        need_src(r, 'company_debt_schedule')
        chk_nums(r, ['outstanding_bn'], 'company_debt_schedule')
        if r.get('restructured') is not None and not isinstance(r['restructured'], bool):
            err('E_DEBT_FLAG', 'restructured phải true/false/null', row=ident(r))
    for r in T['company_custom_metrics']:
        t = r.get('ticker')
        if comps and t not in comps:
            warn('W_CM_TICKER', f'company_custom_metrics: ticker {t} chưa có trong companies', ticker=t)
        for k in ('metric_key', 'label', 'unit'):
            if not r.get(k):
                err('E_CM_FIELD', f'company_custom_metrics: thiếu {k}', row=ident(r))
        if not r.get('data_type'):
            err('E_DTYPE', 'company_custom_metrics: thiếu data_type', row=ident(r))
        chk_period(r, 'company_custom_metrics')
        need_src(r, 'company_custom_metrics')
        chk_nums(r, ['value'], 'company_custom_metrics', signed=('value',))
        if r.get('value') == 0:
            err('E_ZERO', 'company_custom_metrics.value = 0: không có số thì để null', row=ident(r))
        if r.get('data_type') in ('estimate', 'forecast') and not r.get('definition'):
            warn('W_CM_DEF', 'số estimate/forecast nên có definition', row=ident(r))
        if r.get('data_type') == 'actual' and not r.get('quote') and not r.get('page'):
            warn('W_CM_QUOTE', 'số actual nên có page hoặc quote', row=ident(r))
    today = dt.date.today().isoformat()
    for r in T['company_market_metrics']:
        if r.get('as_of') is None and (r.get('ex_date') or r.get('cash_dps_vnd') is not None):
            pass  # dòng chỉ có cổ tức
        elif not re.match(r'^\d{4}-\d{2}-\d{2}$', str(r.get('as_of') or '')):
            err('E_MKT_DATE', f"as_of sai định dạng: {r.get('as_of')}", ticker=r.get('ticker'))
        elif r.get('as_of') and r['as_of'] > today:
            err('E_MKT_FUTURE', 'as_of ở tương lai', ticker=r.get('ticker'))
        chk_nums(r, ['market_cap_bn', 'pe_ttm', 'pb', 'p_rnav', 'cash_dps_vnd'], 'company_market_metrics', signed=('pe_ttm',))
        if r.get('p_rnav') is not None and r.get('data_type') != 'estimate':
            err('E_RNAV', 'P/RNAV phải gắn data_type=estimate', ticker=r.get('ticker'))
        if r.get('as_of') is not None or not (r.get('ex_date') or r.get('cash_dps_vnd') is not None):  # dòng cổ tức đã công bố: kỳ = quý ngày GDKHQ, được sau Q3
            chk_period(r, 'company_market_metrics', required=False)
        need_src(r, 'company_market_metrics', required=False)

    tops = {p.get('top_id') or pid for pid, p in proj.items() if not p.get('is_subproject')}
    tickers_with = sorted({r.get('ticker') for r in T['project_ownership'] if r.get('ticker')})
    errors = [i for i in issues if i['level'] == 'error']
    built = dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    n_ver = sum(1 for p in proj.values() if p.get('coord_status') == 'verified')
    meta = {'universe': UNIVERSE, 'tickers_with_projects': tickers_with, 'period_max_actual': PERIOD_MAX_ACTUAL,
            'counts': {t: len(T[t]) for t in TABLES}, 'project_count_top': len(tops), 'project_records': len(proj),
            'coords_verified': n_ver, 'coords_unverified': len(proj) - n_ver, 'map_source': 'data/realestate/map/du-lieu-ban-do-bds-dan-dung.json',
            'empty_tables': [t for t in TABLES if not T[t]]}
    payload = {'schema': 're-explorer/1', 'built': built, 'tables': T,
               'qa': {'errors': len(errors), 'warnings': len(issues) - len(errors), 'items': issues[:400]}, 'meta': meta}
    qa_out.write_text(json.dumps({'built': built, 'errors': len(errors), 'warnings': len(issues) - len(errors), 'counts': meta['counts'], 'issues': issues},
                                 ensure_ascii=False, indent=1) + '\n', encoding='utf-8', newline='\n')
    print(f"{len(proj)} hồ sơ ({len(tops)} theo top_id) · {len(T['project_ownership'])} sở hữu · {len(T['data_sources'])} nguồn · "
          f"{len(errors)} lỗi · {len(issues) - len(errors)} cảnh báo · bảng rỗng: {', '.join(meta['empty_tables']) or 'không'}")
    for i in errors[:30]:
        print('  LỖI', i['code'], i['msg'], {k: v for k, v in i.items() if k not in ('level', 'code', 'msg')})
    if errors:
        print('Không ghi file build vì còn lỗi.')
        return 1
    if check_only:
        return 0
    out.write_text('/* Dựng bởi scripts/build_re_explorer.py từ data/realestate/explorer/ — không sửa tay. */\nwindow.RE_EXPLORER=' +
                   json.dumps(payload, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8', newline='\n')
    print(out.name, f'{out.stat().st_size / 1024:.0f} KB')
    return 0


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--check', action='store_true')
    ap.add_argument('--merge-staging', action='store_true')
    ap.add_argument('--seed', action='store_true')
    ap.add_argument('--derive-custom', action='store_true', help='dựng company_custom_metrics từ các bảng đã có')
    ap.add_argument('--force', action='store_true')
    ap.add_argument('--only', help='chỉ gộp các file staging này (tên file, phân tách bằng dấu phẩy)')
    ap.add_argument('--tables', help='chỉ gộp các bảng này (phân tách bằng dấu phẩy) khi --merge-staging')
    a = ap.parse_args()
    if a.seed:
        rc = seed(a.force)
        if rc:
            sys.exit(rc)
    if a.merge_staging:
        merge_staging(tables=set(a.tables.split(',')) if a.tables else None, only=set(a.only.split(',')) if a.only else None)
    if a.derive_custom:
        derive_custom_metrics()
    sys.exit(build(a.check))
