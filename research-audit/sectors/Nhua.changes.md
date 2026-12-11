# Nhua: thay đổi đợt 2 (11/12/2026)

Phạm vi: Nhua/index.html, Nhua/app/{plastic-config,plastic-finance,outlook-config}.js, scripts/cycle_configs/plastic.py, data/cycle/plastic.json|js (qua builder), data/plastic/policy.json + data/plastic-policy.js (qua build_plastic_policy.py), research-audit/mapping/plastic.json, content/Nhua.md. Không commit, không chạy prepare_release, không chạy sector_cycle_research.py.

## Bảng finding

| Finding | Trạng thái | Thay đổi |
|---|---|---|
| NH-01 P0 pha khối lượng nhập không liên hệ doanh thu/biên/LNST | partial | `ops.resin_import_vol.phase_note` (plastic.py) thêm cảnh báo: kiểm định không thấy liên hệ có ý nghĩa; biên chịu chi phối bởi giá hạt; pha trùng ở 4 view không phải bằng chứng độc lập. Thẻ Triển vọng biến 2 cùng cảnh báo. Câu cảnh báo ở s1 verdict nằm trong sector-cycle.js (dùng chung): handoff. Quyết định đổi chỉ báo điều khiển pha: cần người dùng, không đổi |
| NH-02 P0 Long Sơn, tích trữ | fixed | plastic.py: `note` của op + indicator resin_import_vol, `notes[]` thêm Long Sơn (1,4 triệu tấn/năm từ 08/2025), tích trữ 03/2026 (1.015 vs 624 nghìn tấn) |
| NH-03 P1 ba định nghĩa LNST | fixed (nhãn) | index.html nh-42 chart-sub: "BCTC quý; biên ròng theo LNST cổ đông mẹ"; plastic-config.js meta rf-q-gm + `method` chNhRevBuild/RevPack/GM; plastic-finance.js pf-scope nêu LNST hợp nhất vs mẹ (DNP chênh lớn). Số không đổi |
| NH-04 P1 Brent khác trang Dầu khí | partial | `method` chNhPrice và note/transform_note brent ghi nguồn IMF dated Brent, khác Pink Sheet (04/2026 102,8 vs 120,4; 10/2026 108,4 vs 125,0), dừng T10/2026. Chọn một nguồn chung: CONFLICT, không tự chọn (handoff) |
| NH-05 P1 cờ cú sốc 2026 sai số | fixed | plastic.py: SHOCK_2026 + SHOCK_BY theo từng chuỗi, số tính từ chính chuỗi: PP TQ 6.663 -> 9.317 (+40%) T3, +72% đến T10; HDPE +39%; PVC 4.555 -> 5.462 (+20%), +12% đến T11; giá nhập VN 1,22 -> 1,64 (+34%) T2-T6; PPI Mỹ 258,5 -> 310,0 (+20%); Brent 69 -> 99, 84-108. Builder chạy lại: chỉ khác chữ (flag, note, built_at, source_chart, transform_note); số liệu giữ nguyên (so sánh JSON từng khóa) |
| NH-06 P1 tiêu đề "báo trước lợi nhuận" | not-fixed | Nằm trong sector-cycle.js (dùng chung). Handoff. Đã thêm vào `notes[]` ý: không chỉ báo nào có liên hệ có ý nghĩa với LNST, doanh thu đồng biến giá do pass-through |
| NH-07 P1 cột 10T cạnh cột năm | partial | `method` chNhImport/chNhExport ghi cột 10T là lũy kế, không so với cả năm; nhập khẩu 10T/2026 +0,5% (8.001 vs 7.962 nghìn tấn). Chưa thêm cột 10T/2025 (không có số 10T/2025 sản phẩm nhựa trong repo; nhập khẩu hạt suy ra được nhưng chưa thêm series để không đổi chart) |
| NH-08 P1 forecast không phân biệt thực tế | partial | `method` chNhFcst: Bloomberg không ghi ngày lập; chưa phản ánh cú sốc 2026 (PP TQ TB 11T/2026 +25%, CNY/tấn, khác định nghĩa). Nhãn 2025F giữ theo nguồn |
| NH-09 P1 KPI spk-im thiếu | fixed | outlook-config.js: biến 2 đọc số từ data/cycle/plastic.js lúc mở thẻ ("T11/2026: 907 nghìn tấn, 3 tháng so cùng kỳ +6,8%"). Phát hiện thêm: biến 1 và 3 cũng "Chưa đọc được số" vì ô .kpi bị gỡ; đọc lại từ .nh-tile. Đã kiểm bằng Playwright |
| NH-10 P1 Đánh giá ngành rỗng | not-fixed | data/sector-assessment/plastic.json do người dùng điền (Google Sheet, đồng bộ thứ Hai); điền tay sẽ bị ghi đè. Handoff: sự kiện có ngày sẵn có (Anh hạn ngạch PET 01/12/2026; NĐ 199/2025 08/07/2025; NĐ 110/2026 25/05/2026; Mục 301 đề xuất; giải ngân đầu tư công 717,2/858,6 nghìn tỷ) |
| NH-11 P1 kế hoạch ĐHĐCĐ vs 9T | not-fixed | sector-consensus.js giống hệt 25 trang (dùng chung). Handoff |
| NH-12 P1 P/E thấp ở đỉnh LNST | not-fixed | valuation-backtest.js dùng chung. Handoff |
| NH-13 P1 cơ cấu chi phí NVL 76% | partial | `method` chNhCostVN: chưa ghi năm/mẫu/mẫu số, tổng 101%; biên gộp Q3/2026 BMP 40,3%, NTP 30,4%, AAA 17,4%, TDP 8,2% (đã đối chiếu plastic-financials.json). Nguồn gốc 76% cần người xác minh |
| NH-14 P1 nhãn NĐ, footer | partial | KPI spk-law1/2 nhãn NĐ 110/2026 (25/05/2026) giữ tỷ lệ NĐ 05/2025; footer 11/12/2026; policy 1.1 ghi 1.445 là bình quân mọi chất dẻo. Chưa gom hằng số 1.445/10T, chưa thêm NĐ 110/2026 vào nguồn chNhChain |
| NH-15 P2 tổng không 100% | fixed (ghi chú) | `method` chNhCostVN (101%), chNhExportMix (95%), chNhPipeShare (99,2%). chNhResinType 100,1% làm tròn, chưa thêm chữ |
| NH-16 P2 pha trùng 3 phân ngành | partial | phase_note (plastic.py) nêu trùng pha và không phải bằng chứng độc lập; hiển thị cạnh pha thuộc sector-cycle.js: handoff |
| NH-17 P2 backtest pha | partial | `notes[]` thêm cảnh báo insufficient, thiên lệch sống sót, rổ vốn hóa nhỏ. Hiển thị ở s5 là sector-cycle.js |
| NH-18 P2 peer-valuation PROFILES | not-fixed | peer-valuation.js dùng chung. Handoff |
| NH-19 P2 mt15 không qua ROUTES | not-fixed | Đã đo: tab Chu kỳ ngành hiện đủ 5 tab, 17 canvas; không thay đổi |

