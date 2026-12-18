# Báo cáo dữ liệu chưa cập nhật — Dashboard ngành FinSuccess

*Ngày rà soát: 18/12/2026 · Nhánh `data-update-1218` (từ `origin/main` a77321787) · 9 agent chạy song song theo nhóm ngành.*

## 1. Tóm tắt

- **Trước lượt này:** hàng chờ có 140 mục cần Claude (B Wi 21 · C/D 119), mục cũ nhất chờ 50 ngày; thêm các chuỗi cũ ngoài hàng chờ ở Điện, Dầu khí.
- **Đã xử lý 158 mục:** 99 cập nhật số mới · 48 đã kiểm, nguồn chưa có kỳ mới · 11 lỗi.
- **Hàng chờ còn lại: 17 mục** (mục 2) và **172 điểm dữ liệu cũ/thiếu** mà agent phát hiện nhưng chưa cập nhật được (mục 4).
- Nguồn công khai tự động (nhóm A, `data/update-status.json`): 34/34 nguồn OK, không lỗi. Chuỗi còn trễ: JODI (T9/2026, chờ JODI phát hành T10), ONI (SON 2026 là kỳ NOAA mới nhất).
- Hai việc kỹ thuật cần sửa code (không phải chờ nguồn): 8 mục định giá Wi hỏng do WiData đổi cây ngành v3; Fearnleys bị Wi gỡ. Chi tiết mục 3.

## 2. Hàng chờ còn lại sau lượt cập nhật

