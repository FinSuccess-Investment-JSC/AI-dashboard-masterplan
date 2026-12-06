#!/usr/bin/env python3
"""Vietsovpetro gas dataset (vsp_gas) - bán tự động.

Thực trạng nguồn (kiểm tra 06/12/2026):
- gas.vietsov.com.vn (Xí nghiệp Khai thác các công trình Khí) công khai chỉ tin tức/giới thiệu; các mục
  "Báo cáo Sản lượng khí / Báo cáo tổng hợp sản xuất / Báo cáo khí hàng ngày" trỏ tới http://svodka.vsp/... (mạng nội bộ,
  không truy cập được từ Internet) và Google Sheets nội bộ. KHÔNG truy cập/khai thác các hệ thống đó -> không có daily pipeline.
- www.vietsov.com.vn không đăng số liệu sản lượng khí định kỳ.
- Số liệu công khai duy nhất kiểm chứng được: số liệu do Vietsovpetro công bố tại hội nghị tổng kết/báo cáo quý và được báo chí đăng lại.
Script này chỉ phát hành bản ghi khi chuỗi số liệu còn xuất hiện nguyên văn trong bản lưu gốc ở data/raw/gas-supply/vietsovpetro/.
Thêm kỳ mới: tải bài, lưu vào thư mục raw, thêm một dòng vào RECORDS (kèm chuỗi kiểm chứng `proof`).

    python scripts/gas_supply/vietsovpetro_gas.py
"""
import json, re, html, datetime as dt
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
RAW = ROOT / 'data/raw/gas-supply/vietsovpetro'
OUT = ROOT / 'data/gas-supply/vsp_gas.json'

DOCS = {
    'tcct_2024.html': ('https://tapchicongthuong.vn/vietsovpetro-khang-dinh-vi-the--hoan-thanh-muc-teu-2024--huong-toi-thanh-cong-2025-131584.htm', '2024-12-24', 'Tạp chí Công Thương: Hội nghị tổng kết SXKD 2024 của Vietsovpetro'),
    'sggp_2025_output.html': ('https://www.sggp.org.vn/khai-thac-dau-khi-dat-hon-3-trieu-tan-doanh-thu-vuot-2-ty-usd-post828700.html', '2025-12-14', 'SGGP: Hội nghị tổng kết SXKD 2025 của Vietsovpetro (14/12/2025)'),
    'tuoitre_255.html': ('https://tuoitre.vn/vietsovpetro-dat-cot-moc-lich-su-255-trieu-tan-dau-20260604163317664.htm', '2026-06-04', 'Tuổi Trẻ: Vietsovpetro đạt mốc 255 triệu tấn dầu (số quý 1/2026)'),
}
# metric: (nhãn, ghi chú định nghĩa)
M = {
    'vsp_gas_delivered_onshore': 'Khí Vietsovpetro cung cấp/đưa về bờ (giao PVN/PV GAS), khâu cuối của dòng khí; KHÔNG cộng với khí thu gom/nén/gaslift',
    'vsp_natural_gas_extraction': 'Khí thiên nhiên khai thác trực tiếp (mỏ khí), tách biệt với khí đồng hành',
    'vsp_associated_gas_block09_1_onshore': 'Khí đồng hành Lô 09-1 trong lượng khí cung cấp về bờ (tập con của vsp_gas_delivered_onshore; không cộng)',
}
# (doc, metric, period_start, period_end, frequency, fiscal label, value, qualifier, status, proof)
RECORDS = [
    ('tcct_2024.html', 'vsp_gas_delivered_onshore', '2024-01-01', '2024-12-31', 'annual', 'FY2024', 701.4, None, 'Official estimated actual', 'khí cung cấp về bờ đạt 701,4 triệu m³'),
    ('tcct_2024.html', 'vsp_associated_gas_block09_1_onshore', '2024-01-01', '2024-12-31', 'annual', 'FY2024', 149.5, None, 'Official estimated actual', 'khí đồng hành từ Lô 09-1 đạt 149,5 triệu m³'),
    ('sggp_2025_output.html', 'vsp_gas_delivered_onshore', '2025-01-01', '2025-12-31', 'annual', 'FY2025', 696.0, None, 'Official estimated actual', 'Cung cấp khí về bờ 696 triệu m 3'),
    ('sggp_2025_output.html', 'vsp_natural_gas_extraction', '2025-01-01', '2025-12-31', 'annual', 'FY2025', 49.7, None, 'Official estimated actual', 'sản lượng khí thiên nhiên ước đạt 49,7 triệu m 3'),
    ('tuoitre_255.html', 'vsp_gas_delivered_onshore', '2026-01-01', '2026-03-31', 'quarterly', 'Q1 2026', 210.0, 'more_than', 'Official preliminary', 'đưa hơn 210 triệu m³ khí vào bờ'),
    ('tuoitre_255.html', 'vsp_natural_gas_extraction', '2026-01-01', '2026-03-31', 'quarterly', 'Q1 2026', 10.0, 'more_than', 'Official preliminary', 'hơn 10 triệu m³ khí thiên nhiên'),
]


