# Nghiệm thu cập nhật dữ liệu 18/12/2026 (Audit_1812 + FinSuccess_1812.csv)

- **Bản thử:** nhánh `data-audit-1812`, worktree `wt-audit-1812`, commit `0eed0b17b`, tách từ `origin/main` 03189395f. Bản này đã gồm commit sáng nay (base tham chiếu a77321787 → main đã đi tiếp và đã gộp; số mới hơn được giữ). **Chưa publish:** không push lên `main`, không tạo MR.
- **Phạm vi:**
  - 17 việc section 2, 9 dòng kỹ thuật section 3, 172 dòng section 4: xử lý từng line.
  - 99 + 48 dòng section 5–6: chỉ dùng để đối chiếu.
  - Hiệu chỉnh (corrections) được áp trước.
- **Ledger đầy đủ:** `ledger_1812.csv` / `.json`. Mỗi line một dòng, gồm trạng thái ban đầu, kỳ trước → sau, nguồn, ngày đăng, đơn vị, phạm vi, file, chart, kết quả, lý do, ngày kiểm lại.

## 1. Tổng trạng thái theo section

| Section | Số dòng | updated | verified_same | partial | pending_publication | blocked_access | parser_error | conflict | not_applicable |
|---|---|---|---|---|---|---|---|---|---|
| 2 | 17/17 | 3 | 0 | 13 | 0 | 1 | 0 | 0 | 0 |
| 3 | 9/9 | 6 | 0 | 1 | 0 | 2 | 0 | 0 | 0 |
| 4 | 172/172 | 33 | 13 | 33 | 62 | 20 | 0 | 2 | 9 |
| extra | 4 | 4 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| **Tổng 2+3+4** | **198/198** | **42** | **13** | **47** | **62** | **23** | **0** | **2** | **9** |

- **Đối chiếu tổng:** 17 + 9 + 172 = 198 dòng, khớp 198 dòng trong ledger (không trùng, không thiếu). Thêm 4 dòng phát sinh ("extra"):
  - QĐ 2887 khung giá than < 200 MW.
  - Luật Điện lực sửa đổi 44/2026/QH16.
  - Sửa phạm vi khung giá than QĐ 1692 / thêm QĐ 3244.
  - Tin Thái Lan rà soát thuế chống bán phá giá HRC (AD1046).
- `verified_same` chỉ dùng khi đã đọc được nguồn. Lỗi tải được ghi là `blocked_access`, không coi là chưa công bố.

## 2. CSV FinSuccess_1812 (131 dòng) — `du_lieu_da_nap_1812.csv`

| Hành động | Số dòng |
|---|---|
| added (nạp mới, có nguồn gốc) | 117 |
| same_provenance_added (số trùng, chỉ bổ sung xuất xứ) | 10 |
| diff_kept_old (lệch nguồn, giữ số cũ, lưu diff) | 2 |
| not_loaded (chưa đối chiếu được nguồn) | 2 |

- **170 (cà phê, 48 dòng):** khớp 48/48 với bảng trang 16 PDF Bộ Công Thương 11/12 (35 trang, sha256 9b978a3a…).
  - Tổng tháng cao hơn cộng chi tiết 1 nghìn USD; giữ nguyên, có fixture kiểm.
  - Cầu nối mới `bridge_coffee` tự chọn kỳ lũy kế chung mới nhất có đủ lượng và trị giá hai năm cùng nguồn Hải quan: 11T/2025 → 11T/2026.
    - Đóng góp lượng +1.472,3 triệu USD, đóng góp giá −1.897,4 triệu USD, ΔV −425,0 triệu USD, khép kín.
  - `bridge_coffee_10m` (MAE) giữ riêng làm lớp ước tính.
  - Thẻ mới nn-49: 10 thị trường + phần còn lại; tỷ trọng tính không gồm dòng tổng.
- **234 (cao su, 60 dòng):** khớp 60/60 với trang 9–10.
  - Bảng chạy sang trang 10. Thị trường thứ 15 là Pa-ki-xtan (686 t), cùng dòng "Thị trường khác" 7.674 t. Hai dòng này đều in trong nguồn; 15 thị trường cộng thị trường khác bằng đúng tổng. Không gán phần dư cho nước nào.
  - Lũy kế 11T của Bộ lệch tổng các tháng Hải quan −100 t / −257 nghìn USD: giữ cả hai, ghi `checks`.
- **165 FAO:** FFPI T11 132,0; FFPI T10 bản điều chỉnh 133,7 (bản đầu 133,9 vẫn giữ); FARPI T11 117,8. Hai chỉ số tách hai bảng.
  - fao.org trả 403, số kiểm qua bản đăng lại của thông cáo FAO.
  - FARPI T10 điều chỉnh chưa có; không suy ngược từ % làm tròn.
- **169:** giữ mức gốc NSO 709,2 nghìn ha. YoY −7,2% là số tự tính = −55,1/(709,2+55,1), hiển thị kèm dấu * "số tự tính".
- **141 Inditex:** tồn kho hợp nhất 5.102 / 4.499 triệu EUR (31/10/2026 so với 31/10/2025), từ PDF gốc 9M2026. Trùng số cũ, nên chỉ thay nguồn Modaes bằng nguồn gốc.
- **259 WCM:** doanh thu quý III 12.775 tỷ, LNST trước lợi ích thiểu số 325 tỷ (thông cáo Masan 22/10).
  - Doanh thu/cửa hàng Q3 = 0,78 tỷ/tháng (12.775 ÷ 5.486 ÷ 3), cùng phương pháp với chart; không trộn 9T.
- **189 VinFast:** số không đổi (19.435 tháng 11; 11T 220.028, chỉ Việt Nam). Nguồn trỏ về thông cáo Vingroup; vingroup.net chặn (403), nên đối chiếu qua VnReview → partial.
- **202 Honda:** T11 bán lẻ 201.544 xe máy; lũy kế năm tài chính 4–11 1.472.998 (tách khỏi năm dương lịch); xuất khẩu 19.484 tách riêng; ô tô 1.500.
  - Đã sửa `fetch_motorcycle.py` cho URL mới; lượt chạy lại bổ sung 42 dòng tháng cũ còn thiếu, không đổi số nào.
- **201 xe CBU:** Hải quan T11 16.377 chiếc / 392,4 triệu USD; 11T 228.657 chiếc.
  - Số VIA trong CSV (19.256; 231.538) lệch với Hải quan, nên `diff_kept_old` và ghi xung đột.
  - Chưa có số theo nước.
- **197 sữa:** nhập khẩu T11 132,8 triệu USD (Hải quan). Hai dòng YoY sản xuất (sữa tươi 4,5%, sữa bột 3,6%) **không nạp**: sữa bột tự kiểm ra 3,45%, nguồn NSO 404.
- **199:** thêm chuỗi riêng `cbr_nso` = 13,7‰ và `tfr_nso` = 1,93 con/phụ nữ (năm 2025), không nối với WDI.

## 3. Sửa nguồn và kỹ thuật (section 3)

- **Môi trường (47):** đã cài xlrd, openpyxl, pypdf, pytest, requests, numpy, bs4, pandas, scipy, statsmodels, pvlib, playwright (repo không có lockfile). Còn 4 test cần `fcntl`, chỉ chạy được trên Mac/CI.
- **Wi cây v3 (17–24, 39):** bảng đối chiếu `wi_sector_v3_map.json` gồm mã cũ → v3, tên, thành phần, ngày hiệu lực, so kỳ giao nhau.
  - Kỳ giao nhau lệch vốn hóa từ −97% đến +1826%, P/E cũng lệch (281→607: 8,06 so với 6,60), nên **không nối**.
  - Khối mới `sector_ratio_v3` cho 10 ngành. Lịch sử v2 khôi phục vào `_archive/*/sector_ratio_v2_legacy.json`. Contract, build script và registry đã sửa.
  - **Trang chưa đọc v3:** đang hiển thị định giá công khai VNDirect như trước.
