# Ca-tra: thay đổi đợt 2 (11/12/2026)

Worktree wt-research-audit, chưa commit. Không đụng scripts/, data/, file dùng chung. Không chạy builder chu kỳ (không đổi config/series).

## Đo trước/sau (Playwright, 1440x900, cổng 8931)
- Lỗi console/pageerror: trước 0, sau 0.
- Số chart (canvas / svg) và thẻ từng tab, trước = sau: Tổng quan 9/1 (12 thẻ); Bức tranh 30/0 (32); Tài chính 46/1 (53); Chu kỳ 17/1 (20); Chủ đề nóng 0/0 (3).
- Ảnh: shots/Ca-tra-before-{overview,cycle}.png, Ca-tra-after-{overview,cycle}.png, Ca-tra-after-cycle-note.png. QA trực quan chỉ ở mức ảnh chụp và kiểm văn bản DOM; không so pixel.
- Kiểm: node --check 4 file JS (pang-audit-notes.js, seafood-dashboard.js, pang-chain.js, pang-overview.js) OK; tests/test_cycle_seafood.py 8 passed. Các test khác trong tests/ lỗi thu thập do thiếu `fcntl` trên Windows (test_bank_update, test_daily_update, test_power_feeds, test_sugar_feeds), không liên quan.

## Bảng finding
| Id | Trạng thái | Chi tiết |
|---|---|---|
| F01 P0 khô đậu IMF vs CBOT | partial (CONFLICT giữ nguyên) | Không có dữ liệu FRED trong repo để chọn nguồn. Thêm nhãn nguồn trên pg-302, pg-322 ("tab Chu kỳ dùng khô đậu IMF/FRED, số khác nguồn này"), ts-02 (mã chết). Điểm IMF 2026-09/10 và dựng lại chu kỳ: handoff. |
| F02 P0 ts-60 | fixed (phạm vi) | Nhãn phạm vi từng số báo; cột mới "BCTC WiData: hợp nhất · cổ đông mẹ" điền động từ SEAFOOD_FIN, 6T và 9T. Giá trị đối chiếu: VHC 6T hợp nhất 783,8 / mẹ 741,3 (báo ghi 779); 9T 1.013,1 / 954,5 = 59,7% kế hoạch 1.600; ANV 6T 330,2, 9T 536,9; IDI 6T 106,0 / 93,8; ASM 6T 214,6 / mẹ 137,7 (báo ghi 215). Số báo cũ giữ nguyên. % kế hoạch chỉ tính cho VHC (kế hoạch ghi rõ cổ đông mẹ). |
| F03 P0 câu kết luận chu kỳ | fixed bằng file riêng | app/pang-audit-notes.js chèn đoạn đầu mục 05: "0/60 ô ... được ủng hộ (26 yếu, 34 chưa đủ mẫu); 7 sự kiện chuyển pha ... Giá cá 11/2026 +13,3% (3T) nhưng LNST rổ Q3/2026 −41,4%, biên gộp 14,4% (cùng kỳ 16,7%): giá cá và lợi nhuận đang phân kỳ." Số lấy động từ data/cycle/seafood*.js, đổi theo view (Tôm: 0/60, 20 yếu, 39 chưa đủ mẫu, 1 ngược chiều). Không sửa sector-cycle.js. Chưa gắn cạnh verdict (cần sửa file chung). |
| F04 4 định nghĩa giá cá | partial | KPI spk-pang ghi "điểm giữa khoảng giá VASEP" (xác minh trong scripts/fetch_vasep_prices.py midpoint()); pg-312 vốn đã ghi "giá thấp trong khoảng VASEP". Thống nhất nguồn chain.js/overview.js, sửa news feed_cost (data/seafood/news.json dùng chung Tom): handoff. |
| F05 chuỗi bậc thang | not fixed | Cần tooltip trong sector-cycle.js và config seafood: handoff (đề xuất ở mapping). |
| F06 liên kết chỉ báo - chart | partial | Đã viết mapping/seafood.Ca-tra.json (10 chỉ báo, 2 driver, block id kiểm trên DOM thật). Triển khai UI và config: điều phối viên. |
| F07 supported nhờ proxy | not fixed | Ghi chú thuộc config seafood: handoff (transform_note đề xuất trong mapping). |
| F08 VHC, ANV sang Trung Quốc | fixed | ts-t1 (fold), ts-05 và chPangDuty insight (mã chết): thay bằng IDI ~30%, VHC ~10%, ANV chưa có tỷ trọng. |
| F09 biên hẹp do giá cá | partial | ts-t3 (fold) tách nhóm tự nuôi/mua ngoài. Chủ đề feed_cost trong data/seafood/news.json (hiện ở tab Chủ đề nóng, dùng chung Tom): handoff. |
| F10 rổ 3 mã tập trung | not fixed | Cần sửa dưới chart q-npat (sector-cycle.js): handoff. |
| F11 P/E rổ 7 mã | partial | Nhãn trên chart ts-03, KPI P/E, dòng nguồn. P/E riêng VHC/ANV/IDI cần run_valuation_backtest (dùng chung): handoff. |
| F12 ghi chú "từ mọi nước" | not fixed (ngoài sở hữu) | Sửa trong scripts/cycle_configs/seafood.py: handoff. |
| F13 2026-11 ước tính | not fixed | Cần cờ trong config/UI chu kỳ: handoff. |
| F14 pg-541 khác kỳ | partial | Phụ đề ghi rõ khác kỳ và phạm vi Trung Quốc. VHC 2025 chưa có trong data. |
| F15 view Tôm trên trang Cá tra | not fixed | sector-cycle.js: handoff; MPC doanh thu bất thường cần đối chiếu BCTC gốc. |
| F16 card cũ | no change needed | ts-10..17 đã bị gỡ khỏi DOM lúc chạy (Playwright: absent); chPangDuty không có phần tử. Không còn hiển thị. |
| F17 fiscbar | fixed | Xem content log. |
| F18 SEAFOOD_BRIEF | fixed | Sửa câu, thêm chú thích mã chưa hiển thị. |
| F19 GMI | not fixed | Không kiểm sâu; trang tải không lỗi console. |

