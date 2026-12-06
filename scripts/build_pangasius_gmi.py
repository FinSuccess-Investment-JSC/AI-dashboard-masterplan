"""Global Pangasius Market Intelligence — data warehouse builder (Cá tra › Bức tranh ngành › Thị trường xuất khẩu).

Usage: python -I scripts/build_pangasius_gmi.py

Inputs (không đổi, không nội suy):
  data/pangasius/world/noaa_us_imports.json (2021+) + noaa_us_imports_2015_2020.json  NOAA FOSS, Mỹ nhập khẩu, tên sản phẩm HTS10 (Pangasius phân biệt được loài → Level A)
  data/raw/comtrade-whitefish/<reporter>.jsonl  UN Comtrade preview, nước nhập báo cáo, HS6 (catfish = proxy → Level B)  [scripts/fetch_comtrade_whitefish.py]
  data/pangasius/web/export.js                  VASEP/Hải quan: kim ngạch XK tháng toàn ngành + cả năm theo thị trường (Level C)
  data/pangasius/policy/*.json                  sự kiện thuế/CBPG đã có văn bản gốc (Federal Register, USITC)
  BCB SGS 3698 (BRL/USD, trung bình tháng)       --offline để bỏ qua; dùng bản đã lưu data/raw/public/bcb_brlusd_monthly.csv
Outputs: data/pangasius/market/{warehouse.json, gmi-core.js, gmi-<key>.js, coverage.json, coverage.md}
Nhập khẩu (CIF/customs của nước nhập) không bao giờ trộn với xuất khẩu FOB của Việt Nam trong cùng một series."""
import csv, datetime as dt, hashlib, json, pathlib, sys, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'data' / 'pangasius' / 'market'
RAW_CT = ROOT / 'data' / 'raw' / 'comtrade-whitefish'
FX_CSV = ROOT / 'data' / 'raw' / 'public' / 'bcb_brlusd_monthly.csv'
FIRST = '2015-01'

# ---------- dims ----------
SPECIES = {
    'pangasius': 'Cá tra (Pangasius spp.)', 'catfish': 'Cá da trơn (catfish, nhóm — proxy cá tra)', 'ictalurus': 'Cá nheo Mỹ (Ictalurus)',
    'tilapia': 'Cá rô phi (Oreochromis)', 'cod': 'Cá tuyết (Gadus)', 'haddock': 'Cá haddock', 'hake': 'Cá hake', 'pollock': 'Cá minh thái Alaska'}
FORMS = {'fillet_frozen': 'Phi lê đông lạnh', 'whole_frozen': 'Nguyên con đông lạnh', 'fresh': 'Tươi hoặc ướp lạnh', 'processed': 'Chế biến', 'other': 'Khác'}
# product key → (nhãn, loài, dạng, nhóm cạnh tranh, ghi chú)
PRODUCTS = {
    'pang_fillet': ('Phi lê cá tra đông lạnh', 'pangasius', 'fillet_frozen', 'pang', 'HTS 0304.62.0020 — NOAA/USITC'),
    'pang_whole': ('Cá tra nguyên con đông lạnh', 'pangasius', 'whole_frozen', 'pang', 'HTS 0303.24.0020'),
    'pang_fresh': ('Cá tra tươi/ướp lạnh (+phi lê tươi, thịt)', 'pangasius', 'fresh', 'pang', 'tên NOAA: CATFISH (PANGASIUS) FRESH / FILLET FRESH / MEAT FRESH'),
    'tilapia': ('Phi lê rô phi đông lạnh', 'tilapia', 'fillet_frozen', 'comp', 'HTS 0304.61'),
    'pollock': ('Phi lê minh thái Alaska đông lạnh', 'pollock', 'fillet_frozen', 'comp', 'HTS 0304.75 (gồm khối >4,5 kg)'),
    'cod': ('Phi lê cá tuyết đông lạnh', 'cod', 'fillet_frozen', 'comp', 'HTS 0304.71 (gồm khối >4,5 kg)'),
    'ictalurus': ('Phi lê cá nheo Mỹ đông lạnh', 'ictalurus', 'fillet_frozen', 'comp', 'HTS 0304.62 Ictalurus'),
    'h030462': ('Phi lê cá da trơn đông lạnh (HS 030462)', 'catfish', 'fillet_frozen', 'pang', 'HS6: gồm Pangasius, Ictalurus, Clarias… → proxy cá tra (Level B)'),
    'h030324': ('Cá da trơn nguyên con đông lạnh (HS 030324)', 'catfish', 'whole_frozen', 'pang', 'HS6 → proxy cá tra (Level B)'),
    'h030461': ('Phi lê rô phi đông lạnh (HS 030461)', 'tilapia', 'fillet_frozen', 'comp', 'HS6'),
    'h030323': ('Rô phi nguyên con đông lạnh (HS 030323)', 'tilapia', 'whole_frozen', 'comp', 'HS6'),
    'h030471': ('Phi lê cá tuyết đông lạnh (HS 030471)', 'cod', 'fillet_frozen', 'comp', 'HS6'),
    'h030472': ('Phi lê haddock đông lạnh (HS 030472)', 'haddock', 'fillet_frozen', 'comp', 'HS6'),
    'h030474': ('Phi lê hake đông lạnh (HS 030474)', 'hake', 'fillet_frozen', 'comp', 'HS6'),
    'h030475': ('Phi lê minh thái Alaska đông lạnh (HS 030475)', 'pollock', 'fillet_frozen', 'comp', 'HS6'),
}
PRODUCT_LEVEL = {k: ('A' if k in ('pang_fillet', 'pang_whole', 'pang_fresh') else 'B' if k in ('h030462', 'h030324') else 'A') for k in PRODUCTS}
HS_HISTORY = [
    {'hs6': '030462', 'since': '2012-01', 'note': 'Có từ HS2012 (trước đó 030420/030429 gộp); không đổi ở HS2017, HS2022 → chuỗi 2015+ nhất quán.'},
    {'hs6': '030324', 'since': '2012-01', 'note': 'Có từ HS2012; không đổi ở HS2017, HS2022.'},
    {'hs6': '030461', 'since': '2012-01', 'note': 'Rô phi phi lê; không đổi.'},
    {'hs6': '030323', 'since': '2012-01', 'note': 'Rô phi nguyên con; không đổi.'},
    {'hs6': '030471', 'since': '2012-01', 'note': 'Cá tuyết phi lê.'}, {'hs6': '030472', 'since': '2012-01', 'note': 'Haddock phi lê.'},
    {'hs6': '030474', 'since': '2012-01', 'note': 'Hake phi lê.'}, {'hs6': '030475', 'since': '2012-01', 'note': 'Minh thái Alaska phi lê.'},
    {'hs6': '0304.62.0020', 'since': '2012-01', 'note': 'HTS Mỹ (NOAA tên "CATFISH (PANGASIUS) FILLET FROZEN") — mã 10 số tách riêng Pangasius; các HS8–HS10 của Brazil (NCM), EU (CN8), UK, Trung Quốc chưa nạp → chưa tách loài ngoài Mỹ.'}]
