# Xut-clo: thay đổi đợt 2 (11/12/2026)

Tiếp nối agent bị ngắt: trạng thái đầu chỉ có thay đổi built_at ở data (chưa có sửa nào trong phạm vi sở hữu). File chung (sector-cycle.js, valuation-backtest.js, cycle-link.js, *.css) do agent khác, không đụng.

## Finding -> trạng thái
| ID | Trạng thái | Thay đổi |
|---|---|---|
| XC-01 | fixed | scripts/cycle_configs/chloralkali.py CODES: npat '23000'->'23003', npat_parent '23003'->'23000' (23000 = mẹ: CSV 2026Q3 85,4; 23003 = hợp nhất 96,3). Chạy lại builder: LNST nay là cổ đông mẹ thật. Verdict/lag/p_adj không đổi (chỉ corr/CI lệch ~0,005). tests/test_cycle_chloralkali.py test_fin_matches_source đổi sang mã 23000 (test cũ mã hóa lỗi đảo) |
| XC-02 | partial | Thêm note giải thích nhãn pha mô tả gia tốc không phải mức (config notes -> data_quality.notes). Không đổi logic pha (file dùng chung) |
| XC-03 | partial | Thêm note: tương quan xút-P4 ~0,7, kết luận chưa chứng minh cho CSV/HVT riêng; cập nhật note cũ sang LNST mẹ. Không tách view (chỉ 3 mã) |
| XC-04 | fixed | chloralkali.js xc-15/xc-51: đổi phụ đề, thêm info 17/25 điểm mùng 1 và Q1/2024 hai giá (782/852; 24.260/22.660) |
| XC-05 | not-fixed | CONFLICT giá điện 2.159,9 vs 2.204,07, chưa có căn cứ chọn; QĐ 2892 vẫn chưa xác minh |
| XC-06 | fixed | lead mốc Nghi Sơn đọc từ timeline; KPI 151 đọc từ products; "~80%" -> số có kỳ (chain.js) |
| XC-07 | not-fixed | Các con số điện/chi phí là nguồn khác nhau, CONFLICT không có căn cứ chọn |
| XC-08 | fixed | nhãn nhóm DGC đổi (chloralkali_fin_items.py), rebuild chloralkali-data.json/.js |
| XC-09 | not-fixed | Cần quyết định cơ sở hợp nhất/mẹ ở news/policy (file ngoài phạm vi gồm policy) |
| XC-10 | not-fixed | Cần chart IIP mới; không có dữ liệu nạp vào XC_DATA. Mapping ghi lý do |
| XC-11 | partial | transform_note ghi lệch +5,7%/+4,9% 2019-2020; chưa quy đổi 100% |
| XC-12 | partial | note độ trễ tín hiệu n=5 trong data_quality.notes |
| XC-13 | not-fixed | định giá (vbt) là file chung |
| XC-14 | not-fixed | chart spread xút-điện cần dựng mới; note đã nêu |
| XC-15 | fixed | KPI P4: so điểm gần nhất cách 1 năm (30/11/2025), hiện kèm ngày: +23,2% so cùng kỳ (30/11/2025) thay vì 31/12/2025 |
| XC-16, XC-17 | not-fixed | cần dữ liệu/nhận định mới; news impact chưa viết lại |
| XC-18 | partial | p4_cn_spot role coincident->leading (lag 2-3 tháng); evn_tariff giữ coincident (kiểm định lag 0), series gốc ghi lagging: CONFLICT |
| XC-21 | fixed | chloralkali-finance.js: chú thích mismatch LCTT 3 chart dòng tiền |
| XC-19,20,22,23,24 | 24 fixed (phụ đề xc-15 ghi chưa rõ nồng độ); còn lại not-fixed (CONFLICT/ngoài phạm vi) |

## Truy xuất chỉ báo
Config: source_chart + transform_note cho naoh_cn_spot (xc-15, xc-16), p4_cn_spot (xc-51, xc-52), naoh_import_vn (xc-11, xc-13), evn_tariff (xc-41); iip_mfg/iip_textile để trống (không có chart gốc). el = id host dạng "<block>-host" (đã xác minh trong DOM). Builder đã chép trường này (data/cycle/chloralkali.json có source_chart). Mapping: research-audit/mapping/chloralkali.json.

## Kiểm thử
- node --check: chloralkali.js, chloralkali-chain.js, chloralkali-finance.js ok.
- pytest tests/test_cycle_chloralkali.py test_chloralkali.py test_chloralkali_policy.py: 20 passed.
- Playwright 1440x900, cổng 8947: 0 lỗi console/pageerror (trước: 0). Số canvas theo tab trước = sau (4/16/44/15/0). Ảnh: research-audit/shots/Xut-clo-after-*.png.

## Handoff
- Điều phối viên: chạy lại sector_cycle_research.py và build lại data/valuation-backtest/chloralkali*.json nếu cần (LNST mẹ đổi nhẹ corr); data/cycle/chloralkali-research.* chưa chạy lại.
- XC-05/07/09/13/16/17/22/23: cần quyết định người dùng hoặc file chung (policy.json, sector-consensus.js, news.json).
- Note XC-03: "r(LNST) ~0,17" là số đo trước khi sửa mã, chưa tính lại.

## Scorecard sau (không tự nâng khi chưa sửa)
Nhất quán dữ liệu 13/20 (+1: LNST mẹ/hợp nhất, nhãn nhóm, hardcode); Logic 11; Insight 8; Tích hợp 8/20 (+1: source_chart cho 4/6 chỉ báo); Quant 6; Viz 4; Cross-tab 3. Tổng 53/100.
