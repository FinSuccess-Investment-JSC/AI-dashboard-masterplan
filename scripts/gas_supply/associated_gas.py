#!/usr/bin/env python3
"""Dataset gas_associated_vs_nonassociated: khí đồng hành (mỏ dầu) vs khí mỏ khí - bán tự động.

Thực trạng nguồn (kiểm tra 06/12/2026): không tìm thấy chuỗi công khai theo tháng/quý/năm chia khí trong nước thành
khí đồng hành và khí mỏ khí (PVN/PV GAS/Vietsovpetro/Bộ Công Thương chỉ công bố tổng khí về bờ; WiData chỉ có IIP khai thác
dầu thô + khí đốt tự nhiên gộp). Chỉ có các MỐC SẢN LƯỢNG LŨY KẾ do doanh nghiệp công bố, nên dataset này chỉ có điểm
lũy kế (frequency = cumulative_to_date), KHÔNG vẽ thành cột theo kỳ và KHÔNG chia hiệu để suy ra sản lượng từng kỳ.
Chuỗi khí đồng hành theo kỳ duy nhất có sẵn nằm ở vsp_gas (metric vsp_associated_gas_block09_1_onshore, năm 2024) - không nhân đôi ở đây.

Mỗi bản ghi chỉ được phát hành khi chuỗi chứng minh (proof) còn xuất hiện nguyên văn trong bản lưu gốc data/raw/gas-supply/associated/.
Thêm mốc mới: tải bài, lưu vào thư mục raw, thêm một dòng vào RECORDS.

    python scripts/gas_supply/associated_gas.py
"""
import datetime as dt
import html
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
RAW = ROOT / 'data/raw/gas-supply/associated'
OUT = ROOT / 'data/gas-supply/gas_associated_vs_nonassociated.json'
REG = ROOT / 'data/gas-supply/registry/associated_gas.json'