NOAA_NAME = {
    'CATFISH (PANGASIUS) FILLET FROZEN': 'pang_fillet', 'CATFISH (PANGASIUS) FROZEN': 'pang_whole',
    'CATFISH (PANGASIUS) FILLET FRESH': 'pang_fresh', 'CATFISH (PANGASIUS) FRESH': 'pang_fresh', 'CATFISH (PANGASIUS) MEAT FRESH': 'pang_fresh',
    'TILAPIA (OREOCHROMIS SPP.) FILLET FROZEN': 'tilapia', 'CATFISH (ICTALURUS) FILLET FROZEN': 'ictalurus',
    'GROUNDFISH POLLOCK ALASKA FILLET BLOCKS FROZEN > 4.5KG': 'pollock', 'GROUNDFISH POLLOCK ALASKA FILLET FROZEN': 'pollock',
    'GROUNDFISH COD NSPF FILLET BLOCKS FROZEN > 4.5KG': 'cod', 'GROUNDFISH COD NSPF FILLET FROZEN': 'cod'}
# 'CATFISH (ICTALURUS,PANGASIUS,SILURUS) FRESH NOT > 6.8KG' là nhóm hỗn hợp nhiều loài → không tính là cá tra (bỏ).
NOAA_COUNTRY = {'VIETNAM': 'VN', 'CHINA': 'CN'}