def text(f):
    t = (RAW / f).read_text(encoding='utf8', errors='ignore')
    t = re.sub(r'<script.*?</script>|<style.*?</style>', '', t, flags=re.S)
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', t)))


def main():
    now = dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds')
    cache, obs, dropped = {}, [], []
    for doc, mid, ps, pe, freq, fp, val, qual, status, proof in RECORDS:
        if not (RAW / doc).exists():
            dropped.append((doc, mid, 'raw missing')); continue
        cache.setdefault(doc, text(doc))
        if proof not in cache[doc]:
            dropped.append((doc, mid, 'proof not found')); continue
        url, pub, title = DOCS[doc]
        obs.append({
            'series_id': f'vsp.{mid}', 'asset_id': 'vsp', 'metric_id': mid, 'observation_date': pe,
            'period_start': ps, 'period_end': pe, 'original_fiscal_period': fp, 'frequency': freq,
            'value': val, 'original_value': val, 'value_qualifier': qual, 'unit': 'million m3', 'original_unit': 'triệu m³',
            'measurement_basis': M[mid], 'scope': 'Vietsovpetro (Lô 09-1 và các giàn nén khí), tại điểm giao về bờ',
            'data_status': status, 'source_id': 'vietsovpetro_press', 'source_url': url,
            'source_document': f'data/raw/gas-supply/vietsovpetro/{doc} ({title})', 'source_page': None,
            'publication_date': pub, 'publication_date_basis': 'ngày đăng bài báo',
            'retrieved_at': now, 'revision_id': f'{doc.split(".")[0]}', 'is_current': True,
        })
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps({
        'dataset': 'vsp_gas', 'generated_at': now, 'source_script': 'scripts/gas_supply/vietsovpetro_gas.py',
        'notes': ['Không có chuỗi định kỳ công khai: báo cáo khí hàng ngày của Vietsovpetro nằm trên mạng nội bộ (svodka.vsp), không truy cập.',
                  'Chỉ có 3 kỳ công bố: năm 2024, năm 2025 (ước thực hiện tại hội nghị tổng kết tháng 12), Q1/2026 (sơ bộ, giá trị "hơn" = cận dưới).',
                  'Không có số khí thu gom, khí nén (gaslift) -> chart F1 chưa đủ dữ liệu. F4 chỉ có 2024 (Lô 09-1).',
                  'Mức dữ liệu quá thưa để vẽ chuỗi; chỉ nên hiển thị như điểm số liệu/KPI có ghi nguồn, hoặc ẩn.'],
        'observations': obs, 'dropped': dropped}, ensure_ascii=False, indent=1), encoding='utf8')
    print('vsp_gas', len(obs), 'obs; dropped', dropped)


if __name__ == '__main__':
    main()
