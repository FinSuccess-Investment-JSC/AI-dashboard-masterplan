# Chan-nuoi: thay đổi đợt 2 (11/12/2026)

Phạm vi: Chan-nuoi/index.html, Chan-nuoi/app/{hog-dashboard,livestock-config,livestock-picture-hog}.js, scripts/cycle_configs/livestock.py, data/cycle/livestock.json|js (qua builder), research-audit/mapping/livestock.json, content/Chan-nuoi.md. Không sửa file dùng chung, không thu thập dữ liệu mới, không chạy sector_cycle_research.py.

## Đo trước/sau
- Manifest chart (Chan-nuoi/, lazy=0, cổng 8940): trước 89 chart / 231 dataset / 33 bảng; sau 89 / 231 / 33. compare_manifest: dataset_missing 0, points_reduced 0, new_errors 0. Báo "chart_missing 5 / chart_added 5" là đổi khóa theo tiêu đề (thêm "ⓘ" do cycle-link gắn từ source_chart mới; đổi tiêu đề cn-d2), cùng dataset và số điểm. File: research-audit/shots/Chan-nuoi-manifest-{before,after}.json.
- Playwright 1440x900: console error/pageerror trước = 0, sau = 0. Ảnh: shots/Chan-nuoi-{before,after}-{buc-tranh,chu-ky}.png.
- node --check hog-dashboard.js, livestock-config.js, livestock-picture-hog.js: OK. pytest tests/test_cycle_livestock.py test_livestock.py test_livestock_policy.py: 19 passed (341 subtests). node tests/livestock-picture.test.cjs, livestock-picture-feed.test.cjs: OK.
- Builder `sector_cycle_build.py livestock`: so JSON trước/sau theo khóa: chỉ đổi built_at, text flag (110+67 dòng), note, meta.notes (+3), thêm source_chart/transform_note (5 chỉ báo). Số liệu, pha, validation y hệt.