# reporter: key, nhãn, vùng, ISO, phạm vi, nguồn, ngày nhập báo cáo
MARKETS = {
    'us': {'label': 'Mỹ', 'region': 'Mỹ', 'tab': 'us', 'source': 'NOAA Fisheries FOSS (US Census)', 'valuation': 'customs value (FOB nước xuất xứ)', 'level': 'A',
           'sources_pref': ['US Census International Trade API', 'NOAA Fisheries', 'USITC'], 'species_status': 'Cá tra xác định đúng loài (HTS 10 số)'},
    'cn': {'label': 'Trung Quốc đại lục', 'region': 'Trung Quốc', 'tab': 'cn', 'reporter': 156, 'source': 'UN Comtrade (Hải quan Trung Quốc báo cáo)', 'valuation': 'CIF', 'level': 'B',
           'sources_pref': ['GACC', 'UN Comtrade'], 'species_status': 'HS6 cá da trơn — proxy (Level B)'},
    'hk': {'label': 'Hồng Kông', 'region': 'Trung Quốc', 'tab': 'cn', 'reporter': 344, 'source': 'UN Comtrade (Hải quan Hồng Kông báo cáo)', 'valuation': 'CIF', 'level': 'B',
           'sources_pref': ['UN Comtrade'], 'species_status': 'HS6 cá da trơn — proxy (Level B)'},
    'br': {'label': 'Brazil', 'region': 'Brazil', 'tab': 'br', 'reporter': 76, 'source': 'UN Comtrade (Comex Stat/Brazil báo cáo)', 'valuation': 'CIF', 'level': 'B',
           'sources_pref': ['Comex Stat', 'UN Comtrade'], 'species_status': 'HS6 cá da trơn — proxy (Level B); NCM 8 số chưa nạp'},
    'mx': {'label': 'Mexico', 'region': 'Mỹ Latinh', 'tab': 'latam', 'reporter': 484, 'source': 'UN Comtrade (Mexico báo cáo)', 'valuation': 'CIF', 'level': 'B',
           'sources_pref': ['INEGI/SAT', 'UN Comtrade'], 'species_status': 'HS6 cá da trơn — proxy (Level B)'},
    'uk': {'label': 'Anh', 'region': 'EU & Anh', 'tab': 'eu', 'reporter': 826, 'source': 'UN Comtrade (UK báo cáo)', 'valuation': 'CIF', 'level': 'B',
           'sources_pref': ['UK Trade Info', 'UN Comtrade'], 'species_status': 'HS6 cá da trơn — proxy (Level B)'},
    'eu': {'label': 'EU (nhập ngoài khối)', 'region': 'EU & Anh', 'tab': 'eu', 'reporter': 97, 'source': 'UN Comtrade (khối EU báo cáo)', 'valuation': 'CIF', 'level': 'B',
           'sources_pref': ['Eurostat Comext', 'UN Comtrade'], 'species_status': 'HS6 cá da trơn — proxy (Level B)'},
}
# Giai đoạn 2 — Mỹ Latinh (không gồm Brazil), ASEAN, nước thành viên EU (chỉ dùng dòng nhập từ Việt Nam/Trung Quốc)
_P2 = [  # key, M49, nhãn, vùng, tab, cơ quan nguồn ưu tiên
    ('co', 170, 'Colombia', 'Mỹ Latinh', 'latam', 'DIAN'), ('cl', 152, 'Chile', 'Mỹ Latinh', 'latam', 'Servicio Nacional de Aduanas'),
    ('pe', 604, 'Peru', 'Mỹ Latinh', 'latam', 'SUNAT'),
    ('th', 764, 'Thái Lan', 'ASEAN', 'asean', 'Thai Customs'), ('ph', 608, 'Philippines', 'ASEAN', 'asean', 'PSA'),
    ('my', 458, 'Malaysia', 'ASEAN', 'asean', 'DOSM'), ('sg', 702, 'Singapore', 'ASEAN', 'asean', 'Singapore Customs/SingStat'),
    ('id', 360, 'Indonesia', 'ASEAN', 'asean', 'BPS'),
    ('nl', 528, 'Hà Lan', 'EU & Anh', 'eu', 'CBS'), ('de', 276, 'Đức', 'EU & Anh', 'eu', 'Destatis'), ('es', 724, 'Tây Ban Nha', 'EU & Anh', 'eu', 'AEAT'),
    ('pl', 616, 'Ba Lan', 'EU & Anh', 'eu', 'GUS'), ('be', 56, 'Bỉ', 'EU & Anh', 'eu', 'NBB/Statbel'), ('it', 380, 'Ý', 'EU & Anh', 'eu', 'ISTAT'),
    ('fr', 251, 'Pháp', 'EU & Anh', 'eu', 'Douanes')]
for _k, _rep, _lab, _reg, _tab, _src in _P2:
    _mem = _tab == 'eu'
    MARKETS[_k] = {'label': _lab, 'region': _reg, 'tab': _tab, 'reporter': _rep, 'source': f'UN Comtrade ({_lab} báo cáo)', 'valuation': 'CIF', 'level': 'B',
                   'sources_pref': ['Eurostat Comext' if _mem else _src, 'UN Comtrade'],
                   'species_status': 'HS6 cá da trơn — proxy (Level B)' + ('; chỉ dùng nhập từ Việt Nam/Trung Quốc (ngoài khối) — tổng "World" của nước thành viên gồm cả thương mại nội khối nên không nạp' if _mem else '')}
    if _mem: MARKETS[_k]['eu_member'] = True
MARKETS['nl']['note'] = 'Rotterdam là cảng trung chuyển: nước nhập khẩu (Hà Lan) không phải nước tiêu thụ cuối cùng.'
MARKETS['be']['note'] = 'Antwerp là cảng trung chuyển: nhập khẩu của Bỉ một phần tái xuất sang nước EU khác.'
TABS = [
    {'k': 'overview', 't': 'Tổng quan toàn cầu', 'phase': 1}, {'k': 'cn', 't': 'Trung Quốc', 'phase': 1}, {'k': 'us', 't': 'Mỹ', 'phase': 1},
    {'k': 'br', 't': 'Brazil', 'phase': 1}, {'k': 'eu', 't': 'EU & Anh', 'phase': 2}, {'k': 'latam', 't': 'Mỹ Latinh', 'phase': 2},
    {'k': 'asean', 't': 'ASEAN', 'phase': 2}, {'k': 'mea', 't': 'Trung Đông & châu Phi', 'phase': 3}, {'k': 'other', 't': 'Thị trường khác', 'phase': 3}]
for _t in TABS: _t['markets'] = [k for k, v in MARKETS.items() if v['tab'] == _t['k']]
CAT = ('h030462', 'h030324')   # cá da trơn (proxy cá tra, Level B)


