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
    for key, nm in (('pub_inv', 'Vốn đầu tư thực hiện từ NSNN trong tháng'), ('pub_inv_yoy', 'Vốn đầu tư từ NSNN, so cùng kỳ')):
        p, s = recs(mac, key)
        add(key, nm, p, s['unit'], 'M', 'Vốn đầu tư thực hiện từ NSNN', 'Việt Nam', 'Vốn đầu tư thực hiện (không phải số giải ngân Bộ Tài chính), WiData #%d' % s['indicator_id'],
            'Cục Thống kê (NSO)', 'https://www.nso.gov.vn/', mac['captured_at'])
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
    add('iron_ore_wb', 'Quặng sắt ' + col['ore_meta']['bench'], sorted(col['ore'].items()), col['ore_meta']['unit'], 'M', 'Quặng sắt', 'Quốc tế', 'Giá bình quân tháng quốc tế, benchmark ' + col['ore_meta']['bench'],
        col['ore_meta']['src'], col['ore_meta']['url'], '2026-12-05', method='Nguồn thứ cấp dẫn World Bank, ngày đăng nguồn không có.')
    for key, nm, cat in (('billet', 'Phôi thép billet', 'Phôi billet'), ('coking', 'Than luyện cốc', 'Than luyện cốc'), ('hms', 'Thép phế HMS 1/2', 'Thép phế')):
        i = col['inp'][key]
        add(key + '_usd', nm + ' ' + i['bench'], sorted(i['pts'].items()), i['unit'], 'M', cat, 'Quốc tế', 'Giá bình quân tháng quốc tế, benchmark ' + i['bench'], i['src'], i['url'], '2026-12-05', method=i['note'])
    meta = {'built': wi_at, 'house': col['house'], 'vsa': {k: col[k] for k in ('prod', 'sales', 'dom', 'exp')}, 'shares': col['share'], 'share': share, 'hidden': [
        'Chuỗi tháng/quý liên tục của VSA (đang có năm, 9 tháng và một phần tháng/quý; kỳ thiếu để trống)',
        'Tồn kho, công suất và tỷ lệ sử dụng công suất, sản lượng bán theo doanh nghiệp theo thời gian',
        'Giải ngân đầu tư công Bộ Tài chính theo tháng, tăng trưởng giá trị tăng thêm xây dựng theo quý']}
    OUT.write_text('window.STEEL_REBAR = ' + json.dumps({'meta': meta, 'series': series}, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
    for k, s in series.items():
        print(k, len(s['pts']), s['pts'][0][0], s['pts'][-1][0])


if __name__ == '__main__':
    main()
