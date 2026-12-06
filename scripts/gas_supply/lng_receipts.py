#!/usr/bin/env python3
"""DATA-6: lng_confirmed_receipts. Nguồn: thông cáo PV GAS/Petrovietnam được báo chí đăng lại (bán tự động: danh sách EVENTS curated từ
bản tin đã lưu trong data/raw/gas-supply/pvgas-lng/). Chỉ lô ĐÃ CẬP CẢNG/TIẾP NHẬN xác nhận; không lô dự kiến, không hợp đồng, không ước từ cỡ tàu/AIS.
Idempotent: dựng lại toàn bộ file từ EVENTS (event_id cố định) nên chạy lại không nhân đôi.
    python scripts/gas_supply/lng_receipts.py
"""
import json
import datetime as dt
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'data/gas-supply'
RETRIEVED = '2026-12-06'


def write_dataset(name, obs_list, notes):
    OUT.mkdir(parents=True, exist_ok=True)
    doc = {'dataset': name, 'generated_at': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
           'observations': obs_list, 'notes': notes}
    (OUT / f'{name}.json').write_text(json.dumps(doc, ensure_ascii=False, indent=1), encoding='utf-8')
    return len(obs_list)


def obs(series_id, asset_id, metric_id, date, start, end, freq, value, unit, basis, scope, status, source_id, url, doc, pub,
        original_value=None, original_unit=None, fiscal=None, page=None, revision='r1', **extra):
    o = {'series_id': series_id, 'asset_id': asset_id, 'metric_id': metric_id, 'observation_date': date,
         'period_start': start, 'period_end': end, 'original_fiscal_period': fiscal, 'frequency': freq,
         'value': value, 'original_value': original_value if original_value is not None else value,
         'unit': unit, 'original_unit': original_unit or unit, 'measurement_basis': basis, 'scope': scope,
         'data_status': status, 'source_id': source_id, 'source_url': url, 'source_document': doc, 'source_page': page,
         'publication_date': pub, 'retrieved_at': RETRIEVED, 'revision_id': revision}
    o.update(extra)
    return o