| Mục | Nhóm | Nội dung | Trang | Lý do còn chờ |
|---|---|---|---|---|
| `port.wi.valuation` | B | Wi: định giá phân ngành (P/E, P/B, vốn hóa) theo phiên | Cang-bien/index.html | Lỗi: Wi đã chuyển cây ngành sang v3: sector_id trong contract (cũ) trả rỗng/không hợp lệ cho sector_ratio_daily/sector_fs; cần map lại sector_id v3 trong contract + build script (ngoài phạm vi agent). Kho định giá cũ giữ nguyên. |
| `agri.wi.valuation` | B | Wi: định giá phân ngành (P/E, P/B, vốn hóa) theo phiên | Nong-nghiep/index.html | Lỗi: Wi đã chuyển cây ngành sang v3: sector_id trong contract (cũ) trả rỗng/không hợp lệ cho sector_ratio_daily/sector_fs; cần map lại sector_id v3 trong contract + build script (ngoài phạm vi agent). Kho định giá cũ giữ nguyên. (Riêng macro_agri tới 2026-11, giá n |
| `seafood.wi.valuation` | B | Wi: định giá phân ngành (P/E, P/B, vốn hóa) theo phiên | Ca-tra/index.html, Tom/index.html | Lỗi: Wi đã chuyển cây ngành sang v3: sector_id trong contract (cũ) trả rỗng/không hợp lệ cho sector_ratio_daily/sector_fs; cần map lại sector_id v3 trong contract + build script (ngoài phạm vi agent). Kho định giá cũ giữ nguyên. |
| `shipping.wi.valuation` | B | Wi: định giá phân ngành vận tải đường thủy, cảng (P/E, P/B, vốn hóa) theo phiên | Van-tai-bien/index.html | Lỗi: Wi đã chuyển cây ngành sang v3: sector_id trong contract (cũ) trả rỗng/không hợp lệ cho sector_ratio_daily/sector_fs; cần map lại sector_id v3 trong contract + build script (ngoài phạm vi agent). Kho định giá cũ giữ nguyên. |
| `construction.wi.valuation` | B | Wi: định giá phân ngành thép, xi măng, đá, xây dựng (P/E, P/B, vốn hóa) theo phiên | Xay-dung/index.html | Lỗi: Wi đã chuyển cây ngành sang v3: sector_id trong contract (cũ) trả rỗng/không hợp lệ cho sector_ratio_daily/sector_fs; cần map lại sector_id v3 trong contract + build script (ngoài phạm vi agent). Kho định giá cũ giữ nguyên. (macro 17 sửa + commodity đã merge/b |
| `insurance.wi.valuation` | B | Wi: định giá phân ngành bảo hiểm (P/E, P/B, vốn hóa) theo phiên | Bao-hiem/index.html | Lỗi: Wi đã chuyển cây ngành sang v3: sector_id trong contract (cũ) trả rỗng/không hợp lệ cho sector_ratio_daily/sector_fs; cần map lại sector_id v3 trong contract + build script (ngoài phạm vi agent). Kho định giá cũ giữ nguyên. |
| `retail.wi.valuation` | B | Wi: định giá phân ngành bán lẻ, phân phối, xe, sữa, bia theo phiên | Ban-le/index.html | Lỗi: Wi đã chuyển cây ngành sang v3: sector_id trong contract (cũ) trả rỗng/không hợp lệ cho sector_ratio_daily/sector_fs; cần map lại sector_id v3 trong contract + build script (ngoài phạm vi agent). Kho định giá cũ giữ nguyên. (macro bán lẻ T11 718.011 tỷ, SJC 13 |
| `pharma.wi.valuation` | B | Wi: P/E, P/B ngành dược theo phiên | Duoc/index.html | Lỗi: Wi đã chuyển cây ngành sang v3: sector_id trong contract (cũ) trả rỗng/không hợp lệ cho sector_ratio_daily/sector_fs; cần map lại sector_id v3 trong contract + build script (ngoài phạm vi agent). Kho định giá cũ giữ nguyên. |
| `shipping.wi.fearnleys` | B | Wi: Fearnleys TC 1 năm, giá tàu cũ/đóng mới, VLCC MEG | Van-tai-bien/index.html | Lỗi: 19 id Fearnleys đều 404, list_indicators 404, wi_data_search không còn chuỗi Fearnleys → Wi đã gỡ. Dữ liệu dừng 2026-10-23. |
| `realestate.kcn-broker` | C | Chỉ số KCN theo báo cáo ngành CTCK: ký mới, giá thuê, đất cao su chuyển KCN, FDI theo quốc gia | Bat-dong-san-KCN/index.html | Chưa rà hết: hết hạn mức WebSearch của phiên — cần chạy lại |
| `beer.hot-news` | C | Bia · Chủ đề nóng: luồng tin bài gốc → sự kiện → chủ đề (bố cục Điện, §42) | Bia/index.html | Chưa rà hết: hết hạn mức WebSearch của phiên — cần chạy lại |
| `fertilizer.hot-news` | C | Phân bón · Chủ đề nóng: luồng tin bài gốc → sự kiện → chủ đề (bố cục Điện, §42) | Phan-bon/index.html | Chưa rà hết: hết hạn mức WebSearch của phiên — cần chạy lại |
| `steel.docs.hrc-monitor` | C | HRC Market Monitor: giá chào HPG/Formosa, HRC nhập khẩu CFR, bán HRC Hòa Phát, mốc AD20, nhập khẩu t | Thep/index.html | Chưa rà hết: hết hạn mức WebSearch của phiên — cần chạy lại |
| `vlxd.policy-tab` | C | Vật liệu xây dựng › Chính sách: thuế xuất khẩu clinker (NĐ 108/2025), CBAM với xi măng, giá điện 01/ | Vat-lieu-xay-dung/index.html | Chưa rà hết: hết hạn mức WebSearch của phiên — cần chạy lại |
| `chloralkali.policy` | C | Chính sách Xút – Clo: giá điện sản xuất (QĐ 2892/QĐ-BCT), hạn ngạch muối, DGC quặng apatit, thuế xuấ | Xut-clo/index.html | Chưa rà hết: hết hạn mức WebSearch của phiên — cần chạy lại |
| `realestate.policy` | C | Luật Đất đai, Nhà ở, KD BĐS, bảng giá đất, tín dụng BĐS, thuế BĐS | Bat-dong-san/index.html · Bat-dong-san-KCN/index.html (bds-42) | Chưa rà hết: hết hạn mức WebSearch của phiên — cần chạy lại |
| `steel.wi.china` | C | Thép Trung Quốc: số NBS, hải quan, worldsteel, BĐS, Việt Nam nhập từ TQ (WiData, tháng) | Thep/index.html | Lỗi: Cần Wi (không dùng WiData theo phân công). Đã bổ sung tạm tháng 11/2026 từ nguồn gốc NBS qua public-supplement (xem steel.public.china); chuỗi Wi còn đến 2026-10, lần chạy Wi sau sẽ thay số. |

## 3. Mục lỗi và vấn đề kỹ thuật cần xử lý

| Mục | Vấn đề | Việc cần làm |
|---|---|---|
| `*.wi.valuation` (port, agri, seafood, shipping, construction, insurance, retail, pharma) + định giá ngân hàng (sector 107, dừng 08/10/2026) | WiData đổi sang cây ngành v3, `sector_id` cũ trong contract trả rỗng | Map lại sector_id v3 trong `data/*-wi-contract.json` và `build_*_wi.py`, rồi chạy lại nhóm B |
| `shipping.wi.fearnleys` | Wi gỡ chuỗi Fearnleys (404); bản Wi dừng 23/10/2026. Bản công khai (`shipping-public-data`) vẫn có tới 16/12 | Bỏ chuỗi Wi khỏi contract hoặc chuyển hẳn sang nguồn công khai |
| Bank: đấu thầu TPCP sơ cấp (21/10), dự báo lãi suất/tín dụng (22/10) | Wi có số mới nhưng `wi_ingest.py` từ chối vì thiếu cột | Sửa schema trong `wi_ingest.py`/`bank-wi-contract.json` |
| `port.freight` — Drewry WCI Rotterdam, Genoa | Parser `fetch_drewry_wci.py` bỏ sót 2 tuyến; lượt này vá tay file raw (17/12) | Sửa parser, nếu không CI 07:30/15:30 có thể ghi đè bản vá |
| `realestate.fdi-projects`, `fetch_fia.py` | Chạy trên Windows: pdftotext cần `-enc UTF-8`, ép UTF-8 thì parse sai; Cục ĐTNN mới đăng tới 8T/2026 | Để runner Mac/CI chạy; kiểm parser khi Cục ĐTNN đăng 11T |
| `oil.pvgas-annual` | pvgas.com.vn trả 403 cả từ máy VN | Mở bằng trình duyệt, nhập tay báo cáo năm |
| `steel.wi.china` | Cần Wi (agent tài liệu không được dùng Wi); số NBS T11 đã vào qua nguồn gốc | Chạy cùng routine Wi lượt sau |
| Mưa lưu vực hồ thủy điện (IMERG) | Dừng 14/12, cần tài khoản NASA Earthdata trên máy chạy | Cấu hình Earthdata cho runner |
| Môi trường máy Windows | Thiếu `xlrd`, `openpyxl`, `pypdf`, `pytest`, `requests` ở Python mặc định; `test_sugar_feeds`, `test_oil_public_feeds`, `test_agri` (1 case), `test_cycle_*` không chạy được vì vậy | `pip install xlrd openpyxl pypdf pytest requests` nếu muốn chạy full test trên máy này |

## 4. Dữ liệu cũ/thiếu chưa cập nhật được — theo ngành

Cột "Đang hiển thị" là kỳ dữ liệu mới nhất trên trang sau lượt này.

### Điện

| Dữ liệu | Trang / card | Đang hiển thị | Vì sao chưa cập nhật |
|---|---|---|---|
| Sản lượng 11T/2026 theo nguồn | Dien/index.html dien-11-sources, KPI lũy kế | 10T/2026 | EVN không ra báo cáo riêng tháng 11 (năm 2024, 2025 cũng không), chỉ có ước tháng 11 là 28,9 tỷ kWh (+14,4%). Chờ báo cáo cả năm 2026 (đầu 01/2027). |
| Cục Thống kê: điện sản xuất T11/2026 (tỷ kWh) trên trang NSO | Dien (đối chiếu) | WiData đã có 11/2026; NSO trang chỉ có IIP điện +19,8% T11 | Các file đính kèm docx/xlsx/pdf của báo cáo T11/2026 trên nso.gov.vn trả 404 |
| Giá mua điện bình quân EVN | Dien dien-20 | T3/2026 (1.907,65 đ/kWh) | Không tìm thấy số tháng sau 3/2026 từ nguồn đã mở |
| LNST EVN 9T/2026 hoặc cả năm 2026 | Dien dien-20 | 6T/2026: 8.631 tỷ đồng | Chưa công bố |
| Công suất đặt 2026 theo nguồn | Dien dien-10 | cuối 2025 (87.600 MW) | Chỉ có tổng 93.435 MW (15/7/2026), không có cơ cấu theo nguồn |
| Kế hoạch vận hành thị trường điện 2027, CAN 2027, giá trần thị trường 2027 | Dien dien-15, Policy | CAN 2026 = 129 đ/kWh | Bộ Công Thương chưa ban hành (thường cuối 12) |
| FMP tháng 12/2026 | Dien dien-15 | T11/2026 | Chưa hết tháng |
| Quy hoạch điện VIII điều chỉnh lần 2 | Dien Policy, dien-24/25 | Dự thảo lần 4, lấy ý kiến đến 27/11/2026 | Chưa có quyết định phê duyệt |
| Mưa lưu vực hồ (NASA IMERG) | Dien dien-hydro-rainfall | daily_last 14/12/2026 | Script lấy số ngày ngoài repo (cần đăng nhập NASA Earthdata); trong repo chỉ có build_hydro_rain_metrics.py dựng từ daily.json |
| Mẫu hồ thủy điện EVN 12–13/12/2026 | Dien dien-hydro-reservoirs | có 11/12 và 14–18/12 | EVN không có dòng nào trong ±2h quanh 00h hai ngày này |
| Khung giá 2026 cho sinh khối, điện rác, thủy điện tích năng | Dien Policy | chưa có quyết định | Không thấy trên danh mục văn bản Bộ Công Thương (kiểm 18/12/2026) |
| Tiến độ Hiệp Phước LNG, LNG Quảng Ninh, Ninh Thuận hạt nhân, gió ngoài khơi, tranh chấp FIT | Dien dien-26/28 | 10/2026 | Không có tin T11–12/2026 từ nguồn mở được |
| fetch_fia.py (FIA, dùng chung) | build_sector_public | - | Script lỗi TypeError: re.search trên text None (không tải được/không parse được báo cáo FIA); không ghi file. fetch_sxd_hanoi.py chạy OK nhưng nội dung không đổi (chỉ đổi định dạng dòng, đã trả lại như cũ). |

### Dầu khí

| Dữ liệu | Trang / card | Đang hiển thị | Vì sao chưa cập nhật |
|---|---|---|---|
| Biểu NSO gốc T11/2026 (sản lượng dầu thô, khí) để đối chiếu số DKT | Dau-khi dau-khi-15 | 11/2026 ước tính (qua Dữ Liệu Kinh Tế) | nso.gov.vn/wp-content/uploads trả 404 cho mọi file đính kèm từ máy local (trang HTML mở được) |
| JODI xuất khẩu dầu thô Saudi/Kuwait kỳ 10/2026 | Dau-khi dau-khi-40 | 09/2026 | JODI chưa phát hành (CSV 18/12 chưa có 2026-10); CI sẽ lấy ~20/12 |
| PV GAS khí vào bờ/LNG thực hiện 2026 | Dau-khi dau-khi-16 | 2025 thực hiện, 2026 kế hoạch | pvgas.com.vn 403; chưa có số tuyệt đối 11T |
| Bảng 5 lớp IEA/OPEC trong cân bằng toàn cầu (OPEC+ thiếu target, Gulf output, demand IEA/OPEC) | Dau-khi dau-khi-05 | IEA OMR 7–8/2026 | iea.org 403; IEA 12/2026 chỉ có qua Reuters (dư cung 2027 2,5 tr thùng/ngày), chưa mở được bản gốc |
| Đọc nhanh đầu trang (insight data-update-kind=ai) | Dau-khi dòng ~199 | snapshot số liệu tới 01/09/2026 | Không thuộc hàng chờ; cần một lượt D riêng |
| Thuế BVMT/GTGT/NK xăng dầu từ 01/01/2027; NĐ kinh doanh xăng dầu thay NĐ 83 | Dau-khi dau-khi-27, data/oil/policy.json | ưu đãi hết hạn 31/12/2026; NĐ còn dự thảo | Chưa có văn bản gia hạn/ban hành tới 18/12 — kiểm lại trước 31/12 |
| NĐ hướng dẫn Luật Dầu khí (thay NĐ 45/2023) | Dau-khi dau-khi-28 | không đổi | Chưa mở được nguồn xác nhận tình trạng |
| Lô B mốc tháng 12/2026; Thiên Nga–Hải Âu dòng khí đầu | Dau-khi dau-khi-19 | Lô B mục tiêu Q3/2027; TNHA kế hoạch Q4/2026 | Chưa có tin chính thức mới |
| Chart giá bán lẻ 10 kỳ + insight policy.json mục 2.1 | Dau-khi tab Chính sách | insight tới 26/11 | Chart tự vẽ từ daily-data (đã có 17/12); câu insight 2.1 chưa viết lại |
| Số vận hành nhập tay: GAS sản lượng khí khô/LPG, PLX/PLC số cửa hàng, PVD backlog, BSR sản lượng 11T | Dau-khi tab Định giá (manual) | trống / BSR 9T | Chưa có nguồn mở được có số tuyệt đối |
| Driver định lượng PVD/PVS/GAS (dayrate, backlog, giá LNG) | Dau-khi dau-khi-32..34 | định tính | Không có chuỗi công khai |
| BSR biên gộp 2026 | Dau-khi dau-khi-30 | 2025 | BCTC kiểm toán 2026 công bố trước 31/03/2027 |
| PVT cước/cơ cấu spot-hợp đồng | Dau-khi dau-khi-35 | không có chuỗi | Không có nguồn công khai |

### Dữ liệu WiData (nhiều ngành)

| Dữ liệu | Trang / card | Đang hiển thị | Vì sao chưa cập nhật |
|---|---|---|---|
| Đấu thầu TPCP sơ cấp (gbond_primary_auctions) | Bank | 2026-10-21 | Wi có số mới nhưng wi_ingest.py kiểm cột cứng: phiên thất bại không có winning_yield → ingest từ chối. Cần sửa script. |
| Dự báo lãi suất/tín dụng (macro_forecast_rates_credit) | Bank | 2026-10-22 | Dòng OCBC thiếu cột scenario → ingest từ chối. Cần sửa script. |
| P/E, P/B ngành ngân hàng (sector 107) và chỉ số TTM ngành | Bank | 2026-10-08 (định giá); 2026Q2 (TTM) | Wi đổi cây ngành v3, sector_id 107 không còn dữ liệu. |
| Tổng tín dụng/huy động toàn nền kinh tế | Bank, Bat-dong-san | 2026-09 | Wi chưa có kỳ T10. |
| Tiền gửi dân cư / TCKT | Bank | 2026-08 | Wi chưa có kỳ mới. |
| Giá xi măng (80961) | Xay-dung, Bat-dong-san | 2026-10 | Wi chưa có kỳ mới. |
| GDP danh nghĩa BĐS/Xây dựng | Bat-dong-san, Xay-dung | 2026-Q3 | Kỳ quý, Q4 chưa công bố. |
| CPI vận tải đường thủy (75662/75661/75665/75667) | Cang-bien | 2026-09 | Wi chưa có kỳ mới. |
| Chỉ số Fearnleys | Van-tai-bien | 2026-10-23 | Wi gỡ chuỗi (404). |
| Chỉ tiêu cảng 205629 | Cang-bien | cũ | Wi trả 404. |
| Định giá ngành (sector_ratio_daily) mọi ngành: thép, vận tải biển, thủy sản, xây dựng, bảo hiểm, bán lẻ, dược, cảng, BĐS, dệt may, nông nghiệp | nhiều trang | tùy ngành (~2026-10) | sector_id cũ không hợp lệ ở cây v3; cần map lại contract. |
| sector_fs bảo hiểm | Bao-hiem | cũ | sector_id v3. |
| XK dệt may theo thị trường (năm) | Det-may | 2025 | Chuỗi năm, 2026 chưa chốt. |
| material-prices audit FAIL_STALE_SOURCE (10 nguồn) | Vat-lieu | — | Nguồn ngoài Wi cũ; không thuộc nhóm Wi. |

### Vận tải biển & Cảng biển

| Dữ liệu | Trang / card | Đang hiển thị | Vì sao chưa cập nhật |
|---|---|---|---|
| BDI / BSI (điểm) | Van-tai-bien vt-62 | 27/10/2026 (2.603 / 1.883) | Trading Economics 403, trang tháng 12 của Handybulk 404; chỉ có TCE Supramax 11/12. Cần nguồn mở được (Baltic Exchange cần thuê bao). |
| SCFI | Van-tai-bien vt-62 | không hiển thị | Trang SSE không hiện số; chỉ có ShipUniverse 12/12 (3.715,63 ngày 11/12), chưa đối chiếu được trang gốc. |
| Affinity 18/12/2026 | Van-tai-bien vt-61 | 11/12/2026 | Bản 18/12 chưa đăng (404 lúc kiểm). |
| Giá tàu cũ MR2 10–13 tuổi, Supramax 15 tuổi | Van-tai-bien vt-62 | 06/10/2026 | Không có số chuẩn mở được; Banchero Costa chỉ có giao dịch lẻ (Supramax 2011–2014: 14,5–24,3 triệu USD). |
| Hàng qua cảng tháng 11 chính thức (toàn quốc, Hải Phòng, Cái Mép) | Cang-bien cg-11/cg-12 | 11T/2026 ước (27/11) | vimawa.gov.vn/vi/thong-ke mới tới tháng 9/2026; T10, T11 lỗi 404. Sản lượng 11T TP.HCM và Cảng vụ Hải Phòng chưa có. |
| Sản lượng Cái Mép – Thị Vải theo bến | Cang-bien cg-08 | Q1/2026 | Chưa có bài mới tách theo bến. |
| HAH: tiến độ, giá trị, thanh toán 2 tàu 7.100 TEU (C7100-17/18?) | Cang-bien cg-76..78 | newbuild_pipeline cũ | NQ HĐQT 26/11 và 17/12/2026 là PDF scan; cần OCR hoặc đọc tay. Giá thuê Green View (OOCL) không công bố. |
| fetch_drewry_wci.py bỏ sót câu gộp 'Rotterdam and Genoa increased X% to $A and $B' | Cang-bien cg-04/cg-05 | đã vá tay tuần 17/12 | Lỗi parser trong scripts/ (ngoài phạm vi agent); lần chạy CI sau có thể ghi đè raw mất Rotterdam/Genoa tuần 17/12. |
| Phí bảo hiểm chiến tranh Hormuz tháng 12 | Van-tai-bien vt-02, vt-t1 | 7,5–12,5% (Breakwave, 10/2026) | Không tìm được số tháng 12 có nguồn mở được. |
| Bộ luật Hàng hải và Đường thủy (sửa đổi) | Van-tai-bien, Cang-bien tab Chính sách | Dự thảo; thông qua Kỳ họp 3 (~5/2027) | Chưa thông qua — theo dõi tiếp, không phải lỗi dữ liệu. |

### Thép & BĐS/KCN

| Dữ liệu | Trang / card | Đang hiển thị | Vì sao chưa cập nhật |
|---|---|---|---|
| Chuỗi Wi Trung Quốc (NBS/GACC/worldsteel) và thép VN nhập từ TQ | Thep/index.html (th-cn-*) | 2026-10 (cn_* 2026-11 qua bổ sung NBS) | Cần chạy WiData; worldsteel T11 (ra ~22/12) và nhập khẩu VN từ TQ T11 chưa lấy |
| Hải quan TQ theo mặt hàng (xuất/nhập thép, quặng, than) tháng 11 | Thep/index.html (th-cn-17..63) | 2026-10 | english.customs.gov.cn chưa đăng bảng T11 (thường ~20/12) |
| CISA 10 ngày đầu tháng 12 | Thep/index.html (th-cn-02) | 2026-11-30 | MacroDataHub chưa có kỳ 10/12 |
| HPG sản lượng quý 4, VSA HRC Q4/11T | Thep/index.html (th-15, th-17) | Q3/2026; ytd 9T | Chưa công bố |
| Giá chào HRC Hòa Phát/Formosa giao 1–2/2027 | Thep/index.html (th-hrc-*) | Formosa 8/9/2026; CFR SMM 27/11/2026 | Không tìm được bài gốc; hết hạn mức WebSearch |
| FDI theo ngành từ Cục ĐTNN (fia-fdi.json) | Bat-dong-san (FDI BĐS) | 8T/2026 | FIA chưa đăng báo cáo 9–11T; fetch_fia.py lỗi parse trên Windows (pdftotext cần -enc UTF-8, bố cục khác) — cần sửa script hoặc chạy trên Mac runner |
| KCN quý 4/2026 (C&W, JLL, CBRE) và báo cáo ngành KCN CTCK | Bat-dong-san-KCN/index.html | Q3/2026 | Báo cáo Q4 ra tháng 1/2027 |
| Vành đai 3 TP.HCM (mốc 30/12/2026), đường sắt tốc độ cao khởi công, bảng giá đất 2027 | Bat-dong-san/index.html (bds-48/50, bds-24) | 31/08/2026 (VĐ3) | Hết hạn mức WebSearch, không tìm được bài gốc trong RSS |

### Dệt may · Thủy sản · Tôm · Nông nghiệp · Chăn nuôi · Đường

| Dữ liệu | Trang / card | Đang hiển thị | Vì sao chưa cập nhật |
|---|---|---|---|
| H&M tồn kho/doanh thu | Det-may dm-28 | Q3 FY2026 (Jun–Aug 2026) | Báo cáo cả năm FY2026 (Q4) dự kiến cuối 1/2027, chưa công bố |
| Inditex tồn kho 9T: số lấy qua Modaes | Det-may dm-28 | 9T FY2026 (31/10/2026) | Chưa mở báo cáo gốc Inditex/CNMV; FashionUnited không nêu tồn kho |
| Kết quả 9T/Q3 2026 doanh nghiệp (TNG, MSH, TCM, GIL, STK, ADS, VGT) trong orders.json companies | Det-may dm-33 / orders.json | Q2/6T 2026 (VGT: 9T) | Số BCTC doanh nghiệp ngoài phạm vi brief; Vinatex ước cả năm 2026 (DT 20.800 tỷ, LNTT 1.940 tỷ) chỉ đưa vào order_signals |
| XK dệt may 11T/2026 chính thức theo Hải quan (chuỗi 'Hàng dệt, may' của chart) | Det-may dm-04..dm-09, dm-02 live | Theo chuỗi Wi (mục textile.wi.daily) | Thuộc mục Wi (cần WiData, không được dùng); ba số 11T báo chí lệch nhau 43,61 / 44,54 / 45,5 tỷ USD |
| Thị phần Campuchia, Indonesia tại Mỹ 10T/2026; giá trị Mexico, Pakistan | Det-may dm-20 | Campuchia 5T/2026; Indonesia 2025 | Bài OTEXA chỉ nêu % tăng, không nêu giá trị USD; cổng OTEXA là công cụ truy vấn động không đọc được |
| Mức thuế Mỹ cuối cùng với hàng dệt may VN theo Hiệp định ART | Det-may dm-21, dm-cs-01, dm-cs-02 | 12,5% Mục 301 đang áp; đề xuất tối đa 35% | Tuyên bố chung 14/12/2026 không nêu mức thuế; 20% chỉ là dự báo Chủ tịch Vinatex; quyết định Mục 301 dư thừa công suất muộn nhất 11/3/2027 |
| Văn bản gốc NĐ 399/2026/NĐ-CP | Det-may dm-15, dm-18, dm-cs-05 | Theo Nhân Dân 03/11/2026 | Chưa mở bản gốc trên vanban.chinhphu.vn |
| Mỹ CBPG sợi PTY: mức thuế sau các kỳ rà soát hành chính (sau 2021) | Det-may dm-16, dm-cs-04 | Kết luận cuối DOC 10/2021 | Chưa tìm được nguồn rà soát hành chính đã mở |
| Brazil PSF kết luận cuối; Ấn Độ spandex thông báo thuế của Bộ Tài chính; Thổ Nhĩ Kỳ DTY biên độ | Det-may dm-16 | Khởi xướng 3/2024; DGTR 18/3/2026; snippet chưa xác minh | Không tìm thấy văn bản/bài đã mở |
| Luật BHXH sửa đổi (hiệu lực 1/3/2027?) | Det-may dm-15, dm-cs-05 | Luật BHXH 41/2024 | Chỉ thấy tiêu đề liên kết trên Nhân Dân, chưa mở văn bản |
| Thị phần VN ở EU/Nhật/Hàn (chOtherShare), bảng VITAS theo thị trường (tbl-vitas-mkt) | Det-may dm-22/dm-24 | 5T/2026; năm 2025 + mục tiêu 2026 | Chưa có số 2026 theo thị trường từ nguồn mở được |
| policy.json value_chain số cũ (CMT/FOB 2019, lao động 2015, giá điện 2026 chưa xác minh, thuế NK bông, KCN dệt nhuộm, EU DPP) | Det-may dm-15 / policy.json | 2015–2025 | Không có nguồn mới mở được |
| XK tôm theo thị trường (TQ, Mỹ, EU) cho chart chMkt2T | Ca-tra/index.html, Tom/index.html (ts-23) | 2T/2026 | Bản tin VASEP tôm 10T/11T chỉ nêu tổng; số theo thị trường nằm trong Bản tin Thương mại Thủy sản (cần đăng ký). Cá tra 11T theo thị trường đã có nhưng không ghép lệch kỳ với tôm. |
| Tổng XK thủy sản 11T theo thị trường: EU, Nhật | Ca-tra, Tom (ts-21 chMkt2) | chỉ TQ/Mỹ/ASEAN 11T | Bài TTXVN/VASEP không nêu kim ngạch EU, Nhật; chưa thấy bản tin tổng 11T trên vasep.com.vn |
| Giá nhập khẩu tôm Mỹ theo nước xuất xứ (NOAA FOSS) | Tom/index.html (ts-70..74) | 2026-09 | apps-st.fisheries.noaa.gov/ods/foss trả 'Jetty Dummy Service' ngày 18/12/2026; Census API bị Cloudflare chặn |
| XK tôm Ecuador (CNA) | Tom/index.html (export_by_country) | 2026-05 | CNA chưa đăng file xlsx sau tháng 5/2026 (WP media API mới nhất 01/07/2026). BCE đã có 2026-10 nhưng khác phạm vi, script không ghép |
| Giá NK tôm EU/Nhật/Hàn, XK Ấn Độ, khô đậu/ngô (WiData) | Tom/index.html (ts-70..74) | theo lần chụp Wi trước | Brief cấm dùng WiData MCP |
| MPC trong rổ biên gộp Tôm | Ca-tra, Tom (ts-06) | không có | data/company-quarterly.js chưa có BCTC quý MPC (file dùng chung, không sửa) |
| BCTC Q4/2026 nhóm thủy sản | ts-06 | Q3/2026 | Chưa công bố (hạn cuối 01/2027) |
| Doanh thu tháng 11/2026 VHC, FMC (chủ đề earnings) | news.json earnings_pang/earnings_shrimp | tháng 10/2026 | Không tìm thấy bài gốc công bố số tháng 11/2026 (kết quả tìm kiếm là số 11/2025) |
| Thẻ vàng IUU / MMPA | ts-50 | QĐ 1516 (10/08/2026); MMPA 01/01/2026 | Không có công bố mới về đợt thanh tra EC lần 6 hay NOAA xem lại 12 nghề |
| Đề xuất Mục 301 lên 35% (USTR 25/11/2026) | Tom policy tariff (ts-cs), Ca-tra ts-42 'Thuế Mỹ chung' | Mục 301 12,5% đang áp | Chỉ là đề xuất lấy ý kiến, chưa áp; timeline thuế chỉ ghi mức hiệu lực. Đã có trong chủ đề nóng (a36). |
| Báo cáo KTXH T11 bản đầy đủ (.docx: XK gạo/cà phê theo NSO, chăn nuôi chi tiết) | Nong-nghiep | chỉ phần tóm tắt web NSO T11/2026 | Link .docx trên trang NSO trả 404 ngày 18/12/2026 |
| Biểu Hải quan 2X/2N (CUSTOMS_X/M) | Nong-nghiep nn-t*/04 XNK | tháng 4/2026 (sơ bộ) | Ngoài phạm vi mục giao; cần chạy fetch_agri_customs (thiếu pypdf trên máy) và thêm source_id mới |
| USDA GAIN Grain and Feed Việt Nam | nn-21, nn-50, nn-51, nn-52 | VM2026-0045 (19/10/2026) | Không tìm được bản GAIN mới hơn (hết hạn mức tìm kiếm web); kỳ quý kế tiếp thường ra 1–2/2027 |
| FAO Food Price Index & All Rice Price Index | nn-54 | tháng 10/2026 | FAO chặn truy cập tự động (403) và hết hạn mức tìm kiếm; bản tháng 11 (công bố đầu 12/2026) chưa mở được trang gốc |
| Thông cáo giá NNVL sản phẩm NLTS (NSO_PRICE) | nn-15 | 9T/2026 | Kỳ quý IV công bố đầu 1/2027 |
| Đề án 1 triệu ha lúa: quyết định mở rộng ~1,6 triệu ha | Chính sách 1.3 | đề xuất 10/2026, chưa duyệt | Không xác minh được văn bản mới (hết hạn mức tìm kiếm) |
| Thuế nhập gạo Philippines quý IV/2026 và kết quả điều tra tự vệ | Chính sách 2.1 | 15% (EO 62), điều tra 8/2026 | Không mở được nguồn gốc xác nhận mức thuế/kết luận tự vệ mới |
| Tiến độ thu đông: % so cùng kỳ | nn-24 | 20/11/2026 | NSO chỉ ghi mức giảm tuyệt đối (−55,1 nghìn ha), để trống thay vì tự tính |
| Cầu nối kim ngạch cà phê nn-41 | 04 XNK | 10T/2026 | bridge_coffee_10m cố định MAE_OCT26 trong build_agri.py; đổi sang 11T cần sửa logic script (ngoài ngoại lệ được phép) |
| Wi định giá phân ngành (agri.wi.valuation) | agri-public-data | 15/12/2026 | Không giao cho nhóm này; brief cấm WiData MCP |
| Đối chiếu trực tiếp số tổng đàn heo T11/2026 với tệp gốc của NSO | Chan-nuoi cn-21h | 2026-11 (+5,4%, lấy qua Đại Đoàn Kết) | Tệp NSO wp-content/uploads (01-Loi-van-T11.2026-02.12-final.docx, 2.-Bieu-T11.2026...xlsx, Thang-11.2026_VN-final-1.pdf) trả 404 với curl, PowerShell và WebFetch ngày 18/12; trang HTML chỉ có câu định tính. Khi tải được thì thêm dòng nguồn nso.gov.vn (khóa nguồn khác → kiểm trùng kỳ trên chart) |
| ASF cấp quốc gia (số địa phương còn dịch chưa qua 21 ngày) tháng 11/2026 | Chan-nuoi cn-41 / asf_provinces | 26/10/2026: 26 địa phương | Câu này nằm trong tệp lời văn NSO T11 (404); web chỉ có số từng tỉnh |
| Sản lượng heo và gia cầm xuất chuồng quý IV/cả năm 2026 | Chan-nuoi cn-22h, cn-24 | 9T/2026 (công bố 03/10/2026) | NSO công bố quý IV vào đầu tháng 1/2027 |
| Nhập khẩu HS 0203 lũy kế 11T/2026 | Chan-nuoi cn-30/31/32 | 10T/2026 (bản tin 30/11/2026) | Bản tin MOIT có mục thịt thường ra cuối tháng (dự kiến khoảng 30/12); các số 11/12 và 20/11 không có mục thịt. Số lũy kế MOIT lệch nhau giữa các kỳ (8T 124,1 nghìn tấn, Q3 39,6 nghìn tấn, 10T 130,6 nghìn tấn; % so cùng kỳ không khớp với bản tin năm trước) → cần đối chiếu Hải quan |
| hog_price_ref (giá đối chiếu nhachannuoi ba miền) | Chan-nuoi chHogRef | 26/11/2026 | Ô giá ba miền trên trang chủ nhachannuoi chỉ ghi ngày 15/12, phần text tĩnh không có số; bài 18/12 chỉ cho khoảng giá → không có số điểm theo miền để so cùng ngày. Fetcher tự động báo SSLError với nhachannuoi |
| Snapshot tĩnh dự phòng của cn-t1 và footer trang | Chan-nuoi/index.html | snapshot 23/10/2026; footer 26/11/2026 | Chỉ hiện khi chưa có dữ liệu động; không sửa để tránh đụng bố cục. Analyst cân nhắc |
| tests/test_cycle_livestock.py | tests | - | Máy không có pytest nên không import được; test_livestock và test_livestock_policy qua (10/10), test .cjs OK |
| Nhập khẩu HFCS 11 tháng/cả năm 2026 | Sugar/index.html (sugar-16) | 2026 (10T)* 205,9 nghìn tấn | Chưa tìm thấy số Hải quan/VSSA 11T qua báo chí; customs.gov.vn chưa thử bảng HS 1702 |
| Mía ép, diện tích, giá mía niên vụ 2026/27 | Sugar/index.html (sugar-10/11/12) | 25/26 (mía ép 13,586 triệu tấn; giá mía 25/26* chỉ KCP) | Vụ 2026/27 mới bắt đầu; VSSA chưa công bố số; vssa.org.vn treo |
| Kết quả phiên đấu giá hạn ngạch bổ sung 64.000 tấn | Sugar/index.html (sugar-17) | thông báo 10/12/2026 | Phiên diễn ra 31/12/2026 |
| Giá đường bán buôn nội địa tháng 11–12/2026 | Sugar/index.html (sugar-06/07) | T10/2026 | Chưa có báo cáo VSSA tháng mới qua báo chí (không thuộc mục giao) |

### Sữa · Bia · Ô tô–xe máy

| Dữ liệu | Trang / card | Đang hiển thị | Vì sao chưa cập nhật |
|---|---|---|---|
| Tin ngành bia tháng 12/2026 (giá bia Tết 2027, phản ứng giá trước bậc thuế 70%, Heineken/Habeco) | Bia/index.html #mt7 | news.json đến 25/11/2026 | Không thấy bài thực chất; hết quota WebSearch trong phiên |
| Thông cáo gốc VinFast tháng 11/2026 (19.435 xe) | O-to-xe-may/index.html #mt7 | Nguồn VnReview dẫn VinFast; TechNode (14/12) 403 | Chưa mở được thông cáo gốc/báo lớn để đối chiếu |
| Kết quả GDT từ trang chính thức globaldairytrade.info | Sua/index.html #mt7 | Phiên 418 theo newswire.co.nz | Trang GDT dựng bằng JS, Farmers Weekly 403; WMP lệch giữa nguồn (3.743 vs 3.715) |
| Thẻ cũ oto-t1 còn ghi VinFast 9T 'CONFLICT nguồn' (ẩn trong details.of-rest) | O-to-xe-may/index.html | 9T/2026 | Thẻ đã ẩn, nội dung chuyển sang topics; không sửa để tránh đụng trang |
| Tiêu thụ bia, thứ hạng, lít/người theo Kirin năm 2025 | Bia/index.html (bia-m01..m04) | 2024 (Kirin 22/12/2025) | Kirin chưa công bố báo cáo năm 2025 tính đến 18/12/2026; dự kiến cuối tháng 12 |
| Xuất nhập khẩu bia HS2203 và nhập malt HS1107 năm 2024–2025 | Bia/index.html (bia-m07..m09, bia-i0x) | 2023 | Việt Nam chưa nộp số liệu 2024 cho UN Comtrade |
| Thị phần hãng/thương hiệu, sản lượng theo kênh năm 2025 | Bia/index.html (bia-70..86) | 2024 | Euromonitor trả phí; chưa có nguồn công khai dẫn lại cùng định nghĩa |
| Sản xuất bia theo chủng loại (lon/chai/hơi) sau 6T/2026 | Bia/index.html | 6T/2026 | VBA/Đồ uống Việt Nam chưa công bố kỳ mới; hết quota WebSearch nên chưa rà hết |
| Tỷ giá trung tâm USD/VND tháng 12/2026 | Bia/index.html (bia-i) | 11/2026 | Tháng chưa kết thúc; nguồn nhập tay qua WiData |
| Nhập khẩu sữa và sản phẩm sữa tháng 11/2026 (tổng + 10 thị trường) | Sua/index.html (sua-s0x) | 10/2026 | Cần WiData (bảng 63/64) hoặc số chính thức Hải quan; customs.gov.vn render JS |
| Đàn bò sữa, sản lượng sữa tươi 2025 | Sua/index.html | 2024 | FAOSTAT QCL chưa có 2025 (cập nhật 31/12/2025); số NSO 2025 chưa tìm được nguồn mở (hết quota WebSearch) |
| Tỷ suất sinh thô, tổng tỷ suất sinh 2025 | Sua/index.html (sua-m) | 2024 | WDI 16/12/2026 vẫn null cho CBR 2025; TFR không tải được (WAF) |
| Test cố định ngày kiểm | tests/test_dairy_market.py:40 (tương tự tests/test_dairy_supply.py:39) | last_verified == 2026-12-02 | Test chốt cứng ngày, sẽ fail mỗi lần cập nhật; cần đổi sang kiểm định dạng ngày |
| Nhập khẩu ô tô theo nước (số lượng, USD) | O-to-xe-may/index.html oto-1xx | 2026-10 | Hải quan T11 cần WiData (cấm dùng trong lượt này) |
| Honda Việt Nam doanh số xe máy T11/2026 | O-to-xe-may/index.html oto-12x | 2026-10 | honda.com.vn chưa đăng bài tháng 11 (18/12) |
| VAMM Q4/2026 | O-to-xe-may/index.html | 2026-Q3 | Công bố ~giữa T1/2027 |
| Hiệu lực giảm 2% VAT sau 31/12/2026 | Bia, Sữa, Ô tô – chính sách | NQ 204/2025 đến 31/12/2026 | Chưa thấy văn bản gia hạn; cần rà lại đầu T1/2027 để đánh dấu hết hiệu lực |
| tests/test_dairy_market.py:40 và tests/test_dairy_supply.py:39 chốt cứng last_verified=='2026-12-02' | tests | - | dairy.market đã ghi last_verified 2026-12-18 → test fail; cần sửa test sang kiểm định dạng ngày (ngoài phạm vi agent) |

### Hàng không · Viễn thông · Nhựa · Cao su · Phân bón · Xút–clo · VLXD

| Dữ liệu | Trang / card | Đang hiển thị | Vì sao chưa cập nhật |
|---|---|---|---|
| Bài 11 tháng 2026 gốc của Cục HK (khách qua cảng nội địa, khách hãng Việt vận chuyển tổng/quốc tế/nội địa, hàng hóa quốc tế/nội địa) | Hang-khong hk-d1..d6, hk-50 | 10T/2026 (27/10/2026); 11T chỉ có tổng, quốc tế, hàng tổng từ báo | caa.gov.vn chưa đăng bài 11 tháng đến 18/12/2026 |
| Tỷ lệ đúng giờ/chuyến/hủy theo hãng | Hang-khong hk-26 | T9/2026 | caa.gov.vn/bao-cao-thong-ke chưa có T10, T11/2026 |
| Đội tàu đăng ký, theo hãng | Hang-khong hk-24 | 15/10/2026 | Chưa có số mới của Cục HK |
| Thị phần nội địa theo hãng kỳ 2026 | Hang-khong hk-22 | 2025 | Cần BCTN 2026; số hội nghị Cục HK 04/12 không rõ kỳ/mẫu số |
| Jet fuel EIA chuỗi ngày/tháng | Hang-khong hk-30 | 15/12/2026 | build_aviation_data.py lỗi tải EIA: thiếu module xlrd trên máy local (giữ bản trước) |
| Tiến độ DATP3 Long Thành, ACV/SCSC sản lượng, hkOps | Hang-khong hk-42, hk-43, hk-52, hk-62 | 25/11/2026; 9T/2026; Q3/2026 | Chưa có số kỳ mới công bố |
| Thẻ cũ hk-t2: dòng 10T khách quốc tế hãng Việt +2,0% | Hang-khong hk-t2 | 10T/2026 | Chưa có số 11T khách hãng Việt vận chuyển |
| Thuê bao băng rộng di động/cố định tháng 8–11/2026 | Vien-thong/index.html (vt-gr-pen, vt-fx-subs) | 7/2026 (131,7 triệu BRDĐ; 24,79 triệu BRCĐ) | mst.gov.vn mục Số liệu thống kê BCVT chưa đăng bản tháng 9–11/2026 (RSS kiểm 18/12/2026) |
| Doanh thu viễn thông Q4/2026 và cả năm 2026 | Vien-thong/index.html (vt-gr-revdef, vt-gr-yoy) | Q3/2026 (103,4 nghìn tỷ; 9T 308,3) | Cục Thống kê chỉ công bố doanh thu viễn thông theo quý; báo cáo Q4/2026 ra đầu 1/2027 |
| Số thuê bao 5G 11/2026 (tin báo nêu 29,8 triệu đến 10/2026 tại họp báo 7/12) | Vien-thong/index.html (vt-5g-subs) | 10/2026 = 28 triệu | Không mở được bài gốc nêu 29,8 triệu; không đưa vào |
| Số trạm 5G, tỷ lệ phủ 5G sau Q3/2026 | Vien-thong/index.html (vt-5g-stations, vt-5g-coverage) | bts_5g_total 3/2026 = 40.000 (chuỗi industry.json); 60.034 trạm Q3/2026 nằm ở ng | Chưa có công bố mới của Bộ KH&CN |
| Giấy phép mạng dùng riêng Amazon Kuiper (số hiệu, phạm vi, thời hạn) | Vien-thong/index.html (tab Chính sách) | chỉ có tin họp báo 4/11/2026 | Chưa mở được văn bản gốc |
| WDI/ITU 2025 (thuê bao di động, băng rộng cố định/100 dân, Internet users) | Vien-thong/index.html (vt-gr-bench, vt-fx-asean) | 2024 | World Bank chưa cập nhật năm 2025 |
| Thị phần thuê bao/doanh thu theo nhà mạng | Vien-thong/index.html | 2018 (Sách trắng), Viettel 2024 | Bộ không công bố thường kỳ; cần Sách trắng 2026 hoặc analyst |
| Kế hoạch đầu tư công 2026: đường 'Kế hoạch 2026' trên chart 3.1 vẫn 1.022,6 nghìn tỷ (kế hoạch giao đầu năm), trong khi báo cáo Bộ Tài chính 03/12 dùng gốc kế h | Nhua › Chính sách 3.1 | 03/12/2026 | Hai gốc kế hoạch khác nhau giữa các báo cáo; cần analyst chọn gốc thống nhất. Đã ghi rõ cả hai trong insight/legal. |
| Tự vệ PET của Anh (nh-t3, policy 3.2): trạng thái sau 01/12/2026 | Nhua › Chủ đề nóng / Chính sách 3.2 | kết luận sơ bộ 23/10/2026 | Chưa tìm thấy quyết định cuối/Taxation Notice; bài S&P 07/12 bị 403. |
| Số Hải quan chính thức T10/2026 và sơ bộ T12/cả năm 2026 | Nhua › chNhImport/chNhExport | 11T/2026 sơ bộ | Số T12 chưa công bố (dự kiến đầu 01/2027); dùng số sơ bộ T11. |
| Cơ cấu XK sản phẩm nhựa (chNhExportMix), túi nhựa XK (spk-bag, chNhBag) | Nhua › Việt Nam | 2024 | Nguồn MOIT/ITC Trade Map theo năm; chưa có số 2025 mở được trong phiên này. |
| Sản lượng lốp Trung Quốc (NBS) T11/2026 | Cao-su cs-30 | 2026-10 | data.stats.gov.cn chặn IP VN; thông cáo NBS 15/12 không có dòng lốp; không tìm được bài trích số; không dùng WiData theo yêu cầu |
| Nhập khẩu cao su tự nhiên & tổng hợp TQ (GACC) T11/2026 | Cao-su cs-33 | 2026-10 | customs.gov.cn chặn truy cập tự động (JS/SSL); bảng tháng 11 có thể chưa đăng (T10 đăng 18/11); không thấy bài trích số |
| Xuất khẩu lốp TQ (GACC) T11/2026 | Cao-su cs-31 | 2026-10 | như trên |
| Tồn kho SHFE/INE tuần 18/12/2026 | Cao-su cs-40 | 2026-12-11 | SHFE trả 404 lúc kiểm (chưa đăng) |
| ANRPC báo cáo tháng 11/2026 | Cao-su cs-43 | vintage 2026-10 | chưa phát hành (404) |
| Xuất khẩu cao su VN 11 tháng 2026 (bài báo) | Cao-su tab Chủ đề nóng › export | 10 tháng | không tìm được bài 2026 đã mở có số 11 tháng (kết quả tìm kiếm trả bài 2023/2025) |
| Số vận hành năm GVR/PHR/TRC/DRI (ops.json) | Cao-su cs-51..cs-57 | năm 2025 | BCTN 2026 chưa phát hành |
| tests/test_rubber_policy.py | data/rubber-policy.js | HEAD | build sinh khác HEAD do sai số dấu phẩy động ở khối 'Nước khác' (lỗi sẵn có, không do dữ liệu mới); tests/test_cycle_rubber.py cần pytest (chưa cài) |
| Thuế xuất khẩu clinker 5% hết hạn 31/12/2026: cần kiểm có nghị định gia hạn/sửa NĐ 108/2025 không | Vat-lieu-xay-dung/index.html (vlxd-cs-01) | as_of 02/12/2026 | hết quota WebSearch; cần kiểm lại trước 01/01/2027 |
| Tin phân bón sau 08/12/2026 (kết quả thầu urê Ấn Độ, Hải quan 11T/2026 phân bón) | Phan-bon/index.html (#pb-news) | bài mới nhất 08/12/2026 | hết quota WebSearch |
| Văn bản mới chính sách Xút–Clo (giá điện, hạn ngạch muối 2027) | Xut-clo/index.html | as_of 02/12/2026 | hết quota WebSearch |

### Xây dựng · Bảo hiểm · Bán lẻ · Dược

| Dữ liệu | Trang / card | Đang hiển thị | Vì sao chưa cập nhật |
|---|---|---|---|
| Chỉ số giá xây dựng Bắc Ninh Q4/2026 | Xay-dung (xd-70/71) | Q3/2026 | Sở XD Bắc Ninh chưa công bố quý IV |
| Doanh thu thu phí BOT HHV Q4/2026 | Xay-dung (xd-73) | Q3/2026 | Bản tin nhà đầu tư Q4/2026 chưa phát hành |
| Module chính sách 1.1 câu chữ còn ghi kế hoạch TTg giao 1.022,6 nghìn tỷ (tăng 12,9%) | Xay-dung › Chính sách xd-cs-01 | BC 9T | Báo cáo 11T dùng mẫu số 968.789,4 tỷ (QH 1.105.017,4 tỷ); chưa rõ lý do đổi mẫu số nên giữ câu cũ, đã ghi chú ở xd-42 |
| GTTT ngành xây dựng trong đoạn xd-02 vẫn là 9T (+12,22%) | Xay-dung xd-02 | 9T/2026 | Cần NSO quý IV (công bố đầu tháng 1/2027) |
| Phòng vệ thương mại thép/clinker (trav.gov.vn) | Xay-dung › Chính sách | 02/12/2026 | Chưa rà trav.gov.vn trong lượt này |
| Bảng xd-32: Vành đai 3 TP.HCM thông xe, Vành đai 4 Hà Nội tiến độ | Xay-dung xd-32 | 9/2026 | Chưa tìm được bài gốc mới có số tiến độ |
| Phi nhân thọ theo nghiệp vụ (sức khỏe, tài sản, xe), tỷ lệ bồi thường gốc | Bao-hiem (bh-13, chNlLines) | 9T/2026 (IAV) | IAV/báo chí chưa công bố bản 10T/11T theo nghiệp vụ mở được |
| Thị phần phi nhân thọ | Bao-hiem (bh-15) | 10T/2025 | Chưa tìm thấy bảng thị phần 2026 công khai |
| Khai thác mới nhân thọ (phí, hợp đồng) | Bao-hiem (bh-21) | 9T/2026 | Bài 11T của Bộ Tài chính không nêu khai thác mới; IAV 10T/11T chưa thấy |
| Trang Bao-hiem/index.html là iframe bank-dashboard (repo ngoài) | Bao-hiem/index.html | — | Số cập nhật nằm ở bản cũ cu.html + insurance-dashboard.js; trang live do bank-dashboard quản, không sửa được từ repo này |
| Mức vốn tối thiểu tái bảo hiểm PNT theo NĐ 97/2026 | Bao-hiem (bh-50) | — | LSVN ghi 500 tỷ, bản dịch LuatVietnam hiển thị 400 tỷ — lệch nguồn, chưa đưa lên |
| Long Châu, FPT Shop số cửa hàng/doanh thu | Ban-le bl-14, bl-15 | Q3/2026 | FRT không công bố số tháng; chờ KQKD Q4 (cuối 1/2027) |
| PNJ số cửa hàng | Ban-le bl-80 | Q3/2026 (424) | Chưa có báo cáo Q4/2026 |
| Doanh thu/cửa hàng (chStoreRev) và SSSG | Ban-le bl-15, chSssg | 9T/2026 | Có số MWG 11T nhưng các chuỗi khác chỉ có 9T; giữ cùng kỳ để so sánh được, cập nhật khi có cả năm |
| WinCommerce doanh thu Q3 cho chStoreRev | Ban-le bl-15 | Q2/2026 | Chưa đổi để không lệch kỳ với chart; cần analyst quyết khi cập nhật bl-15 |
| Ô giá vàng bl-23 (VOV 11/10/2026) | Ban-le | 11/10/2026 | Khối bl-23 không còn trong index.html (chỉ còn code tham chiếu); giá vàng tháng ở bl-24 do WiData (nhóm B) |
| Chuỗi ICT 2026 | Ban-le bl-ict | 2025 | Số năm 2026 chưa công bố |
| Cơ cấu kênh GT/MT/TMĐT 2026 | Ban-le bl-44 | 2025 | Số do người dùng cung cấp từ báo cáo CTCK; cần analyst |
| Kết quả lựa chọn nhà thầu thầu thuốc tập trung quốc gia 2026–2028 (4 gói ~7.105 tỷ) | Duoc/index.html duoc-51, chủ đề tender-gmp | Mời thầu T10/2026; kết quả dự kiến T12/2026 (chưa xác nhận) | Chưa thấy công bố kết quả trên báo/Trung tâm MSTT thuốc quốc gia đến 18/12/2026 |
| Long Châu số nhà thuốc/doanh thu sau 9T/2026; FRT 11T | Duoc/index.html duoc-20 (đang hiển thị T6/2026: 2.639 nhà thuốc, 236 TTTC) | Card chart duoc-20 vẫn T6/2026; 9T (2.741 nhà thuốc, 244 TTTC) chỉ có trong news | Không có kỳ mới sau 9T; cập nhật chart duoc-20 sang 9T cần mở lại nguồn gốc FRT 9T (chưa làm, chart chStores nằm trong app) |
| Nhập khẩu dược phẩm, nguyên phụ liệu dược 11T/2026 | Duoc duoc-10 / chủ đề api-import | 10T/2026 | Hải quan chưa có bảng nhóm hàng 11T trong bài đã mở; mục nhóm A (script) tự cập nhật |
| Chi KCB BHYT số chính thức BHXH 11T (đề nghị thanh toán) và tỷ lệ dùng dự toán | Duoc duoc-05 | 11T ≈166.814 tỷ theo Bộ Tài chính (định nghĩa 'chi phí KCB', khác 'đề nghị thanh | BHXH chưa công bố bài riêng 11T |
| TNH, DBD (đánh giá EU-GMP nhà máy ung thư trước 31/12/2026) | Duoc chủ đề tnh-loss, tender-gmp | Q3/2026 | Chưa có tin mới |
| tests/test_cycle_pharma.py | tests | - | Không chạy được: môi trường thiếu module pytest (không do thay đổi dữ liệu) |

## 5. Đã cập nhật trong lượt này


### Điện

| Mục | Nội dung cập nhật |
|---|---|
| `power.output-sources` | 9T → 10T. 10T/2026 vs 10T/2025 (EVN đăng 03/11/2026 và 05/11/2025): than 124,26→147,78 (+18,9%), khí 16,64→23,28 (+39,9%), NK 7,38→11,77 (+59,5%), NLTT 32,59→40,72 (+24,9%), thủy 87,58→73,39 (−16,2%); tổng 297,4 tỷ kWh, EVN +9,8% (tự tính từ hai mức tổng: 10,6%, đã ghi chú). EVN không ra báo cáo riêng tháng 11 (2025 cũng không), chỉ ước T11/2026 28 |
| `power.tariff-evn` | Lỗi cũ đã được xác nhận: QĐ 1305/QĐ-EVN ngày 30/10/2026, giá bán lẻ bình quân 2.159,9037 đ/kWh (chưa VAT) từ 01/11/2026, −2%; kèm QĐ 2892/QĐ-BCT ngày 31/10/2026 (biểu giá). Trang đã có số; đến 18/12/2026 không có điều chỉnh mới. Đã thêm QĐ 2892 + ngày kiểm vào nguồn dien-14. Giá mua điện bình quân EVN mới nhất vẫn là T3/2026 (gap). |
| `power.policy` | data/power-policy.json as_of 18/12/2026: thêm khung giá BESS 2026 (QĐ 2987/QĐ-BCT ngày 11/11/2026, trần 3.209,98 đ/kWh; Mekong ASEAN + Báo Đấu thầu) vào policies + price_frameworks + evidence; cập nhật pdp8-adjust-2 (Văn bản 10013/BCT-ĐL 24/11/2026 lấy ý kiến, 1647-CV/VPĐU 01/11 cho thủ tục rút gọn, vốn 2026–2030 134,9 tỷ USD; chưa phê duyệt); thêm |
| `power.hot-topics` | NOAA 10/12/2026 đã có trên trang (dien-21). Thêm dòng 03/11/2026 vào dien-22 (EVN tích nước hồ lên MNDBT cuối năm; Quảng Trạch I 1.403 MW cơ bản hoàn thành, đã phát 620 triệu kWh, mục tiêu COD 2 tổ máy 2026); dien-26 Quảng Trạch II: đã khởi công, TKKT trình quý IV/2026 (EVN 03/11/2026). Không thấy tin mới T11–12 cho Hiệp Phước, LNG Quảng Ninh, hạt  |
| `power.ai.cycle` | dien-02 + Đọc nhanh viết lại theo số mới: 10T/2026 +9,8% (T10 +14,3%), than 49,7%, thủy −16,2% so cùng kỳ; ONI SON 2026 +2,73, NOAA dự báo El Niño mạnh đến T1–T3/2027 rồi yếu dần. Thêm nhãn 'Phân tích AI ngày 18/12/2026'. |
| `power.evn-reservoirs` | fetch_hydro_reservoirs.py --backfill-from 2026-12-07: lưu thêm 15, 16, 17, 18/12/2026 (39 hồ/ngày); 12 và 13/12 không có mẫu trong ±2h quanh 00h. update_hydro_reservoirs.py dựng lại, mẫu mới nhất 18/12/2026. |

### Dầu khí

| Mục | Nội dung cập nhật |
|---|---|
| `oil.ai.cycle` | dau-khi-02 viết lại, nhãn Phân tích AI ngày 18/12/2026 + bảng Trước/Sau: Brent 115,22 (20/10) → 83,33 (15/12); BQ 2026 95,34 (203 phiên) → 96,18 (243 phiên); BQ T10 123,9, T11 95,7; chênh WTI kỳ gần−T12/2027 18,84 → 8,10 (16/12); distillate Mỹ 104,3 → 113,3 (11/12, đáy 99,3 ngày 30/10); dầu thô 412,5 → 422,5; spare OPEC 0,02 (T11). Nhận định: chuyể |
| `oil.ai.regime` | dau-khi-14: bảng 4 cổng thành Trước(28/10)/Sau(18/12); COT WTI +36,2k → −5,9k (08/12, lần đầu âm từ 02/12/2025); đường cong 18,84 → 8,10; tồn kho, spare 0,02/outage 5,50 (STEO 12/2026); kết luận 'bình thường hóa nhưng mong manh'. |
| `oil.ai.balance` | dau-khi-05: bảng Trước/Sau cân bằng STEO 10/2026 → 12/2026: 2026E −1,30 → −0,55; 2027F +4,89 → +3,80; EIA sửa 2023/2024 +1,03/+0,05 → +0,20/−0,71; dòng OPEC thêm spare 0,02 (T11) và JODI Saudi xuất khẩu 5,38 tr thùng/ngày (T9); link STEO đổi nhãn 12/2026. Giữ các dòng IEA/OPEC (có ghi tháng) vì chưa mở được IEA OMR 12/2026 (403). |
| `oil.ai.channels` | dau-khi-38: crack gasoil Singapore 64,69 → 41,52, crack xăng 27,49 → 12,68 (17/12; vẫn trên BQ 2025 18,37/9,44); RON95 V1 24.910 → 18.040, diesel 29.250 → 22.180 (17/12), RON95 giảm 8/9 kỳ sau 29/10; Nghi Sơn chạy 125% nhờ PVN mua dầu bù (Dân trí 16/12). dau-khi-35 PVT không có số → giữ (không suy cước từ giá dầu). Nhãn Phân tích AI ngày 18/12/2026 |
| `oil.price-policy` | dau-khi-27: Quỹ BOG theo kỳ: 17/12 QĐ 3415/QĐ-BCT trích diesel 200 đ/l, chi 0, giá trần E5 17.342, E10 RON95 18.044, diesel 22.188; 10/12 QĐ 3301 trích/chi 0; 03/12 QĐ 3228 trích xăng 600 đ/l (bài watcher đăng 17/12 thuộc kỳ 03/12). Thêm dòng dự thảo NĐ kinh doanh xăng dầu (họp 15/12, chưa ban hành 18/12) và ưu đãi thuế BVMT/GTGT/NK hết hạn 31/12/2 |
| `oil.supply-news` | dau-khi-18: Dung Quất 123%, Nghi Sơn 125% công suất 2026, PVN mua dầu bù Kuwait ~63.000 tỷ đ (Dân trí 16/12); NQ Dung Quất đã thông qua: NQ 64/2026/QH16 ngày 21/11/2026, hiệu lực 01/01/2027. dau-khi-19: Lạc Đà Vàng dòng dầu đầu 27/09/2026 (Murphy 8-K 12/10); Cá Voi Xanh Q4/2030, Petronas điều hành từ 30/11/2026 (CafeF 01/12); Thiên Nga–Hải Âu vẫn k |
| `oil.hot-news` | data/oil/news.json +8 bài (a34–a41), +7 sự kiện (e33–e39): kỳ giá 10/12, 17/12; dự thảo NĐ xăng dầu; NQ 64 Dung Quất; PVN 2026 (DT hợp nhất >1 triệu tỷ, LNTT ~120.000 tỷ, dầu 11,01 tr tấn, khí 6,39 tỷ m³); IEA 12/2026 dư cung 2027 2,5 tr thùng/ngày (Reuters qua Yahoo); Brent 88,77 ngày 17/12 (Dân trí). next_check retail/refining cập nhật; build_oil |
| `oil.company-quarterly` | dau-khi-31 PLX thêm Q2/26, Q3/26 (BCTC HN qua Vietcap IQ, Q3 công bố 02/11/2026): tồn kho trước dự phòng 20.512,2 / 29.664,3 tỷ; LNST 3.052,2 / 1.363,1 tỷ (khớp VnEconomy 04/11); dự phòng −436,8 / −368,6. Sửa lỗi cũ: tồn kho Q1/26 29.753,9 (số ròng) → 36.266,2 (trước dự phòng); Brent cuối quý tính lại theo EIA/FRED [68,69,61,127,70,116]. dau-khi-32 |
| `oil.bsr-annual` | dau-khi-30 thêm 2025: biên gộp 4,32% = LN gộp 6.113,9 / DT thuần 141.582,1 tỷ (BCTC kiểm toán 2025, công bố 27/03/2026, qua Vietcap IQ; khớp tổng 4 quý oil-financials). |
| `oil.manual-operating` | data/oil/manual.json thêm công suất BSR ~123% thiết kế 9T/2026 (Đại biểu Nhân dân 04/11/2026); build_oil_manual.py 9 ô/9 bằng chứng. Giá mục tiêu CTCK không đưa lên trang theo §45. |

### Dữ liệu WiData (nhiều ngành)

| Mục | Nội dung cập nhật |
|---|---|
| `bank.wi.daily` | wi_ingest: lãi suất huy động 12T (18/12), liên NH ON 2,00% (17/12), OMO hút ròng 13.124 tỷ (17/12), tỷ giá TT 25.725 (18/12), VN10Y 4,506%, P/E VNINDEX 10,49 (18/12), TPDN ngân hàng. Lỗi riêng: gbond_primary_auctions (thiếu cột winning_yield do phiên thất bại), sector_ratio_daily_107 rỗng (v3). |
| `bank.wi.monthly` | Tín dụng T9/2026 +16,81% YoY/+11,69% YTD; huy động T9 +14,09% YoY/+9,53% YTD; tín dụng theo ngành T9; GDP/FX dự báo (MBS 16/12, Vietcap 9/12). Lỗi: macro_forecast_rates_credit thiếu cột scenario (dòng OCBC) → giữ số 22/10. Tiền gửi dân cư/TCKT vẫn T8. build_bank_wi OK; test_bank_wi + test_wi_ingest 26 OK. |
| `steel.wi.monthly` | Merge macro/export_markets (31 sửa làm tròn)/us_hs_steel; thép thô VN & CN, XK tới 2026-11. |
| `steel.wi.daily` | Đầu vào thép ngày tới 2026-12-17 (trước 2026-12-04); CB300 HPG 14,21 (18/12). |
| `materials.wi.steel_brand` | steel_brand_recent tới 18/12; build_material_prices OK nhưng audit FAIL_STALE_SOURCE 10 (nguồn ngoài Wi). |
| `shipping.wi.daily` | macro (11 sửa) + commodity: BDI 3173 (17/12), Brent 88,23 (18/12). sector_ratio 185/309 rỗng (v3) → giữ kho. |
| `seafood.wi.monthly` | macro (5 sửa), commodity, us_eu_imports_vn, us_imports_total; XK thủy sản T11 1.117,7 tr USD; giá cá tra 35 (11/12). |
| `insurance.wi.quarterly` | macro (10 sửa), gbond_10y, ratio_ins tới Q3/2026. sector_fs_recent lỗi (sector_id v3) → giữ kho. |
| `pharma.production.monthly` | Nhập khẩu API/CN/IN lên 2026-11; thuốc & IIP đã 2026-11. build_pharma_production OK, test node pass. |
| `port.wi.portwatch` | portwatch_vn tới 2026-11 (36 sửa), macro_transport (13 sửa), BDI. Id 205629 vẫn 404. |
| `realestate.wi.daily` | TPDN BĐS: dư nợ 11/2026 428.910 tỷ, chậm trả 33.844 tỷ; phát hành tới 12/2026 (tạm tính); lịch đáo hạn 2026/2027; FDI BĐS tới 2026-11; refi 4,5% tới 18/12. Giá xi măng vẫn 2026-10. sector_ratio bỏ qua (v3). |
| `textile.wi.daily` | XNK/SLSX/IIP dệt may tới 2026-11 (21 sửa), bông/sợi/PTA/MEG tới 17-18/12, HS Mỹ tới 2026-10 (20 sửa). mkt_yearly vẫn 2025. sector_ratio bỏ qua (v3). |
| `bank.ai.read` | Viết lại thẻ 'Đọc nhanh' theo số Wi T9/2026 + thị trường tiền tệ 17-18/12; nhãn 'Phân tích AI ngày 18/12/2026'. Bảng TTM giữ Q1-Q2/2026 (Wi chưa có Q3 cho ngành 107). |

### Vận tải biển & Cảng biển

| Mục | Nội dung cập nhật |
|---|---|
| `shipping.rates` | vt-61: thêm cột Affinity 20/11, 27/11, 04/12, 11/12/2026 cho 15 tuyến (TD3C 1.056.208 (13/11) → 849.751 (11/12); TD7 141.063 → 304.098; TC2 14.687 → 28.185) — PDF Affinity Tanker Weekly trên HSN, đã đối chiếu pdftotext. vt-62: HARPEX 2.585 (06/11) → 2.589 (11/12), 1.700 TEU 35.000 → 36.000, 2.500 TEU 47.000 (harperpetersen.com); Supramax TCE 23.806 |
| `shipping.policy` | Bộ luật Hàng hải và Đường thủy (sửa đổi) CHƯA thông qua: Nghị quyết Kỳ họp thứ 2 (thông qua 21/11/2026; LSVN 08/12) chốt xem xét, thông qua tại Kỳ họp thứ 3 (~5/2027); kỳ 2 thông qua 38 luật, không có Bộ luật này. IMO NZF: MEPC 85 (04/12/2026) hoãn lần 2, chỉ có dàn ý 3 trang, kỳ tuân thủ đầu 01/01/2030, phiên bất thường sớm nhất nối lại 15/10/2027 |
| `shipping.hot-news` | +5 bài, +5 sự kiện (ev39–ev43): EU thông qua gói trừng phạt 22 ngày 17/12 (+74 tàu, tổng >735, cấm tàu dầu bảo hiểm tại Nga; trang Ủy ban châu Âu); Hormuz: 160 sự cố tới 14/12 (ENGINE 15/12); PVT ước 11T LNTT ~2.000 tỷ (+43%) (Người Quan Sát 08/12); Nghị quyết Kỳ họp 2 → Bộ luật thông qua Kỳ họp 3; Affinity 11/12. Chủ đề hormuz/sanctions/earnings/c |
| `shipping.hot-topics` | Thêm 1 mốc có ngày + link vào mỗi thẻ vt-t1..t4: Hormuz 160 sự cố tới 14/12 (ENGINE); Suez 1–15/12 thu 373 triệu USD, 726 tàu (Rio Times, theo Cơ quan kênh Suez); EU gói 22 (17/12); CMA CGM đặt 19 tàu 24.000 TEU, orderbook container gần 50% đội tàu (Banchero Costa tuần 50). |
| `shipping.ai.cycle` | vt-02 viết lại số theo PortWatch trong daily-data.js: Hormuz 3,6 lượt/ngày (T9) → 2,7 (T11), 2,9 (1–13/12); Bab el-Mandeb 27,8 (1–18/10) → 26,4 (T11), 27,8 (1–13/12), vẫn ~35% mức 2023; thêm VLCC TD3C 849.751 (−18% w/w), Suez 726 tàu ngày 1–15/12, CMA CGM 19×24.000 TEU. Nhãn 'Phân tích AI ngày 18/12/2026'. Kết luận không đổi (Hormuz đóng, Biển Đỏ h |
| `port.throughput` | cg-12 thêm 3 dòng: Toàn quốc 11T/2026 (ước) >1.140 triệu tấn (+15%), 34,03 triệu TEU (+8%) (Báo Xây dựng 27/11, tin Cục Hàng hải và Đường thủy); Khu vực cảng biển Hải Phòng (Cảng vụ) 9T/2026 90 triệu tấn, 74% KH, +6,7% (Báo Hải Phòng 09/11); Lạch Huyện 01/01–11/12 >24,2 triệu tấn, >3,4 triệu TEU (+47%) (Báo Xây dựng 15/12). chThroughput đã có 11T.  |
| `port.freight` | Mở trang Drewry bằng curl từ máy VN: WCI 17/12/2026 = 4.609 USD/FEU (+6%), Rotterdam 4.869, Genoa 6.670 (+15%), LA 6.316, NY 7.660. Bản CI (data/raw/public/drewry-wci-weekly.json) thiếu Rotterdam/Genoa vì câu gộp → thêm tay vào raw + vá data/port-public-data.js/.json cho tuần 17/12. KPI tĩnh trong HTML 4.429 (29/10) → 4.609 (17/12). Chart/bảng tự l |
| `port.policy-tab` | Rà soát 5 module: 1.2 Cần Giờ khởi công lùi sang 2027 (Thanh Niên 23/11; yêu cầu cũ tháng 10/2026), MSC đòi luồng −18,5 m → sửa insight, legal 'Khởi công', thêm mốc 23/11 và nguồn. 1.3 Bộ luật: thêm Nghị quyết Kỳ họp 2 (chốt thông qua Kỳ họp 3) vào legal/nguồn. 1.1, 2.1, 2.2: số còn đúng, không có văn bản mới. as_of 18/12, build_port_policy.py OK. |
| `port.hot-news` | +4 bài, +4 sự kiện (ev33–36): Lạch Huyện tới 11/12 >3,4 triệu TEU (+47%) và bến 9–12 khởi công; VSC được cấp phép chào bán 187,19 triệu cổ phiếu (1.871,85 tỷ, 1.581,85 tỷ để trả nợ; 17/12); HAH nhận Green View 2.702 TEU, đội tàu 21 chiếc/35.700 TEU; Bộ luật sang Kỳ họp 3. Chủ đề haiphong_oversupply/earnings/code: analyzed_at 18/12. build_port_news. |
| `port.corridors` | Rà soát: Lạch Huyện bến 9–10 'approved' → 'construction' (khởi công 23/11/2026, chủ đầu tư CTCP Đầu tư Cảng Lạch Huyện = Xuân Cầu – PSA, 24.845 tỷ, 4,5 triệu TEU/năm cả bến 9–12; LSVN 25/11); bến 11–12 sửa ghi chú nhà đầu tư (trước ghi 'chưa chọn'). Cần Giờ: thêm mốc khởi công 2027. Các số khác (công suất, độ sâu, sản lượng) không thấy kỳ mới. buil |
| `port.hah` | Đội tàu đã có Green View (21 tàu, 35.700 TEU) — không đổi. Giá thuê thị trường: thêm HARPEX 11/12/2026 (chỉ số 2.589; 1.700 TEU 36.000, 2.500 TEU 47.000, 2.700 TEU 49.000 USD/ngày) và New ConTex 17/12/2026 (1.714 điểm; 1.800 TEU 39.621, 2.500 TEU 41.202). Không có hợp đồng thuê mới/tái ký công bố sau 01/11. NQ HĐQT 26/11 (vay hợp vốn tối đa 121,24  |

### Thép & BĐS/KCN

| Mục | Nội dung cập nhật |
|---|---|
| `steel.policy` | Module 3.1 (th-cs-08): thêm điểm 11T/2026 vốn đầu tư thực hiện từ NSNN 913,7 nghìn tỷ (+20,1%, 77,4% KH; T11 129,3 nghìn tỷ +21,3%) từ báo cáo NSO đăng 03/12/2026; as_of 18/12. Vụ Anh AD0098 đã có sẵn ở module 2.4. Tín hiệu watcher (giải ngân đầu tư công giữa tháng 12 ~87%) là số Bộ Tài chính khác định nghĩa, không đưa vào chart. |
| `steel.capacity-map` | Thêm dự án P_HPG_PN2 Tôn Hòa Phát Hưng Yên mở rộng GĐ2 (construction; tôn mạ 650.000 tấn/năm tổng sau mở rộng, gần 2.400 tỷ, GĐ đầu xong 4/2027; added_product để null, không suy phần tăng) — tin Hòa Phát 17/12/2026; build_steel_capacity.py chạy sạch, ghi changelog + snapshot. |
| `steel.hot-news` | Thêm 4 bài/4 sự kiện: NBS thép thô T11/2026 67,88 tr tấn (-2,9%), 11T 864,01 tr tấn (-3,1%); MOU HPG–POSCO VN 660.000 tấn HRC 2027–2029 (30/11); Tôn Hòa Phát 650.000 tấn/năm (17/12); Anh khởi xướng CBPG thép mạ AD0098 (VietnamPlus 07/12). Cập nhật background/next_check 4 chủ đề; build_steel_news.py sạch. |
| `steel.public.china` | Chạy fetch_mdh_page_table (CISA tới 30/11/2026, không kỳ mới), fetch_gacc_commodity (2026-01..10, hải quan TQ chưa có bảng T11), build_china_steel. Thêm vào public-supplement từ NBS 17/12/2026: cn_crude 67,88; cn_crude_yoy -2,9; cn_pig 61,29; cn_rolled 111,65; cn_coke 38,18; cn_cement 134,24; cn_auto 3,097 (tháng 11/2026), ws_cn_crude/ws_cn_pig cop |
| `steel.hot-topics` | th-t1 thêm mốc 30/11 MOU HPG–POSCO 660.000 tấn HRC; th-t2 thêm 17/12 Tôn Hòa Phát 650.000 tấn/năm; th-t3 thêm 2/12 Anh khởi xướng CBPG thép mạ AD0098 (link gốc). |
| `realestate.hot-news` | Thêm 2 bài/2 sự kiện: Batdongsan ~83% dự án chung cư HN giảm giá rao (đến T11; lãi thả nổi 14–16% theo DKRA) — VnExpress 18/12; Đồng Nai khởi công NOXH Long Bình 1.365 căn, cả năm 16 dự án 14.780 căn — VnExpress 17/12. Cập nhật background gia-nha, noxh; build_realestate_news.py sạch. |
| `realestate.hot-topics` | bds-23 thêm mốc 18/12 (83% dự án chung cư HN giảm giá rao, lãi thả nổi 14–16%); bds-24 thêm mốc 17/12 (Đồng Nai 14.780 căn NOXH 2026). |
| `realestate.infrastructure` | Bảng hạ tầng (bds-48/50): Sân bay Long Thành từ 'Khai thác thương mại 12/2026' → ACV đề xuất lùi: nội địa từ lịch bay mùa đông 2027–2028 (~31/10/2027), quốc tế sau nghiệm thu GĐ1 + 9–12 tháng chạy thử; trạng thái 'Đề xuất lùi, chưa có quyết định' (VnEconomy 09/12/2026). Vành đai 3 (mốc 30/12) và đường sắt tốc độ cao chưa kiểm được. |

### Dệt may · Thủy sản · Tôm · Nông nghiệp · Chăn nuôi · Đường

| Mục | Nội dung cập nhật |
|---|---|
| `textile.hot-news` | Thêm 8 bài gốc (a33–a40), 4 sự kiện: ev30 Tuyên bố chung ART Việt–Mỹ 14/12/2026 (Nhà Trắng; Vinatex dự báo thuế dệt may ~20%); ev31 XK 11T/2026: VITIC 44,54 tỷ USD +4,17% (T11 3,87 tỷ, +8,02% YoY), VITAS 43,61 tỷ +4,3%, Vinatex 45,5 tỷ (ghi nguồn từng số); ev32 OTEXA 10T/2026 (TBS 09/12); ev33 Nike Q2 FY27 + Inditex 9T. Cập nhật next_check chủ đề u |
| `textile.policy-tab` | Rà soát 6 module. Sửa: 3.1/3.2 lương 2027 từ 'dự thảo' → NĐ 399/2026/NĐ-CP (ký 2/11/2026, hiệu lực 1/1/2027, vùng I 5,70tr, +310–390k, BQ 7,8%; Nhân Dân 03/11); 1.1/3.2 thêm Tuyên bố chung ART 14/12/2026 (Nhà Trắng) và đề xuất Mục 301 dư thừa công suất tối đa 35% (điều trần 25/1, quyết định ≤11/3/2027); 2.2 Mỹ PTY sơ bộ 2,67–22,82% → kết luận cuối  |
| `textile.orders-brands` | orders.json + chart chBrands (dm-28), bảng, insight AI 18/12: Nike Q1 FY27 (−3%/−4%) → Q2 FY27 tồn kho 7,5 tỷ USD −3%, DT −11% (PR 17/12/2026); Adidas Q2 (+13/+13) → Q3/2026 tồn kho 5.739 tr EUR +5%, DT +9% (PR 29/10); Inditex H1 (+9,3/+7,6) → 9T FY26 tồn kho 5.102 tr EUR +13,4%, DT +8,4% (Modaes 02/12); Gap Q2 (0/−2) → Q3 FY26 2.305 tr USD −6%, DT |
| `textile.trade-tariff` | OTEXA 10T/2026 (TBS 09/12, Textile Focus 10/12, số khớp nhau): tổng NK may mặc Mỹ 63,61 tỷ USD −4,59% (lượng −6,35%, đơn giá +1,87%); VN 14,26 tỷ +0,62% (thị phần tự tính 22,4%), TQ 7,78 tỷ −18,08% (12,2%), Bangladesh 6,92 tỷ −2,29% (10,88%), Ấn Độ 3,38 tỷ −23,12% (5,3%). Thêm cột 10T/2026 vào chUsShare (dm-20), thay bảng 8T bằng 10T. trade.json: t |
| `textile.policy` | dm-15: thêm dòng NĐ 399/2026/NĐ-CP (lương 2027, vùng I 5,70tr, hiệu lực 1/1/2027). dm-18: lương 2027 đổi 'dự thảo' → đã ban hành; thêm mốc 14/12/2026 (ART) và 25/1→11/3/2027 (Mục 301 dư thừa công suất). dm-16: Mỹ PTY sơ bộ → kết luận cuối DOC 10/2021 (STK 2,58%, khác 22,36%; Bộ Công Thương 29/10/2021). policy.json: thêm min_wage_2027 (value_chain,  |
| `seafood.trade` | VASEP 10T→11T/2026. chVasep: tôm 4,22→4,6 tỷ USD (+8,1%, VASEP 17/12), cá tra 2,0→2,2 tỷ (+10%, VASEP 15/12), cá ngừ 817→~902 triệu (+7%, VASEP 16/12); bảng: tổng 10,459→11,5 tỷ (+11,7%), T11 ước 1,1 tỷ (+13,2%) (TTXVN/SKĐS 08/12 dẫn VASEP). chMkt2: TQ 2,62→~2,9 tỷ (+28,6%), Mỹ 1,63→~1,8 (đi ngang), ASEAN 722→~805 triệu (+21,3%). Cá tra theo TT 11T |
| `seafood.hot-news` | news.json updated_at 11/12→18/12: +2 bài VASEP (cá tra 11T 15/12; tôm 11T 17/12), +2 sự kiện ev38 (cá tra 11T, Mỹ T11 +33%), ev39 (tôm 11T +8,1%); cập nhật background/next_check chủ đề china_shift_pang, china_shift_shrimp. build_seafood_news.py chạy sạch (38 bài, 39 sự kiện, 10 chủ đề). |
| `_extra.pang-duty-POR22` | Ngoài danh sách giao (không có mục queue): cá tra CBPG POR22 (8/2024–7/2025) SƠ BỘ FR 2026-23257 đăng 16/11/2026 (đọc bản govinfo): Nam Việt 2,61; Biên Đông 0,89; IDI, NTSF +4 DN mức riêng 1,28 USD/kg; rút 117 DN. Thêm dòng bảng ts-42, RECENT/ghi chú legal-config, sửa 'chưa có văn bản POR22' ở Ca-tra và Tom, lịch '~05/2027'. Mức áp dụng (chart POR2 |
| `agri.seed` | Thêm 29 dòng: NSO_NOV26 (Báo cáo KTXH T11/2026, đăng 03/12/2026): lúa mùa đến 20/11 gieo 1.442,9 nghìn ha, thu hoạch 1.354,9 nghìn ha (93,9%, −3,0% so cùng kỳ; trước: 69,7% đến 20/10), NS 53,8 tạ/ha, SL >7,7 triệu tấn; thu đông 709,2 nghìn ha; thủy sản 11T 9.725,9 nghìn tấn (+4,0%), T11 875,4; gỗ 11T 24.414,6 nghìn m3 (+6,0%); rừng trồng 280,3 nghì |
| `agri.hot-news` | Thêm 4 bài (NSO T11 03/12; Báo Chính phủ 04/12; Ủy ban châu Âu 15/12 EUDR; GMA 15/12 Philippines nhập 5,36 triệu tấn gạo đến 10/12) và 5 sự kiện ev18–ev22; cập nhật nền chủ đề production/rice/coffee/export; updated_at 18/12/2026; build_agri_news: 15 bài, 22 sự kiện. |
| `agri.policy-tab` | Rà 7 module: EUDR (3.1) xác nhận ngày áp dụng 30/12/2026 (lớn, vừa)/30/6/2027 (nhỏ) theo trang EUDR và tin DG ENV 15/12/2026, thêm dòng tình trạng 12/2026 + nguồn; Philippines (2.1) thêm nhập khẩu 5,36 triệu tấn đến 10/12/2026, ước cả năm 5,6–5,7 triệu tấn (GMA 15/12, dẫn DA/BPI). Thuế nhập gạo Philippines quý IV/2026, Đề án 1 triệu ha (mở rộng 1,6 |
| `livestock.nso.supply` | Tổng đàn heo cuối T11/2026: +5,4% so cùng kỳ (trước: T10 +5,1%). Số của NSO (Báo cáo KT-XH T11, đăng 03/12/2026) nhưng lấy qua Báo Đại Đoàn Kết 04/12/2026 https://daidoanket.vn/chan-nuoi-thuy-san-tang-truong-bao-dam-nguon-cung-dip-cuoi-nam.html, vì tệp docx/xlsx/pdf của NSO trả 404 khi tải bằng curl và WebFetch. Đối chiếu: số thủy sản T11 trong cùn |
| `livestock.moit.import` | HS 0203 lũy kế 10T/2026 (bản tin Bộ Công Thương ra ngày 30/11/2026, PDF ...30_11_2026_a7f04.pdf): 130,6 nghìn tấn, 288,46 triệu USD (bản tin ghi −3,5% lượng, −20,5% trị giá), giá bình quân 2.207 USD/tấn, đối soát 288,46/130,6 = 2.209 USD/tấn. Xuất xứ: Brazil 34,12%, Nga 26,27%, Tây Ban Nha 22,88%, Đức 5,49%, khác 11,24%. Trước đó trang chỉ có 8T, Q |
| `livestock.hot-news` | news.json thêm 4 bài a33–a36 và 4 sự kiện ev31–ev34: MOIT 30/11 (giá heo cuối T11: Bắc 53.000, Trung 55.000, Nam 56.000 đ/kg, cùng +6.000); Đại Đoàn Kết 04/12 (đàn heo T11 +5,4%); Báo Văn hóa 14/12 (cả nước 48.000–54.000 đ/kg); Tạp chí Chăn nuôi VN 18/12 (50.000–53.000 đ/kg; ổ dịch ASF năm 2026 −40%, heo tiêu hủy −83%). Đã cập nhật background/next_ |
| `livestock.hot-topics` | Khối cn-t1 lấy số động từ hog-prices.json; ngày 18/12/2026 chuỗi Báo Hà Tĩnh đã có số mới nhất: Bắc 52.250, Trung 51.200, Nam 51.500 đ/kg. Đã thêm mốc tháng 12 có ngày và link vào chủ đề hog_cycle trong news.json: 30/11, 13–14/12, 18/12. Không sửa snapshot tĩnh dự phòng. Các bài báo 'giá heo 17–18/12' của baoquocte và thoibaotaichinh là năm 2025 (đ |
| `livestock.policy` | Không thấy văn bản trung ương mới tháng 12/2026 về thuế ngô, khô đậu, GTGT thức ăn hay ASF (đã tìm trên web; Bộ Tài chính vẫn ở giai đoạn phương án). Đã thêm vào liveTimeline (cn-52) một mốc sự kiện dịch bệnh ngày 18/12/2026: ASF năm 2026 ổ dịch −40%, tiêu hủy −83%; LMLM +70%, viêm da nổi cục +34% (Hội Chăn nuôi VN, nhachannuoi.vn 18/12/2026). |
| `livestock.policy-tab` | Module 3.2 (cn-cs-06) đổi từ 8T sang 10T/2026: 130.600 tấn; Brazil 45,1→34,12; Nga 21,24→26,27; EU (Tây Ban Nha + Đức) 24,45→28,37; Khác 9,21→11,24. Đã sửa insight, explain, pitfall (ghi rõ số lũy kế lệch nhau), thêm nguồn bản tin 30/11/2026, as_of 2026-12-02→2026-12-18. Các module thuế (1.1, 1.2, 3.1), 2.2 và 3.3 không có văn bản mới → giữ nguyên. |
| `sugar.trade` | Ước tính đường lậu thêm 2026* = 900 nghìn tấn (điểm giữa 800.000–1 triệu tấn, Chủ tịch VSSA, Tiền Phong 13/12/2026; ghi lệch nguồn: 2,7 triệu tấn 2023–2025). TRQ (sugar-17): thêm đấu giá bổ sung 64.000 tấn, giá khởi điểm 2,3 triệu đ/tấn, phiên 31/12/2026, hiệu lực đến 31/3/2027 (MOIT 10/12/2026). HFCS giữ 10T/2026 (205,9 nghìn tấn) — chưa tìm thấy  |
| `sugar.hot-news` | Thêm 2 bài (MOIT 10/12, Tiền Phong 13/12), 2 sự kiện sg27 (đấu giá bổ sung 64.000 tấn) và sg28 (VSSA kiến nghị không nhập thêm; 0,8–1 triệu tấn đường lậu; giá 25/26 = 68% khu vực); cập nhật background/next_check chủ đề gia-trong-nuoc, phong-ve; build_sugar_news.py: 28 bài, 28 sự kiện, 6 chủ đề. |
| `sugar.ai.cycle` | sugar-02 viết lại: SB=F 16/12/2026 17,55 c/lb (daily-data.js), +32% từ đáy 13,31 (17/4/2026), −17% so đỉnh năm 21,13 (15/10/2026), −37% so đỉnh 27,95 (6/11/2023); WB T11 17,7 giữ nguyên; thêm đường lậu 0,8–1 triệu tấn và hạn ngạch bổ sung 64.000 tấn. Nhãn 'Phân tích AI ngày 18/12/2026'. JS nhúng parse OK; test_cycle_sugar, test_sugar_policy đạt (te |

### Sữa · Bia · Ô tô–xe máy

| Mục | Nội dung cập nhật |
|---|---|
| `auto.hot-news` | Thêm 2 bài/2 sự kiện: Hyundai Thành Công T11/2026 3.837 xe (+12,1% m/m), lũy kế 42.671 xe (thitruongtaichinhtiente.vn 11/12/2026); VinFast T11/2026 19.435 ô tô điện, lũy kế 11T 220.028 xe, VF 2 dẫn đầu 5.330 xe (VnReview 11/12/2026 dẫn công bố VinFast, chưa thấy thông cáo gốc). VAMA T11 đã có từ trước (ev18). updated_at 18/12; next_check market/ev- |
| `dairy.hot-news` | Thêm phiên GDT 418 (16/12/2026): chỉ số -3% (mức 1163), giá bình quân 3.902 USD/tấn, WMP 3.743 (-3,3%), SMP 3.981 (-4,3%), bơ 3.843 USD/tấn (-2,6%, thấp nhất từ 11/2020), bán 34.439 tấn; nguồn newswire.co.nz 16/12/2026 (Farmers Weekly ghi WMP 3.715 – lệch, dùng số newswire). next_check gdt → phiên 5/1/2027. build_dairy_news.py sạch, node --check OK |
| `auto.hot-topics` | Thẻ oto-t1 đã bị auto-news.js dời vào details ẩn; nội dung chủ đề sống ở topics trong data/auto/news.json – đã cập nhật background/next_check của 'market' và 'ev-shift' (Hyundai, VinFast tháng 11). Không sửa O-to-xe-may/index.html. |
| `dairy.hot-topics` | Thẻ sua-t1 đã chuyển vào topics news.json (dairy-news.js); cập nhật topic gdt (background + next_check: giảm 3,6% ngày 1/12 và 3% ngày 16/12). Số VNM 9T trong thẻ vẫn là kỳ mới nhất (Q4 chưa công bố). Không sửa Sua/index.html. |
| `beer.input` | FRED/IMF thêm kỳ 11/2026 (python scripts/build_beer_input.py --fetch, 18/12/2026): lúa mạch 125,75 (T10) → 124,29 USD/t (T11); nhôm 3.060,9 → 3.091,6 USD/t; gạo 467,0 → 460,14 (IMF sửa T10) → 438,52 (T11); đường 20,22 → 18,19 US cent/lb (T11). Tỷ giá NHNN giữ đến 11/2026 (25.642,55) — T12 chưa hết tháng, nhập tay qua WiData. Malt HS1107 Comtrade: V |
| `dairy.market` | World Bank WDI cập nhật 16/12/2026: thêm năm 2025 — dân số 101.598.527 người (2024: 100.987.686), GDP/người 5.066,0 USD (2024: 4.716,7). Tỷ suất sinh thô 2025 WDI vẫn null; TFR 2025 không kiểm được (API WB chặn WAF) nên giữ nguyên. OECD-FAO, NielsenIQ (BCTN VNM 2025), doanh thu VNM 2025 đã có. LƯU Ý: tests/test_dairy_market.py dòng 40 cố định last_ |
| `auto.sales` | VAMA T11/2026 (thư bìa gốc vama.org.vn, Cover Letter Sales report November 2026): toàn thị trường 26.601 xe (T10: 28.957), du lịch 19.621, thương mại 6.563, chuyên dụng 417; CKD 11.549, CBU 15.052. VAMA đính chính T10: xe thương mại 9.698 → 7.698 (tổng 28.957 không đổi, bản CBU/ mới). Hyundai TC T11/2026 3.837 xe (thanhcong.vn 11/12/2026; Tucson 80 |
| `auto.market` | Phần VAMA của mục này nằm trong data/auto-sales.js (xem auto.sales: VAMA T11/2026 26.601 xe). Khối Ban-le (chRetailMix/chStores, MWG/FRT/PNJ) không thuộc trang Ô tô; không sửa. |

### Hàng không · Viễn thông · Nhựa · Cao su · Phân bón · Xút–clo · VLXD

| Mục | Nội dung cập nhật |
|---|---|
| `aviation.caa` | Thêm kỳ 11T/2026 (period_end 2026-11-30): khách qua cảng total 110,4 (10T) → 121,5 triệu lượt, +10,8% (Báo Xây dựng 15/12/2026 dẫn Cục HK; Thanh Niên 14/12 ghi 121,6); intl 42,8 → 47,4 triệu, +11,6% (Thanh Niên 14/12); hàng hóa qua cảng total 1.600 → 1.800 nghìn tấn, +10,5% (Thanh Niên 14/12, bài không ghi nguồn số). Chưa có bài 11 tháng gốc trên c |
| `aviation.documents` | IATA Fuel Monitor tuần đến 11/12/2026: toàn cầu 154,76 → 130,86 USD/thùng (−9,5% w/w, +45,4% so bình quân năm trước), châu Á 127,14, Brent 97,77, crack 33,09 (extra.iata). Thẻ hk-t1 (giá EIA 15/12: 2,71 USD/gal, −39,5% so BQ T10; IATA 11/12), hk-t2 (thêm 11T khách quốc tế qua cảng, VNA 11T), hk-t3 (sửa tiêu đề sai 'chưa khai thác trong 2026' → dự k |
| `aviation.hot-news` | Thêm 7 bài (a36–a42, 04–17/12/2026: Cục HK Tết 41.000 chuyến; Báo Xây dựng 11T 121,5 triệu; Thanh Niên 11T; VNA 11T; Cục HK slot Nội Bài Tết; KKT đặc biệt Long Thành 138-KL/TW; SPA 58 tàu 2027), 5 sự kiện ev30–ev34, cập nhật background/next_check 4 chủ đề (tet, share, longthanh, fleet). build_aviation_news.py: 40 bài, 34 sự kiện, 6 chủ đề. |
| `aviation.policy-tab` | Không có văn bản mới (chưa thấy nghị quyết gia hạn ưu đãi thuế nhiên liệu bay sang 2027; giá dịch vụ Long Thành, giá trần vé không đổi). Cập nhật số: 1.1 IATA 154,76 → 130,86 USD/thùng (tuần 11/12); 3.2 khách quốc tế đến bằng đường không 10T 16,25 → 11T 17,91 triệu (+10,7%; 11T/2024 13,38, 11T/2025 16,18; NSO cộng tháng, khớp số 10T cũ). as_of 2026 |
| `telecom.industry-manual` | Thuê bao 5G toàn quốc: 27,2 triệu (8/2026) → thêm điểm 28 triệu (10/2026, số tròn, status estimate), nguồn Báo Pháp luật 4/11/2026 tường thuật họp báo thường kỳ tháng 10/2026 Bộ KH&CN (https://baophapluat.vn/xuat-khau-phan-cung-dien-tu-dat-hon-30-6-ty-usd-tang-108.html). Thêm sự kiện: Amazon Kuiper Việt Nam được cấp phép mạng viễn thông dùng riêng  |
| `plastic.customs` | Hải quan sơ bộ T11/2026 (biểu 2X/2N, đăng 04/12/2026, https://files.customs.gov.vn/CustomsCMS/TONG_CUC/2026/12/4/2026-t11-2x(vn-sb).pdf và ...-2n(vn-sb).pdf). Kỳ 10T/2026 → 11T/2026: NK chất dẻo nguyên liệu 7.996,5 → 8.907,5 nghìn tấn (lượng +1,7%, trị giá 12,99 tỷ USD +13,9%; giá BQ 1.445 → 1.458 USD/t); XK chất dẻo nguyên liệu 2.225,8 → 2.367,9 n |
| `plastic.hot-topics` | nh-t1: NK chất dẻo 11T/2026 8,91 triệu tấn, +1,7% lượng, +13,9% trị giá, giá BQ 1.458 USD/t (link biểu 2N T11). nh-t2: thêm dòng XK sản phẩm nhựa 11T/2026 7,68 tỷ USD +13,4% (Hải quan sơ bộ 04/12/2026). nh-t3 (tự vệ PET Anh): giữ nguyên, chưa thấy quyết định cuối của Anh (TRA chỉ có kết luận sơ bộ 23/10; S&P 07/12 làm rõ phạm vi, bài 403). Footer c |
| `plastic.hot-news` | Thêm a20, a21 (biểu Hải quan T11/2026, 04/12/2026) và ev19 (NK chất dẻo 11T 8.907.529 tấn, lượng +1,7%; T11 910.393 tấn, giá BQ ~1.577 USD/t Finsuccess tính), ev20 (XK sản phẩm nhựa 11T 7,68 tỷ USD +13,4%; T11 736,0 tr USD −2,2% m/m), ev21 (XK chất dẻo nguyên liệu 11T 2.367.902 tấn, 2,97 tỷ USD +38,3%). Sửa background/next_check chủ đề long-son, sp |
| `plastic.policy-tab` | Không có văn bản pháp lý mới cần sửa (tự vệ PET Anh vẫn là đề xuất; không thấy cập nhật Mục 301). Cập nhật số: module 3.1 giải ngân đầu tư công thêm 26/11 (775,4 nghìn tỷ) và 03/12/2026 (823,0 nghìn tỷ = 85% kế hoạch TTg giao 968,8 nghìn tỷ) theo Thời báo Tài chính VN 10/12/2026; module 1.1 giá nhập BQ 1.445 → 1.458 USD/t (11T/2026), NK 8,91 triệu  |
| `rubber.manual.company` | DPR báo cáo SXKD tháng 11/2026 (PDF ký 07/12, đăng 08/12/2026, https://doruco.com.vn/tin-tuc/bao-cao-uoc-thuc-hien-11-thang-nam-2026/): thêm kỳ 2026-11 – khai thác 1.642 t, thu mua 421 t, tiêu thụ 564,54 t, giá BQ 69,44 tr/t (T10 64,57), XK 2.805 USD/t, LNTT tháng 17.958 tr; lũy kế 11T sản lượng 13.462,5 t, LNTT 462.058 tr, tồn kho 2.431,57 t. Ghi  |
| `rubber.manual.demand` | Thêm: SHFE RU phiếu kho 27/11 36.650, 04/12 36.820, 11/12 38.720 t (tổng 46.541/53.874/55.637); INE 20号胶 3.629/3.628/3.628 t, phiếu kho nhà máy 11/12 6.048 t (shfe.com.cn weeklystock); xe thương mại TQ T11/2026 37,2 vạn (-5,1%), 11T 403,5 vạn (+4,2%) (MIIT 10/12); Malaysia T10/2026 sản lượng 22.376 t, tồn kho 117.918 t (T9 sửa 142.521), XK 33.870 t |
| `rubber.hot-news` | Thêm 5 bài/5 sự kiện (a34–a38, ev45–ev49): giá 14/12 (Thời báo Tài chính, TSR20 259,70 cent, SHFE 19.905 NDT/t), DPR T11/2026 (doruco 08/12), MIIT xe T11 (10/12), DOSM T10 (10/12), ANRPC T10 (27/11). Cập nhật background/next_check chủ đề price, supply, demand, companies; build_rubber_news.py sạch: 38 bài, 48 sự kiện, 7 chủ đề. |

### Xây dựng · Bảo hiểm · Bán lẻ · Dược

| Mục | Nội dung cập nhật |
|---|---|
| `construction.disbursement` | Giải ngân ĐTC 11T/2026 (đến 30/11): 809.386,1 tỷ = 83,5% KH TTg giao 968.789,4 tỷ (BC 973/BC-BTC 01/12/2026; +22,9 điểm %, +256.135,7 tỷ so cùng kỳ; cùng kỳ 553.250 tỷ/60,6%). Thêm mốc 03/12 823.016,8 tỷ (85%) và 10/12 841.959,5 tỷ (86,9%, TBTCVN 17/12). Cập nhật bảng + chart chPubPlan (9T→11T, KH 1.022,6→968,8), WEEK, insight xd-42/xd-43, đoạn xd- |
| `construction.policy` | Luật Đấu thầu 60/2026/QH16: QH thông qua 21/11/2026, công bố 11/12/2026, hiệu lực 01/03/2027 thay Luật 22/2023 (mở rộng chỉ định thầu, thêm đàm phán cạnh tranh) — thêm vào module 2.2 (gantt, legal, nguồn Báo Đấu thầu), as_of 18/12/2026; build_construction_policy.py OK. Không thấy văn bản CBPG thép/clinker mới (chưa rà sâu trav.gov.vn). |
| `construction.hot-topics` | hub.json: +4 bài (TBTCVN 17/12, Báo Đấu thầu 11/12 x2, VietnamPlus 30/10), +3 sự kiện (giải ngân 10/12 86,9%; Long Thành khai thác 24/12; Luật Đấu thầu 60/2026); sửa thesis/next_check chủ đề disbursement và rail-airport; build_construction_hub.py sạch (31 tin). |
| `insurance.market` | 11T/2026 (Bộ Tài chính qua Tạp chí KTTC 03/12/2026): tổng phí 218.186 tỷ (+3,39%), PNT 91.968 tỷ (+15,39%), NT 126.218 tỷ (−3,89%), chi trả 101.839 tỷ (+13,14%; NT 72.912 tỷ +11,5%), tài sản ~1,22 triệu tỷ (+9,68%), dự phòng 804.159 tỷ (+11,28%), đầu tư ~1,07 triệu tỷ (+12,78%). Cập nhật chMarket (9T→11T), bh-02, bh-21, bh-22, bh-32 + evidence. bh- |
| `insurance.policy` | bh-50 thêm NĐ 97/2026/NĐ-CP (sửa NĐ 46/2023, ký 31/03/2026; vốn tối thiểu PNT/sức khỏe 400 tỷ, tái BH tổng hợp 1.400 tỷ; LSVN 26/04/2026 + LuatVietnam EN) và dự thảo NĐ sửa NĐ 174/2024 & 46/2023 (VCCI 09/11/2026, dự kiến trình CP 12/2026). Không thấy văn bản bảo hiểm mới ban hành 11–12/2026. |
| `retail.market` | bl-13 cơ cấu tổng mức bán lẻ 9T→11T/2026: tổng 7.343,0 nghìn tỷ (+13,9%; loại trừ giá +8,4%), hàng hóa 5.522,6 (+13,2%), lưu trú-ăn uống 938 (+17,3%), dịch vụ khác 785,3 (+14,2%), lữ hành 97,1 (+18,5%) — NSO báo cáo T11 (nso.gov.vn), VietnamPlus 06/12, Thương hiệu & Công luận 06/12. bl-14 số cửa hàng: BHX 3.904→4.626, ĐMX 1.998→2.000, TGDĐ 919→921, |
| `retail.hot-news` | Rà soát: news.json đã có tới 07/12 (NSO 11T, ĐMX 11T, BHX 4.613). Thêm a30/ev29 MWG 11T (185.040 tỷ, +30%, 8.588 cửa hàng; DN&PL 14/12/2026); updated_at 18/12; build_retail_news.py chạy sạch (30 bài, 29 sự kiện). |
| `pharma.hot-news` | Thêm 3 bài/2 sự kiện: BHYT 11T/2026 ≈187 triệu lượt (+5,27%), chi phí KCB ≈166.814 tỷ (Báo cáo KT-XH T11 Bộ Tài chính qua thitruongtaichinhtiente.vn 04/12/2026); Bộ Y tế: thông tư phương pháp xác định giá bán buôn thuốc trình trước 10/01/2027, giá bán buôn dự kiến công bố trước khi bán lô đầu (VietTimes 09/12 và 11/12/2026). Cập nhật chủ đề bhyt, p |
| `pharma.market` | duoc-05: BHYT 9T (>133.300 tỷ, 148 triệu lượt) → 11T/2026 ≈166.814 tỷ (≈100% cả năm 2025), ≈187 triệu lượt (+5,27%); dòng Đọc nhanh cập nhật. duoc-13: thêm mốc Cục QLD 2025 = 8 tỷ USD, 2026 ước 8,8 tỷ USD (≈231.000 tỷ đồng) (Đại Đoàn Kết 07/12/2026), chart chMarket + bảng + lưu ý. duoc-20 Long Châu: không có kỳ mới sau 9T (2.741 nhà thuốc đã có tro |
| `pharma.policy` | Module 3.1 (Chi quỹ BHYT): thêm cột 11T/2026 = 166.814 tỷ (evidence bhyt-11t2026), sửa insight. Module 1.1: thêm dòng 'Sửa đổi 2026' (luật sửa 6 luật thông qua 21/11/2026, hiệu lực 01/03/2027; thông tư phương pháp giá bán buôn trình trước 10/01/2027) + 2 nguồn VietTimes. as_of 2026-12-18; build_pharma_policy.py OK; tests/test_pharma_policy.py pass. |
| `pharma.calendar` | duoc-51: thêm mốc 'Trước 10/01/2027' (trình thông tư phương pháp xác định giá bán buôn) và '01/03/2027' (luật sửa đổi Luật Dược/BHYT hiệu lực); mốc Quý I/2027 so với 11T/2026 ≈166.814 tỷ. Các mốc đã qua đã ghi 'đã áp dụng'; T12/2026 kết quả thầu tập trung vẫn chưa xác nhận (giữ). Ngày rà soát trang 09/11 → 18/12/2026. |

## 6. Đã kiểm, nguồn chưa có kỳ mới

| Mục | Ghi chú |
|---|---|
| `power.company-quarterly` | data/company-quarterly.json (captured 18/12/2026) đã có Q3/2026 đủ 18 mã điện (POW…GEX), missing không có mã điện. Q4/2026 chưa đến hạn công bố (cuối 01/2027). |
| `power.industry-financials` | data/power-financials.json built 18/12/2026, kỳ đến 2026Q3 cho cả 20 mã, stale rỗng. |
| `power.overview-content` | Nội dung định tính (bản đồ ngành, chuỗi giá trị); không thấy số kỳ cũ (9T/2026…) trong data/power-overview.json. Cần người dùng duyệt nội dung, không có tài liệu nguồn mới để sửa. |
| `power.enso` | ONI mới nhất NOAA công bố là SON 2026 = 2,73 (latest_observation 2026-10-31 là tháng giữa mùa SON), daily-data đã có. OND 2026 ra đầu 01/2027. Niño 3.4 tuần đã đến 09/12/2026. |
| `power.gso-output` | data/raw/wi/gso-power-output.json đã có tháng 11/2026 (27,64 tỷ kWh, lấy 09/12). |
| `power.market-fmp` | FMP đã đến T11/2026 (PV Power thông cáo T11, kiểm 16/12). FMP T12 và CAN 2027 chưa có. |
| `power.capacity` | Chưa có công suất đặt 2026 theo nguồn. Chỉ có tổng 93.435 MW tại 15/7/2026 (VCCI 16/10/2026 dẫn Bộ Công Thương), không đủ để thay chart cuối 2025 theo nguồn. |
| `power.evn-monthly` | Phạm vi 2017–2024 (báo cáo tháng EVN), kỳ mới nhất 2024-12 từ EVN Annual Report; không có tài liệu mới trong phạm vi. |
| `power.electricity-consumption` | Chạy scripts/electricity_consumption/build.py (online): evn_news 0 bài mới, 'Đã ghi: không đổi'. |
| `oil.vn-production` | Chuỗi tháng data/oil-output.js đã tới 11/2026 (ước tính NSO công bố 03/12/2026, qua Dữ Liệu Kinh Tế; build 08/12): T11 dầu 752,13 nghìn tấn (+5,0%), khí 562,1 tr m³ (+11,2%); 11T/2026 dầu 8,176 tr tấn (+9,47%), khí 5,907 tỷ m³ (+8,91%); test_oil_outp |
| `oil.jodi` | Tải primaryyear2026.csv JODI 18/12/2026 (8,5 MB): chưa có kỳ 2026-10 cho SA/KW (CRUDEOIL TOTEXPSB KBD); kỳ mới nhất vẫn 09/2026 (Saudi 5,38, Kuwait 1,10). update_daily.py không chạy được trên Windows (fcntl) → để CI chạy khi JODI phát hành (~20/12). |
| `oil.industry-financials` | data/oil-financials.json build 18/12/2026 (CI): 12 mã đủ 2026Q3 mọi chỉ tiêu, không null, stale rỗng. |
| `oil.pvd-rigs` | Dữ liệu tới 04/12/2026 (Idemitsu, Zarubezhneft, hiệu suất 91% Q3/2026); CBTT PVD đến 18/12 chỉ có giao dịch người liên quan, không có hợp đồng giàn mới. |
| `port.policy` | Không thấy văn bản mới (Thông tư/Quyết định) về khung giá bốc dỡ, phí hạ tầng cảng biển TP.HCM, quy hoạch cảng trong 12/2026; QĐ 2506/QĐ-BXD (01/02/2026) và NQ 12/2026/NQ-HĐND vẫn là mới nhất. cg-06/20/21 giữ nguyên. |
| `steel.docs.hpg-volume` | Chart chHpgVol theo quý, đã có Q3/2026. Q4 chỉ có khi Hòa Phát công bố cả năm (đầu 1/2027); không tìm thấy công bố sản lượng tháng 11/2026 trên hoaphat.com.vn/tin-tuc. |
| `steel.docs.vsa-hrc` | VSA chưa công bố 11T/2026 (mới có 10T: SX 31,07 tr tấn, bán 31,12 tr tấn, không có lũy kế HRC bán hàng); quý 4 chưa có. Giữ ytd 9T/2026. |
| `steel.docs.hrc-monitor` | Không tìm được giá chào HRC Hòa Phát/Formosa mới (giao 1–2/2027) hay giá CFR mới sau 27/11 có bài gốc mở được; hết hạn mức WebSearch trước khi tìm thêm. MOU POSCO đã ghi ở tin/chủ đề. |
| `realestate.kcn-broker` | Không tìm thấy báo cáo ngành KCN mới của CTCK sau 26/11; hết hạn mức WebSearch nên chưa rà hết. Kết quả ký mới cả năm 2026 của KBC/SIP/NTC/LHG chỉ có khi BCTC Q4 (cuối 1/2027). |
| `realestate.kcn-quarterly` | Trang đã có Q3/2026; báo cáo Q4/2026 của C&W/JLL/CBRE thường ra đầu tháng 1/2027. |
| `realestate.fdi-projects` | fetch_fia.py: trang FIA (fia.mof.gov.vn) mở được nhưng mới đăng tới báo cáo 8T/2026 (11/09/2026) → không có kỳ mới. Trên Windows script lỗi: pdftotext xuất Latin1 (cần '-enc UTF-8') và sau khi ép UTF-8 thì parse sai số (realized 2.0, RE 52.0) → đã kh |
| `realestate.policy` | Không thấy văn bản BĐS mới có số hiệu trong RSS baochinhphu/vneconomy/cafef 07–18/12 (chỉ tin chủ trương: TP.HCM mời DN thí điểm nhà ở thương mại, Bộ Quốc phòng đề nghị 41 vị trí đất). Bảng giá đất 2027 các tỉnh chưa rà được (hết WebSearch). |
| `shrimp.policy-tab` | Đã quét Federal Register API (ITA, Vietnam/shrimp, từ 15/10/2026): không có văn bản tôm VN mới sau FR 2026-22660 (cuối POR 2024-2025, 06/11/2026, đã có). CVD C-552-829 không có văn bản mới. Chỉ đổi as_of 02/12→18/12 (ngày kiểm); build_shrimp_policy.p |
| `seafood.shrimp.market` | Không dùng WiData. FRED EXJPUS/EXUSEU làm mới (--fetch). BCE Ecuador thêm 2026-10 = 809,27 triệu USD (IEM m2097, 2024-01..2026-09 không đổi) vào data/shrimp/ecuador_exports.json nhưng chart chỉ dùng CNA nên trang không đổi. NOAA FOSS đang trả 'Dummy  |
| `seafood.group-margin` | Chart tự tính từ data/company-quarterly.js: quý mới nhất Q3/2026 cho VHC, ANV, IDI, FMC, CMX, ASM (captured 18/12/2026); BCTC Q4/2026 chưa công bố (cuối 01/2027). MPC vẫn chưa có BCTC quý trong bộ dữ liệu. |
| `sugar.crop` | Niên vụ 2025/26 (13,586 triệu tấn mía ép) đã có; vụ 2026/27 mới vào ép (Tiền Phong 13/12), chưa có số chốt vụ, diện tích hay giá mía bình quân toàn quốc mới. Bài Thuonghieucongluan vẫn không tìm được bản gốc. |
| `beer.hot-news` | Không tìm thấy bài thực chất mới về bia sau 28/11/2026 (chỉ tin giải thưởng Sabeco CSI 9/12 và lịch chốt cổ tức SAB 30% đã có ở a24). Hết quota WebSearch trước khi rà thêm (Heineken/Habeco/giá bia Tết 2027). |
| `beer.hot-topics` | Thẻ bia-t1 đã chuyển vào topics news.json; không có số mới (thuế TTĐB 70% từ 1/1/2027 đã có; SAB/BHN quý IV chưa công bố). |
| `beer.demand` | Sản lượng NSO cả năm đã có 2025 (4.601,87 triệu lít). Kirin 'Global Beer Consumption by Country in 2025' chưa công bố (thường 19–23/12; bản mới nhất 22/12/2025 cho năm 2024). UN Comtrade HS2203 Việt Nam 2024, 2025: chưa có dữ liệu (API preview count  |
| `beer.market` | Thị phần/kênh Euromonitor (trả phí) chưa có nguồn công khai dẫn lại số 2025; sản xuất theo chủng loại (VBA/Đồ uống VN) vẫn mới nhất 6T/2026 (công bố 15/10/2026), chưa thấy bản 9T/11T. Không sửa. |
| `dairy.supply` | Nhập khẩu sữa theo tháng (Hải quan qua WiData) dừng 10/2026: T11 cần WiData hoặc bảng Hải quan (customs.gov.vn render bằng JS, không tải được); không ghép số ước NSO vào chuỗi Hải quan. Đàn bò/sữa tươi (FAOSTAT QCL cập nhật 31/12/2025) chỉ đến 2024.  |
| `beer-dairy.overview-model` | data/beer-financials.json, data/dairy-financials.json đã dựng 18/12/2026 01:17Z, kỳ mới nhất 2026Q3; BCTC Q4/2026 chưa công bố. Không chạy lại. |
| `auto.moto` | fetch_motorcycle.py chạy sạch (vamm 79, honda 102): VAMM mới nhất 2026-Q3 686.661 xe (Q4 công bố ~T1/2027); Honda VN mới nhất T10/2026 198.366 xe (bài T11/2026 chưa đăng trên honda.com.vn – URL tháng 11 trả 404 ngày 18/12). Build chỉ đổi built_at nên |
| `auto.policy` | Timeline oto-52: không có văn bản mới. NĐ 202/2026 (LPTB 0% xe điện 01/03/2027–31/12/2030) đã có; không tìm thấy nghị quyết gia hạn giảm 2% VAT sang 2027 (NQ 204/2025 hết hạn 31/12/2026). |
| `auto.policy-tab` | 6 module data/auto/policy.json (as_of 2026-12-02) vẫn đúng: Luật TTĐB 66/2025, NĐ 202/2026 LPTB, ATIGA, vùng phát thải thấp HN, QĐ 43/2025 khí thải. Không có văn bản mới tới 18/12/2026. |
| `beer.policy` | Lộ trình TTĐB bia 70% từ 01/01/2027 (Luật 66/2025) đã có; VAT giảm 2% theo NQ 204/2025 hết 31/12/2026, chưa thấy văn bản gia hạn (WebSearch 18/12). |
| `dairy.policy` | TTĐB nước giải khát có đường 8% từ 01/01/2027 đã có; VAT giảm 2% hết 31/12/2026, chưa thấy gia hạn. |
| `aviation.domshare` | Chuỗi BCTN đến 2025 là mới nhất (BCTN 2026 công bố ~4/2027). Cục HK hội nghị 04/12/2026 nêu thị phần nội địa Vietjet 39,7%, VNA 39,4%, SPA 10,1%, Vietravel 3,7% nhưng không ghi kỳ và mẫu số → không thêm vào dom_share. |
| `telecom.benchmarks` | Đã chạy scripts/fetch_telecom_benchmarks.py (WDI, captured 2026-12-18, stale=[]): không có năm mới. VN mới nhất: thuê bao di động/băng rộng cố định/Internet users = 2024; dân số, GDP/người = 2025. So với bản trước: 0 điểm thay đổi. |
| `telecom.policy` | Rà soát đến 18/12/2026: không tìm thấy văn bản mới đã mở được văn bản gốc về đấu giá tần số/tắt 2G/Starlink sau as_of 2026-12-02 của data/telecom/cs.json. Đấu giá 900 MHz (QĐ 3168/QĐ-BKHCN, kết quả ~3.233 tỷ) đã có. Giấy phép mạng dùng riêng Amazon K |
| `rubber.manual.plantation-map` | VRA Thống kê tổng quát mới nhất vẫn là 2024 (thong-ke-tong-quat-2024.16915.html, kiểm 18/12/2026); FAOSTAT chưa phát hành 2025 – dữ liệu năm, không có kỳ mới. |
| `caosu.policy-tab` | Không thấy văn bản EUDR mới sau (EU) 2026/2102 (tìm tin 11–12/2026: mốc 30/12/2026 và 30/6/2027 giữ nguyên theo (EU) 2025/2650). EUR-Lex chặn truy cập tự động (trang trống) nên không mở được danh sách 'Amended by' – không sửa. Lưu ý: test_rubber_poli |
| `fertilizer.hot-news` | data/fertilizer/news.json đã có bài đến 08/12/2026 (46 bài, 6 chủ đề còn mở). Hết quota WebSearch của phiên (200 lượt dùng chung) nên không rà được nguồn mới; không thêm bài. |
| `chloralkali.policy` | as_of 02/12/2026; các mốc (thuế XK P4 15% từ 01/01/2027, giá điện, Luật Hóa chất 69/2025) vẫn đúng theo nội dung đang hiển thị. Hết quota WebSearch của phiên (200 lượt dùng chung) nên không rà được nguồn mới; không xác minh được văn bản mới. |
| `vlxd.policy-tab` | as_of 02/12/2026. Thuế XK clinker 5% (NĐ 108/2025) hết hạn 31/12/2026, trang đã ghi 'trở lại 10% từ 01/01/2027 nếu không gia hạn'. Hết quota WebSearch của phiên (200 lượt dùng chung) nên không rà được nguồn mới (chưa kiểm được có nghị định gia hạn ha |
| `construction.province-index-bot` | Bắc Ninh: trang đang có Q3/2026 (QĐ 913/QĐ-SXD), Q4/2026 chưa tới kỳ công bố (thường tháng 1). HHV: trang bản tin nhà đầu tư mới nhất vẫn Quý 3/2026 (đã có trên dashboard). |
| `retail.ict-chain` | Chuỗi ICT là số năm 2025 (nhập khẩu điện thoại, thị phần Q4/2025); chưa có số cả năm 2026 công bố. Không sửa. |
| `retail.policy` | Đã có đủ NĐ 68/2026, 141/2026, 254/2026 (HĐĐT), NQ 43/2026, NĐ 390/2026, NĐ 399/2026. Không tìm thấy nghị quyết gia hạn giảm 2% VAT sang 2027 (mốc hết hạn 31/12/2026 giữ nguyên) hay văn bản thuế hộ kinh doanh/hóa đơn mới tháng 12. test_retail_policy  |
| `pharma.hot-topics` | Không thấy mốc mới cho đấu thầu 5 nhóm GMP / Long Châu / TNH sau 11/12/2026 (chưa có kết quả thầu tập trung quốc gia 2026–2028, chưa có số nhà thuốc Long Châu sau 9T, TNH chưa có tin mới). Thẻ duoc-t1..t3 là thẻ cũ đã ẩn; chủ đề sống ở news.json đã c |

## 7. Hiệu chỉnh của điều phối khi gom kết quả

- **Long Thành:** hai agent ghi "khai thác 24/12/2026" (VietnamPlus 30/10). Tin mới hơn (VnEconomy 09/12/2026): ACV kiến nghị lùi — nội địa từ lịch bay mùa đông 2027–2028 (~31/10/2027). Đã sửa thẻ hk-t3 (Hàng không), bảng dự án + dòng thời gian Xây dựng, badge/insight tab Chính sách Hàng không; tin cũ giữ nguyên ngày đăng.
- **Đường nhập lậu 2026\*:** 900 nghìn tấn là điểm giữa khoảng 0,8–1 triệu tấn VSSA nêu 13/12/2026, cùng quy ước với điểm 2025\* đã có; ghi rõ ở nguồn chart.
- **Đuôi dòng:** các file do build trên Windows ghi CRLF đã đưa về LF như bản gốc.
- **Test Sữa:** `tests/test_dairy_market.py` ghi cứng `last_verified == 2026-12-02`; đổi thành kiểm ngày hợp lệ ≥ 02/12/2026 vì nguồn được kiểm lại 18/12.
- **Bảo hiểm:** số 11T/2026 đã vào `Bao-hiem/cu.html` và JS, nhưng `Bao-hiem/index.html` nhúng bank-dashboard (repo khác) nên trang live chưa hiện — cần cập nhật bên bank-dashboard.
- Chưa kiểm giao diện bằng trình duyệt (Playwright không kết nối được trong phiên).
- **Bằng chứng Dệt may:** 3 dòng `data/textile/evidence.json` chưa có số khớp trích dẫn; đã ghi lại giá trị theo đúng trích dẫn gốc (Gap 2,3 tỷ USD −6%; Fast Retailing +106,2 tỷ JPY; Tuyên bố chung ART ký 14/12/2026 — **hiệp định ART chưa ký**, mới kết thúc cơ bản đàm phán).
- **Kiểm thử:** `python -m unittest discover -s tests`: không có lỗi mới so với `origin/main` (33 lỗi có sẵn trên bản gốc, chủ yếu do máy thiếu `xlrd/openpyxl/pypdf/pytest` và `test_rubber_policy` sai số dấu phẩy động). `node tests/data-math.test.cjs`, `tests/financial-comparison.test.cjs`: PASS. Đã chạy `build_sector_public.py` và `prepare_release.py`.