- **Ngân hàng:** định giá ngành chuyển hẳn sang rổ v3 616.
  - Cả chuỗi lấy từ 616, không ghép với 107. 8 ngày lễ (Tết, 30/4, 1/5) có trong 107 không có trong 616.
  - Sửa thêm `build_bank_wi.py`: chuỗi ngành dừng ở phiên đã đóng (17/12) như `date_note`. Trước đó dòng 18/12 trong phiên lọt vào.
  - TPCP sơ cấp đến 17/12, 33 dự báo mới (`wi_ingest.py` có `optional_columns`). Định giá TTM toàn ngành vẫn ở sector 107, đến 2026Q2.
- **Fearnleys (25, 40):** Wi gỡ chuỗi. 17/19 chuỗi khớp đúng số với PDF Fearnleys công khai (cùng cỡ tàu, tuổi, tenor, đơn vị) và đã chạy tới 16/12. `sh5_mr`, `sh10_mr` dừng 23/10 vì PDF bỏ hàng MR; trang có ghi chú.
  - Registry: `status: blocked`; archive Wi giữ nguyên.
- **Drewry (42):** parser đọc được câu gộp "Rotterdam and Genoa". Thiếu tuyến thì không ghi đè: tuần cũ giữ số, tuần mới ghi `missing` và thoát mã 2. Thêm 4 test. Chạy với trang thật tuần 17/12 khớp bản vá tay.
- **FIA (43):** kiểm HTTP, Content-Type/%PDF-, UTF-8, text rỗng trước regex; mỗi dòng ngành phải cộng khớp. pdftotext bản Windows vỡ cột, pypdf đọc đủ 9/9. Thêm 10 test.
  - Cục ĐTNN mới đăng tới 8T/2026 (đọc trang thật ngày 18/12).
- **PV GAS (44):** 403. Đã thử 7 đường (IR, HOSE, SSC, Vietstock…), cần trình duyệt có phiên người dùng.
- **IMERG (46):** script có trong repo (`fetch_imerg_daily.py`); cần `netCDF4` và biến `EARTHDATA_TOKEN` trên máy runner. Không đọc hay tìm khóa trên máy.
- **Lỗi quy trình Wi phát hiện khi nghiệm thu:**
  - Build Wi trong clone mới gắn `stale`/`missing` cho mọi khối không có capture mới, vì bản đầy đủ chỉ nằm trong `.inbox` (không đưa lên Git) của máy chạy routine. Dữ liệu không mất, nhưng giao diện sẽ báo dữ liệu cũ.
  - Đã xử lý trong bản thử: nạp bản đầy đủ từ `_archive` (có trong Git) vào `.inbox` trước khi build, giữ `captured_at` cũ khi số không đổi. Nên đưa bước này vào `wi_delta.py` (đề xuất, chưa làm).

## 4. Sửa sai phát hiện thêm

- **Khung giá than 2026 (Điện):** QĐ 1692 (trần 2.218,95 đ/kWh) đang hiển thị như khung chung. Thực tế quyết định này chỉ áp dụng cho nhà máy của DNNN nắm 100% vốn.
  - Khung chung là **QĐ 3244/QĐ-BCT 04/12/2026: 0 – 1.655,19 đ/kWh** (PDF EVN, sha256 09be7d5d…).
  - Chart và mục Giá đã đổi; 1692 và 2887 có nhãn riêng; lịch sử giữ nguyên.
  - **Analyst cần quyết:** công thức chi phí than/kWh ở tab Tổng quan vẫn dùng thông số nhà máy chuẩn của QĐ 1692.
- **Long Thành, đường nhập lậu, dệt may:** hiệu chỉnh trong corrections đã có trên bản này, không mở lại.

## 5. Kiểm thử và nghiệm thu

| Kiểm | Trước (03189395f) | Sau (0eed0b17b) |
|---|---|---|
| `unittest discover` | 732 test, 4 lỗi (fcntl) | 749 test, 4 lỗi (fcntl) — không lỗi mới |
| `pytest` | 1181 đạt, 15 fail, 4 lỗi | 1198 đạt, 15 fail, 4 lỗi — cùng danh sách (15 test sector-cycle có sẵn, thiếu `market.json`/basket rỗng) |
| Node (19 bộ, gồm data-math, financial-comparison) | 19/19 đạt | 19/19 đạt |
| Build `build_sector_public.py` + 23 build ngành + 10 build Wi, chạy lần 2 | — | Chỉ đổi dấu thời gian; không nhân dòng |
| Khóa trùng, null mới, mất lịch sử, kỳ lùi, đơn vị (169 file data đổi) | — | Không có lỗi thật; các khác biệt đã giải thích ở mục 3 (khối v3, ngày lễ ngân hàng, supplement NBS T11 thay bằng Wi) |
| Trình duyệt headless Chromium (31 trang × desktop 1440 + mobile 390) | — | 0 lỗi JS mới, 0 trang tràn ngang, số chart vẽ được bằng/hơn bản gốc; số mới hiện trên trang ở 12 ngành đã kiểm |

- **Chưa kiểm:** tooltip từng chart (chỉ kiểm chart vẽ được và số trên trang); iframe Bảo hiểm live.
  - Iframe tải `bank-dashboard-kappa-seven.vercel.app/bh.html` (repo khác), hiện dừng ở 8T/2026. Số 9T–11T/2026, thị phần Q1/2026, vốn NĐ 97 mới có ở `Bao-hiem/cu.html` (local) và cần làm bên repo bank-dashboard.
- **Link preview:** chưa tạo (không push nhánh, không publish).
- **Hàng chờ scheduler:**
  - 15 mục section 2 đã đóng, kèm ghi chú audit.
  - Còn `shipping.wi.fearnleys`: Wi đã gỡ chuỗi, nên mục ghi `--fail` và registry đổi sang `blocked`.
  - `realestate.kcn-broker`: routine cloud đã đóng mục này trước lượt audit.

## 6. Việc cần người dùng/analyst quyết

1. Cách hiển thị định giá v3 trên trang (chuỗi mới, không nối với v2).
2. Chi phí than/kWh ở tab Tổng quan Điện: chuyển sang thông số QĐ 3244 hay giữ.
3. Line 225: chọn gốc kế hoạch đầu tư công 2026. Line 220: kỳ của số thuê bao 5G (28 triệu so với 29,8 triệu).
4. Có publish bản thử này lên `main` không (cần push nhánh, sau đó `prepare_release` đã chạy sẵn).
5. Cấu hình `EARTHDATA_TOKEN` + `netCDF4` cho runner; mở PV GAS, IEA/OPEC bằng trình duyệt có phiên người dùng.


## 7. Quyết định khi đưa lên main (người dùng giao toàn quyền 18/12/2026)

1. **Định giá v3:** chưa đổi trang. Khối `sector_ratio_v3` có sẵn trong `*-wi-data`; trang vẫn hiển thị định giá công khai như trước. Không nối chuỗi v2 với v3.
2. **Chi phí than/kWh (tab Tổng quan Điện):** giữ thông số nhà máy chuẩn QĐ 1692, không đổi số. Nhãn nguồn, chú giải chart và KPI ghi rõ đây là nhóm DNNN 100% vốn, và khung giá chung 2026 là QĐ 3244.
3. **Line 220, 225:** giữ số đang có, ghi chênh lệch; chờ nguồn gốc hoặc analyst quyết.
4. **Lỗi quy trình Wi:** `scripts/wi_delta.py merge` nay nạp lại bản đầy đủ từ `_archive` cho khối không có kết quả mới khi `.inbox` chưa có bản khớp; giữ `captured_at` gốc. Clone mới (CI, worktree) không còn báo nhầm dữ liệu cũ.

## Danh sách dữ liệu còn thiếu (sinh từ ledger)

### Lệch nguồn, cần quyết (2 dòng)

| Line | Ngành/nhóm | Dữ liệu | Hiện có → sau | Lý do | Kiểm lại |
|---|---|---|---|---|---|
| 220 | Hàng không · Viễn thông · Nhựa · Cao su  | Thuê bao 5G 11/2026 | 2026-10 = 28 triệu (họp báo 04/11, "đến nay") → giữ 28; ghi diff | Hai số cùng kỳ ghi khác nhau; cần văn bản/thông cáo gốc của Bộ để chốt kỳ. | 2027-01-08 |
| 225 | Hàng không · Viễn thông · Nhựa · Cao su  | KH đầu tư công 2026 hai gốc (chart Nhựa 3.1) | 03/12/2026 → không đổi | Cần analyst chọn gốc thống nhất. |  |

