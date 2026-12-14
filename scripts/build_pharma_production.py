#!/usr/bin/env python3
"""Dựng data/pharma-production.json + .js (window.PHARMA_PRODUCTION) cho sub-tab "Sản xuất dược" (Duoc/, tab Bức tranh ngành).

Đầu vào
- Chuỗi tháng: các lần lưu WiMCP (data/raw/wi/pharma/*.json và data/raw/wi/.inbox/*.json), khai ở data/pharma-wi-contract.json
  (block production_trade, production_iip_ytd, production_recent). Không chép tay số. Mỗi lần chạy lại lấy bản lưu MỚI NHẤT cho từng
  tháng (captured_at lớn hơn thắng), nên chạy tăng dần: gọi lại WiMCP với from_time mới, lưu, rồi chạy script này.
- Lịch sử IIP, nhập khẩu thuốc thành phẩm trước tháng của bản lưu mới: data/pharma-public-data.json (NSO, Hải quan, đã dựng sẵn).
- BCTC quý 6 doanh nghiệp sản xuất dược: data/pharma-financials.json (VNDirect finfo, scripts/build_pharma_financials.py).

Đầu ra: mỗi chuỗi có series_id, unit, frequency, coverage, source, source_url, publication_date (nếu biết), last_checked,
methodology, data_status. Kỳ mới nhất của từng chuỗi lấy từ chính chuỗi, không phải ngày chạy.

Cách chạy:  PYTHONUTF8=1 python scripts/build_pharma_production.py
Trang không gọi API khi mở; chỉ đọc file sinh ra. Không dùng khóa nào.
"""
import datetime as dt
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_pharma_wi import captures  # noqa: E402
from build_realestate_wi import matches  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
CONTRACT = ROOT / 'data' / 'pharma-wi-contract.json'
PUBLIC = ROOT / 'data' / 'pharma-public-data.json'
FIN = ROOT / 'data' / 'pharma-financials.json'
OUT_JSON = ROOT / 'data' / 'pharma-production.json'
OUT_JS = ROOT / 'data' / 'pharma-production.js'

WIDATA = 'https://widata.vn/'
TICKERS = ['DHG', 'IMP', 'DBD', 'TRA', 'DMC', 'DVN']
FIN_ITEMS = ['revenue', 'cogs', 'gross', 'selling', 'admin', 'op_profit', 'pbt', 'tax', 'npat', 'da', 'cfo', 'capex',
             'inventory', 'receivables', 'payables', 'equity', 'st_debt', 'lt_debt', 'cash', 'st_invest', 'total_assets']
CF_ITEMS = ['cfo', 'capex', 'da']

