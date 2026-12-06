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
}
M = {
    'associated_gas_cumulative_collected': ('Khí đồng hành',
        'Tổng sản lượng khí đồng hành thu gom và xử lý lũy kế (gồm khí cấp gaslift và khí đưa về bờ) từ đầu khai thác đến mốc; KHÔNG phải sản lượng một năm'),
    'associated_gas_cumulative_delivered_onshore': ('Khí đồng hành',
        'Phần khí đồng hành đưa về bờ lũy kế đến mốc (tập con của associated_gas_cumulative_collected; không cộng); giá trị "trên" = cận dưới'),
    'non_associated_gas_cumulative_commercial': ('Khí mỏ khí',
        'Sản lượng khí thương phẩm lũy kế từ đầu khai thác đến mốc; KHÔNG phải sản lượng một năm'),
}
# (doc, metric, asset, scope, mốc, value (tỷ m3), qualifier, proof)
RECORDS = [
    ('vsp_50bcm.html', 'associated_gas_cumulative_collected', 'vsp', 'Vietsovpetro: bể Cửu Long và các mỏ Lô 04-3 (Nam Côn Sơn), khí đồng hành', '2017-10-01', 50.0, None,
     'tổng sản lượng thu gom và xử lý khí (cho gaslift và đưa về bờ) 50 tỷ mét khối vào ngày 1/10/2017'),
    ('vsp_50bcm.html', 'associated_gas_cumulative_delivered_onshore', 'vsp', 'Vietsovpetro: khí đồng hành đưa về bờ', '2017-10-01', 32.0, 'more_than',
     'có trên 32 tỷ mét khối được đưa vào bờ'),
    ('biendong_20bcm.html', 'non_associated_gas_cumulative_commercial', 'field_hai_thach_moc_tinh', 'BIENDONG POC: cụm mỏ khí Hải Thạch – Mộc Tinh (Biển Đông 01, Lô 05-2/05-3)', '2025-12-08', 20.0, None,
     'sản lượng khai thác khí tích lũy đạt 20 tỷ m³ thương phẩm tại cụm mỏ Hải Thạch – Mộc Tinh'),
]


def text(f):
    t = (RAW / f).read_text(encoding='utf8', errors='ignore')
    t = re.sub(r'<script.*?</script>|<style.*?</style>', '', t, flags=re.S)
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', t)))


def main():
    now = dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds')
    cache, obs, dropped = {}, [], []
    for doc, mid, asset, scope, end, val, qual, proof in RECORDS:
        if not (RAW / doc).exists():
            dropped.append((doc, mid, 'raw missing')); continue
        cache.setdefault(doc, text(doc))
        if proof not in cache[doc]:
            dropped.append((doc, mid, 'proof not found')); continue
        url, pub, title = DOCS[doc]
        kind, basis = M[mid]
        obs.append({
            'series_id': f'{asset}.{mid}', 'asset_id': asset, 'metric_id': mid, 'gas_type': kind, 'observation_date': end,
            'period_start': None, 'period_end': end, 'original_fiscal_period': None, 'frequency': 'cumulative_to_date',
            'value': val, 'original_value': val, 'value_qualifier': qual, 'unit': 'billion m3', 'original_unit': 'tỷ m³',
            'measurement_basis': basis, 'scope': scope, 'data_status': 'Reported actual',
            'source_id': 'associated_gas_press', 'source_url': url, 'source_document': f'data/raw/gas-supply/associated/{doc} ({title})',
            'source_page': None, 'publication_date': pub, 'publication_date_basis': 'ngày đăng bài báo',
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