# Kế hoạch chart giai đoạn 2: chart chỉ dựng khi điều kiện dữ liệu thỏa (pang-gmi-p2.js đọc core.chart_plan).
# Chỉ số mỗi thị trường: n = số tháng đã công bố; vn = số tháng có nhập catfish từ VN > 0; y3 = số tháng tính được R3M YoY;
# sd = số tháng tính được độ lệch mùa vụ (≥3 năm trước cùng tháng); easter = số mùa Phục sinh có đủ 12 tháng quanh lễ.
CHART_PLAN = {
    'eu': [('tracker', 'EU & UK Pangasius Import Tracker', ['eu', 'uk'], 'n>=12&vn>=6', 1, 'EU (nhập ngoài khối) hoặc Anh cần ≥12 tháng'),
           ('members', 'Nhập từ Việt Nam theo nước thành viên EU', ['nl', 'de', 'es', 'pl', 'be', 'it', 'fr'], 'n>=12&vn>=6', 2, 'cần ≥2 nước thành viên có ≥12 tháng'),
           ('heatmap', 'EU Country Demand Heatmap', ['nl', 'de', 'es', 'pl', 'be', 'it', 'fr'], 'y3>=3&vn>=12', 3, 'cần ≥3 nước thành viên tính được R3M YoY'),
           ('whitefish', 'EU & UK Whitefish Demand', ['eu', 'uk'], 'n>=12', 1, 'cần tổng nhập (World) của EU ngoài khối hoặc Anh ≥12 tháng'),
           ('relprice', 'Whitefish Relative Price', ['eu', 'uk'], 'n>=12', 1, 'như trên'),
           ('pricecountry', 'Pangasius Import Price by Country', ['eu', 'uk', 'nl', 'de', 'es', 'pl', 'be', 'it', 'fr'], 'n>=12&vn>=6', 2, 'cần ≥2 thị trường có đơn giá nhập từ Việt Nam'),
           ('vnshare', 'Vietnam Supplier Share', ['eu', 'uk'], 'n>=12&vn>=6', 1, 'cần tổng nhập (World) EU ngoài khối hoặc Anh'),
           ('divergence', 'EU vs UK Divergence', ['eu', 'uk'], 'y3>=3&vn>=12', 2, 'cần cả EU và Anh tính được R3M YoY')],
    'latam': [('tracker', 'LatAm Pangasius Import Tracker', ['mx', 'co', 'cl', 'pe'], 'n>=12&vn>=6', 1, 'cần ≥1 nước có ≥12 tháng và nhập từ Việt Nam'),
              ('heatmap', 'LatAm Growth Heatmap', ['mx', 'co', 'cl', 'pe'], 'y3>=3&vn>=12', 2, 'cần ≥2 nước tính được R3M YoY'),
              ('tilapia', 'Pangasius vs Tilapia', ['mx', 'co', 'cl', 'pe'], 'n>=12', 1, 'cần ≥12 tháng'),
              ('relprice', 'Whitefish Relative Price', ['mx', 'co', 'cl', 'pe'], 'n>=12', 1, 'cần ≥12 tháng'),
              ('vnshare', 'Vietnam Supplier Share', ['mx', 'co', 'cl', 'pe'], 'n>=12&vn>=6', 1, 'cần ≥12 tháng'),
              ('contrib', 'Country Growth Contribution', ['mx', 'co', 'cl', 'pe'], 'y3>=3&vn>=12', 2, 'cần ≥2 nước tính được R3M YoY'),
              ('easter', 'Easter Import Seasonality', ['mx', 'co', 'cl', 'pe'], 'easter>=1&vn>=12', 1, 'cần ≥1 mùa Phục sinh có đủ 12 tháng liên tục quanh lễ'),
              ('penetration', 'Pangasius Import Penetration', ['mx', 'co', 'cl', 'pe'], 'n>=12', 1, 'cần ≥12 tháng')],
    'asean': [('tracker', 'ASEAN Pangasius Import Tracker', ['th', 'ph', 'my', 'sg', 'id'], 'n>=12&vn>=6', 1, 'cần ≥1 nước có ≥12 tháng và nhập từ Việt Nam'),
              ('country', 'Volume & Price by Country', ['th', 'ph', 'my', 'sg', 'id'], 'n>=12&vn>=6', 2, 'cần ≥2 nước'),
              ('mix', 'Freshwater Whitefish Import Mix', ['th', 'ph', 'my', 'sg', 'id'], 'n>=12', 1, 'cần ≥12 tháng'),
              ('form', 'Whole Fish vs Fillet', ['th', 'ph', 'my', 'sg', 'id'], 'n>=12&vn>=6', 1, 'cần ≥12 tháng'),
              ('vnshare', 'Vietnam Supplier Share', ['th', 'ph', 'my', 'sg', 'id'], 'n>=12&vn>=6', 1, 'cần ≥12 tháng'),
              ('contrib', 'Country Growth Contribution', ['th', 'ph', 'my', 'sg', 'id'], 'y3>=3&vn>=12', 2, 'cần ≥2 nước tính được R3M YoY'),
              ('heatmap', 'ASEAN Growth Heatmap', ['th', 'ph', 'my', 'sg', 'id'], 'y3>=3&vn>=12', 2, 'cần ≥2 nước tính được R3M YoY'),
              ('season', 'Import Seasonality', ['th', 'ph', 'my', 'sg', 'id'], 'sd>=1&vn>=12', 1, 'cần ≥3 năm trước cùng tháng (độ lệch mùa vụ)')]}