# series_id -> (chỉ tiêu Wi, tên, đơn vị, phương pháp, nguồn gốc, url gốc, ngày Wi cập nhật lần cuối nếu đã đọc được, lịch sử dự phòng)
SERIES = {
    'import_api': dict(ind=92771, name='Nhập khẩu nguyên phụ liệu dược phẩm', unit='triệu USD', source='Cục Hải quan, qua WiData (bảng 63)',
                       url='https://www.customs.gov.vn/', pub=None, fallback=None,
                       method='Kim ngạch nhập khẩu nhóm hàng nguyên phụ liệu dược phẩm theo tháng; là tiền nhập, không phải đơn giá.'),
    'import_api_cn': dict(ind=97234, name='Nhập khẩu nguyên phụ liệu dược phẩm từ Trung Quốc', unit='triệu USD',
                          source='Cục Hải quan, qua WiData (bảng 64)', url='https://www.customs.gov.vn/', pub='2026-11-10', fallback=None,
                          method='Kim ngạch nhập khẩu nguyên phụ liệu dược phẩm theo nước xuất xứ, theo tháng.'),
    'import_api_in': dict(ind=98833, name='Nhập khẩu nguyên phụ liệu dược phẩm từ Ấn Độ', unit='triệu USD',
                          source='Cục Hải quan, qua WiData (bảng 64)', url='https://www.customs.gov.vn/', pub='2026-11-10', fallback=None,
                          method='Kim ngạch nhập khẩu nguyên phụ liệu dược phẩm theo nước xuất xứ, theo tháng.'),
    'import_drugs': dict(ind=92777, name='Nhập khẩu dược phẩm (thành phẩm)', unit='triệu USD', source='Cục Hải quan, qua WiData (bảng 63)',
                         url='https://www.customs.gov.vn/', pub=None, fallback='import_drugs',
                         method='Kim ngạch nhập khẩu nhóm hàng dược phẩm theo tháng. Lịch sử đến 09/2026 từ pharma-public-data, các tháng sau từ bản lưu WiMCP.'),
    'iip_yoy': dict(ind=202911, name='IIP sản xuất thuốc, hóa dược và dược liệu: so cùng tháng năm trước', unit='%',
                    source='Cục Thống kê (NSO), qua WiData (bảng 38)', url='https://www.nso.gov.vn/', pub='2026-12-03', fallback='iip_pharma',
                    method='Tốc độ tăng chỉ số sản xuất công nghiệp theo tháng so cùng tháng năm trước. Wi không có chỉ số mức tuyệt đối.'),
    'iip_ytd': dict(ind=202948, name='IIP sản xuất thuốc, hóa dược và dược liệu: lũy kế từ đầu năm so cùng kỳ', unit='%',
                    source='Cục Thống kê (NSO), qua WiData (bảng 38)', url='https://www.nso.gov.vn/', pub='2026-12-03', fallback=None,
                    method='Tốc độ tăng chỉ số sản xuất công nghiệp lũy kế từ đầu năm so cùng kỳ năm trước.'),
}
# Quy tắc nguồn (DECISIONS mục 3): bản cơ quan phát hành công bố trực tiếp (NSO, Hải quan; data/pharma-public-data.json) thắng bản WiData.
# Tháng bản public chưa có thì giữ số WiData; bản WiData giữ nguyên trong data/raw/wi làm đối chiếu.
PUBLIC_WINS = {'import_api': 'import_api', 'import_drugs': 'import_drugs', 'iip_yoy': 'iip_pharma', 'iip_ytd': 'iip_pharma_ytd'}
PUBLIC_SRC = {'import_api': 'Cục Hải quan (số liệu thống kê xuất nhập khẩu hằng tháng); tháng bản công bố chưa có lấy từ WiData (bảng 63)',
              'import_drugs': 'Cục Hải quan (số liệu thống kê xuất nhập khẩu hằng tháng); tháng bản công bố chưa có lấy từ WiData (bảng 63)',
              'iip_yoy': 'Cục Thống kê (NSO), biểu số liệu kinh tế - xã hội hằng tháng; tháng biểu chưa có lấy từ WiData (bảng 38)',
              'iip_ytd': 'Cục Thống kê (NSO), biểu số liệu kinh tế - xã hội hằng tháng; tháng biểu chưa có lấy từ WiData (bảng 38)'}
BLOCKS = {92771: 'production_trade', 97234: 'production_trade', 98833: 'production_trade', 202948: 'production_iip_ytd',
          92777: 'production_recent', 202911: 'production_recent'}


def month_records(caps, contract_calls, ind):
    """date -> (value, captured_at) từ mọi bản lưu khớp lời gọi chứa chỉ tiêu `ind`; bản lưu mới hơn ghi đè."""
    call = next(c for c in contract_calls if c['block'] == BLOCKS[ind])
    got = {}
    for cap in sorted((c for c in caps if matches(c, call)), key=lambda c: c.get('captured_at', '')):
        for ser in (cap['response'].get('data') or []):
            if ser.get('indicator_id') != ind:
                continue
            for r in ser.get('values') or []:
                if isinstance(r.get('value'), (int, float)):
                    got[r['date'][:10]] = (r['value'], cap.get('captured_at', ''))
    return got


