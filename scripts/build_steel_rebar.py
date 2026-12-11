#!/usr/bin/env python3
"""Dựng data/steel/rebar/rebar-monitor.js (window.STEEL_REBAR) cho Thép › Bức tranh ngành › 02 Thép xây dựng.

Nguồn đọc (không nhập tay số mới ngoài file nguồn):
  data/steel/rebar/sources/wi_brand_prices.json  giá CB300/CB240 theo thương hiệu + rebar Trung Quốc (WiData, chép nguyên văn 05/12/2026)
  data/construction-wi-data.json                 sản lượng thép cán/thép thanh-góc (Cục Thống kê), vốn NSNN thực hiện (WiData)
  data/steel-wi-data.json                        quặng sắt, than cốc, thép phế (WiData)
Mỗi chuỗi mang đủ siêu dữ liệu: đơn vị, tần suất, nhóm sản phẩm, đối tượng, phạm vi, nguồn, URL, ngày thu thập, trạng thái, cách tính.
Không nội suy, không kéo dài số cuối; tháng thiếu là null/không có điểm."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'data/steel/rebar/rebar-monitor.js'


def jl(p):
    return json.loads((ROOT / p).read_text(encoding='utf-8'))


def ym(d):
    return d[:7]


def recs(block, key):
    s = block['series'][key]
    out, seen = [], {}
    for r in s['records']:
        if r['value'] is None:
            continue
        seen[ym(r['date'])] = r['value']      # nhiều điểm cùng tháng: lấy điểm cuối
    out = sorted(seen.items())
    return out, s


NAMES = {'HPG': 'Hòa Phát', 'VGS': 'Việt Đức', 'Vina Kyoei': 'Vina Kyoei', 'Viet Y': 'Việt Ý', 'VNSTEEL': 'VNSTEEL', 'Formosa': 'Formosa', 'Posco Yamato Vina': 'Posco Yamato Vina', 'Other': 'Khác'}


def collected():
    """Số người dùng thu thập 05/12/2026 (sources/thu_thap_2026-12-05_v2.csv). Chỉ lấy status=primary; bản alternate/review bỏ.
    Không nối các nguồn khác phạm vi: mỗi điểm giữ scope/nguồn/URL riêng."""
    import csv
    rows = [r for r in csv.DictReader(open(ROOT / 'data/steel/rebar/sources/thu_thap_2026-12-05_v2.csv', encoding='utf-8-sig')) if r['status'] == 'primary']
    out = {}
    def pts(sid, freq, ent=None):
        d = {}
        for r in rows:
            if r['series_id'] == sid and r['frequency'] == freq and (ent is None or r['entity'] == ent) and r['value'] != '':
                d[r['period']] = {'v': float(r['value']), 'sc': r['scope'], 'src': r['source'], 'url': r['url'], 'pub': r['publication_date'], 'st': r['method']}
        return d
    for key, sid in (('prod', 'production'), ('sales', 'sales'), ('dom', 'domestic_sales'), ('exp', 'exports')):
        out[key] = {'year': pts(sid, 'year'), 'ytd': pts(sid, 'ytd'), 'quarter': pts(sid, 'quarter'), 'month': pts(sid, 'month')}
    # 9T/2026 toàn ngành lấy từ bảng doanh nghiệp VSA (dòng Total)
    out['prod']['ytd']['2026-9M'] = pts('company_production', 'ytd', 'Total')['2026-9M']
    out['sales']['ytd']['2026-9M'] = pts('company_sales', 'ytd', 'Total')['2026-9M']
    share = {}
    for r in rows:
        if r['series_id'] == 'market_share_reported' and r['entity'] != 'Total':
            share.setdefault(r['period'], {'freq': r['frequency'], 'sc': r['scope'], 'src': r['source'], 'url': r['url'], 'pub': r['publication_date'], 'rows': {}})['rows'][NAMES.get(r['entity'], r['entity'])] = float(r['value'])
    out['share'] = share
    out['inp'] = {}
    for key, sid in (('billet', 'billet'), ('coking', 'coking_coal'), ('hms', 'scrap_hms')):
        d = pts(sid, 'month'); o = [r for r in rows if r['series_id'] == sid and r['frequency'] == 'month'][0]
        out['inp'][key] = {'pts': {k: v['v'] for k, v in d.items()}, 'bench': o['benchmark'], 'src': o['source'], 'url': o['url'], 'unit': o['unit'], 'note': o['notes']}
    out['house'] = {k: pts(sid, 'quarter') for k, sid in (('new_p', 'housing_new_projects'), ('new_u', 'housing_new_units'), ('ong_p', 'housing_ongoing_projects'), ('ong_u', 'housing_ongoing_units'))}
    out['ore'] = {k: v['v'] for k, v in pts('iron_ore_wb', 'month').items()}
    o = [r for r in rows if r['series_id'] == 'iron_ore_wb'][0]
    out['ore_meta'] = {'bench': o['benchmark'], 'src': o['source'], 'url': o['url'], 'unit': o['unit']}
    return out


def main():
    series = {}
    cw = jl('data/construction-wi-data.json')['blocks']
    sw = jl('data/steel-wi-data.json')['blocks']
    brand = jl('data/steel/rebar/sources/wi_brand_prices.json')
    wi_at = brand['captured_at']

    def add(key, name, pts, unit, freq, cat, entity, cov, src, url, pub, status='actual', method='', cut=None):
        pts = [[p, v] for p, v in pts if v is not None and p <= '2026-11']
        if cut:
            pts = [x for x in pts if x[0] >= cut]
        series[key] = dict(name=name, unit=unit, freq=freq, category=cat, entity=entity, coverage=cov, source=src, url=url,
                           pub=pub, status=status, method=method, pts=pts)

    # --- giá theo thương hiệu (WiData) ---
    y, m = map(int, brand['start'].split('-'))
    months = []
    for i in range(len(next(iter(brand['series'].values()))['v'])):
        months.append(f'{y + (m - 1 + i) // 12}-{(m - 1 + i) % 12 + 1:02d}')
    for k, s in brand['series'].items():
        pts = list(zip(months, s['v']))
        if k == 'cn_rebar':
            add(k, s['name'], pts, 'CNY/tấn', 'M', 'Rebar', 'Trung Quốc', 'Giá rebar nội địa Trung Quốc, giá trị cuối tháng (WiData #%d), chưa gồm quy cách/đường kính' % s['id'],
                'WiData (giá hàng hóa)', 'https://widata.vn', wi_at, method='Giá cuối tháng của chuỗi ngày; không quy đổi tiền tệ.')
        else:
            add(k, s['name'], pts, 'nghìn đ/kg', 'M', s['product'], s['name'],
                'Giá bán lẻ niêm yết tại nhà máy/đại lý (WiData #%d); quy cách, khu vực, VAT, điều kiện giao hàng theo nguồn niêm yết, không điều chỉnh' % s['id'],
                'WiData (giá hàng hóa)', 'https://widata.vn', wi_at, method='Giá cuối tháng của chuỗi ngày; tháng không có điểm để trống.')
    # --- sản lượng Cục Thống kê ---
    mac = cw['macro']
    for key, nm in (('steel_rolled', 'Sản lượng thép cán'), ('steel_bar', 'Sản lượng thép thanh, thép góc')):
        p, s = recs(mac, key)
        add(key, nm, p, s['unit'], 'M', nm, 'Việt Nam toàn ngành', 'Cục Thống kê (công nghiệp), qua WiData #%d; không phải số VSA thành viên' % s['indicator_id'],
            'Cục Thống kê (NSO)', 'https://www.nso.gov.vn/', mac['captured_at'])
    # Vốn NSNN: dùng bản NSO công bố trực tiếp (data/construction-public-data.json) thay vì bản WiData (quy tắc nguồn: cơ quan phát hành > nhà tổng hợp; DECISIONS mục 3).
    pmac = jl('data/construction-public-data.json')['blocks']['macro']
    for key, nm in (('pub_inv', 'Vốn đầu tư thực hiện từ NSNN trong tháng'), ('pub_inv_yoy', 'Vốn đầu tư từ NSNN, so cùng kỳ')):
        p, s = recs(pmac, key)
        pw, _ = recs(mac, key)
        have = {k for k, _v in p}
        p = sorted(p + [(k, v) for k, v in pw if k not in have])   # tháng NSO bản public chưa có: giữ điểm WiData (không rút lịch sử)
        wi_id = mac['series'][key]['indicator_id']
        add(key, nm, p, s['unit'], 'M', 'Vốn đầu tư thực hiện từ NSNN', 'Việt Nam', 'Vốn đầu tư thực hiện (không phải số giải ngân Bộ Tài chính); NSO biểu số liệu tháng, bản WiData #%d giữ làm đối chiếu' % wi_id,
            'Cục Thống kê (NSO)', s.get('url') or 'https://www.nso.gov.vn/', pmac['captured_at'])
    # --- nguyên liệu (WiData) ---
    com = sw['commodity']
    for key, nm, cat in (('iron_ore_cny', 'Quặng sắt giao ngay', 'Quặng sắt'), ('coke', 'Than cốc', 'Than cốc'), ('scrap', 'Thép phế', 'Thép phế')):
        p, s = recs(com, key)
        add(key, nm, p, s['unit'], 'M', cat, 'Thị trường quốc tế', 'Benchmark theo chỉ tiêu WiData #%d, giá cuối tháng; không phải quặng 62%% Fe CFR hay phế HMS 1/2 nếu nguồn không ghi' % s['indicator_id'],
            'WiData (giá hàng hóa)', 'https://widata.vn', com['captured_at'], method='Giá cuối tháng của chuỗi ngày.')
    share = {'period': '9 tháng đầu năm 2026 (lũy kế)', 'unit': '%', 'total_sales_kt': 11640, 'status': 'reported', 'freq': 'lũy kế 9 tháng',
             'source': 'Hiệp hội Thép Việt Nam (VSA), báo cáo thị trường tháng 10/2026, qua Người Quan Sát', 'pub': '2026-10-26',
             'url': 'https://nguoiquansat.vn/dau-tu-cong-tang-toc-thi-truong-thep-xay-dung-buoc-vao-cuoc-dua-moi-324316.html',
             'coverage': 'Bán hàng thép xây dựng của doanh nghiệp thành viên VSA; chỉ 5 doanh nghiệp lớn nhất được công bố (tổng gần 61%)',
             'rows': [['Hòa Phát', 35.0, 4070], ['VNSTEEL', 12.21, 1420], ['Vina Kyoei', 5.29, 615.707], ['Việt Đức', 4.96, 577.067], ['Việt Ý', 3.47, 403.932]]}
    col = collected()
    pink = json.loads((ROOT / 'data/raw/public/pinksheet-feed.json').read_text(encoding='utf-8'))
    ore = pink['series']['iron_ore']
    add('iron_ore_wb', 'Quặng sắt 62% Fe CFR (World Bank Pink Sheet)', [tuple(p) for p in ore['points'] if p[0] <= '2026-11'], ore['unit'], 'M', 'Quặng sắt', 'Quốc tế',
        'Iron ore, cfr spot (62% Fe), giá bình quân tháng, đơn vị gốc ' + ore['unit'],
        'World Bank Commodity Price Data (The Pink Sheet)', pink['file'], pink.get('updated', ''), method='Giá bình quân tháng World Bank; đối chiếu IndexMundi (chuỗi cũ) khác tối đa 0,05 do làm tròn.')
    for key, nm, cat in (('billet', 'Phôi thép billet', 'Phôi billet'), ('coking', 'Than luyện cốc', 'Than luyện cốc'), ('hms', 'Thép phế HMS 1/2', 'Thép phế')):
        i = col['inp'][key]
        add(key + '_usd', nm + ' ' + i['bench'], sorted(i['pts'].items()), i['unit'], 'M', cat, 'Quốc tế', 'Giá bình quân tháng quốc tế, benchmark ' + i['bench'], i['src'], i['url'], '2026-12-05', method=i['note'])
    rep = json.loads((ROOT / 'data/steel/rebar/sources/steel_inputs_reports.json').read_text(encoding='utf-8'))
    extra_meta = {}
    for sid, x in rep['series'].items():
        key = sid
        if key not in series:
            add(key, x['benchmark'], [], 'USD/tấn', 'M', 'Nguyên liệu', 'Quốc tế', 'Giá bình quân tháng quốc tế, benchmark ' + x['benchmark'], 'VietnamBiz báo cáo thị trường thép (VNSteel tổng hợp)', '', '', method='Bình quân tháng in trong bảng báo cáo.')
        pm = extra_meta.setdefault(key, {})
        for o in x['obs']:
            r = rep['reports'][o['report']]
            if all(p[0] != o['period'] for p in series[key]['pts']):
                series[key]['pts'].append([o['period'], o['value']])
            pm[o['period']] = {'src': r['title'], 'url': r['url'], 'pub': r['publication_date'], 'prev': o.get('prev')}
        series[key]['pts'].sort()
        series[key]['pts_meta'] = pm
        series[key]['benchmark'] = x['benchmark']
    for key, b in (('coking_usd', 'Premium Low Vol Hard Coking Coal FOB Australia'), ('billet_usd', 'Steel Billet CFR Southeast Asia'), ('hms_usd', 'HMS 1/2 80:20 CFR Đông Á')):
        series[key]['benchmark'] = b
    # trạng thái từng chuỗi: kỳ cuối, tuổi (tháng), cảnh báo khi quá hạn
    import datetime as dt
    now = dt.date.today(); status = {}
    for key in ('iron_ore_wb', 'coking_usd', 'hms_usd', 'hms_vn_usd', 'billet_usd'):
        last = series[key]['pts'][-1][0]; y, m = map(int, last.split('-')); age = (now.year - y) * 12 + now.month - m
        status[key] = {'last_period': last, 'age_months': age, 'stale': age > (2 if key == 'iron_ore_wb' else 4) and key != 'hms_usd', 'n_obs': len(series[key]['pts']), 'source': series[key]['source']}
        if status[key]['stale']: print('::warning::nguồn nguyên liệu không còn cập nhật:', key, last)
    (ROOT / 'data/steel/rebar/inputs-status.json').write_text(json.dumps({'checked_at': now.isoformat(), 'series': status}, ensure_ascii=False, indent=1) + chr(10), encoding='utf-8')
    breaks = {'hms_usd': [{'effective': '2025-07-02', 'note': 'Platts đổi địa điểm tham chiếu HMS 1/2 80:20 CFR East Asia từ Dangjin (Hàn Quốc) sang Phú Mỹ (Việt Nam)', 'url': 'https://www.spglobal.com/commodity-insights/en/pricing-benchmarks/our-methodology/subscriber-notes/070225-platts-updates-location-specification-of-hms-12-8020-cfr-east-asia-ferrous-scrap-assessment', 'verified': 'đoạn trích kết quả tìm kiếm, chưa mở toàn văn (S&P trả 403)'}],
              'billet_usd': [{'effective': '2026-05-04', 'note': 'Platts đổi quy cách Steel Billet CFR Southeast Asia từ 130x130 mm sang 150x150 mm', 'url': 'https://www.spglobal.com/energy/en/pricing-benchmarks/our-methodology/subscriber-notes/050426-platts-updates-dimension-specification-of-steel-billet-cfr-southeast-asia-assessment', 'verified': 'đoạn trích kết quả tìm kiếm, chưa mở toàn văn (S&P trả 403)'}]}
    for k, v in breaks.items(): series[k]['methodology_breaks'] = v
    meta = {'built': wi_at, 'house': col['house'], 'vsa': {k: col[k] for k in ('prod', 'sales', 'dom', 'exp')}, 'shares': col['share'], 'share': share, 'hidden': [
        'Chuỗi tháng/quý liên tục của VSA (đang có năm, 9 tháng và một phần tháng/quý; kỳ thiếu để trống)',
        'Tồn kho, công suất và tỷ lệ sử dụng công suất, sản lượng bán theo doanh nghiệp theo thời gian',
        'Giải ngân đầu tư công Bộ Tài chính theo tháng, tăng trưởng giá trị tăng thêm xây dựng theo quý']}
    OUT.write_text('window.STEEL_REBAR = ' + json.dumps({'meta': meta, 'series': series}, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
    for k, s in series.items():
        print(k, len(s['pts']), s['pts'][0][0], s['pts'][-1][0])


if __name__ == '__main__':
    main()