## Logic kinh tế đã hiệu chỉnh
- Phân biệt: giá cá tăng (+13,3% 3T) khác LNST rổ (−41,4% Q3) khác định giá (P/E rổ 7 mã, evidence chưa đủ); trang nay nói rõ phân kỳ và không đọc P/E thấp là rẻ.
- Giá cá cao có lợi DN khép kín, chỉ ép DN mua ngoài; nhân quả ANV sang Trung Quốc, Brazil bỏ.

## Handoff cho điều phối viên
1. scripts/cycle_configs/seafood.py: gộp source_chart/transform_note từ research-audit/mapping/seafood.Ca-tra.json (cộng Tom); sửa note us_pang_fillet_value ("xuất xứ Việt Nam"); ghi chú proxy, bậc thang, ước tính 2026-11; chạy lại builder và sector_cycle_research.py.
2. soymeal_usd: đối chiếu IMF/FRED 2026-09/10 (CONFLICT).
3. data/seafood/news.json (dùng chung Tom): feed_cost "nguyên liệu đắt: biên hẹp" và giá "38.000-38.500" so chuỗi.
4. sector-cycle.js (chung): cờ lặp/ước tính trên tooltip, ghi chú tập trung rổ dưới q-npat, ghi chú "supported nhờ proxy", câu kết luận cạnh verdict (có thể bỏ pang-audit-notes.js nếu gộp), thông báo view Tôm.
5. scripts/build_pangasius_chain.py, build_pangasius_overview.py: thống nhất nguồn giá tuần (chain.js tháng 12/2025 trống, overview.js có 31,5/33,0).
6. run_valuation_backtest: P/E rổ cá tra (VHC, ANV, IDI).
7. Khi chạy prepare_release.py: file mới app/pang-audit-notes.js dùng `?v=20261211` tạm.