## Bảng finding
| Finding | Trạng thái | Thay đổi (trước -> sau) |
|---|---|---|
| F1 P0 hai định nghĩa giá heo | partial (CONFLICT định nghĩa chưa chọn) | Kiểm lại: cmd-prices 2026-10 có 29 điểm, trung bình 50,678; điểm 31/10 = 44,5 = giá Bức tranh. Sửa nhãn cho đúng: cn-10 "bình quân tháng" -> "giá phiên cuối tháng" (chart-sub, legend, aria, nguồn), cn-41 legend, cn-d2 "giá heo bình quân quý" -> "TB 3 giá cuối tháng của quý" (tiêu đề, legend, cột bảng, nguồn, meta). Nguồn cn-10 và chu kỳ cùng ghi chuỗi kia dùng định nghĩa khác. Chưa đổi số: chọn định nghĩa chuẩn (và dựng lại hog_monthly_wi từ cmd-prices) nằm ở data/agri-public-data.json và scripts/build_sector_public.py dùng chung nhiều ngành -> handoff |
| F2 HOG_DEF_CHANGE sai | fixed | livestock.py: comment, HOG_FLAG, op.note, meta_notes: "2-5 điểm/tháng đến 2025, hằng ngày từ 2026" (đối chiếu cmd-prices: 2023 = 29 điểm, 2024 = 58, 2025 = 57, 2026 = 147). Cờ ghi lại cả 110 dòng; số không đổi |
| F3 KPI khô đậu IMF vs Pink Sheet | fixed (KPI) / handoff (ticker) | livestock-config.js spk-soy: AGRI_PUBLIC (IMF) -> LIVESTOCK_DATA.pinksheet: T10/2026 488 (+53%) -> T11/2026 450 USD/tấn, +9,5% so cùng kỳ (khớp cn-h2 và chu kỳ). Căn cứ: KPI cùng sub-tab với cn-h2 và 3/4 nơi dùng Pink Sheet. Ticker đầu trang (KHÔNG ĐẬU TƯƠNG 488,3 +64%) vẫn IMF, cấu hình ticker nằm ở shared render -> handoff |
| F4 P0 HAG chi phối rổ | partial | livestock.py: meta_note sinh động từ data/livestock-financials.json: "tỷ trọng HAG theo quý 2025Q3 49%, 2025Q4 96%, 2026Q1 62%, 2026Q2 62%, 2026Q3 57%; lợi nhuận khác HAG 2026Q2 +1530 tỷ" (số tính lúc build). Chưa thêm biến thể ex-HAG (cần sửa engine/UI chung, cần người duyệt) |
| F5 pha "Ổn định" che đáy | partial | Không đổi thuật toán. meta_notes: pha dựa YoY nên có thể báo ổn định khi giá sát đáy cùng kỳ; đối chiếu mức giá và đàn. Dải cảnh báo mức (phân vị giá, đàn YoY) trong sector-cycle.js -> handoff |
| F6 pha chưa được kiểm định | fixed (nhãn) | meta_notes đứng đầu: "Pha dựa trên giả thuyết kinh tế, chưa được kiểm định ủng hộ... chỉ chỉ báo supported mới có bằng chứng; backtest pha ít đợt, không dùng làm tín hiệu" (không ghi số cố định) |
| F7 hardcode HAG/BAF lệch BCTC | partial | chLivePlan: ô HAG ghi "theo báo chí, chưa đối chiếu cơ sở; BCTC hợp nhất 6T trong dữ liệu trang 3.039 / 2.204 tỷ (LNST mẹ 2.026)"; ô BAF thêm "BCTC hợp nhất 6T 3.889 tỷ"; method nêu hai nguồn lệch, chưa chọn nguồn chuẩn (CONFLICT). Số báo chí giữ nguyên. Đối chiếu: HAG Q1+Q2 revenue 1.784,1+1.255,0=3.039,0; npat 2.204,0; npat_parent 2.025,7; BAF 3.888,7 |
| F8 chủ đề nóng lỗi thời | fixed | index.html cn-t1 + hog-dashboard.js hotTopic: số động (xem content/Chan-nuoi.md mục 1). Hiện tại: giá cuối T11/26 54,3 nghìn đ/kg, +4,2% so cùng kỳ, +22,1% so đáy 12 tháng 44,5 (T10/26), phiên 09/12 51,8; đàn T10/26 +5,1%; khô đậu T11/26 450 (+9,5%); hàm ý có điều kiện. Bỏ "Mã chịu tác động ▼"; tiêu đề đổi trung tính |
| F9 P/E thấp ở đỉnh LN | not-fixed | assets/peer-valuation.js, valuation-history-chart.js dùng chung -> handoff |
| F10 rổ mã khác nhau | fixed (nhãn) | cn-06 chart-sub "DBC, BAF, HAG, từng mã không cộng (rổ 5 mã đầy đủ ở 01 Tài chính ngành)"; cn-d1, cn-d2 "(BAF, DBC, MML)"; cn-22 đã có ghi mã. Meta chu kỳ đã ghi 4 mã, HPA ngoài rổ |
| F11 chỉ báo thiếu chart gốc | partial | source_chart cho 5/7 chỉ báo (hog_price cn-10, maize/soymeal cn-h2, herd cn-21h+cn-f1, feed_output cn-11+cn-f1). hog_feed_ratio, feed_cost_vnd để trống: chỉ số 60/40 chưa có chart (cn-h10 dùng đơn giá nhập Hải quan); thêm chart mới cần duyệt. Mapping: mapping/livestock.json |
| F12 nhãn giá heo quý | fixed | xem F1 (cn-d2) |
| F13 tháng chưa hết | partial | Không đổi cách tính. Nguồn cn-10 nói rõ điểm tháng chưa hết là giá phiên mới nhất và nằm trong BQ 12 tháng/mùa vụ; KPI spk-hog ghi "phiên 09/12/2026 (tháng chưa hết)", "-21% so giá cuối T12/2025" (trước: "T12/26", "-21% so cùng kỳ"). Nét đứt/loại khỏi BQ12T cần sửa livestock-picture-calc.js + chart: chưa làm |
| F14 đàn heo thiếu tháng | fixed | spk-herd sub: "... · NSO không công bố T9/2025, T12/2025" (tính từ dữ liệu); đã có nhãn "NSO ước tính" |
| F15 backtest pha | fixed (nhãn) | meta_note F6 |
| F16 tinh gọn chữ | partial | cn-90 vào details đóng; cn-t1 (F8); policy chưa đọc đủ -> không đụng. Log: content/Chan-nuoi.md |

## Logic kinh tế đã hiệu chỉnh
- Phân biệt định nghĩa giá: giá phiên cuối tháng (Bức tranh) khác bình quân các điểm (Chu kỳ); cú hồi cuối T11 (44,5 -> 54,3) không hiện hết trong chuỗi bình quân (MoM -1,5%).
- Chủ đề nóng: quan sát có số (kỳ) -> hàm ý có điều kiện; tách "giá hồi từ đáy" khỏi "biên cải thiện" (chi phí đạm cao hơn cùng kỳ, đàn lớn hơn cùng kỳ). Không gán mã chịu tác động theo mũi tên.
- Chu kỳ: nêu rõ pha là giả thuyết chưa kiểm định; HAG chi phối LNST rổ.