def main():
    contract = json.loads(CONTRACT.read_text(encoding='utf-8'))
    calls = contract['calls']
    caps = captures()
    public = json.loads(PUBLIC.read_text(encoding='utf-8'))['blocks']['macro']['series']
    series, today = {}, dt.date.today().isoformat()
    for sid, s in SERIES.items():
        got = month_records(caps, calls, s['ind'])
        recs = {d: v for d, (v, _) in got.items()}
        if s['fallback']:
            for r in public[s['fallback']]['records']:
                recs.setdefault(r['date'][:10], r['value'])
        pub_src = None
        if sid in PUBLIC_WINS:
            for r in public[PUBLIC_WINS[sid]]['records']:
                if isinstance(r.get('value'), (int, float)):
                    recs[r['date'][:10]] = r['value']
            pub_src = PUBLIC_SRC[sid]
        if not recs:
            print('thiếu dữ liệu:', sid)
            continue
        dates = sorted(recs)
        captured = max((c for _, c in got.values()), default='')
        series[sid] = {
            'series_id': sid, 'indicator_id': s['ind'], 'name': s['name'], 'unit': s['unit'], 'frequency': 'monthly',
            'coverage': {'from': dates[0], 'to': dates[-1], 'points': len(dates)},
            'source': pub_src or s['source'], 'source_url': s['url'], 'via': WIDATA, 'publication_date': s['pub'],
            'last_checked': (captured[:4] + '-' + captured[4:6] + '-' + captured[6:8]) if len(captured) >= 8 else today,
            'methodology': s['method'], 'data_status': 'actual',
            'records': [[d, round(recs[d], 6)] for d in dates]}
    # Cơ cấu theo nước: tháng nào tổng các nước > tổng cả nhóm thì bỏ (không ép, không làm tròn), phần khác = tổng − các nước đã liệt kê.
    tot = dict(series['import_api']['records']); cn = dict(series['import_api_cn']['records']); ind = dict(series['import_api_in']['records'])
    rows, skipped = [], []
    for d in sorted(tot):
        if d in cn and d in ind and tot[d] > 0:
            if cn[d] + ind[d] <= tot[d] + 1e-9:
                rows.append([d, round(cn[d], 6), round(ind[d], 6), round(tot[d] - cn[d] - ind[d], 6)])
            else:
                skipped.append(d)
    origin = {'series_id': 'import_api_by_origin', 'name': 'Nhập khẩu nguyên phụ liệu dược phẩm theo nước xuất xứ', 'unit': 'triệu USD',
              'frequency': 'monthly', 'columns': ['date', 'china', 'india', 'other'],
              'coverage': {'from': rows[0][0], 'to': rows[-1][0], 'points': len(rows)}, 'skipped_months': skipped,
              'source': 'Cục Hải quan: tổng nhóm theo bản công bố hằng tháng, Trung Quốc và Ấn Độ qua WiData (bảng 64)', 'source_url': 'https://www.customs.gov.vn/', 'via': WIDATA,
              'publication_date': None, 'last_checked': series['import_api']['last_checked'],
              'methodology': 'Trung Quốc và Ấn Độ lấy từ bảng nhập khẩu theo nước (64, WiData); Khác = tổng nhóm (bản Hải quan công bố, tháng chưa có lấy bảng 63) trừ hai nước đã liệt kê, '
                             'chỉ lấy tháng có đủ ba số và tổng hai nước không vượt tổng nhóm. WiData không có mục gộp EU.',
              'data_status': 'derived', 'records': rows}
    # BCTC quý
    fin = json.loads(FIN.read_text(encoding='utf-8'))
    comps = [c for c in fin['companies'] if c['ticker'] in TICKERS]
    financial = {
        'series_id': 'pharma_manufacturers_quarterly', 'unit': fin.get('unit', 'tỷ đồng'), 'frequency': 'quarterly',
        'coverage': {'from': fin['periods'][0], 'to': fin['periods'][-1], 'points': len(fin['periods'])},
        'source': fin.get('source', 'BCTC hợp nhất theo quý (VNDirect finfo)'), 'source_url': fin.get('url'), 'publication_date': None,
        'last_checked': fin.get('captured'), 'data_status': 'actual',
        'methodology': 'BCTC hợp nhất theo quý của 6 doanh nghiệp sản xuất dược niêm yết (scripts/build_pharma_financials.py). '
                       'Số tổng hợp = tổng tử ÷ tổng mẫu trên cùng tập doanh nghiệp có số; thiếu số để trống.',
        'periods': fin['periods'], 'years': fin['years'], 'groups': [g for g in fin['groups'] if g['id'] == 'mfg'], 'companies': comps,
        'consolidation': [], 'items': [i for i in fin['items'] if i['id'] in FIN_ITEMS],
        'data': {t: {k: fin['data'][t][k] for k in FIN_ITEMS if k in fin['data'][t]} for t in TICKERS},
        'cf_annual': {t: {k: fin['cf_annual'][t][k] for k in CF_ITEMS if k in fin['cf_annual'][t]} for t in TICKERS if t in fin['cf_annual']}}
    out = {'schema': 1, 'built_at': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), 'series': series,
           'origin': origin, 'financial': financial}
    text = json.dumps(out, ensure_ascii=False, separators=(',', ':'))
    OUT_JSON.write_text(text + '\n', encoding='utf-8')
    OUT_JS.write_text('window.PHARMA_PRODUCTION = ' + text.replace('<', '\\u003c') + ';\n', encoding='utf-8')
    for sid, s in series.items():
        print(f"{sid}: {s['coverage']['from']} -> {s['coverage']['to']} ({s['coverage']['points']} điểm), kiểm {s['last_checked']}")
    print('origin:', origin['coverage'], 'bỏ', skipped)
    ys = [r for r in rows if r[0].startswith('2026-') and r[0] <= '2026-09-01']
    if ys:
        t9 = sum(sum(r[1:]) for r in ys)
        print('9T2026: Trung Quốc %.1f%%, Ấn Độ %.1f%%, khác %.1f%% (tổng %.1f triệu USD)' % (sum(r[1] for r in ys) / t9 * 100, sum(r[2] for r in ys) / t9 * 100, sum(r[3] for r in ys) / t9 * 100, t9))
    return 0


if __name__ == '__main__':
    sys.exit(main())