DOCS = {
    'vsp_50bcm.html': ('https://baodautu.vn/vietsovpetro-dat-moc-san-luong-50-ty-met-khoi-khi-d70443.html', '2017-10-02',
                       'Báo Đầu tư: Vietsovpetro đạt mốc sản lượng 50 tỷ mét khối khí'),
    'biendong_20bcm.html': ('https://thuonghieucongluan.com.vn/biendong-poc-can-moc-20-ty-m-khi-tai-cum-mo-hai-thach-moc-tinh-a294357.html', '2025-12-09',
                            'Thương hiệu & Công luận: BIENDONG POC cán mốc 20 tỷ m³ khí tại cụm mỏ Hải Thạch – Mộc Tinh'),
    # NẠP-2 06/12/2026: ba trang đã mở trực tiếp (HTTP 200) và tìm thấy đúng câu
    'vsp_milestones.html': ('https://www.vietsov.com.vn/Pages/Details.aspx?c=3&itemid=2009', None,
                            'Vietsovpetro: Các cột mốc của Xí nghiệp Khai thác các công trình Khí (trang không ghi ngày đăng)'),
    'vsp_gntt.html': ('https://gas.vietsov.com.vn/Pages/Details.aspx?c=1&itemid=1199', '2025-09-18',
                      'Vietsovpetro XN Khí: Giàn nén khí Trung tâm (GNTT) – lịch sử vận hành và nâng cấp (ngày theo trang: 9/18/2025)'),
    'moit_pm3caa.html': ('https://moit.gov.vn/tin-tuc/hoat-dong/thu-truong-bo-cong-thuong-nguyen-hoang-long-du-le-ky-thoa-thuan-nguyen-tac-chinh-gia-han-hop-dong-chia-san-pham-dau-khi-.html', '2025-04-10',
                       'Bộ Công Thương: Lễ ký Thỏa thuận Nguyên tắc chính gia hạn Hợp đồng chia sản phẩm dầu khí (Lô PM3-CAA)'),
}
M = {
    'associated_gas_cumulative_collected': ('Khí đồng hành',
        'Tổng sản lượng khí đồng hành thu gom và xử lý lũy kế (gồm khí cấp gaslift và khí đưa về bờ) từ đầu khai thác đến mốc; KHÔNG phải sản lượng một năm'),
    'associated_gas_cumulative_delivered_onshore': ('Khí đồng hành',
        'Phần khí đồng hành đưa về bờ lũy kế đến mốc (tập con của associated_gas_cumulative_collected; không cộng); giá trị "trên" = cận dưới'),
    'non_associated_gas_cumulative_commercial': ('Khí mỏ khí',
        'Sản lượng khí thương phẩm lũy kế từ đầu khai thác đến mốc; KHÔNG phải sản lượng một năm'),
    # Nguồn không nêu loại khí (đồng hành hay khí mỏ khí) -> không phân loại
    'gas_cumulative_output_unclassified': ('Không phân loại (nguồn không nêu)',
        'Sản lượng khí lũy kế của đơn vị/hợp đồng đến mốc; nguồn không nêu là khí đồng hành hay khí mỏ khí; KHÔNG phải sản lượng một năm'),
    'gas_cumulative_delivered_onshore_unclassified': ('Không phân loại (nguồn không nêu)',
        'Phần khí đưa về bờ lũy kế của giàn nén đến mốc (tập con/thành phần của tổng; không cộng với tổng)'),
    'gas_cumulative_gaslift_unclassified': ('Không phân loại (nguồn không nêu)',
        'Khí gaslift lũy kế của giàn nén đến mốc (dùng lại tại mỏ, không đưa về bờ); không cộng với khí về bờ'),
}
# (doc, metric, asset, scope, mốc, value (tỷ m3), qualifier, proof)
RECORDS = [
    ('vsp_50bcm.html', 'associated_gas_cumulative_collected', 'vsp', 'Vietsovpetro: bể Cửu Long và các mỏ Lô 04-3 (Nam Côn Sơn), khí đồng hành', '2017-10-01', 50.0, None,
     'tổng sản lượng thu gom và xử lý khí (cho gaslift và đưa về bờ) 50 tỷ mét khối vào ngày 1/10/2017'),
    ('vsp_50bcm.html', 'associated_gas_cumulative_delivered_onshore', 'vsp', 'Vietsovpetro: khí đồng hành đưa về bờ', '2017-10-01', 32.0, 'more_than',
     'có trên 32 tỷ mét khối được đưa vào bờ'),
    ('biendong_20bcm.html', 'non_associated_gas_cumulative_commercial', 'field_hai_thach_moc_tinh', 'BIENDONG POC: cụm mỏ khí Hải Thạch – Mộc Tinh (Biển Đông 01, Lô 05-2/05-3)', '2025-12-08', 20.0, None,
     'sản lượng khai thác khí tích lũy đạt 20 tỷ m³ thương phẩm tại cụm mỏ Hải Thạch – Mộc Tinh'),
    # --- NẠP-2 06/12/2026 (đối chiếu trực tiếp với trang gốc) ---
    # Phần tử thứ 9 (dict) = thông tin riêng: start, status, pub_basis, note
    ('vsp_milestones.html', 'gas_cumulative_output_unclassified', 'vsp', 'Vietsovpetro: Xí nghiệp Khai thác các công trình Khí (thu gom và nén khí về bờ); sản lượng khí lũy kế', '2024-06-17', 75.0, None,
     'Ngày 17/06/2024: Đạt sản lượng 75 tỷ m 3 khí',
     {'start': None, 'series': 'xn_khi', 'pub_basis': 'trang không ghi ngày đăng; ngày mốc 17/06/2024 do chính trang nêu',
      'note': 'Mốc khác trên cùng trang: 65 tỷ (21/10/2021), 70 tỷ (22/01/2023); "dự kiến 1/11/2025: 80 tỷ" là kế hoạch, không nạp. Trang không nêu ngày bắt đầu tính lũy kế nên period_start để trống'}),
    ('vsp_gntt.html', 'gas_cumulative_output_unclassified', 'vsp', 'Vietsovpetro XN Khí: Giàn nén khí Trung tâm (GNTT), tổng sản lượng khí ước tính từ khi vận hành', '2025-09-30', 64.06, None,
     'tổng sản lượng khí ước tính đến tháng 9/2025 đạt 64,06 tỷ m³',
     {'start': '1997-08-01', 'series': 'gntt', 'status': 'Official estimated actual', 'pub_basis': 'ngày trang (9/18/2025); mốc "đến tháng 9/2025" nên period_end = 30/09/2025, ngày chốt không rõ',
      'note': 'Nguồn ghi "ước tính". Thành phần: về bờ 40,29 + gaslift 23 = 63,29 ≠ 64,06 (nguồn không giải thích phần chênh); không tự cân đối'}),
    ('vsp_gntt.html', 'gas_cumulative_delivered_onshore_unclassified', 'vsp', 'Vietsovpetro XN Khí: GNTT, khí về bờ lũy kế', '2025-09-30', 40.29, None,
     'sản lượng khí về bờ đạt 40,29 tỷ m³',
     {'start': '1997-08-01', 'series': 'gntt', 'status': 'Official estimated actual', 'pub_basis': 'ngày trang (9/18/2025); ngày chốt không rõ',
      'note': 'Nằm trong câu "tổng ... 64,06 tỷ m³ (trong đó sản lượng khí về bờ đạt 40,29 tỷ m³, lượng khí gaslift đạt 23 tỷ m³)"'}),
    ('vsp_gntt.html', 'gas_cumulative_gaslift_unclassified', 'vsp', 'Vietsovpetro XN Khí: GNTT, khí gaslift lũy kế', '2025-09-30', 23.0, None,
     'lượng khí gaslift đạt 23 tỷ m³',
     {'start': '1997-08-01', 'series': 'gntt', 'status': 'Official estimated actual', 'pub_basis': 'ngày trang (9/18/2025); ngày chốt không rõ',
      'note': 'Cùng câu với tổng 64,06 và về bờ 40,29'}),
    ('moit_pm3caa.html', 'gas_cumulative_output_unclassified', 'pm3_caa', 'Hợp đồng PM3-CAA (Việt Nam – Malaysia): sản lượng khai thác cộng dồn của TOÀN hợp đồng (không phải phần Việt Nam hay phần Hibiscus)', '2025-04-10', 43.0, None,
     'sản lượng khai thác cộng dồn đạt 250 triệu thùng dầu và 43 tỷ mét khối khí',
     {'start': None, 'pub_basis': 'ngày đăng bài; period_end = ngày đăng vì nguồn không nêu ngày chốt',
      'note': 'Cùng câu có 250 triệu thùng dầu (không nạp ở đây); "hơn 30 năm" nên không có ngày bắt đầu chính xác'}),
]