## Mapping
research-audit/mapping/livestock.json: 7 chỉ báo; verdict/lag/p_adj sao chép từ validation.items (không tính lại). Hai chỉ báo không chart gốc có no_source_chart_reason.

## Handoff
1. [Chủ data chung] F1: chọn định nghĩa giá heo chuẩn (bình quân tháng từ cmd-prices hay cuối tháng); nếu bình quân thì sửa scripts/build_sector_public.py / data/agri-public-data.json (hog) rồi chạy lại build_livestock_public.py. CONFLICT chưa chọn.
2. [Chủ shared render] Ticker header (livestock-config.js ticker.commodity soymeal) vẫn IMF 488,3 (+64%) lệch Pink Sheet 450; cần sửa nơi dựng ticker chung hoặc cho phép nguồn.
3. [Agent chu kỳ sector-cycle.js] F5: dải cảnh báo mức (phân vị giá heo và đàn YoY) cạnh pha; F4: biến thể ex-HAG/cờ one-off 2026Q2 trên cy-fin.
4. [peer-valuation/valuation-backtest] F9: P/E tổng hợp 8,26 vs P/E chuẩn hóa 15,15; ghi HAG 54% TTM LNST gồm khoản bất thường.
5. [Điều phối viên] build lại cycle cho livestock sau khi merge; chạy lại sector_cycle_research.py cuối đợt (không chạy ở đây).
6. Lưu ý: Chan-nuoi/app/{sector-cycle.js,sector-cycle.css,valuation-backtest.js} có diff lớn do agent/điều phối viên khác chép bản dùng chung, không phải của tôi.

## Limitation
Không đối chiếu giá trị hiển thị P/E; chưa xử lý nét đứt tháng chưa hết (F13); chưa đọc livestock-policy/news/chain để tinh gọn; QA thị giác chỉ qua ảnh chụp tab Bức tranh và Chu kỳ, chưa soi chi tiết mt7 bằng ảnh (đã kiểm text bằng DOM).

## scorecard_after
| Mục | Trước | Sau | Bằng chứng |
|---|---|---|---|
| Nhất quán dữ liệu (20) | 10 | 13 | KPI khô đậu khớp chart/chu kỳ; nhãn giá heo đúng định nghĩa; số HAG/BAF ghi hai nguồn. Còn: hai chuỗi giá heo vẫn lệch số (CONFLICT), ticker IMF |
| Logic kinh tế (20) | 14 | 15 | meta_notes pha chưa kiểm định, HAG chi phối, YoY che đáy; chủ đề nóng phân tách giá hồi/biên. Chưa có cảnh báo mức trên UI chu kỳ |
| Insight đầu tư (20) | 11 | 12 | cn-t1 số động có hàm ý; vẫn thiếu ASP thực nhận, đàn nái |
| Tích hợp (20) | 9 | 14 | 5/7 chỉ báo có source_chart + transform_note, mapping 7 dòng; hog_feed_ratio, feed_cost_vnd chưa có chart gốc |
| Quant (10) | 6 | 6 | không đổi (kiểm định giữ nguyên) |
| Viz (5) | 4 | 4 | nhãn "bình quân tháng" đã đúng; chưa xử lý nét đứt tháng dở |
| Cross-tab (5) | 3 | 4 | ghi rổ mã từng chart, KPI khô đậu khớp; ticker còn lệch |
| Tổng | 57 | 68 | |

## Vòng 3

Kết quả: không có mục nào còn lại nằm trọn trong phạm vi sở hữu và không cần người dùng/dữ liệu mới/file chung. Không sửa file nào của trang.

| Mục | Trạng thái |
|---|---|
| F1 định nghĩa giá heo, ticker khô đậu IMF | skip: CONFLICT / shared render (data/agri-public-data.json, build_sector_public.py) |
| F4, F5, F9 | skip: sector-cycle.js, peer-valuation.js, valuation-history-chart.js chung |
| F11 chart hog_feed_ratio, feed_cost_vnd | skip: thêm chart mới cần duyệt |
| F13 nét đứt tháng chưa hết | skip: đổi cách vẽ chart + tính BQ12T, rủi ro lệch số; để sau khi người dùng duyệt |
| Tinh gọn livestock-policy, news, chain | skip: không rút chữ khi chưa đọc đủ |

File trước -> sau: không đổi.
Kiểm thử: không có thay đổi mã nên không cần node --check/pytest/Playwright mới.