## Traceability
research-audit/mapping/plastic.json: 8 chỉ báo; verdict/lag/corr/p_adj sao chép từ validation.items. source_chart đã ghi vào CONFIG (builder chưa chép, điều phối viên build lại): resin_import_vol, resin_import_price -> chNhImport/nh-31 (mt2, vn); brent, us_resin_ppi -> chNhPrice/nh-20 (mt2, world). Id/block đã kiểm tồn tại trong index.html. Không có chart gốc (bỏ trống, có lý do): iip_rubber_plastic (không có chart sản xuất công nghiệp), pvc_china, pp_china, hdpe_china (chNhFcst là USD/tấn năm dự báo, khác định nghĩa). resin_import_price chỉ có giá bình quân năm trong chữ phương pháp của nh-31, không có đường tháng.

## Logic kinh tế đã hiệu chỉnh
- Phân biệt: khối lượng nhập (cầu cộng tích trữ, bị Long Sơn thay thế) khác giá hạt (dẫn biên) khác doanh thu danh nghĩa (đồng biến giá do pass-through).
- Cú sốc 2026 mô tả theo từng chuỗi, không còn "Brent trên 100".
- Hero và Triển vọng bỏ khẳng định "giá hạt theo dầu, khí".

## Kiểm thử
- node --check: outlook-config.js, plastic-config.js, plastic-finance.js: pass.
- pytest tests/test_cycle_plastic.py tests/test_plastic_policy.py: 13 passed. `sector_cycle_build.py plastic --check` OK trước sửa; build ghi lại sau sửa.
- Playwright 1440x900, cổng 8937: console/pageerror trước = 0, sau = 0. Số chart (canvas/svg) mỗi tab trước = sau: Tổng quan 4/0, Bức tranh 9/2, Tài chính 45/1, Chu kỳ 17/1, Chủ đề nóng 0/0. Số `table` của tab Tổng quan 2 -> 1 vì bảng tbl-nh-cost chuyển vào cửa sổ Nguồn của thẻ (còn nguyên 6 dòng). Ảnh: research-audit/shots/Nhua-before-*.png, Nhua-after-*.png, Nhua-before.json, Nhua-after.json.
- Không kiểm hiển thị phase_note/flag mới trong UI tab Chu kỳ (chỉ kiểm không lỗi và render).