def text(f):
    t = (RAW / f).read_text(encoding='utf8', errors='ignore')
    t = re.sub(r'<script.*?</script>|<style.*?</style>', '', t, flags=re.S)
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', t)))


def main():
    now = dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds')
    cache, obs, dropped = {}, [], []
    for rec in RECORDS:
        doc, mid, asset, scope, end, val, qual, proof = rec[:8]
        ex = rec[8] if len(rec) > 8 else {}
        if not (RAW / doc).exists():
            dropped.append((doc, mid, 'raw missing')); continue
        cache.setdefault(doc, text(doc))
        if proof not in cache[doc]:
            dropped.append((doc, mid, 'proof not found')); continue
        url, pub, title = DOCS[doc]
        kind, basis = M[mid]
        obs.append({
            'series_id': f'{asset}.{ex["series"]}.{mid}' if ex.get('series') else f'{asset}.{mid}', 'asset_id': asset, 'metric_id': mid, 'gas_type': kind, 'observation_date': end,
            'period_start': ex.get('start'), 'period_end': end, 'original_fiscal_period': None, 'frequency': 'cumulative_to_date',
            'value': val, 'original_value': val, 'value_qualifier': qual, 'unit': 'billion m3', 'original_unit': 'tỷ m³',
            'measurement_basis': basis, 'scope': scope, 'data_status': ex.get('status', 'Reported actual'),
            'source_id': 'associated_gas_press', 'source_url': url, 'source_document': f'data/raw/gas-supply/associated/{doc} ({title})',
            'source_page': None, 'publication_date': pub, 'publication_date_basis': ex.get('pub_basis', 'ngày đăng bài báo'), 'note': ex.get('note'),
            'retrieved_at': now, 'revision_id': doc.split('.')[0], 'is_current': True,
        })
    OUT.write_text(json.dumps({
        'dataset': 'gas_associated_vs_nonassociated', 'generated_at': now, 'source_script': 'scripts/gas_supply/associated_gas.py',
        'notes': ['Không có chuỗi công khai theo kỳ chia khí đồng hành / khí mỏ khí; chỉ có mốc sản lượng lũy kế (cumulative_to_date).',
                  'Không vẽ cột theo kỳ và không lấy hiệu giữa hai mốc để suy ra sản lượng từng kỳ (khác ngày, khác phạm vi).',
                  'Khí đồng hành theo kỳ duy nhất có sẵn: vsp_gas.vsp_associated_gas_block09_1_onshore (năm 2024, 149,5 triệu m³, Lô 09-1).',
                  'Số lũy kế Hải Thạch – Mộc Tinh là khí thương phẩm của khí mỏ khí; không cộng với số Vietsovpetro (khác loại khí, khác phạm vi).'],
        'observations': obs, 'dropped': dropped}, ensure_ascii=False, indent=1), encoding='utf8')
    REG.write_text(json.dumps({
        'source_id': 'associated_gas_press', 'source_name': 'Mốc sản lượng khí lũy kế đồng hành / khí mỏ khí (Vietsovpetro, BIENDONG POC, qua báo chí)',
        'source_url': 'https://www.vietsov.com.vn/', 'secondary_urls': ['https://baodautu.vn/', 'https://thuonghieucongluan.com.vn/'],
        'datasets': ['gas_associated_vs_nonassociated'], 'expected_frequency': 'irregular (mốc lũy kế)',
        'historical_start_date': '2017-10-01', 'latest_observation_date': max((o['period_end'] for o in obs), default=None),
        'last_successful_retrieval': now, 'typical_publication_lag_days': {'milestone': '1-2 ngày sau mốc'},
        'coverage': {'periods': [o['period_end'] for o in obs], 'gaps': 'không có chuỗi theo tháng/quý/năm chia khí đồng hành và khí mỏ; chưa tìm thấy bản công khai của PVN/PV GAS'},
        'access_method': 'Bán tự động: lưu bài vào data/raw/gas-supply/associated/, thêm dòng vào RECORDS kèm chuỗi chứng minh nguyên văn',
        'license_status': 'Tin báo chí công khai trích dẫn doanh nghiệp'}, ensure_ascii=False, indent=1), encoding='utf8')
    print('gas_associated_vs_nonassociated', len(obs), 'obs; dropped', dropped)


if __name__ == '__main__':
    main()