DIM_REGION = [{'k': 'Trung Quốc', 'note': 'Đại lục và Hồng Kông theo dõi riêng'}, {'k': 'Mỹ'}, {'k': 'Brazil', 'note': 'Không tính vào Mỹ Latinh'},
              {'k': 'EU & Anh', 'note': 'EU27 cố định; Anh tách khỏi EU27'}, {'k': 'Mỹ Latinh'}, {'k': 'ASEAN'}, {'k': 'Trung Đông & châu Phi'}, {'k': 'Thị trường khác'}]
SOURCES = [
    {'k': 'noaa', 'name': 'NOAA Fisheries — Foreign Fishery Trade Data (FOSS)', 'url': 'https://www.fisheries.noaa.gov/national/sustainable-fisheries/foreign-fishery-trade-data', 'kind': 'nhập khẩu Mỹ, nước xuất xứ', 'lag': '~2 tháng', 'auto': True},
    {'k': 'comtrade', 'name': 'UN Comtrade Monthly API (public preview)', 'url': 'https://comtradeapi.un.org/', 'kind': 'nhập khẩu do nước nhập báo cáo, HS6', 'lag': '1–6 tháng tùy nước', 'auto': True},
    {'k': 'vasep', 'name': 'VASEP (số liệu Hải quan Việt Nam)', 'url': 'https://seafood.vasep.com.vn/', 'kind': 'xuất khẩu Việt Nam, bài công khai: tổng theo tháng, thị trường theo năm', 'lag': '~1 tháng', 'auto': False},
    {'k': 'bcb', 'name': 'Banco Central do Brasil — SGS 3698 (BRL/USD, trung bình tháng)', 'url': 'https://api.bcb.gov.br/dados/serie/bcdata.sgs.3698/dados?formato=json', 'kind': 'tỷ giá', 'lag': '~0', 'auto': True},
    {'k': 'fr', 'name': 'Federal Register / USITC HTS', 'url': 'https://www.federalregister.gov/', 'kind': 'sự kiện thuế, CBPG', 'lag': 'theo văn bản', 'auto': False}]
LNY = {2015: '2015-02-19', 2016: '2016-02-08', 2017: '2017-01-28', 2018: '2018-02-16', 2019: '2019-02-05', 2020: '2020-01-25', 2021: '2021-02-12',
       2022: '2022-02-01', 2023: '2023-01-22', 2024: '2024-02-10', 2025: '2025-01-29', 2026: '2026-02-17', 2027: '2027-02-06'}


def easter(y):
    a, b, c = y % 19, y // 100, y % 100; d, e = b // 4, b % 4; f = (b + 8) // 25; g = (b - f + 1) // 3
    h = (19 * a + b - d - g + 15) % 30; i, k = c // 4, c % 4; l = (32 + 2 * e + 2 * i - h - k) % 7; m = (a + 11 * h + 22 * l) // 451
    mo = (h + l - 7 * m + 114) // 31; da = (h + l - 7 * m + 114) % 31 + 1
    return f'{y}-{mo:02d}-{da:02d}'


def months_list(first, last):
    y, m = int(first[:4]), int(first[5:7]); out = []
    while f'{y}-{m:02d}' <= last:
        out.append(f'{y}-{m:02d}'); m += 1
        if m == 13: y, m = y + 1, 1
    return out


def jload(p):
    return json.loads(pathlib.Path(p).read_text(encoding='utf-8'))


# ---------- facts ----------
imp = {}   # (market, month, product, partner) -> [kg, usd]
pub = {}   # market -> set(months published)


def add(mk, m, prod, partner, kg, usd):
    # lượng thiếu (Comtrade: netWgt rỗng, qty không theo kg) → None = không biết, không coi là 0
    a = imp.setdefault((mk, m, prod, partner), [0.0, 0.0]); a[0] = None if kg is None or a[0] is None else a[0] + kg; a[1] += usd or 0


def load_noaa():
    recs = []
    for f in ('noaa_us_imports_2015_2020.json', 'noaa_us_imports.json'):
        p = ROOT / 'data' / 'pangasius' / 'world' / f
        if p.exists(): recs += jload(p)['records']
    tot = {}
    for g, name, m, ctry, kg, usd in recs:
        prod = NOAA_NAME.get(name)
        if not prod: continue
        tot[(prod, ctry)] = tot.get((prod, ctry), 0) + usd
        add('us', m, prod, 'C:' + ctry, kg, usd)
    pub['us'] = {r[2] for r in recs}
    # gom thành ALL / VN / CN + giữ nước chiếm ≥1% giá trị sản phẩm
    prod_tot = {}
    for (prod, c), v in tot.items(): prod_tot[prod] = prod_tot.get(prod, 0) + v
    keep = {(prod, c) for (prod, c), v in tot.items() if v >= 0.01 * prod_tot[prod]}
    for (mk, m, prod, partner), (kg, usd) in list(imp.items()):
        if mk != 'us' or not partner.startswith('C:'): continue
        c = partner[2:]
        add('us', m, prod, 'ALL', kg, usd)
        if c in NOAA_COUNTRY: add('us', m, prod, NOAA_COUNTRY[c], kg, usd)
        if (prod, c) not in keep or c in NOAA_COUNTRY: del imp[(mk, m, prod, partner)]
        else: imp[(mk, m, prod, partner)] = [kg, usd]