## Handoff
1. Điều phối viên: build lại plastic sau khi builder chép source_chart/transform_note; chạy sector_cycle_research.py và prepare_release.py. Lưu ý data/cycle/plastic-research.json built_at đã đổi trước khi tôi chạy (không phải tôi).
2. sector-cycle.js (dùng chung): đổi tiêu đề "Chỉ báo nào thực sự báo trước lợi nhuận?" (NH-06); hiển thị phase_note cạnh pha các phân ngành (NH-16); cảnh báo backtest ở s5 (NH-17); câu cảnh báo s1 (NH-01); p_adj < 0,001 thay vì 0.
3. valuation-backtest.js: câu đọc "P/E thấp ở đỉnh LNST chu kỳ chi phí không phải tín hiệu rẻ; dùng P/B" (NH-12).
4. sector-consensus.js / data/consensus-plastic.js: ghi chú kế hoạch ĐHĐCĐ đã vượt/gần đạt theo 9T; chart P/E forward rỗng (NH-11).
5. peer-valuation.js: thêm PLASTIC_FIN, HII/PLP trong company-comparison.json (NH-18).
6. data/sector-assessment/plastic.json: người dùng điền catalyst/luận điểm (NH-10).
7. CONFLICT Brent: IMF/FRED (Nhựa) vs Pink Sheet (Dầu khí) lệch 15-18 USD ở 03-10/2026; cần người quyết định nguồn chung.
8. data/plastic-policy.js: build lại từ policy.json làm đổi thứ tự chữ ở `marks` module 2.x ("01/01/2026 dừng · sau 2025" thay "sau 2025 · 01/01/2026 dừng"), vì file commit lệch nhẹ so JSON nguồn; nội dung không mất.

## Limitation
Không xác minh bằng nguồn ngoài repo các số gõ cứng (Hải quan PDF, OECD, Bloomberg). Cú sốc theo chuỗi là số tính từ data/raw/cycle/plastic/series. Hardcode lịch sử (10T/2025, PP TB 2026) trong chữ `method` sẽ không tự cập nhật.

## scorecard_after (trước 52/100)
| Tiêu chí | Trước | Sau | Bằng chứng |
|---|---|---|---|
| data_consistency (20) | 12 | 14 | nhãn LNST mẹ/hợp nhất, cờ cú sốc đúng số, ghi tổng 95-101%, cột 10T; còn: Brent CONFLICT, hardcode 10T, footer chưa tự động |
| economic_logic (20) | 12 | 14 | Long Sơn/tích trữ, cảnh báo pha khối lượng, hero/Triển vọng theo kiểm định; pha vẫn điều khiển bằng khối lượng |
| investment_insight (20) | 10 | 10 | Đánh giá ngành vẫn rỗng, chưa có catalyst có ngày |
| integration (20) | 8 | 9 | spk-im và hai số Triển vọng đọc được; source_chart mới ở config, chưa hiện UI tới khi build |
| quant (10) | 5 | 5 | không đổi phương pháp |
| viz (5) | 3 | 3 | chưa thêm cột 10T/2025 |
| crosstab (5) | 2 | 3 | Brent khác Dầu khí đã ghi chú ở chart |
| Tổng | 52 | 58 | |

## Vòng 3 (11/12/2026)
Không đổi file. Các mục còn lại đều ngoài phạm vi hoặc cần người/dữ liệu:
| Mục | Kết quả | Lý do |
|---|---|---|
| NH-06, 11, 12, 16, 17, 18 | skip | file chung (sector-cycle.js, sector-consensus.js, valuation-backtest.js, peer-valuation.js) |
| NH-10 | skip | plastic.json do người dùng điền từ Google Sheet |
| NH-04 | skip | CONFLICT Brent IMF vs Pink Sheet, cần người quyết |
| NH-07, NH-13 | skip | cần dữ liệu mới / người xác minh |
| Tinh gọn chữ (nh-t1/t2, insight 3.2, spk-law) | skip | đã xử lý các lặp số chắc chắn ở đợt 2; phần còn lại không chắc là không độc nhất |
Kiểm thử: Playwright (cổng 9141): 0 lỗi; canvas mt1 4, mt2 9, mt14 43, mt15 17.