### Không truy cập được nguồn (23 dòng)

| Line | Ngành/nhóm | Dữ liệu | Hiện có → sau | Lý do | Kiểm lại |
|---|---|---|---|---|---|
| 25 | mục shipping.wi.fearnleys | shipping.wi.fearnleys | 2026-10-23 → 2026-10-23 | Wi đã gỡ chuỗi (404), không phải lỗi quyền. Phần đối chiếu nguồn công khai do agent shipport. |  |
| 44 | kỹ thuật | oil.pvgas-annual (pvgas.com.vn 403) | 2025 thực hiện / 2026 kế hoạch → 2025 thực hiện / 2026 kế hoạch | Báo cáo thường niên GAS cần mở bằng trình duyệt có phiên người dùng; không tìm thấy bản PDF thay thế công khai. | 2026-12-31 |
| 46 | kỹ thuật | Mưa lưu vực hồ thủy điện (IMERG) – cấu hình Earthdata cho runner | daily_last 2026-12-14 → daily_last 2026-12-14 | Chạy scripts/fetch_imerg_daily.py --since 2026-12-14: ModuleNotFoundError netCDF4; script còn cần EARTHDATA_TOKEN. Cấu hình trên máy runner (người dùng tự làm, agent không đọc/tìm khóa): (1) pip install numpy netCDF4 req | 2026-12-21 |
| 58 | Điện | Cục Thống kê: điện sản xuất T11/2026 (tỷ kWh) | WiData 11/2026; NSO chỉ IIP điện +19,8% → không đổi | Lỗi tải ≠ chưa công bố; không thay sản lượng bằng IIP. Chưa có số trang/bảng vì không mở được phụ lục | 2026-12-22 |
| 59 | Điện | Giá mua điện bình quân EVN | T3/2026 (1.907,65 đ/kWh) → T3/2026 | Nguồn gốc số tháng là 'Số liệu công khai minh bạch kinh doanh điện' trên minhbach.moit.gov.vn: chứng chỉ TLS hết hạn (SEC_E_CERT_EXPIRED, WebFetch cũng lỗi). EVN thông cáo điều chỉnh giá bán lẻ 31/10/2026 và báo cáo T10  | 2026-12-28 |
| 65 | Điện | Mưa lưu vực hồ (NASA IMERG) | daily_last 2026-12-14 → daily_last 2026-12-14 | Thiếu netCDF4 và EARTHDATA_TOKEN trên máy chạy. Cấu hình trên máy runner (người dùng tự làm, agent không đọc/tìm khóa): (1) pip install numpy netCDF4 requests (máy hiện thiếu netCDF4: script lỗi ModuleNotFoundError ngay  | 2026-12-21 |
| 101 | Dữ liệu WiData (nhiều ngành) | Chỉ số Fearnleys | 2026-10-23 → 2026-10-23 | Wi gỡ chuỗi. |  |
| 102 | Dữ liệu WiData (nhiều ngành) | Chỉ tiêu cảng 205629 | cũ → cũ | Wi trả 404 (chỉ tiêu bị gỡ). |  |
| 118 | Vận tải biển & Cảng biển | HAH: tiến độ, giá trị, thanh toán 2 tàu 7.100 TEU (C7100-17/18) | newbuild_pipeline cũ → newbuild_pipeline cũ | NQ HĐQT 26/11 và 17/12 là PDF scan, lượt này chưa OCR/đọc tay; tìm web không có tin về NQ 17/12 | 2026-12-22 |
| 144 | Dệt may · Thủy sản · Tôm · Nông nghiệp · | Thị phần Campuchia, Indonesia tại Mỹ 10T/2026; giá trị Mexico, Pakistan | Campuchia 5T/2026; Indonesia 2025 → Campuchia 5T/2026; Indonesia 2025 | otexa.trade.gov không kết nối được (timeout 18/12/2026); bài báo chỉ có 6T/7T và % tăng; Just Style tháng 10 cần trả phí | 2027-01-10 |
| 150 | Dệt may · Thủy sản · Tôm · Nông nghiệp · | Thị phần VN ở EU/Nhật/Hàn; VITAS theo thị trường | 5T/2026; 2025 + mục tiêu 2026 → không đổi | Eurostat/JETRO/KITA không tải trong phiên; VITAS chưa công bố số theo thị trường 2026 | 2027-01-20 |
| 152 | Dệt may · Thủy sản · Tôm · Nông nghiệp · | XK tôm theo thị trường (TQ, Mỹ, EU) cho chMkt2T | 2T/2026 → 2T/2026 | Nguồn trả phí | 2027-01-15 |
| 154 | Dệt may · Thủy sản · Tôm · Nông nghiệp · | Giá NK tôm Mỹ theo nước xuất xứ (NOAA FOSS) | 2026-09 → 2026-09 | FOSS vẫn trả {"msg":"Jetty 01 Dummy Service Active"} 18/12/2026; Census API trả trang Cloudflare "Attention Required" | 2027-01-05 |
| 157 | Dệt may · Thủy sản · Tôm · Nông nghiệp · | MPC trong rổ biên gộp Tôm | không có → không có | File dùng chung data/company-quarterly.js không thuộc quyền sửa của agent; cần điều phối/agent tài chính thêm MPC |  |
| 162 | Dệt may · Thủy sản · Tôm · Nông nghiệp · | Báo cáo KTXH T11 bản đầy đủ (.docx: XK gạo/cà phê theo NSO, chăn nuôi chi tiết) | T11/2026 (HTML tóm tắt) → T11/2026 (HTML tóm tắt) | Lỗi tải, không phải chưa công bố: link đính kèm có trên trang nhưng máy chủ trả 404. | 2026-12-22 |
| 164 | Dệt may · Thủy sản · Tôm · Nông nghiệp · | USDA GAIN Grain and Feed Việt Nam | VM2026-0045 (19/10/2026) → VM2026-0045 (19/10/2026) | Chưa đọc được trang danh mục FAS để xác nhận; không đóng việc. | 2027-01-20 |
| 172 | Dệt may · Thủy sản · Tôm · Nông nghiệp · | Đối chiếu trực tiếp số tổng đàn heo T11/2026 với tệp gốc của NSO | 2026-11 (+5,4%, qua Đại Đoàn Kết) → 2026-11 (+5,4%, qua Đại Đoàn Kết) | Lỗi tải. | 2026-12-22 |
| 173 | Dệt may · Thủy sản · Tôm · Nông nghiệp · | ASF cấp quốc gia (số địa phương còn dịch chưa qua 21 ngày) tháng 11/2026 | 26/10/2026: 26 địa phương → 26/10/2026: 26 địa phương | Lỗi tải. Tìm kiếm 18/12 chỉ ra số từng tỉnh (Đắk Lắk 20 xã chưa qua 21 ngày, Ninh Bình 12 xã…) — không thay số toàn quốc bằng số địa phương; chưa có thông báo tổng hợp Cục Chăn nuôi và Thú y. | 2026-12-22 |
| 190 | Sữa · Bia · Ô tô–xe máy | Kết quả GDT từ trang chính thức | phiên 418 → phiên 418 | Trang GDT 18/12 trả khung HTML 200 nhưng số dựng bằng JS (không có giá trong HTML); /api/event/results 404. Chưa giải được lệch WMP 3.743 vs 3.715. | 2027-01-07 |
| 194 | Sữa · Bia · Ô tô–xe máy | Thị phần hãng/thương hiệu, kênh 2025 | 2024 → 2024 | Euromonitor trả phí; không tìm được nguồn công khai cùng định nghĩa. | 2027-03-01 |
| 229 | Hàng không · Viễn thông · Nhựa · Cao su  | Sản lượng lốp TQ (NBS) T11/2026 | 2026-10 → 2026-10 | Chặn truy cập; không dùng WiData theo yêu cầu. | 2026-12-22 |
| 230 | Hàng không · Viễn thông · Nhựa · Cao su  | NK cao su tự nhiên & tổng hợp TQ (GACC) T11 | 2026-10 → 2026-10 | Chặn truy cập. | 2026-12-22 |
| 231 | Hàng không · Viễn thông · Nhựa · Cao su  | XK lốp TQ (GACC) T11 | 2026-10 → 2026-10 | Chặn truy cập. | 2026-12-22 |

### Một phần (47 dòng)

| Line | Ngành/nhóm | Dữ liệu | Hiện có → sau | Lý do | Kiểm lại |
|---|---|---|---|---|---|
| 17 | mục port.wi.valuation | port.wi.valuation | 2026-10-09 → 2026-12-18 | Trang vẫn gắn sector_id cũ và hiển thị định giá từ rổ công khai VNDirect (sector_valuation_public.py); khối sector_ratio_v3 chưa được trang đọc — cần quyết định giao diện. Không nối chuỗi cũ với v3 (rổ khác, xem _sector_ | 2026-12-19 |
| 18 | mục agri.wi.valuation | agri.wi.valuation | 2026-10-09 → 2026-12-18 | Trang vẫn gắn sector_id cũ và hiển thị định giá từ rổ công khai VNDirect (sector_valuation_public.py); khối sector_ratio_v3 chưa được trang đọc — cần quyết định giao diện. Không nối chuỗi cũ với v3 (rổ khác, xem _sector_ | 2026-12-19 |
| 19 | mục seafood.wi.valuation | seafood.wi.valuation | 2026-10-09 → 2026-12-18 | Trang vẫn gắn sector_id cũ và hiển thị định giá từ rổ công khai VNDirect (sector_valuation_public.py); khối sector_ratio_v3 chưa được trang đọc — cần quyết định giao diện. Không nối chuỗi cũ với v3 (rổ khác, xem _sector_ | 2026-12-19 |
| 20 | mục shipping.wi.valuation | shipping.wi.valuation | 2026-10-09 → 2026-12-18 | Trang vẫn gắn sector_id cũ và hiển thị định giá từ rổ công khai VNDirect (sector_valuation_public.py); khối sector_ratio_v3 chưa được trang đọc — cần quyết định giao diện. Không nối chuỗi cũ với v3 (rổ khác, xem _sector_ | 2026-12-19 |
| 21 | mục construction.wi.valuation | construction.wi.valuation | 2026-10-09 → 2026-12-18 | Trang vẫn gắn sector_id cũ và hiển thị định giá từ rổ công khai VNDirect (sector_valuation_public.py); khối sector_ratio_v3 chưa được trang đọc — cần quyết định giao diện. Không nối chuỗi cũ với v3 (rổ khác, xem _sector_ | 2026-12-19 |
| 22 | mục insurance.wi.valuation | insurance.wi.valuation | 2026-10-09 → 2026-12-18 | Trang vẫn gắn sector_id cũ và hiển thị định giá từ rổ công khai VNDirect (sector_valuation_public.py); khối sector_ratio_v3 chưa được trang đọc — cần quyết định giao diện. Không nối chuỗi cũ với v3 (rổ khác, xem _sector_ | 2026-12-19 |
| 23 | mục retail.wi.valuation | retail.wi.valuation | 2026-10-09 → 2026-12-18 | Trang vẫn gắn sector_id cũ và hiển thị định giá từ rổ công khai VNDirect (sector_valuation_public.py); khối sector_ratio_v3 chưa được trang đọc — cần quyết định giao diện. Không nối chuỗi cũ với v3 (rổ khác, xem _sector_ | 2026-12-19 |
| 24 | mục pharma.wi.valuation | pharma.wi.valuation | 2026-10-09 → 2026-12-18 | Trang vẫn gắn sector_id cũ và hiển thị định giá từ rổ công khai VNDirect (sector_valuation_public.py); khối sector_ratio_v3 chưa được trang đọc — cần quyết định giao diện. Không nối chuỗi cũ với v3 (rổ khác, xem _sector_ | 2026-12-19 |
| 26 | mục realestate.kcn-broker | realestate.kcn-broker | 2024 TT; 2025F–2026F VDSC 01/2026 → SIP 2025 thực tế (ĐHĐCĐ 04/2026) | KBC, LHG, NTC chưa có số cả năm 2025 có nguồn gốc (chỉ có 6T/9T, kế hoạch, MOU); chưa có báo cáo ngành KCN CTCK mới thay khung VDSC (Vietcap 09/11/2026, SSI, SHS chỉ dự phóng 2027). bds-45/46/47 giữ VDSC. | 2027-01-15 |
| 27 | mục beer.hot-news | beer.hot-news · Bia Chủ đề nóng | 2026-11-28 → 2026-12-18 | Đã rà lại sau khi có quota: không thấy thông cáo tăng/giữ giá Tết 2027 của Sabeco/Habeco/Heineken, không có bài Heineken tháng 12 đọc được (laodong trả 177 byte). Lỗi tìm ≠ chưa có tin. | 2027-01-05 |
| 28 | mục fertilizer.hot-news | fertilizer.hot-news (Phân bón · Chủ đề nóng) | tin mới nhất 08/12/2026 → tin mới nhất 15/12/2026 | Kết quả thầu NFL/IPL tháng 12 chưa tìm thấy bài gốc; thuế XK urê 0% vẫn là dự thảo (kiểm 18/12, không có nghị định ban hành). | 2026-12-22 |
| 29 | mục steel.docs.hrc-monitor | steel.docs.hrc-monitor | HPG chào 03/09/2026 (giao 10); Formosa 05/10/2026  → HPG 02/12/2026 (giao 1–2/2027); Formosa 07/12/2026 | Trang SMM dựng bằng JS nên quote kiểm qua WebFetch (quote_verified_in_saved_page=false). Lệch nguồn: Bigmint ghi FHS +10.000 đ/t, bài SMM khác 537–553 USD/t — giữ bảng bậc SMM, ghi note. AD20: không có mốc mới sau QĐ 190 | 2027-01-08 |
| 30 | mục vlxd.policy-tab | vlxd.policy-tab (thuế XK clinker, CBAM, giá điện) | as_of 2026-12-02 → as_of giữ 2026-12-02 (mới kiểm lại 1.1 clinker) | CBAM và các module 2.x/3.x chưa kiểm lại nên không nâng as_of; không mặc định gia hạn thuế 5%. | 2026-12-31 |
| 40 | kỹ thuật | shipping.wi.fearnleys (19 chuỗi Fearnleys Wi bảng 362) | Wi 2026-10-23 → PDF 2026-12-16 (17/19); MR 2026-10-23 | Call Wi giữ trong contract (chỉ thêm ghi chú) vì updates/registry.json item shipping.wi.fearnleys (vùng điều phối) tham chiếu block; đề nghị điều phối chuyển item sang nguồn PDF/public | 2026-12-24 |
| 68 | Điện | Tiến độ Hiệp Phước LNG, LNG Quảng Ninh, Ninh Thuận hạt nhân, gió ngoài khơi, tranh chấp FIT | 10/2026 → 12/2026 (riêng hạt nhân) | Nguồn VCCI dẫn Báo Chính phủ (chưa mở được bản baochinhphu.vn); các mục còn lại chưa có tin mới | 2027-01-10 |
| 77 | Dầu khí | PV GAS khí vào bờ/LNG thực hiện 2026 (dau-khi-16) | 2025 thực hiện, 2026 kế hoạch → 2025 thực hiện, 2026 kế hoạch + ghi chú ước tính c | Chưa có số thực hiện 2026 về khí ẩm vào bờ và LNG nhập khẩu tổng; pvgas.com.vn 403. | 2027-01-15 |
| 78 | Dầu khí | Bảng 5 lớp IEA/OPEC (dau-khi-05) | IEA OMR 7–8/2026, OPEC 8/2026 → IEA OMR 12/2026, OPEC MOMR 12/2026 (nguồn thứ cấp) | iea.org, opec.org, publications.opec.org, momr.opec.org trả 403 (curl và WebFetch); chưa đối chiếu bản gốc; OPEC+ thiếu target và Gulf output mới không có số. | 2027-01-15 |
| 84 | Dầu khí | Số vận hành nhập tay: GAS khí khô/LPG, PLX/PLC cửa hàng, PVD backlog, BSR 11T | trống / BSR 9T → PLX cửa hàng >2.800 (01/2026); còn lại không đổi | Còn thiếu GAS, PLC, PVD backlog, BSR 11T. | 2027-01-10 |
| 85 | Dầu khí | Driver định lượng PVD/PVS/GAS (dayrate, backlog, giá LNG) | định tính → định tính | Không tạo chuỗi từ điểm đơn lẻ. |  |
| 87 | Dầu khí | PVT cước/cơ cấu spot-hợp đồng (dau-khi-35) | không có chuỗi → không có chuỗi | Không có nguồn công khai về cước/cơ cấu spot-hợp đồng PVT; chờ BCTN 2026. | 2027-04-30 |
| 95 | Dữ liệu WiData (nhiều ngành) | P/E, P/B ngành ngân hàng (107) + TTM ngành | 2026-10-08 (định giá); 2026Q2 (TTM) → 2026-12-18 (định giá 616); 2026Q2 (TTM) | TTM ngành (sector_ratio_bank) vẫn file 107 đến 2026Q2; chưa chuyển 616 vì khối quý ghép với file từng ngân hàng 2026Q2. | 2026-12-19 |
| 103 | Dữ liệu WiData (nhiều ngành) | sector_ratio_daily mọi ngành (v3) | ~2026-10-09 → 2026-12-18 | Trang vẫn gắn sector_id cũ và hiển thị định giá từ rổ công khai VNDirect (sector_valuation_public.py); khối sector_ratio_v3 chưa được trang đọc — cần quyết định giao diện. Không nối chuỗi cũ với v3 (rổ khác, xem _sector_ | 2026-12-19 |
| 115 | Vận tải biển & Cảng biển | Giá tàu cũ MR2 10–13 tuổi, Supramax 15 tuổi | 2026-10-06 → 2026-10-06 (13/15 tuổi); Compass 2026-12-14 (5/10  | Khác tuổi nên không thay số 13/15 tuổi | 2026-12-21 |
| 134 | Thép & BĐS/KCN | Vành đai 3 TP.HCM, ĐSTĐC, bảng giá đất 2027 | 31/08/2026 (VĐ3) → bảng giá 2027: 08/12/2026 | VĐ3 và ĐSTĐC chưa đổi bds-48/50; kiểm lại sau 30/12/2026. | 2026-12-31 |
| 143 | Dệt may · Thủy sản · Tôm · Nông nghiệp · | XK dệt may 11T/2026 chính thức theo Hải quan | Theo chuỗi Wi → Sơ bộ T11/2026 (Hải quan) | Bản chính thức T11 hẹn 23/04/2027 (index Hải quan, link chính thức trỏ host nội bộ 10.x). Số báo chí 43,6–45,5 tỷ USD là nhóm rộng (gồm xơ sợi, vải, NPL), không cùng phạm vi dòng "Hàng dệt, may" | 2027-04-23 |
| 148 | Dệt may · Thủy sản · Tôm · Nông nghiệp · | Brazil PSF kết luận cuối; Ấn Độ spandex; Thổ Nhĩ Kỳ DTY | Khởi xướng 3/2024; DGTR 18/3/2026; snippet → Brazil: thuế chính thức 01/09/2025 | Bảng GECEX 778 trên normasbrasil (bản chép, không phải DOU) gộp ô: 297,95 áp cho danh sách VN; chưa mở bản DOU gốc. Ấn Độ: chưa thấy thông báo Bộ Tài chính/CBIC áp thuế sau kết luận DGTR 18/3/2026 (hạn 3 tháng đã qua) —  | 2027-01-15 |
| 151 | Dệt may · Thủy sản · Tôm · Nông nghiệp · | policy.json value_chain số cũ | 2015–2025 → 2015–2025 | Không tìm được nguồn mới mở được cho CMT/FOB, lao động, giá điện, KCN dệt nhuộm, EU DPP trong phiên | 2027-01-31 |
| 153 | Dệt may · Thủy sản · Tôm · Nông nghiệp · | Tổng XK thủy sản 11T theo thị trường: EU, Nhật | chỉ TQ/Mỹ/ASEAN 11T → chỉ TQ/Mỹ/ASEAN 11T | Cần parser 5X theo nước (pdftotext -layout chưa có trên máy) và quy ước cộng EU-27; để điều phối quyết định thêm khóa exp_seafood_* vào fetch_customs.py (script dùng chung) | 2027-01-10 |
| 165 | Dệt may · Thủy sản · Tôm · Nông nghiệp · | FAO Food Price Index & All Rice Price Index | FFPI T10 133,9; FARPI T10 112,3 → FFPI T11 132,0 (+5,4% y/y); FFPI T10 điều chỉnh 13 | fao.org 403. Văn bản thông cáo 04/12 đọc qua bản đăng lại PotatoPro (nguồn FAO) + Reuters (zawya/devdiscourse/bdnews24: "revised 133.7"). FARPI: thông cáo xác nhận +4,8% T11; mức 117,8 theo URL GIEWS trong CSV chưa mở đư | 2027-01-09 |
| 167 | Dệt may · Thủy sản · Tôm · Nông nghiệp · | Đề án 1 triệu ha lúa: quyết định mở rộng ~1,6 triệu ha | đề xuất 10/2026, chưa duyệt → đề xuất (Bộ đã trình TTg; dự kiến xem xét T10/2026 | Chưa tra được Công báo/chinhphu.vn; giữ trạng thái đề xuất, không ghi là quyết định. | 2026-12-31 |
| 168 | Dệt may · Thủy sản · Tôm · Nông nghiệp · | Thuế nhập gạo Philippines quý IV/2026 và kết quả điều tra tự vệ | 15% (EO 62), điều tra 8/2026 → không đổi: chưa thấy kết luận Tariff Commission | Chưa mở được trang tariffcommission.gov.ph/da.gov.ph để xác nhận; không đóng việc. | 2026-12-31 |
| 171 | Dệt may · Thủy sản · Tôm · Nông nghiệp · | Wi định giá phân ngành (agri.wi.valuation) | 2026-10-09 → 2026-12-18 | Trang vẫn gắn sector_id cũ và hiển thị định giá từ rổ công khai VNDirect (sector_valuation_public.py); khối sector_ratio_v3 chưa được trang đọc — cần quyết định giao diện. Không nối chuỗi cũ với v3 (rổ khác, xem _sector_ | 2026-12-19 |
| 179 | Dệt may · Thủy sản · Tôm · Nông nghiệp · | Nhập khẩu HFCS 11 tháng/cả năm 2026 | 2026 (10T)* 205,9 nghìn tấn → không đổi | Cần bảng HS chi tiết Hải quan hoặc VSSA. | 2026-12-31 |
| 182 | Dệt may · Thủy sản · Tôm · Nông nghiệp · | Giá đường bán buôn nội địa tháng 11–12/2026 | T10/2026 → T10/2026 | vssa.org.vn chưa thử lại được; bản tin MOIT 11/12 không có mục đường. | 2026-12-31 |
| 188 | Sữa · Bia · Ô tô–xe máy | Tin ngành bia tháng 12/2026 (giá Tết 2027, bậc thuế 70%, Heineken/Habeco) | 2026-11-25 → 2026-12-01 | Chưa có tin thực chất về giá bia Tết 2027 / phản ứng giá trước 70%; Heineken tháng 12 không tìm được bài đọc được. | 2027-01-05 |
| 189 | Sữa · Bia · Ô tô–xe máy | VinFast giao xe tại VN T11/2026 (19.435 xe; lũy kế 220.028) | 2026-11 → 2026-11 | vingroup.net trả Cloudflare 403 cho máy (curl/WebFetch) nên chưa đọc trực tiếp thông cáo gốc; số được xác nhận qua VnReview 11/12 (đã đọc, có 19.435 và 220.028). | 2027-01-12 |
| 197 | Sữa · Bia · Ô tô–xe máy | Nhập khẩu sữa T11/2026 (tổng + 10 thị trường) và sản xuất sữa | 2026-10 → 2026-11 (tổng); 2026-10 (10 nước) | 10 thị trường T11 chưa có nguồn công khai (biểu Hải quan không chia nước theo mặt hàng; WiData bảng 64 cấm lượt này). Sản xuất sữa: chuỗi NSO riêng milk_output/milkpowder_output đã có đến T11 (retail-public-data, không t | 2026-12-28 |
| 201 | Sữa · Bia · Ô tô–xe máy | Nhập khẩu ô tô nguyên chiếc theo nước T11/2026 | 2026-10 → 2026-11 (tổng) | Chưa có số theo nước T11 (Indonesia/Thái Lan/Trung Quốc) từ Hải quan/NSO công khai; USD theo nước và USD tổng tháng đọc từ WiData (cấm lượt này) nên imports.usd vẫn đến 2026-10. | 2026-12-28 |
| 204 | Sữa · Bia · Ô tô–xe máy | Hiệu lực giảm 2% VAT sau 31/12/2026 | NQ 204/2025 đến 31/12/2026 → không đổi | Tìm 18/12 không thấy văn bản gia hạn; bài 04/12 xếp NQ 204 vào nhóm hết hiệu lực 01/01/2027 (nguồn thứ cấp, chưa kiểm cổng Quốc hội). | 2027-01-02 |
| 216 | Hàng không · Viễn thông · Nhựa · Cao su  | Tiến độ DATP3 Long Thành, ACV/SCSC sản lượng, hkOps | 25/11/2026; 9T/2026; Q3/2026 → không đổi | Chưa kiểm hết nguồn ACV/SCSC trong phiên. | 2026-12-28 |
| 228 | Hàng không · Viễn thông · Nhựa · Cao su  | Cơ cấu XK sản phẩm nhựa, túi nhựa | 2024 → 2024 | Chưa kiểm lại MOIT/ITC Trade Map 2025 trong phiên. | 2027-01-15 |
| 238 | Hàng không · Viễn thông · Nhựa · Cao su  | Tin phân bón sau 08/12/2026 | 08/12/2026 → 15/12/2026 | Thiếu kết quả thầu urê Ấn Độ và số Hải quan 11T chính xác (chỉ có số tròn trên báo). | 2026-12-22 |
| 247 | Xây dựng · Bảo hiểm · Bán lẻ · Dược | Module chính sách 1.1 câu chữ còn ghi kế hoạch TTg giao 1.022,6 nghìn tỷ (tăng 12,9%) | BC 9T → BC 9T | Báo cáo 11T dùng mẫu số 968.789,4 tỷ (QH 1.105.017,4 tỷ) khác kế hoạch TTg giao; chưa có văn bản giải thích đổi mẫu số nên không thay (không tự suy). Cần analyst/văn bản Bộ Tài chính. | 2027-01-10 |
| 253 | Xây dựng · Bảo hiểm · Bán lẻ · Dược | Khai thác mới nhân thọ (phí, hợp đồng) | 9T/2026 → 9T/2026 | Kỳ vẫn 9T; IAV/Bộ Tài chính chưa công bố khai thác mới 10T/11T (bài 11T Bộ Tài chính không nêu). | 2027-01-15 |
| 254 | Xây dựng · Bảo hiểm · Bán lẻ · Dược | Trang Bao-hiem/index.html là iframe bank-dashboard (repo ngoài) | — → 18/12/2026 | Không sửa được repo bank-dashboard. Việc bên bank-dashboard: nạp 9T/10T/11T/2026 (Bộ Tài chính 03/12/2026) vào fin-data ser TOTAL/PREM, LIFE/PREM, NONLIFE/PREM, TOTAL/CLAIMS, TOTAL/ASSETS/INVEST; NB_PREM 9T 15.894 (−10,6 | 2027-01-10 |
| 258 | Xây dựng · Bảo hiểm · Bán lẻ · Dược | Doanh thu/cửa hàng (chStoreRev) và SSSG | 9T/2026 → 9T/2026 (WCM: Q3) | Giữ cùng kỳ; MWG 11T không đưa vì các chuỗi khác chỉ có 9T. Cập nhật khi có cả năm 2026. | 2027-02-15 |
| 265 | Xây dựng · Bảo hiểm · Bán lẻ · Dược | Nhập khẩu dược phẩm, nguyên phụ liệu dược 11T/2026 | 10T/2026 (theo audit) → T11/2026 (dữ liệu nhóm A đã có) | Chưa tự đọc bảng Hải quan T11 (bài thuehaiquan 09/12/2026 chỉ có ảnh); không xác nhận verified_same. | 2027-01-10 |

### Chờ nguồn công bố (62 dòng)

| Line | Ngành/nhóm | Dữ liệu | Hiện có → sau | Lý do | Kiểm lại |
|---|---|---|---|---|---|
| 57 | Điện | Sản lượng 11T/2026 theo nguồn (EVN) | 10T/2026 → 10T/2026 | EVN chưa đăng; không thay bằng IIP. Số cả năm 2026 dự kiến trong báo cáo đầu 01/2027; ước cả năm 356,2 tỷ kWh (MOIT 07/11) là dự báo, tách khỏi thực tế | 2027-01-08 |
| 60 | Điện | LNST EVN 9T/2026 hoặc cả năm 2026 | 6T/2026: 8.631 tỷ đồng → 6T/2026 | Chưa công bố; BCTC năm 2026 thường quý II/2027 | 2027-04-30 |
| 61 | Điện | Công suất đặt 2026 theo nguồn | cuối 2025 (87.600 MW) → cuối 2025 | Chưa có cơ cấu công suất đặt 2026; chờ báo cáo EVN/NSMO cả năm | 2027-01-15 |
| 62 | Điện | Kế hoạch vận hành thị trường điện 2027, CAN 2027, giá trần thị trường 2027 | CAN 2026 = 129 đ/kWh → CAN 2026 | Chưa ban hành (2026 ban hành cuối 12/2025). Ghi chú: TT 29/2026/TT-BCT vận hành thị trường bán buôn hiệu lực 01/01/2027; các dự báo FMP/CGM 2027 của CTCK là dự báo, không nạp | 2026-12-31 |
| 63 | Điện | FMP tháng 12/2026 | T11/2026 → T11/2026 | Tháng 12 chưa kết thúc (18/12); không nạp số dở dang hay dự báo vào chuỗi thực tế | 2027-01-05 |
| 67 | Điện | Khung giá 2026 cho sinh khối, điện rác, thủy điện tích năng | chưa có quyết định → chưa có quyết định | Chưa ban hành. Phát hiện ngoài dòng: QĐ 2887/QĐ-BCT 30/10/2026 khung giá nhiệt điện than <200 MW năm 2026 (0–2.230,51 đ/kWh, Vietnamplus 03/11/2026) chưa có trong data/power-policy.json | 2026-12-31 |
| 76 | Dầu khí | JODI xuất khẩu dầu thô Saudi/Kuwait kỳ 10/2026 (dau-khi-40) | 2026-09 → 2026-09 | JODI chưa phát hành kỳ 10/2026; CI build_oil_jodi sẽ lấy khi có. | 2026-12-21 |
| 80 | Dầu khí | Thuế BVMT/GTGT/NK xăng dầu từ 01/01/2027; NĐ kinh doanh xăng dầu thay NĐ 83 | ưu đãi hết 31/12/2026; NĐ dự thảo → ưu đãi hết 31/12/2026, chưa gia hạn; NĐ dự thảo (h | Chờ ban hành; kiểm lại trước 31/12. | 2026-12-24 |
| 81 | Dầu khí | NĐ hướng dẫn Luật Dầu khí 10/2026/QH16 (thay NĐ 45/2023) | 'Còn chờ', không có tình trạng → Dự thảo (đã hết hạn góp ý), chưa ban hành tới 16/1 | Hạn trình Chính phủ tháng 12/2026 (QĐ 1852/QĐ-TTg theo báo chí). | 2026-12-31 |
| 86 | Dầu khí | BSR biên gộp 2026 (dau-khi-30) | 2025 → 2025 | BCTC kiểm toán 2026 công bố trước 31/03/2027. | 2027-03-31 |
| 96 | Dữ liệu WiData (nhiều ngành) | Tổng tín dụng/huy động toàn nền kinh tế | 2026-09 → 2026-09 | Kiểm 18/12: Wi vẫn chỉ đến 2026-09 (ingest macro_funding_credit_monthly thêm 0 dòng). | 2027-01-10 |
| 97 | Dữ liệu WiData (nhiều ngành) | Tiền gửi dân cư / TCKT | 2026-08 → 2026-08 | Kiểm 18/12: Wi vẫn đến 2026-08. | 2027-01-10 |
| 98 | Dữ liệu WiData (nhiều ngành) | Giá xi măng (80961) | 2026-10 → 2026-10 | Kiểm 18/12: Wi vẫn đến 2026-10 (1,71759). | 2027-01-10 |
| 99 | Dữ liệu WiData (nhiều ngành) | GDP danh nghĩa BĐS/Xây dựng | 2026-Q3 → 2026-Q3 | Kiểm 18/12: kỳ mới nhất Q3/2026; Q4 chưa công bố. | 2027-01-10 |
| 100 | Dữ liệu WiData (nhiều ngành) | CPI vận tải đường thủy (75662/75661/75665/75667) | 2026-09 → 2026-09 | Kiểm 18/12: Wi chưa có kỳ mới (mới nhất Q3/2026). | 2027-01-10 |
| 105 | Dữ liệu WiData (nhiều ngành) | XK dệt may theo thị trường (năm) | 2025 → 2025 | Kỳ 2026 chỉ có sau khi chốt năm. | 2027-02-15 |
| 114 | Vận tải biển & Cảng biển | Affinity Tanker Weekly 18/12/2026 | 2026-12-11 → 2026-12-11 | URL PDF 18/12 trả 404 lúc 13:50 ngày 18/12 (HSN thường đăng chiều/tối thứ Sáu); fetch_shipping_daily.py tự lấy khi có | 2026-12-19 |
| 116 | Vận tải biển & Cảng biển | Hàng qua cảng T11 chính thức (toàn quốc, Hải Phòng, Cái Mép) | 11T/2026 ước (27/11) → 11T/2026 ước (27/11) | Đọc được trang thống kê vimawa 18/12: mục mới nhất "Tháng 9 2026"; URL T10, T11 (3 mẫu slug) 404. Tìm web không thấy số 11T chính thức Cục/VPA | 2026-12-25 |
| 117 | Vận tải biển & Cảng biển | Sản lượng Cái Mép – Thị Vải theo bến | Q1/2026 → Q1/2026 | Chỉ có mốc rời (TCTT đạt 1 triệu TEU 2026, tin 31/10; TCIT kỷ lục T7 qua LinkedIn — không chính thức); chưa có bảng theo bến cùng kỳ | 2027-01-10 |
| 120 | Vận tải biển & Cảng biển | Phí bảo hiểm chiến tranh Hormuz tháng 12 | 7,5–12,5% (Breakwave, 10/2026) → 7,5–12,5% (Breakwave, 10/2026) | Tìm web: số mới nhất có ngày là 7/2026 (Marsh 7,5–10%); không có số tháng 12 có ngày rõ. Không tìm ra ≠ chưa công bố | 2026-12-28 |
| 129 | Thép & BĐS/KCN | CISA 10 ngày đầu tháng 12 | 2026-11-30 → 2026-11-30 | MacroDataHub chưa có kỳ 10/12 (trang đọc được). Chưa kiểm trực tiếp chinaisa.org.cn. | 2026-12-22 |
| 130 | Thép & BĐS/KCN | HPG sản lượng Q4, VSA HRC 11T | Q3/2026; 9T → Q3/2026; 9T | Q4 HPG công bố ~8–12/01/2027; không tìm được số VSA 11T HRC trong lượt rà này (chưa kiểm vsa.com.vn trực tiếp). | 2027-01-12 |
| 132 | Thép & BĐS/KCN | FDI theo ngành Cục ĐTNN (fia-fdi.json) | 8T/2026 → 8T/2026 | Cục ĐTNN chưa đăng 9–11T (đọc trang 18/12/2026). | 2026-12-28 |
| 133 | Thép & BĐS/KCN | KCN Q4/2026 (C&W, JLL, CBRE) và báo cáo ngành KCN CTCK | Q3/2026 → Q3/2026 | Báo cáo Q4 của môi giới ra 01/2027; báo cáo CTCK mới (Vietcap 09/11/2026) chỉ có dự phóng 2027, xem line 26. | 2027-01-15 |
| 140 | Dệt may · Thủy sản · Tôm · Nông nghiệp · | H&M tồn kho/doanh thu | Q3 FY2026 (Jun–Aug 2026) → Q3 FY2026 (Jun–Aug 2026) | Lịch IR H&M: báo cáo cả năm FY2026 (1/12/2025–30/11/2026) công bố 28/01/2027 | 2027-01-28 |
| 145 | Dệt may · Thủy sản · Tôm · Nông nghiệp · | Mức thuế Mỹ cuối cùng với dệt may VN (ART / Mục 301) | 12,5% Mục 301 đang áp; đề xuất tối đa 35% → không đổi | Đề xuất, chưa áp; tuyên bố chung ART 14/12/2026 không nêu mức thuế | 2027-01-26 |
| 155 | Dệt may · Thủy sản · Tôm · Nông nghiệp · | XK tôm Ecuador (CNA) | 2026-05 → 2026-05 | WP media API CNA: file thống kê mới nhất vẫn 05-Estadisticas-CNA-de-MAYO-2026 (01/07/2026); media mới hơn (đến 09/12/2026) là bản tin kỹ thuật, không phải thống kê XK | 2027-01-15 |
| 158 | Dệt may · Thủy sản · Tôm · Nông nghiệp · | BCTC Q4/2026 nhóm thủy sản | Q3/2026 → Q3/2026 | Q4/2026 kết thúc 31/12/2026; hạn nộp BCTC quý 30/01/2027 | 2027-01-31 |
| 160 | Dệt may · Thủy sản · Tôm · Nông nghiệp · | Thẻ vàng IUU / MMPA | QĐ 1516 (10/08/2026); MMPA 01/01/2026 → không đổi | Tìm kiếm 18/12/2026 không có công bố về đợt thanh tra EC lần 6 hay quyết định mới của NOAA; không chứng minh là chưa có — kiểm lại trang Bộ NN&MT/Cục Thủy sản | 2027-01-15 |
| 166 | Dệt may · Thủy sản · Tôm · Nông nghiệp · | Thông cáo giá NNVL sản phẩm NLTS (NSO_PRICE) | 9T/2026 → 9T/2026 | Lịch công bố quý. | 2027-01-06 |
| 174 | Dệt may · Thủy sản · Tôm · Nông nghiệp · | Sản lượng heo và gia cầm xuất chuồng quý IV/cả năm 2026 | 9T/2026 (03/10/2026) → 9T/2026 | Lịch công bố. | 2027-01-06 |
| 175 | Dệt may · Thủy sản · Tôm · Nông nghiệp · | Nhập khẩu HS 0203 lũy kế 11T/2026 | 10T/2026 (bản tin 30/11/2026) → 10T/2026 | Chờ bản tin MOIT cuối tháng 12 có mục thịt; HS 0203 cần số Hải quan chi tiết. | 2026-12-31 |
| 180 | Dệt may · Thủy sản · Tôm · Nông nghiệp · | Mía ép, diện tích, giá mía niên vụ 2026/27 | 25/26 → 25/26 | VSSA thường tổng kết sau vụ. | 2027-01-31 |
| 181 | Dệt may · Thủy sản · Tôm · Nông nghiệp · | Kết quả phiên đấu giá hạn ngạch bổ sung 64.000 tấn | thông báo 10/12/2026 → phiên đấu giá 31/12/2026 chưa diễn ra | Kết quả sau 31/12. | 2027-01-02 |
| 192 | Sữa · Bia · Ô tô–xe máy | Kirin tiêu thụ bia 2025 | 2024 → 2024 | Dò newsroom Kirin 2026/1210–1218: chỉ có bài khác (1216_02); bản 2025 chưa đăng (năm trước đăng 22/12). | 2026-12-28 |
| 193 | Sữa · Bia · Ô tô–xe máy | XNK bia HS2203, malt HS1107 2024–2025 | 2023 → 2023 | UN Comtrade API 18/12: reporter 704 kỳ 2024 và 2025 count=0 (getDA cũng 0). | 2027-02-01 |
| 195 | Sữa · Bia · Ô tô–xe máy | Sản xuất bia theo chủng loại sau 6T/2026 | 6T/2026 → 6T/2026 | Tìm 18/12 không thấy VBA/Đồ uống VN công bố số 9T/11T theo lon/chai/hơi; chỉ có số DN. Lỗi tìm ≠ chưa công bố. | 2027-01-15 |
| 196 | Sữa · Bia · Ô tô–xe máy | Tỷ giá trung tâm USD/VND T12/2026 | 11/2026 → 11/2026 | Tháng 12 chưa kết thúc; không dùng WiData lượt này. | 2027-01-02 |
| 198 | Sữa · Bia · Ô tô–xe máy | Đàn bò sữa, sữa tươi 2025 | 2024 → 2024 | FAOSTAT QCL chưa có 2025; chưa rà được số NSO 2025 năm (chưa tìm lại trong phiên này). | 2027-01-10 |
| 203 | Sữa · Bia · Ô tô–xe máy | VAMM Q4/2026 | 2026-Q3 → 2026-Q3 | Kỳ quý IV kết thúc 31/12/2026; VAMM thường công bố giữa T1. | 2027-01-20 |
| 211 | Hàng không · Viễn thông · Nhựa · Cao su  | Bài 11T/2026 Cục HK (khách qua cảng, hãng Việt, hàng hóa) | 10T/2026 (27/10/2026) → 10T/2026 | Nguồn gốc chưa đăng. | 2026-12-28 |
| 212 | Hàng không · Viễn thông · Nhựa · Cao su  | Tỷ lệ đúng giờ/chậm/hủy theo hãng | T9/2026 → T9/2026 | Nguồn chưa đăng. | 2026-12-28 |
| 213 | Hàng không · Viễn thông · Nhựa · Cao su  | Đội tàu đăng ký theo hãng | 15/10/2026 → 15/10/2026 | Chưa có công bố mới. | 2027-01-15 |
| 214 | Hàng không · Viễn thông · Nhựa · Cao su  | Thị phần nội địa theo hãng 2026 | 2025 → 2025 | Cần BCTN 2026/tổng kết năm của Cục HK (thường cuối 12–đầu 1); số hội nghị 04/12 không rõ kỳ/mẫu số nên không dùng. | 2027-01-10 |
| 217 | Hàng không · Viễn thông · Nhựa · Cao su  | Thẻ hk-t2 dòng 10T khách quốc tế hãng Việt | 10T/2026 → 10T/2026 | Chưa có số 11T của Cục HK. | 2026-12-28 |
| 218 | Hàng không · Viễn thông · Nhựa · Cao su  | Thuê bao BRDĐ/BRCĐ tháng 8–11/2026 | 7/2026 → 7/2026 | Bộ chưa đăng số tháng 8–11. | 2027-01-10 |
| 219 | Hàng không · Viễn thông · Nhựa · Cao su  | Doanh thu viễn thông Q4 và năm 2026 | Q3/2026 → Q3/2026 | Cục Thống kê công bố quý; Q4/2026 ra đầu 01/2027 (không kiểm lại). | 2027-01-06 |
| 221 | Hàng không · Viễn thông · Nhựa · Cao su  | Số trạm 5G, tỷ lệ phủ sau Q3/2026 | 3/2026 (40.000); 60.034 Q3 → không đổi | Chưa có công bố mới. | 2027-01-08 |
| 227 | Hàng không · Viễn thông · Nhựa · Cao su  | Hải quan chính thức T10 và sơ bộ T12/2026 (nhựa) | 11T/2026 sơ bộ → 11T/2026 sơ bộ | T12 ra đầu 01/2027; bản chính thức T10 chưa thấy trong bot (chưa tự kiểm trang Hải quan). | 2027-01-06 |
| 232 | Hàng không · Viễn thông · Nhựa · Cao su  | Tồn kho SHFE/INE tuần 18/12 | 2026-12-11 → 2026-12-11 | Chưa đến giờ công bố. | 2026-12-21 |
| 233 | Hàng không · Viễn thông · Nhựa · Cao su  | ANRPC báo cáo tháng 11/2026 | vintage 2026-10 → vintage 2026-10 | Chưa phát hành. | 2026-12-31 |
| 235 | Hàng không · Viễn thông · Nhựa · Cao su  | Số vận hành năm GVR/PHR/TRC/DRI | năm 2025 → năm 2025 | BCTN 2026 phát hành từ Q2/2027. | 2027-04-15 |
| 245 | Xây dựng · Bảo hiểm · Bán lẻ · Dược | Chỉ số giá xây dựng Bắc Ninh Q4/2026 | Q3/2026 → Q3/2026 | Quý IV/2026 chưa kết thúc; chỉ số quý IV thường công bố tháng 1/2027. Có chỉ số tháng (QĐ 884/QĐ-SXD 22/10/2026 cho T9) nhưng chart theo quý, không trộn tháng vào chuỗi quý. | 2027-01-31 |
| 246 | Xây dựng · Bảo hiểm · Bán lẻ · Dược | Doanh thu thu phí BOT HHV Q4/2026 | Q3/2026 → Q3/2026 | Q4/2026 chưa kết thúc; bản tin NĐT/BCTC Q4 HHV dự kiến cuối 1/2027. | 2027-01-30 |
| 248 | Xây dựng · Bảo hiểm · Bán lẻ · Dược | GTTT ngành xây dựng trong đoạn xd-02 vẫn là 9T (+12,22%) | 9T/2026 → 9T/2026 | NSO công bố GDP quý IV/cả năm 2026 đầu tháng 1/2027; không dùng ước 11T thay số GTTT. | 2027-01-06 |
| 251 | Xây dựng · Bảo hiểm · Bán lẻ · Dược | Phi nhân thọ theo nghiệp vụ (sức khỏe, tài sản, xe), tỷ lệ bồi thường gốc | 9T/2026 (IAV) → 9T/2026 (IAV) | Tìm 18/12: chỉ có tổng 10T (195.764 tỷ) và 11T Bộ Tài chính; chưa thấy IAV 10T/11T theo nghiệp vụ. Chưa đọc được trang IAV trực tiếp. | 2027-01-15 |
| 256 | Xây dựng · Bảo hiểm · Bán lẻ · Dược | Long Châu, FPT Shop số cửa hàng/doanh thu | Q3/2026 → Q3/2026 | FRT không công bố số tháng; KQKD Q4/2026 dự kiến cuối 1/2027. | 2027-01-31 |
| 257 | Xây dựng · Bảo hiểm · Bán lẻ · Dược | PNJ số cửa hàng | Q3/2026 (424) → Q3/2026 (424) | Chưa có số Q4/T11. Lưu ý cho analyst: evidence ghi 424 cửa hàng thương hiệu PNJ cuối T8 (tổng 432 điểm) và TTTC-TT ghi "còn 424 cửa hàng" cuối Q3 "giảm 30 so quý trước" — hai phạm vi có thể lệch; một kết quả tìm kiếm nêu | 2027-01-31 |
| 261 | Xây dựng · Bảo hiểm · Bán lẻ · Dược | Chuỗi ICT 2026 | 2025 → 2025 | Số năm 2026 công bố sau khi kết thúc năm (Q1/2027). | 2027-03-31 |
| 263 | Xây dựng · Bảo hiểm · Bán lẻ · Dược | Kết quả lựa chọn nhà thầu thầu thuốc tập trung quốc gia 2026–2028 (4 gói ~7.105 tỷ) | Mời thầu T10/2026; kết quả dự kiến T12/2026 → như cũ | Tìm 18/12 (Báo Đấu thầu, tìm kiếm chung): chưa thấy quyết định phê duyệt kết quả ĐTTT.0x.2026.1. Chưa mở được trang Trung tâm MSTT thuốc quốc gia/muasamcong trực tiếp — không kết luận chưa công bố tuyệt đối. | 2026-12-31 |
| 266 | Xây dựng · Bảo hiểm · Bán lẻ · Dược | Chi KCB BHYT số chính thức BHXH 11T (đề nghị thanh toán) và tỷ lệ dùng dự toán | 11T ≈166.814 tỷ (Bộ Tài chính) → như cũ | BHXH VN chưa có bài riêng 11T (đề nghị thanh toán, tỷ lệ dùng dự toán toàn quốc); chỉ thấy số địa phương (Đà Nẵng 99,56%) — không thay toàn quốc bằng địa phương. | 2027-01-15 |
| 267 | Xây dựng · Bảo hiểm · Bán lẻ · Dược | TNH, DBD (đánh giá EU-GMP nhà máy ung thư trước 31/12/2026) | Q3/2026 → Q3/2026 | Chưa có tin DBD hoàn tất đánh giá EU-GMP (hạn 31/12/2026); BCTC Q4 từ 20/01/2027. Không có tin mới TNH. | 2027-01-20 |