def load_comtrade():
    for mk, cfg in MARKETS.items():
        rep = cfg.get('reporter')
        if not rep: continue
        p = RAW_CT / f'{rep}.jsonl'
        if not p.exists(): continue
        pub[mk] = set()
        for line in p.read_text(encoding='utf-8').splitlines():
            if not line.strip(): continue
            o = json.loads(line); per = o['period']; m = f'{per[:4]}-{per[4:]}'
            if not any(r[1] == 0 for r in o['rows']): continue   # không có dòng World = chưa công bố
            pub[mk].add(m)
            for cmd, partner, net, qty, qu, cif, fob, prim in o['rows']:
                prod = 'h' + cmd
                if prod not in PRODUCTS: continue
                if cfg.get('eu_member') and partner == 0: continue   # World của nước EU gồm nội khối → không nạp
                usd = cif if cif else prim
                kg = net if net else (qty if qu == 8 else None)
                add(mk, m, prod, {0: 'ALL', 704: 'VN', 156: 'CN'}.get(partner, str(partner)), kg, usd)


def load_vasep():
    t = (ROOT / 'data' / 'pangasius' / 'web' / 'export.js').read_text(encoding='utf-8'); e = json.loads(t[t.index('{'):t.rindex('}') + 1])
    return e


def load_fx(offline):
    FX_CSV.parent.mkdir(parents=True, exist_ok=True)
    if not offline:
        try:
            url = f'https://api.bcb.gov.br/dados/serie/bcdata.sgs.3698/dados?formato=json&dataInicial=01/01/2015&dataFinal={dt.date.today():%d/%m/%Y}'
            rows = json.load(urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'}), timeout=60))
            with FX_CSV.open('w', encoding='utf-8', newline='') as f:
                w = csv.writer(f); w.writerow(['month', 'brl_per_usd'])
                for r in rows: w.writerow([f"{r['data'][6:]}-{r['data'][3:5]}", r['valor']])
        except Exception as ex:  # noqa: BLE001
            print('BCB fetch failed, dùng bản lưu:', ex)
    out = {}
    if FX_CSV.exists():
        for r in csv.DictReader(FX_CSV.open(encoding='utf-8')): out[r['month']] = float(r['brl_per_usd'])
    return out


def events():
    ev = []
    t = jload(ROOT / 'data/pangasius/policy/us_tariff.json')
    for l in t['layers']:
        if l['key'] == 'mfn': continue
        ev.append({'date': l['start'], 'market': 'us', 'kind': 'tariff', 'label': f"{l['label']} {l['pct']}%", 'url': l['url'], 'source': l['source']})
    for r in jload(ROOT / 'data/pangasius/policy/por_schedule.json')['rows']:
        f = r.get('final')
        if f and f['date'] >= '2015-01-01':
            ev.append({'date': f['date'], 'market': 'us', 'kind': 'antidumping', 'label': f"CBPG A-552-801: kết quả cuối POR{r['por']}", 'url': f['url'], 'source': 'Federal Register ' + f['doc']})
    s = jload(ROOT / 'data/pangasius/policy/sunset.json')
    for r in s['rows']:
        c = r.get('continuation')
        if c and c['date'] >= '2015-01-01':
            ev.append({'date': c['date'], 'market': 'us', 'kind': 'antidumping', 'label': f"Duy trì lệnh CBPG sau rà soát hoàng hôn lần {r['round']}", 'url': c['url'], 'source': 'Federal Register ' + c['doc']})
    return sorted(ev, key=lambda x: x['date'])


def series_pack(mk, months):
    """{ 'prod|partner': {v:[USD], q:[kg]} } — null = chưa công bố; 0 = đã công bố, không có giao dịch."""
    pubm = pub.get(mk, set()); keys = sorted({(p, pa) for (m_, mm, p, pa) in imp if m_ == mk})
    out = {}
    for prod, partner in keys:
        v, q = [], []
        for m in months:
            if m not in pubm: v.append(None); q.append(None); continue
            a = imp.get((mk, m, prod, partner))
            v.append(round(a[1]) if a else 0); q.append((None if a[0] is None else round(a[0])) if a else 0)
        out[f'{prod}|{partner}'] = {'v': v, 'q': q}
    return out


def mshift(m, k):
    y, mo = divmod(int(m[:4]) * 12 + int(m[5:7]) - 1 + k, 12)
    return f'{y}-{mo + 1:02d}'


def market_stats(mk):
    pubm = pub.get(mk, set())
    vnq = {m: sum(imp.get((mk, m, p, 'VN'), [0, 0])[0] or 0 for p in CAT) for m in pubm}
    vn = {m for m, q in vnq.items() if q > 0}
    y3 = sum(1 for m in pubm if all(mshift(m, -j) in pubm and mshift(m, -12 - j) in pubm for j in range(3)))
    sd = sum(1 for m in vn if sum(1 for k in range(1, 6) if mshift(m, -12 * k) in vn) >= 3)
    ea = 0
    for y in range(2015, 2028):
        hm = easter(y)[:7]
        if hm >= '2015-07' and all(mshift(hm, j) in pubm for j in range(-6, 6)): ea += 1
    return {'n': len(pubm), 'vn': len(vn), 'y3': y3, 'sd': sd, 'easter': ea, 'first': min(pubm) if pubm else None, 'last': max(pubm) if pubm else None}


def plan(stats, built):
    out = {}
    for tab, charts in CHART_PLAN.items():
        out[tab] = []
        for cid, title, mks, cond, k, why in charts:
            ok_m = [mk for mk in mks if mk in built and all(stats[mk][a] >= int(b) for a, b in (c.split('>=') for c in cond.split('&')))]
            out[tab].append({'id': cid, 'title': title, 'ok': len(ok_m) >= k, 'markets': ok_m, 'need': f'{why} (điều kiện mỗi thị trường: {cond}; tối thiểu {k} thị trường)'})
    return out


def js(var, obj, key=None):
    body = json.dumps(obj, ensure_ascii=False, separators=(',', ':'))
    return f'/* generated by scripts/build_pangasius_gmi.py — không sửa tay */\nwindow.PANG_GMI_DATA=window.PANG_GMI_DATA||{{}};window.PANG_GMI_DATA[{json.dumps(key)}]={body};\n' if key else \
        f'/* generated by scripts/build_pangasius_gmi.py — không sửa tay */\nwindow.{var}={body};\n'


def main():
    offline = '--offline' in sys.argv
    OUT.mkdir(parents=True, exist_ok=True)
    load_noaa(); load_comtrade()
    vasep = load_vasep(); fx = load_fx(offline)
    now = dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    cover, built = [], {}
    for mk, cfg in MARKETS.items():
        if mk not in pub or not pub[mk]: continue
        last = max(pub[mk]); first = FIRST
        months = months_list(first, last)
        s = series_pack(mk, months)
        data = {'market': mk, 'label': cfg['label'], 'region': cfg['region'], 'm0': first, 'n': len(months), 'last': last, 'source': cfg['source'], 'valuation': cfg['valuation'],
                'level': cfg['level'], 'species_status': cfg['species_status'], 'fetched': now[:10], 'series': s}
        built[mk] = data
        miss = [m for m in months if m not in pub[mk]]
        got = sorted(pub[mk])
        prods = sorted({k.split('|')[0] for k in s})
        cover.append({'market': mk, 'label': cfg['label'], 'first_month': got[0], 'last_month': last, 'months_available': len(got), 'months_missing': len(miss),
                      'missing_list': miss[:60], 'publication_lag_months': round((dt.date.today().year - int(last[:4])) * 12 + dt.date.today().month - int(last[5:7]), 0),
                      'has_volume': True, 'has_value': True, 'detail': 'HTS 10 số (tên sản phẩm, loài rõ)' if mk == 'us' else 'HS6', 'auto_update': True,
                      'level': cfg['level'], 'products': prods, 'valuation': cfg['valuation'], 'source': cfg['source'],
                      'backfill_target': FIRST, 'backfill_complete': got[0] <= FIRST})
        (OUT / f'gmi-{mk}.js').write_text(js('', data, mk), encoding='utf-8', newline='\n')
    stats = {mk: market_stats(mk) for mk in MARKETS}
    for mk, cfg in MARKETS.items():
        if mk in built or not cfg.get('reporter'): continue
        f = RAW_CT / f"{cfg['reporter']}.jsonl"
        why = 'chưa tải (chưa có file Comtrade)' if not f.exists() else 'đã tải nhưng chưa có tháng nào được công bố (Comtrade chưa có dòng World)'
        cover.append({'market': mk, 'label': cfg['label'], 'status': 'not_built', 'reason': why, 'first_month': None, 'last_month': None, 'months_available': 0, 'months_missing': None,
                      'publication_lag_months': None, 'has_volume': False, 'has_value': False, 'detail': 'HS6', 'auto_update': True, 'level': cfg['level'], 'valuation': cfg['valuation'], 'source': cfg['source']})
    for c in cover:
        if c['market'] in stats and c.get('status') != 'not_built':
            c['status'] = 'built'; c['months_with_vn_catfish'] = stats[c['market']]['vn']
            if MARKETS[c['market']].get('eu_member'): c['detail'] = 'HS6; chỉ nhập từ Việt Nam/Trung Quốc (World gồm nội khối → không nạp)'
    chart_plan = plan(stats, built)
    for t in TABS:
        if t['k'] in chart_plan: t['ready'] = any(c['ok'] for c in chart_plan[t['k']])
    # Level C — Việt Nam báo cáo
    vm = vasep['monthly']['rows']
    cover.append({'market': 'vn_export_total', 'label': 'Xuất khẩu Việt Nam (tổng, VASEP/Hải quan)', 'first_month': vm[0][0], 'last_month': vm[-1][0], 'months_available': len(vm),
                  'months_missing': len(months_list(vm[0][0], vm[-1][0])) - len(vm), 'publication_lag_months': 1, 'has_volume': False, 'has_value': True,
                  'detail': 'tổng toàn ngành theo tháng; theo thị trường chỉ theo năm', 'auto_update': False, 'level': 'C', 'valuation': 'FOB', 'source': 'VASEP'})
    years = vasep['markets_fy']
    core = {'built': now, 'tabs': TABS, 'markets': {k: {kk: vv for kk, vv in v.items() if kk in ('label', 'region', 'tab', 'source', 'valuation', 'level', 'species_status', 'sources_pref')} for k, v in MARKETS.items()},
            'available': sorted(built), 'products': {k: {'label': v[0], 'species': v[1], 'form': v[2], 'group': v[3], 'note': v[4], 'level': PRODUCT_LEVEL[k]} for k, v in PRODUCTS.items()},
            'species': SPECIES, 'forms': FORMS, 'regions': DIM_REGION, 'sources': SOURCES, 'hs_history': HS_HISTORY,
            'fx': {'BRL': fx}, 'events': events(),
            'holidays': {'lny': LNY, 'easter': {str(y): easter(y) for y in range(2015, 2028)}},
            'vasep': {'monthly': vm, 'markets_fy': years, 'annual': vasep.get('annual'), 'source': 'VASEP (số liệu Hải quan Việt Nam)', 'level': 'C', 'valuation': 'FOB'},
            'coverage': cover, 'chart_plan': chart_plan}
    (OUT / 'gmi-core.js').write_text(js('PANG_GMI_CORE', core), encoding='utf-8', newline='\n')
    (OUT / 'coverage.json').write_text(json.dumps(cover, ensure_ascii=False, indent=1), encoding='utf-8', newline='\n')
    # warehouse (bảng dài, đọc được bằng công cụ khác)
    wh = {'built': now,
          'fact_whitefish_imports_monthly': {'columns': ['market', 'month', 'product', 'partner', 'kg', 'usd', 'level'],
              'rows': [[mk, m, p, pa, None if kg is None else round(kg), round(usd), PRODUCT_LEVEL[p]] for (mk, m, p, pa), (kg, usd) in sorted(imp.items())]},
          'fact_pangasius_exports_monthly': {'columns': ['month', 'market', 'usd_million', 'yoy_pct', 'level', 'valuation'], 'rows': [[r[0], 'TOTAL', r[1], r[2], 'C', 'FOB'] for r in vm]},
          'fact_trade_policy_events': core['events'], 'fact_fx_monthly': [{'month': m, 'pair': 'BRL/USD', 'value': v} for m, v in sorted(fx.items())],
          'dim_country': {k: {kk: vv for kk, vv in v.items() if kk in ('label', 'region')} for k, v in MARKETS.items()}, 'dim_region': DIM_REGION,
          'dim_fish_species': SPECIES, 'dim_product_form': FORMS, 'dim_hs_mapping': {k: {'label': v[0], 'species': v[1], 'form': v[2], 'note': v[4]} for k, v in PRODUCTS.items()},
          'dim_market_holidays': core['holidays'], 'dim_data_source': SOURCES}
    (OUT / 'warehouse.json').write_text(json.dumps(wh, ensure_ascii=False, separators=(',', ':')), encoding='utf-8', newline='\n')
    lines = ['# Báo cáo độ phủ dữ liệu — Global Pangasius Market Intelligence', '', f'Dựng lúc {now}. Level A = đúng loài cá tra, đủ lượng và trị giá; B = nhóm cá da trơn/proxy; C = chỉ tổng hợp.', '',
             '| Thị trường | Level | Tháng đầu | Tháng mới nhất | Số tháng có | Số tháng thiếu | Độ trễ (tháng) | Lượng | Trị giá | Chi tiết | Tự động |', '|---|---|---|---|---|---|---|---|---|---|---|']
    for c in cover:
        if c.get('status') == 'not_built':
            lines.append(f"| {c['label']} | {c['level']} | — | — | 0 | — | — | — | — | chưa dựng: {c['reason']} | {'có' if c['auto_update'] else 'không'} |"); continue
        lines.append(f"| {c['label']} | {c['level']} | {c['first_month']} | {c['last_month']} | {c['months_available']} | {c['months_missing']} | {c['publication_lag_months']} | {'có' if c['has_volume'] else 'không'} | {'có' if c['has_value'] else 'không'} | {c['detail']} | {'có' if c['auto_update'] else 'không'} |")
    tname = {t['k']: t['t'] for t in TABS}
    lines += ['', '## Chart giai đoạn 2 (EU & Anh, Mỹ Latinh, ASEAN)', '', 'Chart chỉ hiển thị khi đủ dữ liệu thật; không nội suy, không chart giữ chỗ.', '',
              '| Sub-tab | Chart | Trạng thái | Thị trường dùng | Điều kiện / lý do chưa dựng |', '|---|---|---|---|---|']
    for tab, cs in chart_plan.items():
        for c in cs:
            lines.append(f"| {tname[tab]} | {c['title']} | {'dựng' if c['ok'] else 'chưa dựng'} | {', '.join(MARKETS[m]['label'] for m in c['markets']) or '—'} | {c['need']} |")
    (OUT / 'coverage.md').write_text('\n'.join(lines) + '\n', encoding='utf-8', newline='\n')
    print('built markets:', sorted(built), '| facts:', len(imp))
    for c in cover: print(' ', c['market'], c['first_month'], c['last_month'], c['months_available'], 'months,', c['months_missing'], 'missing', c.get('reason', ''))
    for tab, cs in chart_plan.items(): print(' ', tab, 'charts:', ' '.join(f"{c['id']}{'+' if c['ok'] else '-'}" for c in cs))


if __name__ == '__main__':
    main()
