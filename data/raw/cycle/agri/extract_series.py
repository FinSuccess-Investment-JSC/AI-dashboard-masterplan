"""Chuẩn hóa chuỗi chu kỳ Nông nghiệp -> data/raw/cycle/agri/series/*.json. Chạy: python -I extract_series.py"""
import json, csv, calendar, datetime as dt
from pathlib import Path
ROOT = Path(__file__).resolve().parents[4]
OUT = Path(__file__).resolve().parent / 'series'
TODAY = '2026-12-10'
D = json.load(open(ROOT / 'data/agri-data.json', encoding='utf8'))
S = D['series']

def known_m(p, lag):
    y, m = int(p[:4]), int(p[5:7])
    e = dt.date(y, m, calendar.monthrange(y, m)[1])
    return (e + dt.timedelta(days=lag)).isoformat()
def known_q(p, lag=40):
    y, q = int(p[:4]), int(p[-1])
    e = dt.date(y, q * 3, calendar.monthrange(y, q * 3)[1])
    return (e + dt.timedelta(days=lag)).isoformat()

def write(id, label, unit, freq, source, url, definition, role, direction, hint, lag, status, rows, origin=None, **kw):
    meta = dict(id=id, label=label, unit=unit, freq=freq, source=source, source_url=url, definition=definition, role=role,
                direction=direction, transform_hint=hint, publication_lag_days=lag, status=status, fetched=TODAY)
    if origin: meta['origin'] = origin
    meta.update(kw); meta['rows'] = rows
    json.dump(meta, open(OUT / f'{id}.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    print(id, len(rows), rows[0]['p'] if rows else '-', rows[-1]['p'] if rows else '-')

def from_agri(key, field='value', start='2015-01', lag=3):
    return [{'p': r['date'], 'v': r[field], 'known': known_m(r['date'], lag)} for r in S[key]['records']
            if r['date'] >= start and r.get(field) is not None]

WB = ('World Bank Pink Sheet', 'https://www.worldbank.org/en/research/commodity-markets')
CU = ('Tổng cục Hải quan (thống kê tháng)', 'https://www.customs.gov.vn/')
O = 'data/agri-data.json'
# --- giá thế giới/trong nước
write('rice_vn5_wb', 'Giá gạo VN 5% tấm (WB)', 'USD/tấn', 'M', *WB, 'Giá gạo trắng 5% tấm Việt Nam bình quân tháng, FOB.', 'coincident', 1, 'yoy3m', 3, 'actual', from_agri('wb_rice_vn5'), O, season=True)
write('rice_th5_wb', 'Giá gạo Thái 5% tấm (WB)', 'USD/tấn', 'M', *WB, 'Giá gạo Thái Lan 5% tấm bình quân tháng, FOB Bangkok (chuẩn khu vực, dẫn dắt giá VN).', 'leading', 1, 'yoy3m', 3, 'actual', from_agri('wb_rice_th5'), O)
write('rice5_angiang', 'Giá gạo 5% tấm bán buôn An Giang', 'VND/kg', 'M', 'FAO FPMA', 'https://fpma.fao.org/', 'Giá bán buôn gạo 5% tấm An Giang, bình quân tháng (giá trong nước, sát doanh thu TAR/LTG).', 'coincident', 1, 'yoy3m', 30, 'actual', from_agri('fao_rice5_angiang', start='2019-01', lag=30), O)
write('coffee_robusta_wb', 'Cà phê Robusta (WB)', 'USD/kg', 'M', *WB, 'Giá cà phê Robusta bình quân tháng (cà phê nhân VN bám sát).', 'coincident', 1, 'yoy3m', 3, 'actual', from_agri('wb_coffee_robusta'), O, season=True)
write('urea_wb', 'Urê (WB, chi phí phân)', 'USD/tấn', 'M', *WB, 'Giá urê FOB Trung Đông, đầu vào phân bón (~15-25% chi phí trồng trọt).', 'coincident', -1, 'yoy3m', 3, 'actual', from_agri('wb_urea'), O)
write('dap_wb', 'DAP (WB, chi phí phân)', 'USD/tấn', 'M', *WB, 'Giá DAP bình quân tháng.', 'coincident', -1, 'yoy3m', 3, 'actual', from_agri('wb_dap'), O)
write('brent_wb', 'Dầu Brent (WB)', 'USD/thùng', 'M', *WB, 'Giá Brent bình quân tháng: chi phí vận tải/nhiên liệu/phân đạm.', 'leading', -1, 'yoy3m', 3, 'proxy', from_agri('wb_brent'), O)
# --- FAO FFPI
rows = list(csv.reader(open(OUT.parent / 'ffpi_raw.csv', encoding='utf-8-sig')))
hdr = next(r for r in rows if r and r[0] == 'Date')
for col, id, lab in [(1, 'ffpi', 'FAO Food Price Index'), (4, 'ffpi_cereals', 'FAO Cereals Price Index')]:
    out = []
    for r in rows:
        if r and len(r[0]) == 7 and r[0][4] == '-' and r[0] >= '2015-01' and r[col].strip():
            y, m = int(r[0][:4]), int(r[0][5:7])
            k = dt.date(y + (m == 12), m % 12 + 1, 4)  # công bố ~ngày 4-5 tháng sau (thứ Sáu đầu tháng)
            out.append({'p': r[0], 'v': float(r[col]), 'known': k.isoformat()})
    write(id, lab, 'chỉ số 2014-16=100', 'M', 'FAO', 'https://www.fao.org/worldfoodsituation/foodpricesindex/en/', f'{lab}, giá thế giới nominal (2014-2016=100).', 'leading', 1, 'yoy3m', 5, 'actual', out, 'data/raw/cycle/agri/ffpi_raw.csv')
# --- ONI
oni = json.load(open(ROOT / 'data/raw/cycle/fertilizer/series/noaa_oni.json', encoding='utf8'))
oni['label'] = 'Chỉ số ONI (El Nino/La Nina)'; oni['origin'] = 'data/raw/cycle/fertilizer/series/noaa_oni.json (NOAA CPC)'
oni['definition'] = 'Anomaly Nino3.4 trượt 3 tháng. El Nino > +0.5: hạn/xâm nhập mặn ĐBSCL/Tây Nguyên, giảm sản lượng lúa-cà phê-hồ tiêu sau 3-9 tháng, nâng giá.'
oni['note'] = 'Quan hệ với sản lượng/giá nông sản gián tiếp (hạn, xâm nhập mặn sau 3-9 tháng), cần kiểm định. Chuỗi chép từ bộ Phân bón; nhãn tháng ONI là trung bình trượt 3 tháng, quy ước nhãn và ngày known chưa xác minh offline.'
oni['role'] = 'leading'; oni['direction'] = 1; oni['transform_hint'] = 'level'; oni['fetched'] = TODAY
json.dump(oni, open(OUT / 'noaa_oni.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1); print('noaa_oni', len(oni['rows']))
# --- Hải quan: giá trị xuất khẩu
def customs(prefix, name, key, field, unit, role, hint, **kw):
    r = from_agri(key, field, start='2019-01', lag=9)
    return r
NAMES = {'rice': 'gạo', 'coffee': 'cà phê', 'pepper': 'hồ tiêu', 'cashew': 'hạt điều', 'tea': 'chè', 'fruit': 'rau quả'}
cx = {}
for k, n in NAMES.items():
    cx[k] = {r['p']: r for r in from_agri(f'hq_x_{k}', 'value', '2019-01', 9)}
    write(f'exp_{k}_usd', f'Xuất khẩu {n} (giá trị)', 'triệu USD', 'M', *CU, f'Kim ngạch xuất khẩu {n} tháng; tháng cuối là số sơ bộ, có thể điều chỉnh.', 'coincident', 1, 'yoy3m', 9, 'actual', list(cx[k].values()), O, season=True)
for k in ('rice', 'coffee', 'pepper', 'cashew'):
    write(f'exp_{k}_qty', f'Xuất khẩu {NAMES[k]} (khối lượng)', 'nghìn tấn', 'M', *CU, f'Khối lượng xuất khẩu {NAMES[k]} tháng.', 'coincident', 1, 'yoy3m', 9, 'actual', from_agri(f'hq_x_{k}', 'qty', '2019-01', 9), O, season=True)
    write(f'exp_{k}_unitvalue', f'Đơn giá xuất khẩu {NAMES[k]}', 'USD/tấn', 'M', *CU, f'Giá trị/khối lượng xuất khẩu {NAMES[k]} (ASP thực nhận).', 'coincident', 1, 'yoy3m', 9, 'actual', from_agri(f'hq_x_{k}', 'px', '2019-01', 9), O)
common = sorted(set.intersection(*[set(v) for v in cx.values()]))
comp = [{'p': p, 'v': round(sum(cx[k][p]['v'] for k in cx), 4), 'known': max(cx[k][p]['known'] for k in cx)} for p in common]
write('exp_agri_core_usd', 'Xuất khẩu nông sản cốt lõi (6 nhóm)', 'triệu USD', 'M', *CU, 'Tổng kim ngạch XK gạo + cà phê + hồ tiêu + hạt điều + chè + rau quả (không gồm thủy sản, gỗ, cao su, chăn nuôi vì đã có ngành riêng).', 'coincident', 1, 'yoy3m', 9, 'actual', comp, O, formula='sum(exp_rice_usd, exp_coffee_usd, exp_pepper_usd, exp_cashew_usd, exp_tea_usd, exp_fruit_usd) theo tháng, chỉ tháng cả 6 có số', season=True)
# --- tài chính quý
F = D['fin']; P = F['periods']; DT = F['data']
GRP = {'core': ['NSC', 'SSC', 'TAR', 'VSF', 'HAG', 'HNG', 'PAN']}
# Loại LTG (BCTC VNDirect dừng sau 2024Q1) và CAP (thiếu 2023Q3, 2026Q3); VSF thiếu 2019Q4-2020Q3 -> các quý đó không có dòng.
GL = {'core': 'nhóm nông nghiệp cốt lõi (NSC, SSC, TAR, VSF, HAG, HNG, PAN)'}
def val(t, k, i):
    x = DT[t][k][i]
    return x if isinstance(x, (int, float)) else None
for g, ts in GRP.items():
    rev, gro, npd = [], [], []
    for i, p in enumerate(P):
        r = [val(t, 'revenue', i) for t in ts]; gr = [val(t, 'gross', i) for t in ts]
        n = [val(t, 'npat_parent', i) if val(t, 'npat_parent', i) is not None else val(t, 'npat', i) for t in ts]
        kn = known_q(p)
        if None not in r: rev.append({'p': p, 'v': round(sum(r) , 3), 'known': kn})
        if None not in r and None not in gr and sum(r): gro.append({'p': p, 'v': round(sum(gr) , 3), 'known': kn, 'gm': round(sum(gr) / sum(r) * 100, 3)})
        if None not in n: npd.append({'p': p, 'v': round(sum(n) , 3), 'known': kn})
    base = dict(source='BCTC hợp nhất VNDirect finfo', url='https://api-finfo.vndirect.com.vn/v4/financial_statements')
    tk = ','.join(ts)
    write(f'fin_{g}_revenue', f'Doanh thu thuần {GL[g]}', 'tỷ đồng', 'Q', base['source'], base['url'], f'Tổng doanh thu thuần {GL[g]}; chỉ quý cả nhóm có số.', 'lagging', 1, 'yoy', 40, 'actual', rev, 'data/agri-data.json (fin)', formula=f'sum(revenue {tk})')
    write(f'fin_{g}_gross', f'Lợi nhuận gộp {GL[g]}', 'tỷ đồng', 'Q', base['source'], base['url'], f'Tổng lợi nhuận gộp {GL[g]}.', 'lagging', 1, 'yoy', 40, 'actual', [{k: v for k, v in r.items() if k != 'gm'} for r in gro], 'data/agri-data.json (fin)', formula=f'sum(gross {tk})')
    write(f'fin_{g}_gm', f'Biên gộp {GL[g]}', '%', 'Q', base['source'], base['url'], f'Biên gộp gộp nhóm {GL[g]}.', 'lagging', 1, 'level', 40, 'actual', [{'p': r['p'], 'v': r['gm'], 'known': r['known']} for r in gro], 'data/agri-data.json (fin)', formula=f'sum(gross)/sum(revenue) {tk}')
    write(f'fin_{g}_npat', f'LNST cổ đông công ty mẹ {GL[g]}', 'tỷ đồng', 'Q', base['source'], base['url'], f'Tổng LNST công ty mẹ (thiếu thì LNST hợp nhất) {GL[g]}.', 'lagging', 1, 'yoy', 40, 'actual', npd, 'data/agri-data.json (fin)', formula=f'sum(npat_parent|npat {tk})')