PVG = 'pvgas_press'
VS = 'https://vietstock.vn/2026/04/pv-gas-nhap-khau-bo-sung-gan-60000-tan-lng-chu-dong-dam-bao-nguon-khi-cho-mua-kho-34-1426486.htm'
# (event_id, vessel, ngày cập, ngày hoàn tất, tấn, Sm3 nguồn nêu, xuất xứ nguồn nêu, url, tài liệu, ngày đăng, ghi chú)
EVENTS = [
    ('thi_vai_2023-07-18_maran-gas-achilles', 'Maran Gas Achilles', '2023-07-10', '2023-07-18', 70000, None, 'Indonesia (cảng Bontang)',
     'https://vnbusiness.vn/pv-gas-hoan-thanh-tiep-nhan-gan-70000-tan-lng-dau-tien-ve-kho-thi-vai.html',
     'vnbusiness.vn 20/07/2023; baodautu d193436', '2023-07-20',
     'Nguồn nêu "gần 70.000 tấn" (Nhân Dân: 67.000 t bơm vào bồn). Chuyến đầu tiên/chạy thử; berth 10/7, hoàn tất tiếp nhận 18/7.'),
    ('thi_vai_2026-03-10_fath-al-khair', "FAT'H AL KHAIR", '2026-03-10', '2026-03-10', 63000, 87e6,
     'Trung Đông (bài không nêu quốc gia xếp hàng)',
     'https://congthuong.vn/petrovietnam-don-tau-lng-63-000-tan-bo-sung-nguon-khi-cho-san-xuat-dien-446445.html',
     'congthuong.vn; diendandoanhnghiep 12/03/2026; vcci 12/03/2026', '2026-03-12',
     'Cập cảng 9h30 ngày 10/3/2026; xếp hàng 26/02/2026; ~87 triệu Sm3 là quy đổi do nguồn nêu.'),
    ('thi_vai_2026-04-03_dapeng-princess', 'DAPENG PRINCESS', '2026-04-03', '2026-04-03', 32700, None, 'Malaysia (cảng xếp hàng)',
     VS, 'vietstock.vn 10/04/2026', '2026-04-10', 'Chuyến thứ hai năm 2026; 2 chuyến tháng 4 tổng ~60.000 t ≈ 80 triệu Sm3 (nguồn nêu).'),
    ('thi_vai_2026-04-08_kool-blizzard', 'KOOL BLIZZARD', '2026-04-08', '2026-04-08', 27300, None, 'Brunei (cảng xếp hàng)',
     VS, 'vietstock.vn 10/04/2026', '2026-04-10', 'Chuyến thứ ba năm 2026.'),
    ('thi_vai_2026-06-07_methane-mickie-harper', 'METHANE MICKIE HARPER', '2026-06-07', '2026-06-07', 73000, None, 'Canada',
     'https://tienphong.vn/gan-120000-tan-lng-lpg-cap-cang-giua-cao-diem-nong-ve-nang-luong-post1850627.tpo',
     'tienphong.vn 11/06/2026; nongnghiepmoitruong 14/08/2026', '2026-06-11',
     'Bài nêu "khoảng 73.000 tấn". Chuyến Australia ~15.000 t dự kiến 17-18/6 KHÔNG đưa vào (kế hoạch).'),
    # --- Bổ sung 06/12/2026 từ danh sách do AI khác thu thập (data/raw/gas-supply/external-ai/), ĐÃ ĐỐI CHIẾU với nguồn thứ cấp (pvgas.com.vn trả 403 cho máy chủ nước ngoài):
    ('thi_vai_2024-04-11_al-jassasiya', 'Al Jassasiya', '2024-04-11', '2024-04-11', 70000, None, 'Qatar (cảng Ras Laffan)',
     'https://lngprime.com/lng-terminals/petrovietnam-gas-thi-vai-terminal-receives-second-lng-cargo/109620',
     'lngprime.com (chuyến thứ 2, cập 8h sáng 11/04/2024); PV GAS EN articleid/13759; bài PV GAS 11/04/2024', '2024-04-11',
     'Nguồn nêu "gần/khoảng 70.000 tấn" (tàu 145.700 m3); khối lượng thực nhận sau dỡ hàng không công bố. Cảng xếp hàng không đồng nghĩa xuất xứ hải quan.'),
    ('thi_vai_2024-04-29_hoegh-gandria', 'Hoegh Gandria', '2024-04-29', '2024-04-29', 60000, None, 'Malaysia (cảng Bintulu)',
     'https://lngprime.com/lng-terminals/petrovietnam-gas-says-thi-vai-terminal-gets-third-lng-cargo/111105',
     'lngprime.com (chuyến thứ 3, giao 29/04/2024); bài PV GAS 30/04/2024', '2024-04-30',
     'Nguồn nêu "gần 60.000 tấn"; hoàn tất nhập hàng 30/04/2024.'),
    ('thi_vai_2024-05-13_point-fortin', 'Point Fortin', '2024-05-13', '2024-05-13', 60000, None, 'Indonesia (cảng Bontang)',
     'https://www.pvgas.com.vn/news/pv-gas-receives-4th-lng-shipment',
     'PV GAS EN "PV GAS receives 4th LNG shipment"; lngindustry.com 20/05/2024', '2024-05-14',
     'Nguồn nêu "khoảng 60.000 tấn"; chuyến thứ 4; hoàn tất nhập hàng 14/05/2024; bến PV GAS ở Cái Mép–Thị Vải, gộp vào terminal Thị Vải.'),
    ('thi_vai_2024-06-12_amani', 'AMANI', '2024-06-12', '2024-06-12', 70000, None, 'Brunei (cảng Lumut I)',
     'https://lngprime.com/asia/petrochina-delivers-lng-cargo-to-petrovietnam-gas/114596',
     'lngprime.com (giao 12/06 tại Thị Vải; PetroChina bán); bài PV GAS "chuyến tàu LNG thứ 5"', None,
     'Nguồn nêu "gần 70.000 tấn". Chỉ xác minh được qua nguồn thứ cấp (lngprime); thứ tự "chuyến thứ 5" và năm 2024 dựa trên bài PV GAS do AI khác trích, chưa mở được trang gốc.'),
]
# Số lũy kế/tổng hợp do PV GAS công bố: lưu riêng, KHÔNG cộng với lô.
AGG = [
    ('agg_ytd_2026-04-08', '2026-01-01', '2026-04-08', 'ytd', 123000, 167e6, VS, 'vietstock.vn 10/04/2026', '2026-04-10',
     'Lũy kế "hơn 123.000 tấn" từ đầu năm đến 8/4/2026 (≈167 triệu Sm3 nguồn nêu) = 63.000 + ~60.000.'),
    ('agg_h1_2026', '2026-01-01', '2026-06-30', 'semiannual', 354000, None,
     'https://nongnghiepmoitruong.vn/pv-gas-mo-rong-chuoi-cung-ung-lng-nham-giam-phat-thai-d825874.html',
     'nongnghiepmoitruong.vn 14/08/2026', '2026-08-14',
     'Tổng LNG nhập khẩu của PV GAS 6T/2026 "khoảng 354.000 tấn". Lớn hơn tổng các lô liệt kê (~196.000 t) vì danh sách lô công khai chưa đầy đủ.'),
]