## Limitation
- Không QA trực quan sâu từng chart; chỉ đếm chart, lỗi console và kiểm DOM văn bản.
- ts-60 cột 6T "theo báo" chưa đối chiếu BCTC gốc (như trang đã ghi).
- Đoạn kết luận chu kỳ phụ thuộc cấu trúc DOM `#cy-s5` của sector-cycle.js; nếu cấu trúc đổi, đoạn tự ẩn (không lỗi).

## scorecard_after
| Tiêu chí | Trước | Sau | Bằng chứng |
|---|---|---|---|
| data_consistency (20) | 11 | 12 | ts-60 gắn phạm vi và cột BCTC; nhãn nguồn khô đậu; định nghĩa giá cá KPI. Khô đậu, 4 định nghĩa giá cá vẫn chưa thống nhất |
| economic_logic (20) | 14 | 15 | Sửa ANV-Trung Quốc, tách khép kín/mua ngoài (phần hiển thị); feed_cost chưa sửa |
| investment_insight (20) | 11 | 13 | Câu kết luận bằng chứng + phân kỳ giá cá/LNST, sinh động |
| integration (20) | 7 | 7 | Mapping viết xong nhưng chưa triển khai UI |
| quant (10) | 6 | 6 | Không đổi |
| viz (5) | 4 | 4 | Không đổi; chưa QA sâu |
| crosstab (5) | 2 | 2 | P/E gắn nhãn nhưng chưa có P/E rổ cá tra |
| Tổng | 55 | 59 | |

## Vòng 3
| Mục | Trạng thái | Lý do |
|---|---|---|
| F09 news.json feed_cost + giá 38.000-38.500 | done | data/seafood/news.json (chung Tom, chỉ hiện ở line pang): tiêu đề "Giá cá nguyên liệu kỷ lục: biên cá tra thu hẹp, tác động khác nhau theo mô hình"; giá "37.000–38.500 đ/kg (tùy nguồn, cá 700 g–1 kg)" khớp ba bài nguồn; thêm câu "có lợi DN tự nuôi, chỉ ép DN mua ngoài; giá cá tăng nhưng biên gộp rổ vẫn thu hẹp"; impact bỏ khẳng định biên hẹp do giá cá chung cho cả ba mã. Build lại data/seafood-news.js (diff chỉ 1 dòng dữ liệu). |
| F04 thống nhất nguồn giá tuần chain.js/overview.js | skip | cần chọn nguồn (31,5/33,0 của overview vs ô trống chain): CONFLICT/dữ liệu, không tự điền |
| F01 khô đậu IMF vs CBOT | skip: cần người dùng/dữ liệu | CONFLICT |
| F05, F07, F10, F12, F13, F15 | skip | file chung (sector-cycle.js, seafood.py) |
| F06 | skip | UI link thuộc agent UI chu kỳ |
| F11 P/E riêng VHC/ANV/IDI | skip | scripts/run_valuation_backtest.py (chung) |
| F19 | skip | không kiểm sâu, cần dữ liệu |

File: data/seafood/news.json, data/seafood-news.js (sinh bởi scripts/build_seafood_news.py).
Kiểm thử: node --check data/seafood-news.js OK; pytest test_cycle_seafood + test_shrimp_policy 12 passed. Playwright: KHÔNG chạy được (lệnh khởi động http.server cổng 9125 bị bộ phân loại quyền từ chối); không đo lỗi console/chart trước-sau vòng này. Thay đổi chỉ là chuỗi chữ trong JSON nên rủi ro thấp.
Content log (Chủ đề feed_cost, trước -> sau): title "Nguyên liệu, thức ăn đắt: biên cá tra hẹp" -> nêu trên; background "38.000–38.500 đ/kg" -> "37.000–38.500 đ/kg (tùy nguồn...)"; impact "Giá cá nguyên liệu, chi phí thức ăn, biên gộp nhóm cá tra · ▼ ANV · IDI · VHC" -> "Biên gộp nhóm cá tra (giá cá nguyên liệu, thức ăn) · ▼ biên doanh nghiệp mua cá ngoài (IDI); ANV, VHC: biên gộp Q3 giảm dù có vùng nuôi". Khôi phục: git diff data/seafood/news.json.
