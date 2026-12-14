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

## Vòng 3 (11/12/2026)
| Mục | Kết quả | Chi tiết |
|---|---|---|
| XC-09 | done (phần chữ) | policy.json mô-đun 2.1: "lợi nhuận sau thuế hợp nhất 9 tháng 1.369,4 tỷ (−45,9%; cổ đông mẹ 1.267,1 tỷ, −47,3%) ... 85,6% kế hoạch (79,2% nếu so LNST mẹ; nguồn không nêu cơ sở kế hoạch)"; mục legal "Kế hoạch 2026" ghi cơ sở chưa nêu; news e24 gắn "cổ đông mẹ", e25 và bullet 9T gắn "hợp nhất". Rebuild build_chloralkali_policy.py, build_chloralkali.py. Chưa tính lại xc-policy chart |
| XC-17 | partial | news.json impact của 9/9 sự kiện importance 3 (e02, e05, e07, e08, e11, e21, e22, e26, e27) nay nêu chiều + số có trong repo (giá điện +4,8%, 50 nghìn t xút ≈ 21% công suất nội địa 240 nghìn t theo FPTS, >82.300 m2, -2% ...). 18 sự kiện còn lại giữ "Biến số liên quan". Sector-assessment: skip (cần người dùng) |
| XC-23 | done | sector-consensus.js: ô upside bảng không tô xanh/đỏ khi n_ctck<2, thêm dấu "*" + title "Chỉ 1 CTCK, khuyến nghị ...: chưa là đồng thuận"; tooltip chart upside thêm "chưa là đồng thuận"; chú thích nêu dấu *. Không bỏ thanh nào (series giữ) |
| XC-05, XC-07, evn_tariff | skip | CONFLICT nguồn, cần người dùng |
| XC-10, XC-14, XC-16 | skip | cần chart/dữ liệu mới |
| XC-13 | skip | file chung (valuation-backtest) |
| XC-19, XC-20, XC-22 | skip | XC-19 đổi chart policy, XC-20 CONFLICT FPTS 7,2/7,3, XC-22 cần dữ liệu mới |
| Tinh gọn chữ lặp | skip | không chắc chữ nào không mang dữ liệu độc nhất; giữ nguyên |
Tệp: Xut-clo/app/sector-consensus.js, data/chloralkali/news.json, data/chloralkali/policy.json, data/chloralkali-{news,policy,data}.js(on) rebuilt (data.json chỉ đổi built_at).
Kiểm thử: node --check ok; pytest chloralkali (cycle, build, policy) pass; Playwright (cổng 9144, r3_measure.py): 0 lỗi console/pageerror; canvas mt1 4, mt2 35, mt14 42, mt15 15 (phương pháp đếm có mở sub-tab, khác lần trước); title upside hiện đúng cho CSV, DGC.
Content log (nguyên văn cũ, khôi phục `git show HEAD:<file>`): news.json impact 9 mục cũ đều dạng "Biến số liên quan: ..." (e02 "giá điện sản xuất cấp 110 kV, chi phí điện trên mỗi tấn xút" v.v., nội dung biến liên quan nay gộp vào câu mới); policy 2.1 cũ "lợi nhuận sau thuế 9 tháng 1.369,4 tỷ đồng (−45,9%) đã đạt 85,6% kế hoạch 1.600 tỷ"; legal cũ "Lợi nhuận sau thuế 1.600 tỷ đồng, thông qua tại ĐHĐCĐ ngày 13/08/2026".