def build():
    rows = []
    for eid, vessel, d0, d1, t, sm3, origin, url, doc, pub, note in EVENTS:
        rows.append(obs('lng_receipt_cargo_t', 'terminal_thi_vai', 'lng_cargo_received_tonnes', d1, d0, d1, 'event', t, 't',
                        'cargo_received_confirmed', 'PV GAS Thi Vai LNG terminal, per cargo', 'Reported actual', PVG, url, doc, pub,
                        original_value=t, original_unit='tấn LNG', event_id=eid, vessel=vessel, origin=origin,
                        sm3_equivalent_stated=sm3, note=note))
    for aid, d0, d1, freq, t, sm3, url, doc, pub, note in AGG:
        rows.append(obs('lng_receipt_aggregate_t', 'vn_total', 'lng_imported_cum_tonnes', d1, d0, d1, freq, t, 't',
                        'pv_gas_reported_import_aggregate_not_cargo_sum', 'PV GAS total LNG imports (all terminals)',
                        'Reported actual', PVG, url, doc, pub, original_value=t, original_unit='tấn LNG',
                        event_id=aid, sm3_equivalent_stated=sm3, note=note))
    rows.append(obs('lng_receipt_aggregate_mm3', 'vn_total', 'lng_imported_annual_mm3', '2025-12-31', '2025-01-01', '2025-12-31',
                    'annual', 500, 'million m3', 'pv_gas_reported_import_aggregate_not_cargo_sum', 'PV GAS total LNG imports',
                    'Reported actual', PVG,
                    'https://baochinhphu.vn/pv-gas-tiep-tuc-khang-dinh-vai-tro-tru-cot-nganh-cong-nghiep-khi-102251224143228842.htm',
                    'baochinhphu.vn 24/12/2025', '2025-12-24', original_value='trên 500 triệu m3', original_unit='triệu m3',
                    event_id='agg_2025',
                    note='"Nhập khẩu trên 500 triệu m3 LNG" năm 2025: cận dưới, không phải số chính xác; không quy đổi sang tấn.'))
    return rows


NOTES = ('CONFIRMED RECEIPTS ONLY (Thị Vải terminal), phạm vi một phần: các lô lấy từ thông cáo PV GAS đăng báo; KHÔNG phải tổng nhập khẩu quốc gia '
         'và KHÔNG đầy đủ (lũy kế 6T/2026 = 354.000 t > tổng lô liệt kê). Không lấy lô dự kiến, hợp đồng, tàu ước bằng AIS. '
         'Chuyến cập 4/4/2025 (cafef 13/04/2025) chưa có khối lượng xác nhận nên không đưa vào. Dòng aggregate (metric lng_imported_*) là số tổng hợp '
         'của PV GAS, không cộng với dòng lô. Chưa có lô terminal khác Thị Vải. 06/12/2026: thêm 4 lô 2024 (Al Jassasiya, Hoegh Gandria, Point Fortin, AMANI), xác minh qua nguồn thứ cấp; '
         'các lô 2024 H2 và 2025 chưa đủ. Số "52 chuyến năm 2026" và "1,53 tỷ Sm3 ước 2026" trong danh sách do AI khác thu thập KHÔNG xác minh được nên không nạp.')

if __name__ == '__main__':
    print('lng_confirmed_receipts', write_dataset('lng_confirmed_receipts', build(), NOTES))
