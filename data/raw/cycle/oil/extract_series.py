"""Chuẩn hóa chuỗi chu kỳ Dầu khí từ file trong repo -> data/raw/cycle/oil/series/<id>.json.
Chạy từ gốc repo:  python data/raw/cycle/oil/extract_series.py   (idempotent)"""
import json, datetime as dt, collections, calendar
R = lambda p: json.load(open(p, encoding='utf-8'))
OUT = 'data/raw/cycle/oil/series/'
TODAY = '2026-12-10'

def nxt(p, day):  # ngày `day` của tháng sau p (YYYY-MM)
    y, m = map(int, p.split('-')); m += 1
    if m == 13: y, m = y + 1, 1
    return f'{y:04d}-{m:02d}-{day:02d}'

def save(id, rows, **meta):
    rows = [r for r in rows if r['v'] is not None]
    meta.update(id=id, fetched=TODAY, rows=rows)
    order = ['id','label','unit','freq','source','source_url','definition','role','direction','transform_hint',
             'publication_lag_days','status','origin','formula','note','fetched','rows']
    d = {k: meta[k] for k in order if k in meta}
    json.dump(d, open(OUT + id + '.json', 'w', encoding='utf-8'), ensure_ascii=False)
    print(id, len(rows), rows[0]['p'], rows[-1]['p'])

# 1 Brent: EIA Europe Brent Spot FOB (bình quân ngày -> tháng) = bản thắng theo DECISIONS 3 (EIA > Pink Sheet); Pink Sheet giữ làm đối chiếu
b = R('data/oil/refinery/refinery_crude_benchmarks.json')
PS = b['source_url']
_t = open('data/daily-data.js', encoding='utf-8').read()
_eia = json.loads(_t[_t.index('=') + 1:].rstrip().rstrip(';'))['sources']['brent']
_acc = collections.defaultdict(list)
for r in _eia['records']:
    if r['value'] is not None: _acc[r['date'][:7]].append(r['value'])
_last = max(r['date'] for r in _eia['records'])[:7]
save('brent_usd', [dict(p=p, v=round(sum(v) / len(v), 3), known=nxt(p, 3)) for p, v in sorted(_acc.items()) if '2015-01' <= p < _last],
     label='Giá dầu Brent bình quân tháng (EIA)', unit='USD/thùng', freq='M', source='EIA - Europe Brent Spot Price FOB (RBRTE), bình quân các ngày giao dịch trong tháng',
     source_url='https://www.eia.gov/dnav/pet/hist/LeafHandler.ashx?n=PET&s=RBRTE&f=D', definition='Giá Brent giao ngay bình quân tháng, danh nghĩa USD; tháng đang chạy bị loại. Bản World Bank Pink Sheet (chênh 0-5 USD/thùng) giữ ở data/oil/refinery/refinery_crude_benchmarks.json làm đối chiếu.',
     role='leading', direction=1,
     transform_hint='yoy3m; level để so với chi phí khoan/điểm hòa vốn', publication_lag_days=3, status='actual',
     origin='data/daily-data.js (sources.brent, EIA)')
save('dubai_usd', [dict(p=r['period'], v=r['dubai'], known=nxt(r['period'], 3)) for r in b['records'] if r['period'] >= '2015-01'],
     label='Giá dầu Dubai bình quân tháng', unit='USD/thùng', freq='M', source='World Bank Commodity Price Data (Pink Sheet)',
     source_url=PS, definition='Giá Dubai bình quân tháng, danh nghĩa USD; chuẩn dầu thô chua châu Á (đối chiếu giá vốn BSR).',
     role='coincident', direction=1, transform_hint='level', publication_lag_days=3, status='actual',
     origin='data/oil/refinery/refinery_crude_benchmarks.json')

# 2 Crack Singapore (KNOC Opinet daily -> monthly mean) ------------------------
c = R('data/oil/refinery/refinery_crack_spreads.json')
acc = collections.defaultdict(list)
for i, d in enumerate(c['dates']):
    r, g, du = c['ron92'][i], c['gasoil_005'][i], c['dubai'][i]
    if None in (r, g, du): continue
    acc[d[:7]].append((r + g) / 2 - du)
rows = []
for p in sorted(acc):
    y, m = map(int, p.split('-')); nd = sum(1 for d in c['dates'] if d[:7] == p)
    last = calendar.monthrange(y, m)[1]
    if p >= '2026-12' or len(acc[p]) < 10: continue  # tháng chưa đủ
    kn = dt.date(y, m, last) + dt.timedelta(days=1)
    rows.append(dict(p=p, v=round(sum(acc[p]) / len(acc[p]), 3), known=kn.isoformat()))
save('sg_crack_usd', rows, label='Crack spread lọc dầu Singapore (xăng RON92 + dầu 0,05%S)/2 − Dubai', unit='USD/thùng', freq='M',
     source='KNOC Opinet (giá Singapore hằng ngày)', source_url='https://www.opinet.co.kr/glopopdSelect.do',
     definition='Bình quân tháng của chênh lệch giữa giá sản phẩm Singapore và dầu Dubai cùng ngày; chỉ ngày đủ 3 giá; tháng cần ≥10 ngày.',
     role='coincident', direction=1, transform_hint='level (không YoY: có thể âm)', publication_lag_days=1, status='actual',
     formula='mean_ngày( (RON92 + gasoil_0.05%S)/2 − Dubai ), USD/thùng', origin='data/oil/refinery/refinery_crack_spreads.json')

# 3-5 NSO sản lượng ------------------------------------------------------------
o = R('data/oil-output.json')
est = {m[0] for m in o['monthly'] if m[3] == 'estimate'}
mon = o['monthly']
def nso(idx, id, label, unit, definition, **kw):
    save(id, [dict(p=m[0], v=m[idx], known=nxt(m[0], 6), **({'est': True} if m[3] == 'estimate' else {})) for m in mon],
         label=label, unit=unit, freq='M', source='Cục Thống kê (NSO) qua WiData/Dữ Liệu Kinh Tế',
         source_url='https://www.nso.gov.vn/bao-cao-tinh-hinh-kinh-te-xa-hoi-hang-thang/', definition=definition,
         publication_lag_days=6, origin='data/oil-output.json', **kw)
nso(1, 'vn_crude_output', 'Sản lượng dầu thô khai thác trong nước', 'nghìn tấn',
    'Dầu thô khai thác (NSO, Sản phẩm công nghiệp chủ yếu). Tháng gần nhất là ước tính NSO (row có est=true).',
    role='coincident', direction=1, transform_hint='yoy3m', status='actual', note='2015-07 → nay; thiếu 2015-01..06')
nso(2, 'vn_gas_output', 'Sản lượng khí đốt thiên nhiên khai thác', 'triệu m3',
    'Khí đốt thiên nhiên dạng khí (NSO). Tháng gần nhất là ước tính (est=true).',
    role='coincident', direction=1, transform_hint='yoy3m', status='actual')

v = R('data/oil/refinery/refinery_vn_output.json')['series']
save('vn_fuel_output', [dict(p=p, v=x, known=nxt(p, 6), **({'est': True} if p == '2026-11' else {})) for p, x in v['fuel_output']['values'].items() if p >= '2019-01'],
     label='Sản lượng xăng dầu sản xuất trong nước (BSR + Nghi Sơn)', unit='nghìn tấn', freq='M',
     source='Cục Thống kê (NSO) - Sản phẩm công nghiệp chủ yếu', source_url='https://www.nso.gov.vn/',
     definition='"Xăng, dầu các loại" sản xuất trong nước, tháng; số sơ bộ lấy từ biểu tháng sau; tháng gần nhất là ước tính.',
     role='coincident', direction=1, transform_hint='yoy3m', publication_lag_days=6, status='actual',
     origin='data/oil/refinery/refinery_vn_output.json', note='NM Nghi Sơn chạy từ 2018-11; 2018-12 bỏ do chạy thử')

# 6 Hải quan: nhập dầu thô, nhập xăng dầu -------------------------------------
t = R('data/oil-trade.json')['totals']
for k, id, label, defn in [('crude_imp', 'vn_crude_imports', 'Nhập khẩu dầu thô (lượng)', 'Dầu thô HS 2709, Hải quan, lượng nhập.'),
                           ('fuel_imp', 'vn_fuel_imports', 'Nhập khẩu xăng dầu các loại (lượng)', 'Nhóm xăng dầu các loại (HS 2710 một phần), Hải quan.')]:
    save(id, [dict(p=p, v=round(x[0] / 1000, 3), known=nxt(p, 9)) for p, x in sorted(t[k].items())],
         label=label, unit='nghìn tấn', freq='M', source='Tổng cục Hải quan (biểu 2N)', source_url='https://www.customs.gov.vn/',
         definition=defn + ' Tháng gần nhất là số sơ bộ.', role='coincident', direction=1 if k == 'crude_imp' else -1,
         transform_hint='yoy3m', publication_lag_days=9, status='actual', origin='data/oil-trade.json',
         note='Nhập crude = nguyên liệu NM Nghi Sơn (+ phần Dung Quất); nhập xăng dầu cao = nguồn cung nội địa thiếu (hưởng lợi PLX/OIL qua khối lượng, bất lợi biên lọc dầu nội).')

# 7 Nguồn cung xăng dầu ròng (composite) ---------------------------------------
fk = R('data/fuel-tracker.json')['supply']['rows']
save('vn_fuel_net_supply', [dict(p=r['m'], v=r['net'], known=nxt(r['m'], 9), **({'est': True} if r.get('prod_st') == 'uoc_tinh' else {})) for r in fk],
     label='Nguồn cung xăng dầu ròng (proxy cầu nội địa)', unit='nghìn tấn', freq='M', source='NSO + Tổng cục Hải quan',
     source_url='https://www.nso.gov.vn/', definition='Không phải tiêu thụ thực tế: chưa trừ thay đổi tồn kho. Tháng thiếu sản xuất bị bỏ (không nội suy).',
     role='coincident', direction=1, transform_hint='yoy3m', publication_lag_days=9, status='partial',
     formula='sản xuất xăng dầu (NSO) + nhập khẩu xăng dầu (Hải quan) − xuất khẩu xăng dầu', origin='data/fuel-tracker.json (supply.rows)',
     note='Thiếu 15 tháng (prod_dropped) trong 2019-01..2026-11')

# 8 Giàn khoan Mỹ ---------------------------------------------------------------
g = R('data/oil-crude.json')['rigs']
save('us_oil_rigs', [dict(p=p, v=x, known=nxt(p, 5)) for p, x in g['records'] if p >= '2015-01'],
     label='Số giàn khoan dầu (Mỹ) đang hoạt động, bình quân tháng', unit='giàn', freq='M', source='Baker Hughes qua EIA',
     source_url=g['source_url'], definition='US Crude Oil Rotary Rigs in Operation. Proxy thế giới cho chu kỳ capex thượng nguồn; PVD/PVS khai thác Đông Nam Á/jack-up nên chỉ là chỉ báo gián tiếp.',
     role='leading', direction=1, transform_hint='yoy', publication_lag_days=5, status='proxy', origin='data/oil-crude.json (rigs)')

# 9 LNG Nhật, TTF ----------------------------------------------------------------
gg = R('data/oil-gas.json')['wb']
for k, id, label in [('lng_japan', 'lng_japan_usd', 'Giá LNG nhập khẩu Nhật Bản (WB)'), ('ttf', 'ttf_usd', 'Giá khí châu Âu TTF (WB)')]:
    s = gg['series'][k]
    save(id, [dict(p=p, v=x, known=nxt(p, 3)) for p, x in s['points'] if p >= '2015-01'], label=label, unit='USD/MMBtu', freq='M',
         source='World Bank Commodity Price Data (Pink Sheet)', source_url=gg['file'], definition=s['name'] + '.',
         role='lagging' if k == 'lng_japan' else 'coincident', direction=1, transform_hint='yoy3m', publication_lag_days=3,
         status='actual', origin='data/oil-gas.json (wb.series.%s)' % k,
         note='Giá khí PV GAS bán theo công thức gắn dầu FO/Brent trễ vài tháng; LNG Nhật là proxy cho LNG.')

# 10 Giá khí nội địa (bản tin PGV) ------------------------------------------------
pg = R('data/gas/pgv_gas.json')['records']
save('pgv_domestic_gas_price', [dict(p=r['period'], v=r['domestic_gas_price_usd_mmbtu'], known=((r.get('field_source') or {}).get('domestic_gas_price_usd_mmbtu') or {}).get('publication_date') or r['publication_date']) for r in pg if r['domestic_gas_price_usd_mmbtu'] is not None],
     label='Giá khí nội địa cấp cho Phú Mỹ (bản tin EVNGENCO3)', unit='USD/MMBtu', freq='M', source='EVNGENCO3 (PGV) bản tin nhà đầu tư',
     source_url='https://www.genco3.com/', definition='Giá khí nội địa theo bản tin tháng của PGV; không phải giá bán trung bình của PV GAS.',
     role='lagging', direction=1, transform_hint='level', publication_lag_days=16, status='partial', origin='data/gas/pgv_gas.json',
     note='2018-05 → 2026-10; có thể thiếu tháng')
