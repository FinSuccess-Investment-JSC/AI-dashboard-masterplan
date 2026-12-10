# Bộ prompt cào dữ liệu đầy đủ: RE Company Explorer (BĐS dân dụng)

Soạn ngày 10/12/2026. Bộ này MỞ RỘNG `SCRAPE_PROMPTS.md` (6 prompt P1-P6 cũ) lên 11 prompt phủ đủ 11 nhóm dữ liệu còn thiếu. Mỗi prompt nằm trong MỘT khối mã, tự chứa đủ ngữ cảnh (quy tắc cấm bịa, danh sách mã/dự án còn thiếu, nguồn, schema, ví dụ, bảng tự kiểm): dán nguyên khối vào công cụ AI có duyệt web/đọc PDF, KHÔNG cần dán thêm "PHẦN CHUNG". Hợp đồng cột chuẩn: `SCHEMA.md`; khoảng trống: `GAPS.md`.

Mã P1-P11 trong file này KHÔNG trùng nghĩa với P1-P6 cũ (xem bảng đối chiếu ở mục 4).

## Mục lục


- Prompt P1: Số căn, giá, diện tích, năm bàn giao theo dự án (nhóm 1)
- Prompt P2: Chuỗi quý 2022 - Q2/2026: presales, bàn giao, unbilled (nhóm 2)
- Prompt P3: Hàng tồn kho tách dở dang / hoàn thành / quyền SDĐ, 32 mã (nhóm 3)
- Prompt P4: Nợ vay và trái phiếu: mã TP, phát hành, đáo hạn, dư nợ, tái cơ cấu (nhóm 4)
- Prompt P5: Cơ cấu doanh thu / lợi nhuận gộp theo mảng + chuỗi quý (nhóm 5)
- Prompt P6: Mốc pháp lý gốc theo dự án (nhóm 6)
- Prompt P7: Tọa độ 82 dự án chưa có (nhóm 7) + hướng dẫn người dùng xác nhận OSM
- Prompt P8: Hồ sơ dự án cho 11 mã bổ sung + custom metrics DXS/CRE/VRE (nhóm 8)
- Prompt P9: Quan hệ sở hữu & tỷ lệ lợi ích cho 22 dòng relation = null (nhóm 9)
- Prompt P10: GDV theo dự án & P/RNAV từ báo cáo CTCK (nhóm 10, estimate)
- Prompt P11: Kiểm lại số có sẵn: quote thiếu, doanh thu quý âm, NLG 9T, link BCTC, cổ tức (nhóm 11)
- [1. Thứ tự chạy khuyến nghị](#1-thứ-tự-chạy-khuyến-nghị)
- [2. Ước lượng độ khó và khả năng bị chặn](#2-ước-lượng-độ-khó-và-khả-năng-bị-chặn)
- [3. Cách chạy và quy ước chung](#3-cách-chạy-và-quy-ước-chung)
- [4. Đối chiếu với SCRAPE_PROMPTS.md cũ](#4-đối-chiếu-với-scrape_promptsmd-cũ)
- [5. Hướng dẫn gộp staging và chạy test](#5-hướng-dẫn-gộp-staging-và-chạy-test)
- [6. Giới hạn đã biết của builder](#6-giới-hạn-đã-biết-của-builder)


## 1. Thứ tự chạy khuyến nghị

Quy tắc: prompt nào chỉ sửa/làm giàu dữ liệu hiện có và cho ra URL PDF thì chạy trước; prompt cần tài liệu đã tải thì chạy sau.

| Đợt | Prompt | Chạy song song được? | Lý do |
|---|---|---|---|
| 0 | P11 (kiểm lại số có sẵn; chạy việc 11d trước) | Song song với P7 | Thay 11 link trang IR bằng PDF BCTC mở được, điền quote còn thiếu; các prompt sau dùng lại PDF này |
| 0 | P7 (tọa độ 82 dự án) | Song song với P11 | Độc lập, nguồn công khai OSM; cuối cùng người dùng phải bấm link xác nhận |
| 1 | P2 (chuỗi quý presales/bàn giao/unbilled), P3 (hàng tồn kho tách 3 loại), P4 (nợ vay/trái phiếu), P5 (cơ cấu doanh thu/LN gộp theo mảng) | Cả bốn song song (khác bảng, khác mã) | Dùng chung bộ BCTC/IR từng mã nên nên mở một lần cho mỗi mã khi chạy tuần tự trên cùng một phiên chat |
| 2 | P1 (số căn/giá/diện tích theo dự án), P6 (mốc pháp lý), P8 (11 mã bổ sung), P9 (22 dòng quan hệ sở hữu) | Song song | P1 dùng lại tài liệu IR đã tải ở P2; P8 nên chạy sau P3 để biết dự án lớn theo hàng tồn kho |
| 3 | P10 (GDV, P/RNAV từ CTCK) | Sau P1 | Cần project_id/quy mô để nhận diện dự án trong báo cáo CTCK; cần người dùng tải báo cáo |

Trong mỗi đợt: chạy mã ưu tiên trước (VHM, NVL, NLG, KDH, DXG, PDR, DIG). Sau mỗi prompt: lưu JSON vào staging, chạy `--merge-staging` và test (mục 5) trước khi chạy prompt kế tiếp, để lỗi không tích lũy.

## 2. Ước lượng độ khó và khả năng bị chặn

| Prompt | Nội dung | Độ khó | Rủi ro chặn / điểm nghẽn | Số lần chạy ước tính |
|---|---|---|---|---|

| P1 | Số căn, giá, diện tích, năm bàn giao theo dự án (nhóm 1) | 4/5 | Cao: VHM chặn bot; nhiều số chỉ có trong slide ảnh | 7 (1 lần/mã) |
| P2 | Chuỗi quý 2022 - Q2/2026: presales, bàn giao, unbilled (nhóm 2) | 4/5 | Cao: slide ảnh, VHM 403, nhiều công ty không công bố presales | 7-13 (1 lần/mã) |
| P3 | Hàng tồn kho tách dở dang / hoàn thành / quyền SDĐ, 32 mã (nhóm 3) | 5/5 | Trung bình-cao: phải mở thuyết minh trong hàng trăm PDF BCTC; ảnh scan | 3 (cụm A, B, C), có thể chia nhỏ theo năm |
| P4 | Nợ vay và trái phiếu: mã TP, phát hành, đáo hạn, dư nợ, tái cơ cấu (nhóm 4) | 4/5 | Trung bình: HNX/HSX CBTT trái phiếu có thể chặn IP ngoài VN | 9 (1 lần/mã) |
| P5 | Cơ cấu doanh thu / lợi nhuận gộp theo mảng + chuỗi quý (nhóm 5) | 3/5 | Thấp-trung bình: thuyết minh doanh thu có trong BCTC; một số PDF scan | 9 (1 lần/mã) |
| P6 | Mốc pháp lý gốc theo dự án (nhóm 6) | 5/5 | Cao: văn bản địa phương, Công báo; nhiều dự án không công khai | 9 (1 lần/mã) |
| P7 | Tọa độ 82 dự án chưa có (nhóm 7) + hướng dẫn người dùng xác nhận OSM | 3/5 | Thấp: OpenStreetMap công khai; cần người xác nhận bằng mắt | 7-10 (1 lần/mã) |
| P8 | Hồ sơ dự án cho 11 mã bổ sung + custom metrics DXS/CRE/VRE (nhóm 8) | 4/5 | Trung bình: nhiều mã nhỏ ít công bố; PDF scan | 11 (1 lần/mã) |
| P9 | Quan hệ sở hữu & tỷ lệ lợi ích cho 22 dòng relation = null (nhóm 9) | 3/5 | Trung bình: cần thuyết minh công ty con/liên kết; một số dự án lịch sử/đã bán | 1-2 |
| P10 | GDV theo dự án & P/RNAV từ báo cáo CTCK (nhóm 10, estimate) | 4/5 | Cao: báo cáo CTCK thường cần đăng nhập; phải tải PDF | 7 (1 lần/mã) |
| P11 | Kiểm lại số có sẵn: quote thiếu, doanh thu quý âm, NLG 9T, link BCTC, cổ tức (nhóm 11) | 3/5 | Thấp-trung bình: mở lại đúng tài liệu đã dùng; cần PDF gốc | 6 (11a-11f) hoặc 2-3 gộp |

Các nguồn chặn bot/IP ngoài VN thường gặp (người dùng nên tự tải PDF rồi đính kèm vào chat): vinhomes.vn (403; PDF Earnings Presentation lưu ở storage.googleapis.com/vinhomes-data-02), cổng CBTT hsx.vn/hnx.vn (có thể chặn IP nước ngoài, chạy từ máy ở Việt Nam), báo cáo CTCK cần đăng nhập (VCBS, SSI, VDSC, HSC, Vietcap/Simplize, FiinPro, Fireant), vietstock/cafef/24hmoney. PDF dạng ảnh hoặc slide scan: AI không OCR đáng tin, người dùng cần kiểm tay số trang.

## 3. Cách chạy và quy ước chung

1. Mở một phiên mới cho công cụ AI có duyệt web/đọc PDF (nên chọn chế độ nghiên cứu sâu nếu có). Dán MỘT khối prompt, điền chỗ gạch dưới `______` (mã/cụm/việc làm lần này).
2. Nếu AI báo không mở được tài liệu (mục `user_must_download`), tải PDF về máy rồi đính kèm vào chính phiên đó, nhắn "tiếp tục".
3. AI trả một khối JSON và bảng tự kiểm. Lưu khối JSON (bỏ phần bảng) vào `data/realestate/explorer/staging/<tên file ghi trong prompt>.json`. Một file chứa nhiều bảng dạng `{"<bảng>": [rows], ...}`; các khóa `not_found`, `user_must_download`, `new_projects_seen`, `discrepancies` được builder bỏ qua (chỉ đọc các bảng có trong `SCHEMA.md`) và dùng để lập việc tiếp theo.
4. Đọc bảng tự kiểm: các ô "published < cuối kỳ", "period > 2026-Q3 mang data_type actual" phải bằng 0; dòng thiếu quote/page phải được yêu cầu AI bổ sung trước khi gộp.
5. Tên source_id theo mẫu `<mã>-<loại>-<kỳ>` để mọi file staging dùng chung nguồn; trùng source_id được gộp theo khóa.
6. Kiểm bằng mắt tối thiểu 5 dòng ngẫu nhiên mỗi file: mở url, tìm đúng quote và số. Một dòng sai quote là lý do bỏ cả file.

## 4. Đối chiếu với SCRAPE_PROMPTS.md cũ

| Prompt mới | Nhóm | Thay/ mở rộng prompt cũ |
|---|---|---|
| P1 | Số căn/giá/diện tích/năm bàn giao theo dự án | Mới (cũ P2 chỉ có ASP và đợt mở bán) |
| P2 | Chuỗi quý presales/bàn giao/unbilled | Thay cũ P1 (+ phần mở bán của cũ P2) |
| P3 | Hàng tồn kho tách 3 loại, 32 mã | Mới |
| P4 | Nợ vay, trái phiếu, lãi vay vốn hóa | Mới |
| P5 | Cơ cấu doanh thu/LN gộp theo mảng | Mới |
| P6 | Mốc pháp lý theo dự án | Thay cũ P5 (kèm cột còn thiếu, danh sách dự án cụ thể) |
| P7 | Tọa độ 82 dự án + xác nhận OSM | Thay cũ P6 |
| P8 | 11 mã bổ sung + custom metrics | Mới |
| P9 | Quan hệ sở hữu 22 dòng null | Mới |
| P10 | GDV theo dự án + P/RNAV | Mới |
| P11 | Kiểm lại số có sẵn | Thay cũ P3 (quote NVL) và mở rộng |

Việc cũ P4 (tiền sử dụng đất đã nộp, `land_levy_paid_bn`) chưa có prompt riêng trong bộ này vì không nằm trong 11 nhóm yêu cầu; mốc `land_levy` nằm trong P6. Nếu cần số tiền SDĐ theo dự án, dùng lại cũ P4.

## 5. Hướng dẫn gộp staging và chạy test

Chạy từ thư mục gốc repo (cùng cấp `scripts/`, `tests/`):

```
# 1) Đặt file JSON vào data/realestate/explorer/staging/ (tên theo từng prompt, ví dụ F02_sales_VHM.json)
# 2) Gộp theo khóa (ghi đè dòng cùng khóa, dòng mới thêm vào) rồi chạy QA + build
python scripts/build_re_explorer.py --merge-staging

# 3) Chỉ chạy QA, không ghi file build
python scripts/build_re_explorer.py --check

# 4) Test dữ liệu
PYTHONUTF8=1 python tests/test_re_explorer.py
```

Trên PowerShell: `$env:PYTHONUTF8=1; python tests/test_re_explorer.py`.

Cách đọc kết quả: `--merge-staging` in số dòng mỗi bảng; builder không ghi `data/re-explorer.js` nếu còn `error` (xem `data/re-explorer-qa.json`). Lỗi thường gặp: `E_SRC_REF` (source_id không có trong data_sources: thiếu dòng nguồn), `E_PUBLISHED` (published trước cuối kỳ), `E_PERIOD_FUTURE` (actual sau 2026-Q3), `E_URL_WIDATA`, `0` ở trường vốn phải null. Sửa file staging, chạy lại. Mỗi lần gộp là cộng dồn nên chạy lại cùng file là an toàn (khóa trùng ghi đè).
Không sửa `data_sources.json` bằng tay trước khi gộp. Nếu gộp sai, khôi phục các `*.json` trong `data/realestate/explorer/` từ git rồi gộp lại (không commit trước khi test xanh).

## 6. Giới hạn đã biết của builder (người phụ trách builder cần xử lý)

Đã đọc `scripts/build_re_explorer.py`: các điểm sau ảnh hưởng đến việc dùng đầu ra của bộ prompt này.

1. `company_financials` và `company_market_metrics` nằm trong `AUTO_TABLES`: `--merge-staging` BỎ QUA hai bảng này. Các khối sau (P3, P4, P11b, P11e, P10 phần p_rnav) hiện không được gộp: `inv_wip_bn`, `inv_finished_bn`, `inv_land_bn`, `capitalized_interest_bn`, `debt_bank_bn`, `debt_bond_bn`, sửa `revenue_bn`, đối chiếu cổ tức, `p_rnav`. Cần thêm bước nạp riêng (overlay theo khóa ticker+period+basis cho company_financials; ticker+as_of cho company_market_metrics) và chặn `fetch_re_explorer_fin.py` ghi đè các cột này về null.
2. Khi gộp `projects`, dòng mới ghi đè `source_ids` (danh sách) bằng danh sách mới nếu không rỗng, thay vì hợp với danh sách cũ (ví dụ P1, P10). Nên đổi builder thành hợp (union) danh sách, hoặc khi gộp tay thêm các id cũ.
3. Khóa của `company_debt_schedule` gồm `code`: dòng trái phiếu mới có mã sẽ không thay thế dòng tổng hợp cũ (code null, nguồn `hnx-cbond-maturity-2026-12`); xóa dòng cũ trùng đáo hạn sau khi gộp P4.
4. Khóa của `project_ownership` gồm `entity`: P9 giữ nguyên `entity`, pháp nhân thực tế nằm trong `role_raw`/`note`.
5. `company_financials` không có cột `quote`/`page`: prompt yêu cầu ghi vào `note`.


---

## Prompt P1. Số căn, giá, diện tích, năm bàn giao theo dự án (nhóm 1)

- Độ khó: 4/5. Rủi ro/chặn: Cao: VHM chặn bot; nhiều số chỉ có trong slide ảnh.
- Chạy ở: Đợt 2 (sau P2, dùng lại tài liệu IR đã tải).
- Bảng đích: projects (cột bổ sung), project_inventory_snapshots, data_sources.
- Cách dùng: dán nguyên khối dưới đây, điền chỗ `______`.

```text
Bạn là trợ lý thu thập dữ liệu cho dashboard bất động sản nhà ở Việt Nam. Bạn KHÔNG nhìn thấy kho mã nguồn; mọi ngữ cảnh cần thiết nằm trong prompt này. Làm việc như một kiểm toán viên: thà bỏ trống còn hơn điền sai.

QUY TẮC CẤM BỊA (bắt buộc, vi phạm = dòng bị loại):
1. Không có số trong tài liệu bạn ĐÃ MỞ được thì để null (không ghi 0, không ghi "n/a", không ước lượng) và đưa vào "not_found". Số 0 chỉ hợp lệ khi tài liệu in đúng chữ 0.
2. Mỗi số phải có đủ: source_id (khớp một dòng trong data_sources), quote = câu/dòng bảng NGUYÊN VĂN chứa số (copy, không diễn đạt lại), page (số trang PDF hoặc tên mục/thuyết minh), url mở được trên trình duyệt thường (ưu tiên PDF trực tiếp; thêm #page=N nếu biết), published (YYYY-MM-DD ngày công bố tài liệu).
3. Cấm dùng Widata/WiData/wi.vn/mcp.widata.vn làm url hoặc nguồn. Cấm dùng link yêu cầu đăng nhập, link rút gọn, link cache của công cụ. Không mở được tài liệu thì KHÔNG điền số từ trí nhớ; ghi vào "user_must_download".
4. Phân biệt TUYỆT ĐỐI bốn trạng thái bán: đặt cọc/giữ chỗ (deposit), đã ký hợp đồng mua bán (spa), đã bàn giao (handed_over), đã ghi nhận doanh thu (recognised). Điền sale_basis đúng chữ tài liệu dùng; tài liệu không nói rõ thì sale_basis = null.
5. Doanh số bán (presales/bookings) KHÔNG phải doanh thu. Không điền doanh thu vào ô presales và ngược lại.
6. Doanh số bán đã ký chưa ghi nhận (unbilled/backlog) KHÔNG phải "người mua trả tiền trước" trên bảng cân đối, cũng không phải "doanh thu chưa thực hiện". Ba khái niệm này không thay thế nhau; chỉ điền khi tài liệu dùng đúng khái niệm cần.
7. Tỷ lệ hấp thụ = đã bán / đã mở bán của chính đợt/dự án đó (không chia cho tổng quy hoạch). Nếu tài liệu chỉ nêu tỷ lệ trên tổng quy hoạch thì ghi vào note, không điền absorption.
8. Không chia kế hoạch năm cho quý, không nội suy, không lấy trung bình, không cộng/trừ các số để "tạo" số mới. Ngoại lệ duy nhất: data_type = "calculated" khi cả hai thành phần đều có quote nguyên văn; ghi công thức ở note.
9. data_type: "actual" = doanh nghiệp tự công bố (BCTC, báo cáo thường niên, bản tin nhà đầu tư, CBTT, nghị quyết); "calculated" = tính từ số actual (có công thức); "estimate" = ước tính của bên thứ ba (CTCK, báo chí, tổ chức tư vấn); "forecast" = kế hoạch/dự phóng (chỉ gắn period năm YYYY, không gắn quý). GDV, RNAV, pipeline luôn là estimate hoặc forecast, tách riêng khỏi số actual, không cộng vào số actual.
10. Số của công ty chứng khoán chỉ ghi data_type = "estimate" hoặc "forecast", note phải có TÊN CTCK + NGÀY phát hành báo cáo + tên báo cáo. Triển vọng, giá mục tiêu, khuyến nghị: không thu thập.
11. period chỉ có hai dạng: "YYYY-Qn" (quý dương lịch) hoặc "YYYY" (cả năm). Lũy kế 6T/9T: period = quý cuối (vd "2026-Q3"), basis = "H1"/"9M". Số actual KHÔNG được có period sau 2026-Q3. Niên độ lệch (vd TCH bắt đầu 01/04) ghi rõ ở note.
12. published phải >= ngày cuối của period (vd period 2026-Q3 thì published >= 2026-09-30). Báo cáo ra trước khi kỳ kết thúc thì đó là forecast/estimate, không phải actual.
13. Một giao dịch lẻ (bán sỉ/bulk sale cho quỹ/đối tác, chuyển nhượng dự án) ghi note "một giao dịch, không phải tổng kỳ".
14. Nhiều nguồn cho cùng một kỳ mà số khác nhau: dòng chính là số của DOANH NGHIỆP (BCTC/bản tin nhà đầu tư); số khác ghi ở note kèm tên nguồn + ngày. Không chọn trung bình, không tự quyết ai đúng.
15. Số cấp cụm/dự án gốc không được chia xuống phân khu; số phân khu không được cộng lại vào dự án gốc. Chỉ dùng project_id có trong danh sách của prompt; dự án chưa có id thì project_id = null và đưa vào "new_projects_seen".
16. Đơn vị: tỷ đồng (số thực, không dấu phân cách nghìn, dấu thập phân là dấu chấm), căn, m², triệu đồng/m², tỷ lệ 0-1. BCTC báo cáo bằng đồng/triệu đồng thì đổi sang tỷ đồng và ghi phép đổi ở note.
17. Chỉ trả về MỘT khối JSON hợp lệ (không chú thích bên trong, không dấu phẩy thừa) rồi bảng tự kiểm. Không viết văn xuôi giữa hai phần.

VAI TRÒ VÀ MỤC TIÊU
Bạn thu thập quy mô sản phẩm và tồn kho theo TỪNG DỰ ÁN của các nhà phát triển bất động sản niêm yết ở Việt Nam. Hai nhóm dữ liệu:
(A) Cột bổ sung cho bảng projects: units_total (tổng số căn/sản phẩm quy hoạch), nsa_m2 (diện tích sàn bán), gfa_m2 (tổng diện tích sàn xây dựng), land_ha (nếu còn thiếu), handover_expected_year (năm bàn giao dự kiến theo công ty).
(B) Bảng project_inventory_snapshots theo kỳ: units_launched (đã mở bán), units_sold, units_remaining (đã mở bán chưa bán), units_unlaunched (chưa mở bán), nsa_sold_m2, sold_value_bn, asp_mn_m2 (giá bán bình quân triệu đồng/m²), unbilled_bn (theo dự án), handed_over_units (bàn giao lũy kế), sale_basis.
Hiện KHÔNG dự án nào có units_total/nsa_m2/gfa_m2/handover_expected_year và chỉ có 4 dòng snapshot (3 dòng NVL bàn giao lũy kế 2025-Q4 + 1 dòng DXG The Privé 2026-Q2 toàn null). Cả 110 dự án đều còn thiếu; ưu tiên theo thứ tự VHM, NVL, KDH, NLG, DXG, PDR, DIG.

MÃ LÀM LẦN NÀY: ______ (điền MỘT mã trong VHM|NVL|KDH|NLG|DXG|PDR|DIG; nếu để trống, làm lần lượt theo thứ tự và dừng khi hết dung lượng, ghi rõ mã đã xong/chưa xong).

DANH SÁCH DỰ ÁN (project_id | tên | trạng thái | tỉnh hiện hành | diện tích đất đã có):
VHM (15 dòng; top_id = dự án gốc, phân khu ghi 'con của ...'):
  - vhm-wonder | Vinhomes Wonder City | selling | Thành phố Hà Nội | land_ha=133.4
  - vhm-green-city | Vinhomes Green City | selling | Tây Ninh | land_ha=197.2
  - vhm-golden-city | Vinhomes Golden City | selling | Thành phố Hải Phòng | land_ha=240.6
  - vhm-green-paradise | Vinhomes Green Paradise | selling | Thành phố Hồ Chí Minh | land_ha=2870.0
  - vhm-happy-home-trang-cat | Happy Home Tràng Cát | selling | Thành phố Hải Phòng | land_ha=28.1
  - vhm-hai-van-bay | Vinhomes Hải Vân Bay | selling | Thành phố Đà Nẵng | land_ha=512.2
  - vhm-global-gate-ha-long | Vinhomes Global Gate Hạ Long | selling | Quảng Ninh | land_ha=4120.8
  - vhm-saigon-park | Vinhomes Sài Gòn Park | selling | Thành phố Hồ Chí Minh | land_ha=null
  - vhm-ocean-2 | Vinhomes Ocean Park 2 | selling | Hưng Yên | land_ha=null
  - vhm-ocean-3 | Vinhomes Ocean Park 3 | selling | Hưng Yên | land_ha=null
  - vhm-smart-city | Vinhomes Smart City | selling | Thành phố Hà Nội | land_ha=null
  - vhm-royal-island | Vinhomes Royal Island | selling | Thành phố Hải Phòng | land_ha=null
  - vhm-grand-park | Vinhomes Grand Park | selling | Thành phố Hồ Chí Minh | land_ha=null
  - vhm-phuoc-vinh-tay | Khu đô thị mới Phước Vĩnh Tây | legal_pending | Tây Ninh | land_ha=1089.6
  - vhm-cam-ranh | Khu đô thị ven vịnh Cam Ranh | legal_pending | Khánh Hòa | land_ha=1254.0
NVL (15 dòng; top_id = dự án gốc, phân khu ghi 'con của ...'):
  - nvl-aqua-city | Cụm Aqua City | selling | Đồng Nai | land_ha=null
  - nvl-phan-thiet | NovaWorld Phan Thiết | selling | Lâm Đồng | land_ha=null
  - nvl-ho-tram | NovaWorld Hồ Tràm | selling | Thành phố Hồ Chí Minh | land_ha=null
  - nvl-ho-tram-tropicana | The Tropicana | selling | Thành phố Hồ Chí Minh | land_ha=null [con của nvl-ho-tram]
  - nvl-ho-tram-wonderland | Wonderland | selling | Thành phố Hồ Chí Minh | land_ha=null [con của nvl-ho-tram]
  - nvl-grand-manhattan | The Grand Manhattan | legal_pending | Thành phố Hồ Chí Minh | land_ha=null
  - nvl-victoria | Victoria Village | selling | Thành phố Hồ Chí Minh | land_ha=null
  - nvl-sunrise-riverside | Sunrise Riverside | selling | Thành phố Hồ Chí Minh | land_ha=null
  - nvl-palm-city | Palm City | record_only | Thành phố Hồ Chí Minh | land_ha=null
  - nvl-aqua-waterfront | Aqua Waterfront City | selling | Đồng Nai | land_ha=null [con của nvl-aqua-city]
  - nvl-aqua-riverside | Aqua Riverside City | selling | Đồng Nai | land_ha=null [con của nvl-aqua-city]
  - nvl-aqua-marina | Aqua Marina City | selling | Đồng Nai | land_ha=null [con của nvl-aqua-city]
  - nvl-phoenix-island | Phoenix Island | selling | Đồng Nai | land_ha=null [con của nvl-aqua-city]
  - nvl-kingston | Kingston Residence | record_only | Thành phố Hồ Chí Minh | land_ha=null
  - nvl-sun-avenue | The Sun Avenue | record_only | Thành phố Hồ Chí Minh | land_ha=null
KDH (9 dòng; top_id = dự án gốc, phân khu ghi 'con của ...'):
  - kdh-gladia | Gladia by the Waters | record_only | Thành phố Hồ Chí Minh | land_ha=null
  - kdh-clarita | The Clarita | record_only | Thành phố Hồ Chí Minh | land_ha=null [con của kdh-gladia]
  - kdh-emeria | Emeria | record_only | Thành phố Hồ Chí Minh | land_ha=null [con của kdh-gladia]
  - kdh-privia | The Privia | record_only | Thành phố Hồ Chí Minh | land_ha=1.8
  - kdh-classia | The Classia | record_only | Thành phố Hồ Chí Minh | land_ha=null
  - kdh-tan-tao-a | Khu đô thị Tân Tạo A | legal_pending | Thành phố Hồ Chí Minh | land_ha=329.0
  - kdh-solina | The Solina (11A) | legal_pending | Thành phố Hồ Chí Minh | land_ha=16.4
  - kdh-binh-trung-mo-rong | Bình Trưng mở rộng | record_only | Thành phố Hồ Chí Minh | land_ha=18.2
  - kdh-phong-phu-2 | Phong Phú 2 | legal_pending | Thành phố Hồ Chí Minh | land_ha=36.0
NLG (9 dòng; top_id = dự án gốc, phân khu ghi 'con của ...'):
  - nlg-waterpoint | Waterpoint | construction | Tây Ninh | land_ha=355.0
  - nlg-izumi | Izumi City | construction | Đồng Nai | land_ha=170.0
  - nlg-mizuki | Mizuki Park | construction | Thành phố Hồ Chí Minh | land_ha=26.0
  - nlg-akari | Akari City | construction | Thành phố Hồ Chí Minh | land_ha=null
  - nlg-can-tho | Nam Long II Central Lake | construction | Thành phố Cần Thơ | land_ha=null
  - nlg-dai-phuoc | Nam Long Đại Phước | construction | Đồng Nai | land_ha=45.0
  - nlg-trellia | Trellia Cove | construction | Thành phố Hồ Chí Minh | land_ha=null [con của nlg-mizuki]
  - nlg-can-tho-noXH | EHomeS Cần Thơ | construction | Thành phố Cần Thơ | land_ha=null [con của nlg-can-tho]
  - nlg-an-zen | An Zen Residences | construction | Thành phố Hải Phòng | land_ha=null
DXG (5 dòng; top_id = dự án gốc, phân khu ghi 'con của ...'):
  - dxg-prive | The Privé | record_only | Thành phố Hồ Chí Minh | land_ha=6.7
  - dxg-gem-sky-world | Gem Sky World | record_only | Đồng Nai | land_ha=null
  - dxg-home-park-city | Home Park City | record_only | chưa rõ tỉnh | land_ha=null
  - dxg-regal-legend | Regal Legend | record_only | chưa rõ tỉnh | land_ha=null
  - dxg-green-vision | Green Vision | record_only | chưa rõ tỉnh | land_ha=null
PDR (4 dòng; top_id = dự án gốc, phân khu ghi 'con của ...'):
  - pdr-bac-ha-thanh | Quy Nhơn Iconic (Bắc Hà Thanh) | selling | Gia Lai | land_ha=43.1
  - pdr-everrich-2 | The EverRich 2 | record_only | Thành phố Hồ Chí Minh | land_ha=null
  - pdr-thuan-an-1 | Thuận An 1 | historical | Thành phố Hồ Chí Minh | land_ha=1.81
  - pdr-thuan-an-2 | Thuận An 2 | historical | Thành phố Hồ Chí Minh | land_ha=null
DIG (7 dòng; top_id = dự án gốc, phân khu ghi 'con của ...'):
  - dig-nam-vinh-yen | Khu đô thị mới Nam Vĩnh Yên | construction | Phú Thọ | land_ha=null
  - dig-nam-vinh-yen-noxh | Nhà ở xã hội lô E4-29 | record_only | Phú Thọ | land_ha=null [con của dig-nam-vinh-yen]
  - dig-vi-thanh | Khu dân cư thương mại Vị Thanh | record_only | Thành phố Cần Thơ | land_ha=null
  - dig-dai-phuoc | Khu đô thị du lịch sinh thái Đại Phước | construction | Đồng Nai | land_ha=null
  - dig-long-tan | Khu đô thị du lịch Long Tân | record_only | Đồng Nai | land_ha=null
  - dig-csj | Cap Saint Jacques (CSJ) | record_only | Thành phố Hồ Chí Minh | land_ha=null
  - dig-hiep-phuoc | Khu dân cư Hiệp Phước | record_only | Đồng Nai | land_ha=null

NGUỒN, THEO THỨ TỰ ƯU TIÊN
1. Báo cáo thường niên 2022-2025 của công ty: mục "Dự án đang triển khai/Danh mục dự án" (quy mô, số căn, diện tích sàn, tiến độ).
2. Bản tin nhà đầu tư / Earnings Presentation Q3/2026 và Q2/2026, slide "Dự án đang bán", "Quỹ đất", "Doanh số chưa ghi nhận theo dự án".
3. Thuyết minh BCTC hợp nhất Q3/2026: mục "Chi phí sản xuất kinh doanh dở dang" theo dự án, "Hàng tồn kho", "Người mua trả tiền trước".
4. CBTT mở bán dự án và quyết định chủ trương/phê duyệt quy hoạch 1/500 (nêu số căn, GFA, dân số) trên cổng UBND tỉnh/TP, Sở Xây dựng.
5. Báo cáo CTCK: chỉ cho estimate/forecast và đối chiếu.
Trang quan hệ cổ đông/CBTT chính thức (đã dùng trong repo): VHM ir.vinhomes.vn và vinhomes.vn/vi/quan-he-co-dong (có thể trả 403 cho bot; PDF Earnings Presentation nằm ở storage.googleapis.com/vinhomes-data-02/...), NVL novaland.com.vn/cong-bo-ket-qua-kinh-doanh, NLG namlongvn.com, KDH khangdien.com.vn, DXG datxanh.vn/quan-he-co-dong, PDR phatdat.com.vn, DIG dic.vn, HDG hado.com.vn, HDC hodeco.vn, CEO ceogroup.com.vn, TCH hoanghuy.vn, AGG angia.com.vn, CRE cre.com.vn, DXS datxanhservices.vn, KOS kosy.vn, NRC danhkhoi.com.vn, SCR ttcland.vn, DPG datphuong.com.vn. Mã khác: tìm trang "Quan hệ cổ đông" chính thức của chính công ty.
Trang thường chặn bot hoặc IP nước ngoài (nếu mở không được thì ghi vào user_must_download, KHÔNG đoán số): vinhomes.vn (403), hsx.vn, hnx.vn (cổng CBTT có thể chặn IP ngoài Việt Nam), ssc.gov.vn, trang CTCK cần đăng nhập (VCBS, SSI, VDSC, HSC, Vietcap/Simplize, FiinPro, Fireant), vietstock/cafef/24hmoney (tải BCTC thường cần đăng nhập, chỉ là nguồn secondary). PDF scan/bảng dạng ảnh: không OCR đáng tin, đưa vào user_must_download để người dùng kiểm tay số trang.

QUY ĐỊNH RIÊNG
- Bốn con số "tổng số căn", "đã mở bán", "đã bán", "chưa mở bán" chỉ được điền cùng một dòng snapshot khi CÙNG kỳ, CÙNG nguồn, CÙNG định nghĩa; chênh lệch tổng không quá 2%. Không tự tính units_remaining/units_unlaunched.
- units_sold phải <= units_launched. Hấp thụ không điền trong bảng này (tính ở bảng khác).
- asp_mn_m2 là giá bán bình quân sản phẩm của chính dự án/đợt mở bán; có khoảng giá thì ghi khoảng ở note, giá "từ ..." (giá chào thấp nhất) KHÔNG phải ASP.
- Quy mô theo phân khu: dòng con (có "con của ...") chỉ nhận số của chính phân khu; dòng gốc nhận số toàn dự án. Không cộng, không chia.
- handed_over_units là LŨY KẾ đến cuối kỳ (sale_basis = "handed_over"); bàn giao trong kỳ thuộc prompt P2, không điền ở đây.

CẤU TRÚC ĐẦU RA (file staging F01_inventory_<MÃ>.json), key bảng khớp hợp đồng cột:
{
 "projects": [ {"project_id":"...","units_total":null,"nsa_m2":null,"gfa_m2":null,"land_ha":null,"handover_expected_year":null,"as_of":"YYYY-MM-DD","source_ids":["..."],"note":"units_total: p.12 «quote nguyên văn»; ..."} ],
 "project_inventory_snapshots": [ {"project_id":"...","period":"2026-Q3","published":"YYYY-MM-DD","units_launched":null,"units_sold":null,"units_remaining":null,"units_unlaunched":null,"nsa_sold_m2":null,"sold_value_bn":null,"asp_mn_m2":null,"unbilled_bn":null,"handed_over_units":null,"sale_basis":null,"data_type":"actual","definition":"...","source_id":"...","quote":"...","page":"...","note":null} ],
 "data_sources": [ ... ],
 "not_found": [ {"project_id":"...","field":"units_total","docs_opened":["url"]} ],
 "user_must_download": [ {"doc":"tên tài liệu","where":"trang/url","why":"403|đăng nhập|scan"} ],
 "new_projects_seen": [ {"name":"...","ticker":"...","note":"..."} ]
}
Trong "projects" chỉ đưa các cột có số; cột null thì BỎ HẲN khỏi dòng (builder giữ giá trị cũ khi bạn không gửi). Ghi vào "note" tên chỉ tiêu + trang + quote cho từng cột bạn điền. source_ids chỉ chứa source_id MỚI bạn dùng.

VÍ DỤ MỘT DÒNG snapshot (số chỉ minh họa định dạng, TUYỆT ĐỐI không sao chép):
{"project_id":"xxx-vi-du","period":"2026-Q3","published":"2026-10-30","units_launched":1000,"units_sold":600,"units_remaining":400,"units_unlaunched":null,"nsa_sold_m2":null,"sold_value_bn":null,"asp_mn_m2":null,"unbilled_bn":null,"handed_over_units":null,"sale_basis":"spa","data_type":"actual","definition":"Số căn đã ký HĐMB lũy kế đến 30/09/2026 theo bản tin nhà đầu tư","source_id":"xxx-ir-2026q3","quote":"... nguyên văn ...","page":"slide 18","note":null}

data_sources: mảng các dòng {"source_id","title","publisher","doc_type","tier","url","published","accessed","note"}.
 - source_id: slug chữ thường không dấu, dạng "<mã>-<loại>-<kỳ>" (vd "vhm-bctc-2026q3", "nvl-ir-earnings-2026q3", "hnx-cbtt-pdr-20261030"); cùng một tài liệu luôn dùng cùng một source_id.
 - doc_type: BCTC | BCTN | IR | CBTT | gov | news | broker | company_web. tier: primary (nguồn gốc doanh nghiệp/cơ quan nhà nước) | secondary (báo, CTCK).
 - url: PDF trực tiếp mở được; accessed = 2026-12-10 (đổi thành ngày bạn chạy nếu khác).

SAU KHỐI JSON, in bảng tự kiểm đúng mẫu này (điền số thật, không để trống):

| Hạng mục | Giá trị |
|---|---|
| Tổng số dòng JSON (cộng các bảng) | ... |
| Số dòng theo từng bảng | bảng A: n; bảng B: m |
| Số ô null ở cột số quan trọng (liệt kê cột: số ô) | ... |
| Số dòng thiếu quote hoặc page | ... (liệt kê khóa dòng) |
| Số dòng estimate/forecast | ... |
| Số source_id không mở được URL / bị chặn | ... (liệt kê url) |
| Số dòng có published < cuối kỳ | 0 (nếu khác 0 phải sửa trước khi gửi) |
| Số dòng period > 2026-Q3 mang data_type actual | 0 |
| Mục không tìm thấy (not_found) | ... |
| Tài liệu NGƯỜI DÙNG phải tự tải rồi đính kèm (user_must_download) | ... |

Cuối cùng liệt kê tối đa 5 điểm bạn KHÔNG chắc chắn nhất (dòng nào, vì sao).
```


---

## Prompt P2. Chuỗi quý 2022 - Q2/2026: presales, bàn giao, unbilled (nhóm 2)

- Độ khó: 4/5. Rủi ro/chặn: Cao: slide ảnh, VHM 403, nhiều công ty không công bố presales.
- Chạy ở: Đợt 1 (song song với P3, P4, P5).
- Bảng đích: project_sales_metrics, data_sources.
- Cách dùng: dán nguyên khối dưới đây, điền chỗ `______`.

```text
Bạn là trợ lý thu thập dữ liệu cho dashboard bất động sản nhà ở Việt Nam. Bạn KHÔNG nhìn thấy kho mã nguồn; mọi ngữ cảnh cần thiết nằm trong prompt này. Làm việc như một kiểm toán viên: thà bỏ trống còn hơn điền sai.

QUY TẮC CẤM BỊA (bắt buộc, vi phạm = dòng bị loại):
1. Không có số trong tài liệu bạn ĐÃ MỞ được thì để null (không ghi 0, không ghi "n/a", không ước lượng) và đưa vào "not_found". Số 0 chỉ hợp lệ khi tài liệu in đúng chữ 0.
2. Mỗi số phải có đủ: source_id (khớp một dòng trong data_sources), quote = câu/dòng bảng NGUYÊN VĂN chứa số (copy, không diễn đạt lại), page (số trang PDF hoặc tên mục/thuyết minh), url mở được trên trình duyệt thường (ưu tiên PDF trực tiếp; thêm #page=N nếu biết), published (YYYY-MM-DD ngày công bố tài liệu).
3. Cấm dùng Widata/WiData/wi.vn/mcp.widata.vn làm url hoặc nguồn. Cấm dùng link yêu cầu đăng nhập, link rút gọn, link cache của công cụ. Không mở được tài liệu thì KHÔNG điền số từ trí nhớ; ghi vào "user_must_download".
4. Phân biệt TUYỆT ĐỐI bốn trạng thái bán: đặt cọc/giữ chỗ (deposit), đã ký hợp đồng mua bán (spa), đã bàn giao (handed_over), đã ghi nhận doanh thu (recognised). Điền sale_basis đúng chữ tài liệu dùng; tài liệu không nói rõ thì sale_basis = null.
5. Doanh số bán (presales/bookings) KHÔNG phải doanh thu. Không điền doanh thu vào ô presales và ngược lại.
6. Doanh số bán đã ký chưa ghi nhận (unbilled/backlog) KHÔNG phải "người mua trả tiền trước" trên bảng cân đối, cũng không phải "doanh thu chưa thực hiện". Ba khái niệm này không thay thế nhau; chỉ điền khi tài liệu dùng đúng khái niệm cần.
7. Tỷ lệ hấp thụ = đã bán / đã mở bán của chính đợt/dự án đó (không chia cho tổng quy hoạch). Nếu tài liệu chỉ nêu tỷ lệ trên tổng quy hoạch thì ghi vào note, không điền absorption.
8. Không chia kế hoạch năm cho quý, không nội suy, không lấy trung bình, không cộng/trừ các số để "tạo" số mới. Ngoại lệ duy nhất: data_type = "calculated" khi cả hai thành phần đều có quote nguyên văn; ghi công thức ở note.
9. data_type: "actual" = doanh nghiệp tự công bố (BCTC, báo cáo thường niên, bản tin nhà đầu tư, CBTT, nghị quyết); "calculated" = tính từ số actual (có công thức); "estimate" = ước tính của bên thứ ba (CTCK, báo chí, tổ chức tư vấn); "forecast" = kế hoạch/dự phóng (chỉ gắn period năm YYYY, không gắn quý). GDV, RNAV, pipeline luôn là estimate hoặc forecast, tách riêng khỏi số actual, không cộng vào số actual.
10. Số của công ty chứng khoán chỉ ghi data_type = "estimate" hoặc "forecast", note phải có TÊN CTCK + NGÀY phát hành báo cáo + tên báo cáo. Triển vọng, giá mục tiêu, khuyến nghị: không thu thập.
11. period chỉ có hai dạng: "YYYY-Qn" (quý dương lịch) hoặc "YYYY" (cả năm). Lũy kế 6T/9T: period = quý cuối (vd "2026-Q3"), basis = "H1"/"9M". Số actual KHÔNG được có period sau 2026-Q3. Niên độ lệch (vd TCH bắt đầu 01/04) ghi rõ ở note.
12. published phải >= ngày cuối của period (vd period 2026-Q3 thì published >= 2026-09-30). Báo cáo ra trước khi kỳ kết thúc thì đó là forecast/estimate, không phải actual.
13. Một giao dịch lẻ (bán sỉ/bulk sale cho quỹ/đối tác, chuyển nhượng dự án) ghi note "một giao dịch, không phải tổng kỳ".
14. Nhiều nguồn cho cùng một kỳ mà số khác nhau: dòng chính là số của DOANH NGHIỆP (BCTC/bản tin nhà đầu tư); số khác ghi ở note kèm tên nguồn + ngày. Không chọn trung bình, không tự quyết ai đúng.
15. Số cấp cụm/dự án gốc không được chia xuống phân khu; số phân khu không được cộng lại vào dự án gốc. Chỉ dùng project_id có trong danh sách của prompt; dự án chưa có id thì project_id = null và đưa vào "new_projects_seen".
16. Đơn vị: tỷ đồng (số thực, không dấu phân cách nghìn, dấu thập phân là dấu chấm), căn, m², triệu đồng/m², tỷ lệ 0-1. BCTC báo cáo bằng đồng/triệu đồng thì đổi sang tỷ đồng và ghi phép đổi ở note.
17. Chỉ trả về MỘT khối JSON hợp lệ (không chú thích bên trong, không dấu phẩy thừa) rồi bảng tự kiểm. Không viết văn xuôi giữa hai phần.

VAI TRÒ VÀ MỤC TIÊU
Bạn lập chuỗi theo quý các chỉ tiêu bán hàng của nhà phát triển bất động sản nhà ở niêm yết, từ 2022-Q1 đến 2026-Q2 (nếu 2026-Q3 chưa có thì thêm cả quý đó). Chỉ tiêu (metric): launch_units (căn mở bán mới), presales_bn (doanh số bán, tỷ đồng), presales_units (căn), handover_units (căn bàn giao trong kỳ), handover_bn (giá trị bàn giao, tỷ đồng), unbilled_bn (doanh số chưa ghi nhận cuối kỳ), asp_mn_m2, absorption, cash_collected_bn. Mức công ty (project_id = null) và mức dự án khi tài liệu có bảng theo dự án.

DANH SÁCH MÃ CẦN LÀM (chạy MỘT mã mỗi lần; điền: MÃ LÀM LẦN NÀY: ______):
VHM, NVL, KDH, NLG, DXG, PDR, DIG (ưu tiên). Giai đoạn sau nếu còn ngân sách: TCH (niên độ 01/04), CEO, AGG, NTL, HDC, HDG.

ĐÃ CÓ (KHÔNG cào lại, chỉ thay bằng bản gốc nếu có nguồn IR tốt hơn; nhiều dòng đang từ báo/CTCK):
- VHM: presales 9T/2026 219.600 tỷ, Q3/2026 71.500 tỷ, FY2025 205.300 tỷ, kế hoạch FY2026 300.000 tỷ (forecast); unbilled cuối Q3/2026 185.600 tỷ. THIẾU: chuỗi quý 2022-Q1..2026-Q2 của presales, bàn giao, unbilled (H1/2026 148.104 và unbilled cuối Q2 196.813 đang thiếu URL gốc).
- NVL: presales_units 9T/2026 218 căn và Q3/2026 19 căn; kế hoạch 2026 launch 2.100, handover 2.600. NVL thường không công bố presales tỷ đồng.
- KDH: chỉ có estimate CTCK (H1/2026 300 tỷ, FY2025 6.000, FY2026 6.600). KDH không công bố định kỳ: nếu thực sự không có số công ty thì ghi not_found, đừng lấy lại số CTCK.
- NLG: presales 9T/2026 5.726, Q3/2026 647, FY2025 11.855, kế hoạch 2026 23.460; unbilled cuối Q3/2026 13.000 (nguồn cộng đồng/báo). THIẾU: bản IR gốc và chuỗi quý 2022-Q1..2026-Q2.
- DXG: chỉ có estimate The Privé FY2025 10.800 tỷ (Vietcap). PDR: chỉ có forecast 2027. DIG: chưa có gì.
- Cấp dự án: NVL Aqua City/Hồ Tràm/Phan Thiết bàn giao 9T/2026 và thu tiền đã có nhưng thiếu quote (sửa ở prompt P11); còn lại chưa có.
Người mua trả tiền trước của KDH/DXG/PDR/DIG/CEO/AGG nằm ở BCĐKT, KHÔNG đưa vào unbilled_bn.

NGUỒN, THEO THỨ TỰ ƯU TIÊN
1. Bản tin nhà đầu tư/Earnings Presentation/Earnings Call từng quý (trang IR công ty).
2. BCTC hợp nhất quý và thuyết minh (doanh thu, người mua trả trước, hàng tồn kho).
3. Báo cáo thường niên 2022-2025 (bảng kết quả bán hàng theo dự án, số căn mở bán/bàn giao).
4. CBTT mở bán, nghị quyết ĐHĐCĐ 2026 (kế hoạch: forecast, period năm).
5. Báo cáo CTCK (estimate/forecast); báo chí là nguồn cuối (tier secondary).
Trang quan hệ cổ đông/CBTT chính thức (đã dùng trong repo): VHM ir.vinhomes.vn và vinhomes.vn/vi/quan-he-co-dong (có thể trả 403 cho bot; PDF Earnings Presentation nằm ở storage.googleapis.com/vinhomes-data-02/...), NVL novaland.com.vn/cong-bo-ket-qua-kinh-doanh, NLG namlongvn.com, KDH khangdien.com.vn, DXG datxanh.vn/quan-he-co-dong, PDR phatdat.com.vn, DIG dic.vn, HDG hado.com.vn, HDC hodeco.vn, CEO ceogroup.com.vn, TCH hoanghuy.vn, AGG angia.com.vn, CRE cre.com.vn, DXS datxanhservices.vn, KOS kosy.vn, NRC danhkhoi.com.vn, SCR ttcland.vn, DPG datphuong.com.vn. Mã khác: tìm trang "Quan hệ cổ đông" chính thức của chính công ty.
Trang thường chặn bot hoặc IP nước ngoài (nếu mở không được thì ghi vào user_must_download, KHÔNG đoán số): vinhomes.vn (403), hsx.vn, hnx.vn (cổng CBTT có thể chặn IP ngoài Việt Nam), ssc.gov.vn, trang CTCK cần đăng nhập (VCBS, SSI, VDSC, HSC, Vietcap/Simplize, FiinPro, Fireant), vietstock/cafef/24hmoney (tải BCTC thường cần đăng nhập, chỉ là nguồn secondary). PDF scan/bảng dạng ảnh: không OCR đáng tin, đưa vào user_must_download để người dùng kiểm tay số trang.

QUY ĐỊNH RIÊNG
- unbilled_bn: số dư CUỐI KỲ "doanh số đã bán chưa ghi nhận/backlog". Không dùng người mua trả trước, không dùng "giá trị đã giới thiệu".
- presales: điền sale_basis (deposit/spa) chỉ khi tài liệu nêu rõ; nhiều công ty gộp thì null và ghi nhận xét ở note.
- Quý Q4 không có bản tin riêng thì lấy từ BCTN/CBTT; KHÔNG lấy FY trừ 9T để tạo số Q4 (đó là calculated: chỉ cho phép khi cả FY và 9T đều có quote, ghi công thức ở note).
- Giá trị lũy kế (6T, 9T) có basis "H1"/"9M"; giá trị riêng quý có basis "Q". Đừng trộn hai loại trong một dòng.
- 2026-Q3 mới công bố tháng 10-11/2026; kỳ 2026-Q4 chưa tồn tại với số actual.

CẤU TRÚC ĐẦU RA (file staging F02_sales_<MÃ>.json):
{
 "project_sales_metrics": [ {"ticker":"<MÃ>","project_id":null,"period":"2025-Q2","basis":"Q|9M|H1|FY","metric":"presales_bn","value":null,"unit":"tỷ đồng|căn|triệu đồng/m²|tỷ lệ 0-1","sale_basis":null,"data_type":"actual","definition":"...","published":"YYYY-MM-DD","source_id":"...","quote":"...","note":"page ...; số khác của nguồn B: ..."} ],
 "data_sources": [ ... ],
 "not_found": [ {"metric":"presales_bn","period":"2023-Q1","docs_opened":["url"]} ],
 "user_must_download": [ {"doc":"...","where":"...","why":"..."} ],
 "new_projects_seen": [ ]
}
Chỉ tạo dòng khi có số. Khóa dòng: ticker+project_id+period+basis+metric (không trùng).

VÍ DỤ MỘT DÒNG (số minh họa, đừng sao chép):
{"ticker":"XXX","project_id":null,"period":"2025-Q2","basis":"Q","metric":"presales_bn","value":1234.5,"unit":"tỷ đồng","sale_basis":"spa","data_type":"actual","definition":"Doanh số bán (hợp đồng đã ký) trong quý theo bản tin nhà đầu tư","published":"2025-07-25","source_id":"xxx-ir-2025q2","quote":"... nguyên văn ...","note":"slide 7"}

data_sources: mảng các dòng {"source_id","title","publisher","doc_type","tier","url","published","accessed","note"}.
 - source_id: slug chữ thường không dấu, dạng "<mã>-<loại>-<kỳ>" (vd "vhm-bctc-2026q3", "nvl-ir-earnings-2026q3", "hnx-cbtt-pdr-20261030"); cùng một tài liệu luôn dùng cùng một source_id.
 - doc_type: BCTC | BCTN | IR | CBTT | gov | news | broker | company_web. tier: primary (nguồn gốc doanh nghiệp/cơ quan nhà nước) | secondary (báo, CTCK).
 - url: PDF trực tiếp mở được; accessed = 2026-12-10 (đổi thành ngày bạn chạy nếu khác).

SAU KHỐI JSON, in bảng tự kiểm đúng mẫu này (điền số thật, không để trống):

| Hạng mục | Giá trị |
|---|---|
| Tổng số dòng JSON (cộng các bảng) | ... |
| Số dòng theo từng bảng | bảng A: n; bảng B: m |
| Số ô null ở cột số quan trọng (liệt kê cột: số ô) | ... |
| Số dòng thiếu quote hoặc page | ... (liệt kê khóa dòng) |
| Số dòng estimate/forecast | ... |
| Số source_id không mở được URL / bị chặn | ... (liệt kê url) |
| Số dòng có published < cuối kỳ | 0 (nếu khác 0 phải sửa trước khi gửi) |
| Số dòng period > 2026-Q3 mang data_type actual | 0 |
| Mục không tìm thấy (not_found) | ... |
| Tài liệu NGƯỜI DÙNG phải tự tải rồi đính kèm (user_must_download) | ... |

Cuối cùng liệt kê tối đa 5 điểm bạn KHÔNG chắc chắn nhất (dòng nào, vì sao).
```


---

## Prompt P3. Hàng tồn kho tách dở dang / hoàn thành / quyền SDĐ, 32 mã (nhóm 3)

- Độ khó: 5/5. Rủi ro/chặn: Trung bình-cao: phải mở thuyết minh trong hàng trăm PDF BCTC; ảnh scan.
- Chạy ở: Đợt 1 (chia 3 lượt theo cụm mã A, B, C).
- Bảng đích: company_financials (cột inv_wip_bn, inv_finished_bn, inv_land_bn); XEM LƯU Ý GỘP.
- Cách dùng: dán nguyên khối dưới đây, điền chỗ `______`.

```text
Bạn là trợ lý thu thập dữ liệu cho dashboard bất động sản nhà ở Việt Nam. Bạn KHÔNG nhìn thấy kho mã nguồn; mọi ngữ cảnh cần thiết nằm trong prompt này. Làm việc như một kiểm toán viên: thà bỏ trống còn hơn điền sai.

QUY TẮC CẤM BỊA (bắt buộc, vi phạm = dòng bị loại):
1. Không có số trong tài liệu bạn ĐÃ MỞ được thì để null (không ghi 0, không ghi "n/a", không ước lượng) và đưa vào "not_found". Số 0 chỉ hợp lệ khi tài liệu in đúng chữ 0.
2. Mỗi số phải có đủ: source_id (khớp một dòng trong data_sources), quote = câu/dòng bảng NGUYÊN VĂN chứa số (copy, không diễn đạt lại), page (số trang PDF hoặc tên mục/thuyết minh), url mở được trên trình duyệt thường (ưu tiên PDF trực tiếp; thêm #page=N nếu biết), published (YYYY-MM-DD ngày công bố tài liệu).
3. Cấm dùng Widata/WiData/wi.vn/mcp.widata.vn làm url hoặc nguồn. Cấm dùng link yêu cầu đăng nhập, link rút gọn, link cache của công cụ. Không mở được tài liệu thì KHÔNG điền số từ trí nhớ; ghi vào "user_must_download".
4. Phân biệt TUYỆT ĐỐI bốn trạng thái bán: đặt cọc/giữ chỗ (deposit), đã ký hợp đồng mua bán (spa), đã bàn giao (handed_over), đã ghi nhận doanh thu (recognised). Điền sale_basis đúng chữ tài liệu dùng; tài liệu không nói rõ thì sale_basis = null.
5. Doanh số bán (presales/bookings) KHÔNG phải doanh thu. Không điền doanh thu vào ô presales và ngược lại.
6. Doanh số bán đã ký chưa ghi nhận (unbilled/backlog) KHÔNG phải "người mua trả tiền trước" trên bảng cân đối, cũng không phải "doanh thu chưa thực hiện". Ba khái niệm này không thay thế nhau; chỉ điền khi tài liệu dùng đúng khái niệm cần.
7. Tỷ lệ hấp thụ = đã bán / đã mở bán của chính đợt/dự án đó (không chia cho tổng quy hoạch). Nếu tài liệu chỉ nêu tỷ lệ trên tổng quy hoạch thì ghi vào note, không điền absorption.
8. Không chia kế hoạch năm cho quý, không nội suy, không lấy trung bình, không cộng/trừ các số để "tạo" số mới. Ngoại lệ duy nhất: data_type = "calculated" khi cả hai thành phần đều có quote nguyên văn; ghi công thức ở note.
9. data_type: "actual" = doanh nghiệp tự công bố (BCTC, báo cáo thường niên, bản tin nhà đầu tư, CBTT, nghị quyết); "calculated" = tính từ số actual (có công thức); "estimate" = ước tính của bên thứ ba (CTCK, báo chí, tổ chức tư vấn); "forecast" = kế hoạch/dự phóng (chỉ gắn period năm YYYY, không gắn quý). GDV, RNAV, pipeline luôn là estimate hoặc forecast, tách riêng khỏi số actual, không cộng vào số actual.
10. Số của công ty chứng khoán chỉ ghi data_type = "estimate" hoặc "forecast", note phải có TÊN CTCK + NGÀY phát hành báo cáo + tên báo cáo. Triển vọng, giá mục tiêu, khuyến nghị: không thu thập.
11. period chỉ có hai dạng: "YYYY-Qn" (quý dương lịch) hoặc "YYYY" (cả năm). Lũy kế 6T/9T: period = quý cuối (vd "2026-Q3"), basis = "H1"/"9M". Số actual KHÔNG được có period sau 2026-Q3. Niên độ lệch (vd TCH bắt đầu 01/04) ghi rõ ở note.
12. published phải >= ngày cuối của period (vd period 2026-Q3 thì published >= 2026-09-30). Báo cáo ra trước khi kỳ kết thúc thì đó là forecast/estimate, không phải actual.
13. Một giao dịch lẻ (bán sỉ/bulk sale cho quỹ/đối tác, chuyển nhượng dự án) ghi note "một giao dịch, không phải tổng kỳ".
14. Nhiều nguồn cho cùng một kỳ mà số khác nhau: dòng chính là số của DOANH NGHIỆP (BCTC/bản tin nhà đầu tư); số khác ghi ở note kèm tên nguồn + ngày. Không chọn trung bình, không tự quyết ai đúng.
15. Số cấp cụm/dự án gốc không được chia xuống phân khu; số phân khu không được cộng lại vào dự án gốc. Chỉ dùng project_id có trong danh sách của prompt; dự án chưa có id thì project_id = null và đưa vào "new_projects_seen".
16. Đơn vị: tỷ đồng (số thực, không dấu phân cách nghìn, dấu thập phân là dấu chấm), căn, m², triệu đồng/m², tỷ lệ 0-1. BCTC báo cáo bằng đồng/triệu đồng thì đổi sang tỷ đồng và ghi phép đổi ở note.
17. Chỉ trả về MỘT khối JSON hợp lệ (không chú thích bên trong, không dấu phẩy thừa) rồi bảng tự kiểm. Không viết văn xuôi giữa hai phần.

VAI TRÒ VÀ MỤC TIÊU
Bạn trích từ THUYẾT MINH "Hàng tồn kho" (và mục tương đương) của BCTC hợp nhất từng quý để tách tổng hàng tồn kho thành: inv_wip_bn (bất động sản dở dang: chi phí sản xuất kinh doanh dở dang/BĐS đang xây dựng), inv_finished_bn (BĐS đã hoàn thành: thành phẩm/hàng hóa BĐS/căn hộ, nhà phố đã xây xong chờ bán), inv_land_bn (quyền sử dụng đất để bán/quỹ đất ghi nhận trong hàng tồn kho nếu có dòng riêng). Hiện CẢ BA cột đều null ở 845 dòng quý (2020-Q1..2026-Q3, 32 mã); tổng inventory_bn đã có. Đây là chỉ số để dashboard tách "quỹ đất chờ triển khai / đang xây / sẵn sàng bán".

CỤM MÃ (chạy MỘT cụm mỗi lần; điền CỤM LÀM LẦN NÀY: ______):
- Cụm A (ưu tiên, 7 mã): VHM, NVL, KDH, NLG, DXG, PDR, DIG.
- Cụm B (14 mã): CEO, HDG, HDC, NTL, TCH (niên độ 01/04), VPI, AGG, TAL, KOS, NRC, SCR, LDG, DPG, NBB.
- Cụm C (11 mã bổ sung): SJS, IJC, KHG, HQC, QCG, HPX, NHA, TIG, CRE, DXS, VRE. Với DXS, CRE (môi giới) và VRE (cho thuê) hàng tồn kho BĐS thường không đáng kể; nếu thuyết minh không có BĐS tồn kho thì ghi not_found, không bịa.

KỲ CẦN LẤY: tối thiểu cuối năm 2022, 2023, 2024, 2025 (period "YYYY-Q4") và 2026-Q1, 2026-Q2, 2026-Q3. Nếu còn dung lượng, lấy thêm mọi quý 2022-Q1 đến 2026-Q3. Số là số dư CUỐI kỳ trên BCĐKT/thuyết minh (basis = "Q").

NGUỒN, THEO THỨ TỰ ƯU TIÊN
1. BCTC hợp nhất quý/năm (PDF) có thuyết minh "Hàng tồn kho" (thường tên: "Hàng tồn kho", "Chi phí sản xuất, kinh doanh dở dang", "Bất động sản hàng hóa"/"Hàng hóa bất động sản"). Dùng số HỢP NHẤT, không dùng công ty mẹ.
2. Báo cáo kiểm toán/soát xét đính kèm CBTT trên HOSE/HNX.
3. Báo cáo thường niên (chỉ để đối chiếu cuối năm).
Trang quan hệ cổ đông/CBTT chính thức (đã dùng trong repo): VHM ir.vinhomes.vn và vinhomes.vn/vi/quan-he-co-dong (có thể trả 403 cho bot; PDF Earnings Presentation nằm ở storage.googleapis.com/vinhomes-data-02/...), NVL novaland.com.vn/cong-bo-ket-qua-kinh-doanh, NLG namlongvn.com, KDH khangdien.com.vn, DXG datxanh.vn/quan-he-co-dong, PDR phatdat.com.vn, DIG dic.vn, HDG hado.com.vn, HDC hodeco.vn, CEO ceogroup.com.vn, TCH hoanghuy.vn, AGG angia.com.vn, CRE cre.com.vn, DXS datxanhservices.vn, KOS kosy.vn, NRC danhkhoi.com.vn, SCR ttcland.vn, DPG datphuong.com.vn. Mã khác: tìm trang "Quan hệ cổ đông" chính thức của chính công ty.
Trang thường chặn bot hoặc IP nước ngoài (nếu mở không được thì ghi vào user_must_download, KHÔNG đoán số): vinhomes.vn (403), hsx.vn, hnx.vn (cổng CBTT có thể chặn IP ngoài Việt Nam), ssc.gov.vn, trang CTCK cần đăng nhập (VCBS, SSI, VDSC, HSC, Vietcap/Simplize, FiinPro, Fireant), vietstock/cafef/24hmoney (tải BCTC thường cần đăng nhập, chỉ là nguồn secondary). PDF scan/bảng dạng ảnh: không OCR đáng tin, đưa vào user_must_download để người dùng kiểm tay số trang.

QUY ĐỊNH RIÊNG
- Tên dòng trong thuyết minh khác nhau giữa các công ty. Ánh xạ: "chi phí sản xuất kinh doanh dở dang/chi phí xây dựng dở dang dự án" -> inv_wip_bn; "thành phẩm" hoặc "bất động sản hoàn thành/hàng hóa bất động sản đã hoàn thành" -> inv_finished_bn; "quyền sử dụng đất/quỹ đất chờ bán/BĐS là quyền sử dụng đất" -> inv_land_bn. Ghi nguyên văn tên dòng gốc vào note; dòng không ánh xạ được thì để nguyên trong note, KHÔNG nhét vào cột.
- Không lẫn "Chi phí xây dựng cơ bản dở dang" (tài sản dài hạn) và "Bất động sản đầu tư" với hàng tồn kho. Không cộng các dòng để tạo số; nếu công ty gộp (ví dụ chỉ có một dòng "Hàng hóa bất động sản") thì để ba cột null và ghi vào note.
- Có dự phòng giảm giá hàng tồn kho: dùng số GỐC trước dự phòng nếu thuyết minh tách; ghi rõ ở definition là trước hay sau dự phòng. Tổng inventory_bn bạn ghi (nếu thuyết minh có) dùng để đối chiếu: tổng các thành phần có thể khác vì còn nguyên vật liệu, hàng gửi bán.
- Bảng này không có cột quote/page: ghi vào "note" theo mẫu "p.<trang>: «quote nguyên văn»".

LƯU Ý GỘP: company_financials là bảng sinh tự động; `--merge-staging` hiện BỎ QUA nó. File đầu ra vẫn đặt ở staging nhưng cần bước nạp riêng (người phụ trách builder sẽ viết); đừng sửa company_financials.json bằng tay.

CẤU TRÚC ĐẦU RA (file staging F03_inventory_split_<CỤM>.json):
{
 "company_financials": [ {"ticker":"XXX","period":"2025-Q4","basis":"Q","inv_wip_bn":null,"inv_finished_bn":null,"inv_land_bn":null,"inventory_bn":null,"published":"YYYY-MM-DD","data_type":"actual","source_id":"...","definition":"Hàng tồn kho theo thuyết minh BCTC hợp nhất, trước/sau dự phòng","note":"p.<trang>: «quote»; tên dòng gốc: ..."} ],
 "data_sources": [ ... ],
 "not_found": [ {"ticker":"...","period":"...","field":"inv_land_bn","docs_opened":["url"]} ],
 "user_must_download": [ ]
}

VÍ DỤ MỘT DÒNG (số minh họa):
{"ticker":"XXX","period":"2025-Q4","basis":"Q","inv_wip_bn":15000.1,"inv_finished_bn":2000.2,"inv_land_bn":null,"inventory_bn":17500.0,"published":"2026-03-20","data_type":"actual","source_id":"xxx-bctc-2025q4","definition":"Thuyết minh Hàng tồn kho hợp nhất 31/12/2025, số gốc trước dự phòng","note":"p.31: «Chi phí SXKD dở dang 15.000.100.000.000»; tên dòng gốc: Chi phí SXKD dở dang"}

data_sources: mảng các dòng {"source_id","title","publisher","doc_type","tier","url","published","accessed","note"}.
 - source_id: slug chữ thường không dấu, dạng "<mã>-<loại>-<kỳ>" (vd "vhm-bctc-2026q3", "nvl-ir-earnings-2026q3", "hnx-cbtt-pdr-20261030"); cùng một tài liệu luôn dùng cùng một source_id.
 - doc_type: BCTC | BCTN | IR | CBTT | gov | news | broker | company_web. tier: primary (nguồn gốc doanh nghiệp/cơ quan nhà nước) | secondary (báo, CTCK).
 - url: PDF trực tiếp mở được; accessed = 2026-12-10 (đổi thành ngày bạn chạy nếu khác).

SAU KHỐI JSON, in bảng tự kiểm đúng mẫu này (điền số thật, không để trống):

| Hạng mục | Giá trị |
|---|---|
| Tổng số dòng JSON (cộng các bảng) | ... |
| Số dòng theo từng bảng | bảng A: n; bảng B: m |
| Số ô null ở cột số quan trọng (liệt kê cột: số ô) | ... |
| Số dòng thiếu quote hoặc page | ... (liệt kê khóa dòng) |
| Số dòng estimate/forecast | ... |
| Số source_id không mở được URL / bị chặn | ... (liệt kê url) |
| Số dòng có published < cuối kỳ | 0 (nếu khác 0 phải sửa trước khi gửi) |
| Số dòng period > 2026-Q3 mang data_type actual | 0 |
| Mục không tìm thấy (not_found) | ... |
| Tài liệu NGƯỜI DÙNG phải tự tải rồi đính kèm (user_must_download) | ... |

Cuối cùng liệt kê tối đa 5 điểm bạn KHÔNG chắc chắn nhất (dòng nào, vì sao).
```


---

## Prompt P4. Nợ vay và trái phiếu: mã TP, phát hành, đáo hạn, dư nợ, tái cơ cấu (nhóm 4)

- Độ khó: 4/5. Rủi ro/chặn: Trung bình: HNX/HSX CBTT trái phiếu có thể chặn IP ngoài VN.
- Chạy ở: Đợt 1.
- Bảng đích: company_debt_schedule; cột capitalized_interest_bn, debt_bank_bn, debt_bond_bn của company_financials (XEM LƯU Ý GỘP).
- Cách dùng: dán nguyên khối dưới đây, điền chỗ `______`.

```text
Bạn là trợ lý thu thập dữ liệu cho dashboard bất động sản nhà ở Việt Nam. Bạn KHÔNG nhìn thấy kho mã nguồn; mọi ngữ cảnh cần thiết nằm trong prompt này. Làm việc như một kiểm toán viên: thà bỏ trống còn hơn điền sai.

QUY TẮC CẤM BỊA (bắt buộc, vi phạm = dòng bị loại):
1. Không có số trong tài liệu bạn ĐÃ MỞ được thì để null (không ghi 0, không ghi "n/a", không ước lượng) và đưa vào "not_found". Số 0 chỉ hợp lệ khi tài liệu in đúng chữ 0.
2. Mỗi số phải có đủ: source_id (khớp một dòng trong data_sources), quote = câu/dòng bảng NGUYÊN VĂN chứa số (copy, không diễn đạt lại), page (số trang PDF hoặc tên mục/thuyết minh), url mở được trên trình duyệt thường (ưu tiên PDF trực tiếp; thêm #page=N nếu biết), published (YYYY-MM-DD ngày công bố tài liệu).
3. Cấm dùng Widata/WiData/wi.vn/mcp.widata.vn làm url hoặc nguồn. Cấm dùng link yêu cầu đăng nhập, link rút gọn, link cache của công cụ. Không mở được tài liệu thì KHÔNG điền số từ trí nhớ; ghi vào "user_must_download".
4. Phân biệt TUYỆT ĐỐI bốn trạng thái bán: đặt cọc/giữ chỗ (deposit), đã ký hợp đồng mua bán (spa), đã bàn giao (handed_over), đã ghi nhận doanh thu (recognised). Điền sale_basis đúng chữ tài liệu dùng; tài liệu không nói rõ thì sale_basis = null.
5. Doanh số bán (presales/bookings) KHÔNG phải doanh thu. Không điền doanh thu vào ô presales và ngược lại.
6. Doanh số bán đã ký chưa ghi nhận (unbilled/backlog) KHÔNG phải "người mua trả tiền trước" trên bảng cân đối, cũng không phải "doanh thu chưa thực hiện". Ba khái niệm này không thay thế nhau; chỉ điền khi tài liệu dùng đúng khái niệm cần.
7. Tỷ lệ hấp thụ = đã bán / đã mở bán của chính đợt/dự án đó (không chia cho tổng quy hoạch). Nếu tài liệu chỉ nêu tỷ lệ trên tổng quy hoạch thì ghi vào note, không điền absorption.
8. Không chia kế hoạch năm cho quý, không nội suy, không lấy trung bình, không cộng/trừ các số để "tạo" số mới. Ngoại lệ duy nhất: data_type = "calculated" khi cả hai thành phần đều có quote nguyên văn; ghi công thức ở note.
9. data_type: "actual" = doanh nghiệp tự công bố (BCTC, báo cáo thường niên, bản tin nhà đầu tư, CBTT, nghị quyết); "calculated" = tính từ số actual (có công thức); "estimate" = ước tính của bên thứ ba (CTCK, báo chí, tổ chức tư vấn); "forecast" = kế hoạch/dự phóng (chỉ gắn period năm YYYY, không gắn quý). GDV, RNAV, pipeline luôn là estimate hoặc forecast, tách riêng khỏi số actual, không cộng vào số actual.
10. Số của công ty chứng khoán chỉ ghi data_type = "estimate" hoặc "forecast", note phải có TÊN CTCK + NGÀY phát hành báo cáo + tên báo cáo. Triển vọng, giá mục tiêu, khuyến nghị: không thu thập.
11. period chỉ có hai dạng: "YYYY-Qn" (quý dương lịch) hoặc "YYYY" (cả năm). Lũy kế 6T/9T: period = quý cuối (vd "2026-Q3"), basis = "H1"/"9M". Số actual KHÔNG được có period sau 2026-Q3. Niên độ lệch (vd TCH bắt đầu 01/04) ghi rõ ở note.
12. published phải >= ngày cuối của period (vd period 2026-Q3 thì published >= 2026-09-30). Báo cáo ra trước khi kỳ kết thúc thì đó là forecast/estimate, không phải actual.
13. Một giao dịch lẻ (bán sỉ/bulk sale cho quỹ/đối tác, chuyển nhượng dự án) ghi note "một giao dịch, không phải tổng kỳ".
14. Nhiều nguồn cho cùng một kỳ mà số khác nhau: dòng chính là số của DOANH NGHIỆP (BCTC/bản tin nhà đầu tư); số khác ghi ở note kèm tên nguồn + ngày. Không chọn trung bình, không tự quyết ai đúng.
15. Số cấp cụm/dự án gốc không được chia xuống phân khu; số phân khu không được cộng lại vào dự án gốc. Chỉ dùng project_id có trong danh sách của prompt; dự án chưa có id thì project_id = null và đưa vào "new_projects_seen".
16. Đơn vị: tỷ đồng (số thực, không dấu phân cách nghìn, dấu thập phân là dấu chấm), căn, m², triệu đồng/m², tỷ lệ 0-1. BCTC báo cáo bằng đồng/triệu đồng thì đổi sang tỷ đồng và ghi phép đổi ở note.
17. Chỉ trả về MỘT khối JSON hợp lệ (không chú thích bên trong, không dấu phẩy thừa) rồi bảng tự kiểm. Không viết văn xuôi giữa hai phần.

VAI TRÒ VÀ MỤC TIÊU
Bạn lập lịch nợ vay của các nhà phát triển bất động sản: (a) từng lô TRÁI PHIẾU doanh nghiệp (mã trái phiếu, ngày phát hành, ngày đáo hạn, dư nợ gốc còn lại, đã tái cơ cấu/gia hạn hay chưa); (b) nợ NGÂN HÀNG theo kỳ BCTC (vay ngắn hạn, dài hạn, dư nợ); (c) chi phí lãi vay VỐN HÓA trong kỳ.

MÃ: NVL, DXG, PDR, DIG, CEO, HDC, KDH, NLG, VHM (điền MÃ LÀM LẦN NÀY: ______; một mã mỗi lần).

ĐÃ CÓ (nguồn tổng hợp "đáo hạn trái phiếu theo CBTT HNX", chỉ có ngày đáo hạn và dư nợ, KHÔNG có mã/ngày phát hành/tái cơ cấu):
- VHM: 16 lô bond đáo hạn từ 2027-03-31 đến 2029-10-31 (gộp theo tháng).
- NLG: 5 lô (2027-08-31 950; 2027-11-30 1.000; 2028-06-30 660; 2028-09-30 500; 2029-06-30 550).
- HDC: 3 lô (2027-12-31 ~500; 2028-08-31 170,6; 2028-09-30 294).
- NVL: 2 lô (2028-07-31 chưa có dư nợ; 2032-05-31 3.428).
- DXG, PDR, DIG, CEO, KDH: CHƯA có dòng nào.
Hãy cung cấp dòng chi tiết có MÃ TRÁI PHIẾU; dòng của bạn trùng đáo hạn với dòng cũ nhưng khác khóa (có code) nên ghi vào note "thay thế dòng tổng hợp hnx-cbond-maturity-2026-12" để người dùng xóa dòng cũ sau khi gộp.

KỲ BCTC: lịch nợ tại ngày công bố gần nhất: 2026-Q3 (CBTT tháng 10-11/2026); thêm bản cuối năm 2024 và 2025 nếu có để xem xu hướng dư nợ.

NGUỒN, THEO THỨ TỰ ƯU TIÊN
1. Thuyết minh BCTC hợp nhất Q3/2026: "Vay và nợ thuê tài chính" (bảng vay ngân hàng; bảng trái phiếu phát hành: mã, ngày phát hành, kỳ hạn, lãi suất, giá trị), "Chi phí đi vay đã vốn hóa" (trong thuyết minh hàng tồn kho/chi phí XDCB dở dang).
2. CBTT về trái phiếu trên HNX (hnx.vn, mục Trái phiếu doanh nghiệp) và HOSE: công bố phát hành, mua lại trước hạn, hoán đổi, gia hạn, nghị quyết hội nghị người sở hữu trái phiếu.
3. Báo cáo thường niên 2025: mục vay và nợ, kế hoạch trả nợ.
4. Báo cáo CTCK chỉ để tìm sự kiện tái cơ cấu; số phải kiểm lại ở BCTC/CBTT.
Trang quan hệ cổ đông/CBTT chính thức (đã dùng trong repo): VHM ir.vinhomes.vn và vinhomes.vn/vi/quan-he-co-dong (có thể trả 403 cho bot; PDF Earnings Presentation nằm ở storage.googleapis.com/vinhomes-data-02/...), NVL novaland.com.vn/cong-bo-ket-qua-kinh-doanh, NLG namlongvn.com, KDH khangdien.com.vn, DXG datxanh.vn/quan-he-co-dong, PDR phatdat.com.vn, DIG dic.vn, HDG hado.com.vn, HDC hodeco.vn, CEO ceogroup.com.vn, TCH hoanghuy.vn, AGG angia.com.vn, CRE cre.com.vn, DXS datxanhservices.vn, KOS kosy.vn, NRC danhkhoi.com.vn, SCR ttcland.vn, DPG datphuong.com.vn. Mã khác: tìm trang "Quan hệ cổ đông" chính thức của chính công ty.
Trang thường chặn bot hoặc IP nước ngoài (nếu mở không được thì ghi vào user_must_download, KHÔNG đoán số): vinhomes.vn (403), hsx.vn, hnx.vn (cổng CBTT có thể chặn IP ngoài Việt Nam), ssc.gov.vn, trang CTCK cần đăng nhập (VCBS, SSI, VDSC, HSC, Vietcap/Simplize, FiinPro, Fireant), vietstock/cafef/24hmoney (tải BCTC thường cần đăng nhập, chỉ là nguồn secondary). PDF scan/bảng dạng ảnh: không OCR đáng tin, đưa vào user_must_download để người dùng kiểm tay số trang.

QUY ĐỊNH RIÊNG
- Một dòng = một lô/mã trái phiếu hoặc một khoản vay ngân hàng gộp. instrument = "bond" (code = mã trái phiếu nguyên văn nếu tài liệu có) hoặc "bank" (code = null; maturity_date = null nếu chỉ có số gộp ngắn/dài hạn, ghi rõ "ngắn hạn/dài hạn/đến hạn trả trong 12 tháng" ở note).
- outstanding_bn = DƯ NỢ GỐC còn lại tại ngày kỳ, không phải mệnh giá phát hành ban đầu, không cộng lãi dồn tích. Ghi mệnh giá phát hành và lãi suất ở note.
- restructured = true CHỈ khi tài liệu nêu gia hạn/hoãn/đổi điều khoản/hoán đổi (kèm số nghị quyết/ngày); false khi tài liệu xác nhận không thay đổi; null khi không biết (không đoán).
- Chi phí lãi vay vốn hóa: không có trong bảng company_debt_schedule; xuất ở khối "company_financials" theo từng kỳ (capitalized_interest_bn), kèm quote ở note. Tương tự tổng nợ ngân hàng/trái phiếu theo BCĐKT: debt_bank_bn, debt_bond_bn.
- Số CBTT về phát hành là số phát hành, không phải dư nợ hiện tại.

LƯU Ý GỘP: company_debt_schedule gộp được bằng --merge-staging; khối company_financials (capitalized_interest_bn, debt_bank_bn, debt_bond_bn) là bảng sinh tự động nên hiện chưa được gộp (cần bước nạp riêng).

CẤU TRÚC ĐẦU RA (file staging F04_debt_<MÃ>.json):
{
 "company_debt_schedule": [ {"ticker":"XXX","instrument":"bond|bank","code":null,"issue_date":null,"maturity_date":null,"outstanding_bn":null,"restructured":null,"period":"2026-Q3","published":"YYYY-MM-DD","data_type":"actual","source_id":"...","note":"p.<trang>: «quote»; mệnh giá phát hành ...; lãi suất ...; thay thế dòng hnx-cbond-maturity-2026-12 nếu có"} ],
 "company_financials": [ {"ticker":"XXX","period":"2026-Q3","basis":"Q","capitalized_interest_bn":null,"debt_bank_bn":null,"debt_bond_bn":null,"published":"YYYY-MM-DD","data_type":"actual","source_id":"...","definition":"...","note":"p.<trang>: «quote»"} ],
 "data_sources": [ ... ],
 "not_found": [ ],
 "user_must_download": [ ]
}

VÍ DỤ MỘT DÒNG (số/mã minh họa):
{"ticker":"XXX","instrument":"bond","code":"XXXH2300000","issue_date":"2023-05-15","maturity_date":"2028-05-15","outstanding_bn":500.0,"restructured":false,"period":"2026-Q3","published":"2026-10-30","data_type":"actual","source_id":"xxx-bctc-2026q3","note":"p.40: «...» ; mệnh giá phát hành 500 tỷ; lãi suất 11%/năm"}

data_sources: mảng các dòng {"source_id","title","publisher","doc_type","tier","url","published","accessed","note"}.
 - source_id: slug chữ thường không dấu, dạng "<mã>-<loại>-<kỳ>" (vd "vhm-bctc-2026q3", "nvl-ir-earnings-2026q3", "hnx-cbtt-pdr-20261030"); cùng một tài liệu luôn dùng cùng một source_id.
 - doc_type: BCTC | BCTN | IR | CBTT | gov | news | broker | company_web. tier: primary (nguồn gốc doanh nghiệp/cơ quan nhà nước) | secondary (báo, CTCK).
 - url: PDF trực tiếp mở được; accessed = 2026-12-10 (đổi thành ngày bạn chạy nếu khác).

SAU KHỐI JSON, in bảng tự kiểm đúng mẫu này (điền số thật, không để trống):

| Hạng mục | Giá trị |
|---|---|
| Tổng số dòng JSON (cộng các bảng) | ... |
| Số dòng theo từng bảng | bảng A: n; bảng B: m |
| Số ô null ở cột số quan trọng (liệt kê cột: số ô) | ... |
| Số dòng thiếu quote hoặc page | ... (liệt kê khóa dòng) |
| Số dòng estimate/forecast | ... |
| Số source_id không mở được URL / bị chặn | ... (liệt kê url) |
| Số dòng có published < cuối kỳ | 0 (nếu khác 0 phải sửa trước khi gửi) |
| Số dòng period > 2026-Q3 mang data_type actual | 0 |
| Mục không tìm thấy (not_found) | ... |
| Tài liệu NGƯỜI DÙNG phải tự tải rồi đính kèm (user_must_download) | ... |

Cuối cùng liệt kê tối đa 5 điểm bạn KHÔNG chắc chắn nhất (dòng nào, vì sao).
```


---

## Prompt P5. Cơ cấu doanh thu / lợi nhuận gộp theo mảng + chuỗi quý (nhóm 5)

- Độ khó: 3/5. Rủi ro/chặn: Thấp-trung bình: thuyết minh doanh thu có trong BCTC; một số PDF scan.
- Chạy ở: Đợt 1.
- Bảng đích: company_segment_financials, data_sources.
- Cách dùng: dán nguyên khối dưới đây, điền chỗ `______`.

```text
Bạn là trợ lý thu thập dữ liệu cho dashboard bất động sản nhà ở Việt Nam. Bạn KHÔNG nhìn thấy kho mã nguồn; mọi ngữ cảnh cần thiết nằm trong prompt này. Làm việc như một kiểm toán viên: thà bỏ trống còn hơn điền sai.

QUY TẮC CẤM BỊA (bắt buộc, vi phạm = dòng bị loại):
1. Không có số trong tài liệu bạn ĐÃ MỞ được thì để null (không ghi 0, không ghi "n/a", không ước lượng) và đưa vào "not_found". Số 0 chỉ hợp lệ khi tài liệu in đúng chữ 0.
2. Mỗi số phải có đủ: source_id (khớp một dòng trong data_sources), quote = câu/dòng bảng NGUYÊN VĂN chứa số (copy, không diễn đạt lại), page (số trang PDF hoặc tên mục/thuyết minh), url mở được trên trình duyệt thường (ưu tiên PDF trực tiếp; thêm #page=N nếu biết), published (YYYY-MM-DD ngày công bố tài liệu).
3. Cấm dùng Widata/WiData/wi.vn/mcp.widata.vn làm url hoặc nguồn. Cấm dùng link yêu cầu đăng nhập, link rút gọn, link cache của công cụ. Không mở được tài liệu thì KHÔNG điền số từ trí nhớ; ghi vào "user_must_download".
4. Phân biệt TUYỆT ĐỐI bốn trạng thái bán: đặt cọc/giữ chỗ (deposit), đã ký hợp đồng mua bán (spa), đã bàn giao (handed_over), đã ghi nhận doanh thu (recognised). Điền sale_basis đúng chữ tài liệu dùng; tài liệu không nói rõ thì sale_basis = null.
5. Doanh số bán (presales/bookings) KHÔNG phải doanh thu. Không điền doanh thu vào ô presales và ngược lại.
6. Doanh số bán đã ký chưa ghi nhận (unbilled/backlog) KHÔNG phải "người mua trả tiền trước" trên bảng cân đối, cũng không phải "doanh thu chưa thực hiện". Ba khái niệm này không thay thế nhau; chỉ điền khi tài liệu dùng đúng khái niệm cần.
7. Tỷ lệ hấp thụ = đã bán / đã mở bán của chính đợt/dự án đó (không chia cho tổng quy hoạch). Nếu tài liệu chỉ nêu tỷ lệ trên tổng quy hoạch thì ghi vào note, không điền absorption.
8. Không chia kế hoạch năm cho quý, không nội suy, không lấy trung bình, không cộng/trừ các số để "tạo" số mới. Ngoại lệ duy nhất: data_type = "calculated" khi cả hai thành phần đều có quote nguyên văn; ghi công thức ở note.
9. data_type: "actual" = doanh nghiệp tự công bố (BCTC, báo cáo thường niên, bản tin nhà đầu tư, CBTT, nghị quyết); "calculated" = tính từ số actual (có công thức); "estimate" = ước tính của bên thứ ba (CTCK, báo chí, tổ chức tư vấn); "forecast" = kế hoạch/dự phóng (chỉ gắn period năm YYYY, không gắn quý). GDV, RNAV, pipeline luôn là estimate hoặc forecast, tách riêng khỏi số actual, không cộng vào số actual.
10. Số của công ty chứng khoán chỉ ghi data_type = "estimate" hoặc "forecast", note phải có TÊN CTCK + NGÀY phát hành báo cáo + tên báo cáo. Triển vọng, giá mục tiêu, khuyến nghị: không thu thập.
11. period chỉ có hai dạng: "YYYY-Qn" (quý dương lịch) hoặc "YYYY" (cả năm). Lũy kế 6T/9T: period = quý cuối (vd "2026-Q3"), basis = "H1"/"9M". Số actual KHÔNG được có period sau 2026-Q3. Niên độ lệch (vd TCH bắt đầu 01/04) ghi rõ ở note.
12. published phải >= ngày cuối của period (vd period 2026-Q3 thì published >= 2026-09-30). Báo cáo ra trước khi kỳ kết thúc thì đó là forecast/estimate, không phải actual.
13. Một giao dịch lẻ (bán sỉ/bulk sale cho quỹ/đối tác, chuyển nhượng dự án) ghi note "một giao dịch, không phải tổng kỳ".
14. Nhiều nguồn cho cùng một kỳ mà số khác nhau: dòng chính là số của DOANH NGHIỆP (BCTC/bản tin nhà đầu tư); số khác ghi ở note kèm tên nguồn + ngày. Không chọn trung bình, không tự quyết ai đúng.
15. Số cấp cụm/dự án gốc không được chia xuống phân khu; số phân khu không được cộng lại vào dự án gốc. Chỉ dùng project_id có trong danh sách của prompt; dự án chưa có id thì project_id = null và đưa vào "new_projects_seen".
16. Đơn vị: tỷ đồng (số thực, không dấu phân cách nghìn, dấu thập phân là dấu chấm), căn, m², triệu đồng/m², tỷ lệ 0-1. BCTC báo cáo bằng đồng/triệu đồng thì đổi sang tỷ đồng và ghi phép đổi ở note.
17. Chỉ trả về MỘT khối JSON hợp lệ (không chú thích bên trong, không dấu phẩy thừa) rồi bảng tự kiểm. Không viết văn xuôi giữa hai phần.

VAI TRÒ VÀ MỤC TIÊU
Bạn trích cơ cấu DOANH THU THUẦN và LỢI NHUẬN GỘP theo mảng hoạt động từ thuyết minh BCTC hợp nhất (mục "Doanh thu bán hàng và cung cấp dịch vụ", "Giá vốn hàng bán", "Thông tin bộ phận"). Mảng (segment) chỉ nhận: property_sale (bán BĐS), bulk_sale (chuyển nhượng dự án/bán sỉ một giao dịch lớn), leasing (cho thuê), service (dịch vụ/quản lý), construction (xây dựng), brokerage (môi giới), other.

MÃ: CEO, VRE (toàn bộ mảng), VHM (tách riêng bulk_sale), NVL, NLG, DXG, CRE, HDG, HDC (cần GIÁ VỐN và lợi nhuận gộp theo mảng). Chạy MỘT mã mỗi lần (MÃ LÀM LẦN NÀY: ______). Giai đoạn sau nếu còn ngân sách: KDH, PDR, DIG, DXS.

KỲ: chuỗi quý 2022-Q1 đến 2026-Q2 (và 2026-Q3 nếu còn thiếu). Mỗi quý lấy số RIÊNG QUÝ (basis "Q"); BCTC quý 4 thường chỉ có số cả năm: lấy FY (basis "FY", period = năm) rồi để quý 4 trống (không tự trừ). 6T/9T lũy kế: basis "H1"/"9M".

ĐÃ CÓ (không cào lại): VHM Q1-Q3/2026 theo property_sale/construction/service (+ other Q1, brokerage Q2-Q3); NVL 9T/2026 (property_sale 9.830,955; service 185,149; leasing 199,811); KDH Q3/2026 và 9T; NLG 9T/2026; DXG, PDR, DIG, HDG, CRE, DXS: chỉ Q3/2026 hoặc 9T/2026; gross_profit_bn của mọi dòng đang null. VRE và CEO: CHƯA có dòng nào. VHM bulk_sale chưa có dòng riêng.

NGUỒN, THEO THỨ TỰ ƯU TIÊN
1. Thuyết minh BCTC hợp nhất quý/năm (doanh thu theo loại hình, giá vốn theo loại hình hoặc bộ phận).
2. Bản tin nhà đầu tư slide "Cơ cấu doanh thu/lợi nhuận".
3. Báo cáo thường niên (bảng doanh thu theo mảng; VRE: doanh thu cho thuê, dịch vụ, bán BĐS).
Trang quan hệ cổ đông/CBTT chính thức (đã dùng trong repo): VHM ir.vinhomes.vn và vinhomes.vn/vi/quan-he-co-dong (có thể trả 403 cho bot; PDF Earnings Presentation nằm ở storage.googleapis.com/vinhomes-data-02/...), NVL novaland.com.vn/cong-bo-ket-qua-kinh-doanh, NLG namlongvn.com, KDH khangdien.com.vn, DXG datxanh.vn/quan-he-co-dong, PDR phatdat.com.vn, DIG dic.vn, HDG hado.com.vn, HDC hodeco.vn, CEO ceogroup.com.vn, TCH hoanghuy.vn, AGG angia.com.vn, CRE cre.com.vn, DXS datxanhservices.vn, KOS kosy.vn, NRC danhkhoi.com.vn, SCR ttcland.vn, DPG datphuong.com.vn. Mã khác: tìm trang "Quan hệ cổ đông" chính thức của chính công ty.
Trang thường chặn bot hoặc IP nước ngoài (nếu mở không được thì ghi vào user_must_download, KHÔNG đoán số): vinhomes.vn (403), hsx.vn, hnx.vn (cổng CBTT có thể chặn IP ngoài Việt Nam), ssc.gov.vn, trang CTCK cần đăng nhập (VCBS, SSI, VDSC, HSC, Vietcap/Simplize, FiinPro, Fireant), vietstock/cafef/24hmoney (tải BCTC thường cần đăng nhập, chỉ là nguồn secondary). PDF scan/bảng dạng ảnh: không OCR đáng tin, đưa vào user_must_download để người dùng kiểm tay số trang.

QUY ĐỊNH RIÊNG
- gross_profit_bn: chỉ khi tài liệu nêu lợi nhuận gộp theo mảng, HOẶC nêu cả doanh thu lẫn giá vốn của CÙNG mảng và CÙNG kỳ (khi đó data_type = "calculated", note ghi "doanh thu X - giá vốn Y", kèm hai quote). Giá vốn gộp nhiều mảng thì không tách.
- bulk_sale (VHM, NLG, NVL, HDC): chỉ khi tài liệu tách riêng khoản chuyển nhượng dự án/bán sỉ (ví dụ bán cho quỹ, nhượng vốn). Ghi note "một giao dịch, không phải tổng kỳ" và tên đối tác/dự án nếu nêu. Không suy bulk_sale bằng cách lấy tổng doanh thu bán BĐS trừ phần bán lẻ.
- Doanh thu có thể âm do hoàn/hủy hợp đồng: giữ nguyên số âm, ghi note. Không làm tròn.
- NLG: thuyết minh ghi cột "kỳ này"; xác nhận bằng quote xem là quý hay lũy kế 9 tháng (đối chiếu P11) rồi mới gán basis.
- Tổng doanh thu các mảng phải khớp doanh thu thuần trên báo cáo kết quả kinh doanh cùng kỳ (sai số làm tròn); lệch thì ghi vào note, không tự chỉnh.
- VRE có mảng cho thuê, dịch vụ, bán BĐS (nhượng dự án): gán leasing/service/property_sale.

CẤU TRÚC ĐẦU RA (file staging F05_segments_<MÃ>.json):
{
 "company_segment_financials": [ {"ticker":"XXX","period":"2025-Q2","basis":"Q|H1|9M|FY","segment":"property_sale|bulk_sale|leasing|service|construction|brokerage|other","revenue_bn":null,"gross_profit_bn":null,"data_type":"actual|calculated","published":"YYYY-MM-DD","source_id":"...","page":"...","note":"«quote nguyên văn»; công thức nếu calculated"} ],
 "data_sources": [ ... ],
 "not_found": [ ],
 "user_must_download": [ ]
}
Khóa dòng: ticker+period+basis+segment.

VÍ DỤ MỘT DÒNG (số minh họa):
{"ticker":"XXX","period":"2025-Q2","basis":"Q","segment":"leasing","revenue_bn":123.4,"gross_profit_bn":null,"data_type":"actual","published":"2025-07-30","source_id":"xxx-bctc-2025q2","page":"TM 27","note":"«Doanh thu cho thuê ... 123.400.000.000»"}

data_sources: mảng các dòng {"source_id","title","publisher","doc_type","tier","url","published","accessed","note"}.
 - source_id: slug chữ thường không dấu, dạng "<mã>-<loại>-<kỳ>" (vd "vhm-bctc-2026q3", "nvl-ir-earnings-2026q3", "hnx-cbtt-pdr-20261030"); cùng một tài liệu luôn dùng cùng một source_id.
 - doc_type: BCTC | BCTN | IR | CBTT | gov | news | broker | company_web. tier: primary (nguồn gốc doanh nghiệp/cơ quan nhà nước) | secondary (báo, CTCK).
 - url: PDF trực tiếp mở được; accessed = 2026-12-10 (đổi thành ngày bạn chạy nếu khác).

SAU KHỐI JSON, in bảng tự kiểm đúng mẫu này (điền số thật, không để trống):

| Hạng mục | Giá trị |
|---|---|
| Tổng số dòng JSON (cộng các bảng) | ... |
| Số dòng theo từng bảng | bảng A: n; bảng B: m |
| Số ô null ở cột số quan trọng (liệt kê cột: số ô) | ... |
| Số dòng thiếu quote hoặc page | ... (liệt kê khóa dòng) |
| Số dòng estimate/forecast | ... |
| Số source_id không mở được URL / bị chặn | ... (liệt kê url) |
| Số dòng có published < cuối kỳ | 0 (nếu khác 0 phải sửa trước khi gửi) |
| Số dòng period > 2026-Q3 mang data_type actual | 0 |
| Mục không tìm thấy (not_found) | ... |
| Tài liệu NGƯỜI DÙNG phải tự tải rồi đính kèm (user_must_download) | ... |

Cuối cùng liệt kê tối đa 5 điểm bạn KHÔNG chắc chắn nhất (dòng nào, vì sao).
```


---

## Prompt P6. Mốc pháp lý gốc theo dự án (nhóm 6)

- Độ khó: 5/5. Rủi ro/chặn: Cao: văn bản địa phương, Công báo; nhiều dự án không công khai.
- Chạy ở: Đợt 2.
- Bảng đích: project_legal_milestones, data_sources.
- Cách dùng: dán nguyên khối dưới đây, điền chỗ `______`.

```text
Bạn là trợ lý thu thập dữ liệu cho dashboard bất động sản nhà ở Việt Nam. Bạn KHÔNG nhìn thấy kho mã nguồn; mọi ngữ cảnh cần thiết nằm trong prompt này. Làm việc như một kiểm toán viên: thà bỏ trống còn hơn điền sai.

QUY TẮC CẤM BỊA (bắt buộc, vi phạm = dòng bị loại):
1. Không có số trong tài liệu bạn ĐÃ MỞ được thì để null (không ghi 0, không ghi "n/a", không ước lượng) và đưa vào "not_found". Số 0 chỉ hợp lệ khi tài liệu in đúng chữ 0.
2. Mỗi số phải có đủ: source_id (khớp một dòng trong data_sources), quote = câu/dòng bảng NGUYÊN VĂN chứa số (copy, không diễn đạt lại), page (số trang PDF hoặc tên mục/thuyết minh), url mở được trên trình duyệt thường (ưu tiên PDF trực tiếp; thêm #page=N nếu biết), published (YYYY-MM-DD ngày công bố tài liệu).
3. Cấm dùng Widata/WiData/wi.vn/mcp.widata.vn làm url hoặc nguồn. Cấm dùng link yêu cầu đăng nhập, link rút gọn, link cache của công cụ. Không mở được tài liệu thì KHÔNG điền số từ trí nhớ; ghi vào "user_must_download".
4. Phân biệt TUYỆT ĐỐI bốn trạng thái bán: đặt cọc/giữ chỗ (deposit), đã ký hợp đồng mua bán (spa), đã bàn giao (handed_over), đã ghi nhận doanh thu (recognised). Điền sale_basis đúng chữ tài liệu dùng; tài liệu không nói rõ thì sale_basis = null.
5. Doanh số bán (presales/bookings) KHÔNG phải doanh thu. Không điền doanh thu vào ô presales và ngược lại.
6. Doanh số bán đã ký chưa ghi nhận (unbilled/backlog) KHÔNG phải "người mua trả tiền trước" trên bảng cân đối, cũng không phải "doanh thu chưa thực hiện". Ba khái niệm này không thay thế nhau; chỉ điền khi tài liệu dùng đúng khái niệm cần.
7. Tỷ lệ hấp thụ = đã bán / đã mở bán của chính đợt/dự án đó (không chia cho tổng quy hoạch). Nếu tài liệu chỉ nêu tỷ lệ trên tổng quy hoạch thì ghi vào note, không điền absorption.
8. Không chia kế hoạch năm cho quý, không nội suy, không lấy trung bình, không cộng/trừ các số để "tạo" số mới. Ngoại lệ duy nhất: data_type = "calculated" khi cả hai thành phần đều có quote nguyên văn; ghi công thức ở note.
9. data_type: "actual" = doanh nghiệp tự công bố (BCTC, báo cáo thường niên, bản tin nhà đầu tư, CBTT, nghị quyết); "calculated" = tính từ số actual (có công thức); "estimate" = ước tính của bên thứ ba (CTCK, báo chí, tổ chức tư vấn); "forecast" = kế hoạch/dự phóng (chỉ gắn period năm YYYY, không gắn quý). GDV, RNAV, pipeline luôn là estimate hoặc forecast, tách riêng khỏi số actual, không cộng vào số actual.
10. Số của công ty chứng khoán chỉ ghi data_type = "estimate" hoặc "forecast", note phải có TÊN CTCK + NGÀY phát hành báo cáo + tên báo cáo. Triển vọng, giá mục tiêu, khuyến nghị: không thu thập.
11. period chỉ có hai dạng: "YYYY-Qn" (quý dương lịch) hoặc "YYYY" (cả năm). Lũy kế 6T/9T: period = quý cuối (vd "2026-Q3"), basis = "H1"/"9M". Số actual KHÔNG được có period sau 2026-Q3. Niên độ lệch (vd TCH bắt đầu 01/04) ghi rõ ở note.
12. published phải >= ngày cuối của period (vd period 2026-Q3 thì published >= 2026-09-30). Báo cáo ra trước khi kỳ kết thúc thì đó là forecast/estimate, không phải actual.
13. Một giao dịch lẻ (bán sỉ/bulk sale cho quỹ/đối tác, chuyển nhượng dự án) ghi note "một giao dịch, không phải tổng kỳ".
14. Nhiều nguồn cho cùng một kỳ mà số khác nhau: dòng chính là số của DOANH NGHIỆP (BCTC/bản tin nhà đầu tư); số khác ghi ở note kèm tên nguồn + ngày. Không chọn trung bình, không tự quyết ai đúng.
15. Số cấp cụm/dự án gốc không được chia xuống phân khu; số phân khu không được cộng lại vào dự án gốc. Chỉ dùng project_id có trong danh sách của prompt; dự án chưa có id thì project_id = null và đưa vào "new_projects_seen".
16. Đơn vị: tỷ đồng (số thực, không dấu phân cách nghìn, dấu thập phân là dấu chấm), căn, m², triệu đồng/m², tỷ lệ 0-1. BCTC báo cáo bằng đồng/triệu đồng thì đổi sang tỷ đồng và ghi phép đổi ở note.
17. Chỉ trả về MỘT khối JSON hợp lệ (không chú thích bên trong, không dấu phẩy thừa) rồi bảng tự kiểm. Không viết văn xuôi giữa hai phần.

VAI TRÒ VÀ MỤC TIÊU
Bạn lập hồ sơ pháp lý cấp dự án cho các dự án nhà ở trọng điểm: các mốc quy hoạch/chủ trương/giao đất/tiền sử dụng đất/giấy phép xây dựng/điều kiện bán/sổ hồng, mỗi mốc có số văn bản và trích dẫn nguyên văn. Mốc (milestone) chỉ nhận: investment_policy (chủ trương đầu tư/phê duyệt chủ đầu tư), master_plan_1_2000, master_plan_1_500, land_allocation (giao/cho thuê đất), land_levy (xác định/nộp tiền sử dụng đất), construction_permit (GPXD), groundbreaking (khởi công), eligible_to_sell (đủ điều kiện bán nhà hình thành trong tương lai), handover, title_deed (sổ hồng/giấy chứng nhận).

MÃ: chạy MỘT mã mỗi lần (MÃ LÀM LẦN NÀY: ______) theo thứ tự VHM, NVL, KDH, NLG, DXG, PDR, DIG, HDC, TCH. Dự án và mốc ĐÃ CÓ liệt kê dưới đây (không cào lại mốc đã có; chỉ thêm mốc mới hoặc sửa nếu sai):
VHM:
  - vhm-wonder | Vinhomes Wonder City | Thành phố Hà Nội | mốc ĐÃ CÓ: chưa có mốc nào
  - vhm-green-city | Vinhomes Green City | Tây Ninh | mốc ĐÃ CÓ: chưa có mốc nào
  - vhm-golden-city | Vinhomes Golden City | Thành phố Hải Phòng | mốc ĐÃ CÓ: chưa có mốc nào
  - vhm-green-paradise | Vinhomes Green Paradise | Thành phố Hồ Chí Minh | mốc ĐÃ CÓ: chưa có mốc nào
  - vhm-happy-home-trang-cat | Happy Home Tràng Cát | Thành phố Hải Phòng | mốc ĐÃ CÓ: chưa có mốc nào
  - vhm-hai-van-bay | Vinhomes Hải Vân Bay | Thành phố Đà Nẵng | mốc ĐÃ CÓ: chưa có mốc nào
  - vhm-global-gate-ha-long | Vinhomes Global Gate Hạ Long | Quảng Ninh | mốc ĐÃ CÓ: chưa có mốc nào
  - vhm-saigon-park | Vinhomes Sài Gòn Park | Thành phố Hồ Chí Minh | mốc ĐÃ CÓ: chưa có mốc nào
  - vhm-ocean-2 | Vinhomes Ocean Park 2 | Hưng Yên | mốc ĐÃ CÓ: chưa có mốc nào
  - vhm-ocean-3 | Vinhomes Ocean Park 3 | Hưng Yên | mốc ĐÃ CÓ: chưa có mốc nào
  - vhm-smart-city | Vinhomes Smart City | Thành phố Hà Nội | mốc ĐÃ CÓ: chưa có mốc nào
  - vhm-royal-island | Vinhomes Royal Island | Thành phố Hải Phòng | mốc ĐÃ CÓ: chưa có mốc nào
  - vhm-grand-park | Vinhomes Grand Park | Thành phố Hồ Chí Minh | mốc ĐÃ CÓ: chưa có mốc nào
  - vhm-phuoc-vinh-tay | Khu đô thị mới Phước Vĩnh Tây | Tây Ninh | mốc ĐÃ CÓ: chưa có mốc nào
  - vhm-cam-ranh | Khu đô thị ven vịnh Cam Ranh | Khánh Hòa | mốc ĐÃ CÓ: chưa có mốc nào
NVL:
  - nvl-aqua-city | Cụm Aqua City | Đồng Nai | mốc ĐÃ CÓ: handover:in_progress
  - nvl-phan-thiet | NovaWorld Phan Thiết | Lâm Đồng | mốc ĐÃ CÓ: handover:in_progress, handover:in_progress
  - nvl-ho-tram | NovaWorld Hồ Tràm | Thành phố Hồ Chí Minh | mốc ĐÃ CÓ: handover:in_progress
  - nvl-ho-tram-tropicana | The Tropicana | Thành phố Hồ Chí Minh | mốc ĐÃ CÓ: handover:in_progress
  - nvl-ho-tram-wonderland | Wonderland | Thành phố Hồ Chí Minh | mốc ĐÃ CÓ: handover:in_progress
  - nvl-grand-manhattan | The Grand Manhattan | Thành phố Hồ Chí Minh | mốc ĐÃ CÓ: construction_permit:done, eligible_to_sell:planned
  - nvl-victoria | Victoria Village | Thành phố Hồ Chí Minh | mốc ĐÃ CÓ: title_deed:in_progress
  - nvl-sunrise-riverside | Sunrise Riverside | Thành phố Hồ Chí Minh | mốc ĐÃ CÓ: title_deed:in_progress
  - nvl-palm-city | Palm City | Thành phố Hồ Chí Minh | mốc ĐÃ CÓ: chưa có mốc nào
  - nvl-aqua-waterfront | Aqua Waterfront City | Đồng Nai | mốc ĐÃ CÓ: eligible_to_sell:in_progress
  - nvl-aqua-riverside | Aqua Riverside City | Đồng Nai | mốc ĐÃ CÓ: eligible_to_sell:in_progress
  - nvl-aqua-marina | Aqua Marina City | Đồng Nai | mốc ĐÃ CÓ: eligible_to_sell:in_progress
  - nvl-phoenix-island | Phoenix Island | Đồng Nai | mốc ĐÃ CÓ: eligible_to_sell:in_progress
  - nvl-kingston | Kingston Residence | Thành phố Hồ Chí Minh | mốc ĐÃ CÓ: title_deed:planned
  - nvl-sun-avenue | The Sun Avenue | Thành phố Hồ Chí Minh | mốc ĐÃ CÓ: title_deed:planned
KDH:
  - kdh-gladia | Gladia by the Waters | Thành phố Hồ Chí Minh | mốc ĐÃ CÓ: chưa có mốc nào
  - kdh-clarita | The Clarita | Thành phố Hồ Chí Minh | mốc ĐÃ CÓ: chưa có mốc nào
  - kdh-emeria | Emeria | Thành phố Hồ Chí Minh | mốc ĐÃ CÓ: chưa có mốc nào
  - kdh-privia | The Privia | Thành phố Hồ Chí Minh | mốc ĐÃ CÓ: chưa có mốc nào
  - kdh-classia | The Classia | Thành phố Hồ Chí Minh | mốc ĐÃ CÓ: title_deed:done
  - kdh-tan-tao-a | Khu đô thị Tân Tạo A | Thành phố Hồ Chí Minh | mốc ĐÃ CÓ: chưa có mốc nào
  - kdh-solina | The Solina (11A) | Thành phố Hồ Chí Minh | mốc ĐÃ CÓ: chưa có mốc nào
  - kdh-binh-trung-mo-rong | Bình Trưng mở rộng | Thành phố Hồ Chí Minh | mốc ĐÃ CÓ: chưa có mốc nào
  - kdh-phong-phu-2 | Phong Phú 2 | Thành phố Hồ Chí Minh | mốc ĐÃ CÓ: investment_policy:in_progress
NLG:
  - nlg-waterpoint | Waterpoint | Tây Ninh | mốc ĐÃ CÓ: chưa có mốc nào
  - nlg-izumi | Izumi City | Đồng Nai | mốc ĐÃ CÓ: chưa có mốc nào
  - nlg-mizuki | Mizuki Park | Thành phố Hồ Chí Minh | mốc ĐÃ CÓ: chưa có mốc nào
  - nlg-akari | Akari City | Thành phố Hồ Chí Minh | mốc ĐÃ CÓ: chưa có mốc nào
  - nlg-can-tho | Nam Long II Central Lake | Thành phố Cần Thơ | mốc ĐÃ CÓ: chưa có mốc nào
  - nlg-dai-phuoc | Nam Long Đại Phước | Đồng Nai | mốc ĐÃ CÓ: chưa có mốc nào
  - nlg-trellia | Trellia Cove | Thành phố Hồ Chí Minh | mốc ĐÃ CÓ: chưa có mốc nào
  - nlg-can-tho-noXH | EHomeS Cần Thơ | Thành phố Cần Thơ | mốc ĐÃ CÓ: chưa có mốc nào
  - nlg-an-zen | An Zen Residences | Thành phố Hải Phòng | mốc ĐÃ CÓ: chưa có mốc nào
DXG:
  - dxg-prive | The Privé | Thành phố Hồ Chí Minh | mốc ĐÃ CÓ: chưa có mốc nào
  - dxg-gem-sky-world | Gem Sky World | Đồng Nai | mốc ĐÃ CÓ: chưa có mốc nào
  - dxg-home-park-city | Home Park City | ? | mốc ĐÃ CÓ: chưa có mốc nào
  - dxg-regal-legend | Regal Legend | ? | mốc ĐÃ CÓ: chưa có mốc nào
  - dxg-green-vision | Green Vision | ? | mốc ĐÃ CÓ: chưa có mốc nào
PDR:
  - pdr-bac-ha-thanh | Quy Nhơn Iconic (Bắc Hà Thanh) | Gia Lai | mốc ĐÃ CÓ: chưa có mốc nào
  - pdr-everrich-2 | The EverRich 2 | Thành phố Hồ Chí Minh | mốc ĐÃ CÓ: chưa có mốc nào
  - pdr-thuan-an-1 | Thuận An 1 | Thành phố Hồ Chí Minh | mốc ĐÃ CÓ: chưa có mốc nào
  - pdr-thuan-an-2 | Thuận An 2 | Thành phố Hồ Chí Minh | mốc ĐÃ CÓ: chưa có mốc nào
DIG:
  - dig-nam-vinh-yen | Khu đô thị mới Nam Vĩnh Yên | Phú Thọ | mốc ĐÃ CÓ: chưa có mốc nào
  - dig-nam-vinh-yen-noxh | Nhà ở xã hội lô E4-29 | Phú Thọ | mốc ĐÃ CÓ: groundbreaking:planned
  - dig-vi-thanh | Khu dân cư thương mại Vị Thanh | Thành phố Cần Thơ | mốc ĐÃ CÓ: chưa có mốc nào
  - dig-dai-phuoc | Khu đô thị du lịch sinh thái Đại Phước | Đồng Nai | mốc ĐÃ CÓ: chưa có mốc nào
  - dig-long-tan | Khu đô thị du lịch Long Tân | Đồng Nai | mốc ĐÃ CÓ: chưa có mốc nào
  - dig-csj | Cap Saint Jacques (CSJ) | Thành phố Hồ Chí Minh | mốc ĐÃ CÓ: chưa có mốc nào
  - dig-hiep-phuoc | Khu dân cư Hiệp Phước | Đồng Nai | mốc ĐÃ CÓ: groundbreaking:planned
HDC:
  - hdc-light-city | The Light City | Thành phố Hồ Chí Minh | mốc ĐÃ CÓ: chưa có mốc nào
  - hdc-ngoc-tuoc | Ngọc Tước 2 | Thành phố Hồ Chí Minh | mốc ĐÃ CÓ: chưa có mốc nào
TCH:
  - tch-new-city | Hoàng Huy New City | Thành phố Hải Phòng | mốc ĐÃ CÓ: chưa có mốc nào
  - tch-green-river | Hoàng Huy Green River | Thành phố Hải Phòng | mốc ĐÃ CÓ: groundbreaking:in_progress
  - tch-tan-duong-hoa-dong | Khu đô thị Tân Dương – Hoa Động | Thành phố Hải Phòng | mốc ĐÃ CÓ: investment_policy:done

NGUỒN, THEO THỨ TỰ ƯU TIÊN
1. Văn bản gốc: Quyết định phê duyệt quy hoạch 1/2000, 1/500, quyết định chủ trương đầu tư/chấp thuận nhà đầu tư, quyết định giao đất/cho thuê đất, thông báo nộp tiền sử dụng đất, giấy phép xây dựng: cổng thông tin UBND tỉnh/TP, Công báo, Sở Xây dựng, Sở Quy hoạch-Kiến trúc, thư viện pháp luật (chỉ để tìm số văn bản; trích nguyên văn từ văn bản gốc nếu mở được).
2. Văn bản của Sở Xây dựng về "đủ điều kiện được bán nhà ở hình thành trong tương lai" (liệt kê dự án, số văn bản, ngày).
3. CBTT của công ty trên HOSE/HNX và trang IR: nghị quyết HĐQT về pháp lý, thông báo khởi công, bàn giao.
4. Báo cáo thường niên 2025, bản tin nhà đầu tư Q3/2026: mục "Pháp lý dự án".
5. Nghị quyết gỡ vướng của Quốc hội/Chính phủ (ví dụ Nghị quyết 171/2024/QH15) khi dự án áp dụng: ghi số nghị quyết ở note.
6. Báo chí: chỉ để TÌM số văn bản; mốc phải xác nhận ở văn bản gốc, nếu không thì status = "in_progress" hoặc để not_found.
Trang quan hệ cổ đông/CBTT chính thức (đã dùng trong repo): VHM ir.vinhomes.vn và vinhomes.vn/vi/quan-he-co-dong (có thể trả 403 cho bot; PDF Earnings Presentation nằm ở storage.googleapis.com/vinhomes-data-02/...), NVL novaland.com.vn/cong-bo-ket-qua-kinh-doanh, NLG namlongvn.com, KDH khangdien.com.vn, DXG datxanh.vn/quan-he-co-dong, PDR phatdat.com.vn, DIG dic.vn, HDG hado.com.vn, HDC hodeco.vn, CEO ceogroup.com.vn, TCH hoanghuy.vn, AGG angia.com.vn, CRE cre.com.vn, DXS datxanhservices.vn, KOS kosy.vn, NRC danhkhoi.com.vn, SCR ttcland.vn, DPG datphuong.com.vn. Mã khác: tìm trang "Quan hệ cổ đông" chính thức của chính công ty.
Trang thường chặn bot hoặc IP nước ngoài (nếu mở không được thì ghi vào user_must_download, KHÔNG đoán số): vinhomes.vn (403), hsx.vn, hnx.vn (cổng CBTT có thể chặn IP ngoài Việt Nam), ssc.gov.vn, trang CTCK cần đăng nhập (VCBS, SSI, VDSC, HSC, Vietcap/Simplize, FiinPro, Fireant), vietstock/cafef/24hmoney (tải BCTC thường cần đăng nhập, chỉ là nguồn secondary). PDF scan/bảng dạng ảnh: không OCR đáng tin, đưa vào user_must_download để người dùng kiểm tay số trang.

QUY ĐỊNH RIÊNG
- Mỗi dòng: project_id, milestone, date (YYYY | YYYY-MM | YYYY-MM-DD, null nếu nguồn không nêu), status (done | in_progress | planned | blocked), doc_no (số văn bản nguyên văn, ví dụ dạng "1234/QĐ-UBND"; null nếu không có), expected_year (chỉ khi status = planned), published (ngày ban hành văn bản/ngày CBTT), source_id, quote (nguyên văn), note.
- status "done" chỉ khi có văn bản/nguồn gốc xác nhận ĐÃ có. "eligible_to_sell" phải có văn bản của Sở Xây dựng; KHÔNG suy từ việc đã mở bán. "land_levy" done = đã nộp đủ hoặc có quyết định và chứng từ; đã xác định nhưng chưa nộp = in_progress.
- blocked = dự án vướng pháp lý/thanh tra/dừng: ghi lý do, cơ quan, ngày trong note.
- Cụm dự án (ví dụ Aqua City) không gán mốc của phân khu và ngược lại. Mỗi mốc chỉ gán cho project_id đúng văn bản đề cập.
- Một mốc có nhiều văn bản (điều chỉnh): một dòng cho văn bản hiện hành, nêu văn bản cũ ở note.

CẤU TRÚC ĐẦU RA (file staging F06_legal_<MÃ>.json):
{
 "project_legal_milestones": [ {"project_id":"...","ticker":"XXX","milestone":"master_plan_1_500","date":null,"status":"done|in_progress|planned|blocked","doc_no":null,"expected_year":null,"published":"YYYY-MM-DD","source_id":"...","quote":"...","note":null} ],
 "data_sources": [ ... ],
 "not_found": [ {"project_id":"...","milestone":"title_deed","docs_opened":["url"]} ],
 "user_must_download": [ ]
}
Khóa dòng: project_id+milestone+date+doc_no.

VÍ DỤ MỘT DÒNG (số văn bản minh họa):
{"project_id":"xxx-vi-du","ticker":"XXX","milestone":"master_plan_1_500","date":"2023-04-12","status":"done","doc_no":"123/QĐ-UBND","expected_year":null,"published":"2023-04-12","source_id":"xxx-ubnd-123-2023","quote":"«Phê duyệt quy hoạch chi tiết tỷ lệ 1/500 ...»","note":"điều chỉnh lần 1"}

data_sources: mảng các dòng {"source_id","title","publisher","doc_type","tier","url","published","accessed","note"}.
 - source_id: slug chữ thường không dấu, dạng "<mã>-<loại>-<kỳ>" (vd "vhm-bctc-2026q3", "nvl-ir-earnings-2026q3", "hnx-cbtt-pdr-20261030"); cùng một tài liệu luôn dùng cùng một source_id.
 - doc_type: BCTC | BCTN | IR | CBTT | gov | news | broker | company_web. tier: primary (nguồn gốc doanh nghiệp/cơ quan nhà nước) | secondary (báo, CTCK).
 - url: PDF trực tiếp mở được; accessed = 2026-12-10 (đổi thành ngày bạn chạy nếu khác).

SAU KHỐI JSON, in bảng tự kiểm đúng mẫu này (điền số thật, không để trống):

| Hạng mục | Giá trị |
|---|---|
| Tổng số dòng JSON (cộng các bảng) | ... |
| Số dòng theo từng bảng | bảng A: n; bảng B: m |
| Số ô null ở cột số quan trọng (liệt kê cột: số ô) | ... |
| Số dòng thiếu quote hoặc page | ... (liệt kê khóa dòng) |
| Số dòng estimate/forecast | ... |
| Số source_id không mở được URL / bị chặn | ... (liệt kê url) |
| Số dòng có published < cuối kỳ | 0 (nếu khác 0 phải sửa trước khi gửi) |
| Số dòng period > 2026-Q3 mang data_type actual | 0 |
| Mục không tìm thấy (not_found) | ... |
| Tài liệu NGƯỜI DÙNG phải tự tải rồi đính kèm (user_must_download) | ... |

Cuối cùng liệt kê tối đa 5 điểm bạn KHÔNG chắc chắn nhất (dòng nào, vì sao).
```


---

## Prompt P7. Tọa độ 82 dự án chưa có (nhóm 7) + hướng dẫn người dùng xác nhận OSM

- Độ khó: 3/5. Rủi ro/chặn: Thấp: OpenStreetMap công khai; cần người xác nhận bằng mắt.
- Chạy ở: Đợt 0 (chạy ngay, độc lập).
- Bảng đích: projects (lat, lon, coord_*), data_sources.
- Cách dùng: dán nguyên khối dưới đây, điền chỗ `______`.

```text
Bạn là trợ lý thu thập dữ liệu cho dashboard bất động sản nhà ở Việt Nam. Bạn KHÔNG nhìn thấy kho mã nguồn; mọi ngữ cảnh cần thiết nằm trong prompt này. Làm việc như một kiểm toán viên: thà bỏ trống còn hơn điền sai.

QUY TẮC CẤM BỊA (bắt buộc, vi phạm = dòng bị loại):
1. Không có số trong tài liệu bạn ĐÃ MỞ được thì để null (không ghi 0, không ghi "n/a", không ước lượng) và đưa vào "not_found". Số 0 chỉ hợp lệ khi tài liệu in đúng chữ 0.
2. Mỗi số phải có đủ: source_id (khớp một dòng trong data_sources), quote = câu/dòng bảng NGUYÊN VĂN chứa số (copy, không diễn đạt lại), page (số trang PDF hoặc tên mục/thuyết minh), url mở được trên trình duyệt thường (ưu tiên PDF trực tiếp; thêm #page=N nếu biết), published (YYYY-MM-DD ngày công bố tài liệu).
3. Cấm dùng Widata/WiData/wi.vn/mcp.widata.vn làm url hoặc nguồn. Cấm dùng link yêu cầu đăng nhập, link rút gọn, link cache của công cụ. Không mở được tài liệu thì KHÔNG điền số từ trí nhớ; ghi vào "user_must_download".
4. Phân biệt TUYỆT ĐỐI bốn trạng thái bán: đặt cọc/giữ chỗ (deposit), đã ký hợp đồng mua bán (spa), đã bàn giao (handed_over), đã ghi nhận doanh thu (recognised). Điền sale_basis đúng chữ tài liệu dùng; tài liệu không nói rõ thì sale_basis = null.
5. Doanh số bán (presales/bookings) KHÔNG phải doanh thu. Không điền doanh thu vào ô presales và ngược lại.
6. Doanh số bán đã ký chưa ghi nhận (unbilled/backlog) KHÔNG phải "người mua trả tiền trước" trên bảng cân đối, cũng không phải "doanh thu chưa thực hiện". Ba khái niệm này không thay thế nhau; chỉ điền khi tài liệu dùng đúng khái niệm cần.
7. Tỷ lệ hấp thụ = đã bán / đã mở bán của chính đợt/dự án đó (không chia cho tổng quy hoạch). Nếu tài liệu chỉ nêu tỷ lệ trên tổng quy hoạch thì ghi vào note, không điền absorption.
8. Không chia kế hoạch năm cho quý, không nội suy, không lấy trung bình, không cộng/trừ các số để "tạo" số mới. Ngoại lệ duy nhất: data_type = "calculated" khi cả hai thành phần đều có quote nguyên văn; ghi công thức ở note.
9. data_type: "actual" = doanh nghiệp tự công bố (BCTC, báo cáo thường niên, bản tin nhà đầu tư, CBTT, nghị quyết); "calculated" = tính từ số actual (có công thức); "estimate" = ước tính của bên thứ ba (CTCK, báo chí, tổ chức tư vấn); "forecast" = kế hoạch/dự phóng (chỉ gắn period năm YYYY, không gắn quý). GDV, RNAV, pipeline luôn là estimate hoặc forecast, tách riêng khỏi số actual, không cộng vào số actual.
10. Số của công ty chứng khoán chỉ ghi data_type = "estimate" hoặc "forecast", note phải có TÊN CTCK + NGÀY phát hành báo cáo + tên báo cáo. Triển vọng, giá mục tiêu, khuyến nghị: không thu thập.
11. period chỉ có hai dạng: "YYYY-Qn" (quý dương lịch) hoặc "YYYY" (cả năm). Lũy kế 6T/9T: period = quý cuối (vd "2026-Q3"), basis = "H1"/"9M". Số actual KHÔNG được có period sau 2026-Q3. Niên độ lệch (vd TCH bắt đầu 01/04) ghi rõ ở note.
12. published phải >= ngày cuối của period (vd period 2026-Q3 thì published >= 2026-09-30). Báo cáo ra trước khi kỳ kết thúc thì đó là forecast/estimate, không phải actual.
13. Một giao dịch lẻ (bán sỉ/bulk sale cho quỹ/đối tác, chuyển nhượng dự án) ghi note "một giao dịch, không phải tổng kỳ".
14. Nhiều nguồn cho cùng một kỳ mà số khác nhau: dòng chính là số của DOANH NGHIỆP (BCTC/bản tin nhà đầu tư); số khác ghi ở note kèm tên nguồn + ngày. Không chọn trung bình, không tự quyết ai đúng.
15. Số cấp cụm/dự án gốc không được chia xuống phân khu; số phân khu không được cộng lại vào dự án gốc. Chỉ dùng project_id có trong danh sách của prompt; dự án chưa có id thì project_id = null và đưa vào "new_projects_seen".
16. Đơn vị: tỷ đồng (số thực, không dấu phân cách nghìn, dấu thập phân là dấu chấm), căn, m², triệu đồng/m², tỷ lệ 0-1. BCTC báo cáo bằng đồng/triệu đồng thì đổi sang tỷ đồng và ghi phép đổi ở note.
17. Chỉ trả về MỘT khối JSON hợp lệ (không chú thích bên trong, không dấu phẩy thừa) rồi bảng tự kiểm. Không viết văn xuôi giữa hai phần.

VAI TRÒ VÀ MỤC TIÊU
Bạn tìm tọa độ cho 82 dự án nhà ở đang chưa có lat/lon (hiện coord_status = unverified hoặc missing, lat/lon null). 28 dự án khác đã có tọa độ; KHÔNG làm lại.

DANH SÁCH 82 DỰ ÁN (project_id | tên | địa bàn theo bản đồ | tỉnh hiện hành). Chạy MỘT mã mỗi lần (MÃ LÀM LẦN NÀY: ______; thứ tự gợi ý VHM, NVL, NLG, KDH, DIG, DXG, PDR, rồi các mã còn lại):
VHM (8 dự án):
  - vhm-green-city | Vinhomes Green City | địa bàn: Hậu Nghĩa, Long An cũ | tỉnh hiện hành: Tây Ninh | coord_status hiện tại: unverified
  - vhm-green-paradise | Vinhomes Green Paradise | địa bàn: Cần Giờ | tỉnh hiện hành: Thành phố Hồ Chí Minh | coord_status hiện tại: unverified
  - vhm-happy-home-trang-cat | Happy Home Tràng Cát | địa bàn: Nam Tràng Cát | tỉnh hiện hành: Thành phố Hải Phòng | coord_status hiện tại: unverified
  - vhm-hai-van-bay | Vinhomes Hải Vân Bay | địa bàn: Liên Chiểu, Làng Vân | tỉnh hiện hành: Thành phố Đà Nẵng | coord_status hiện tại: unverified
  - vhm-saigon-park | Vinhomes Sài Gòn Park | địa bàn: Hóc Môn cũ | tỉnh hiện hành: Thành phố Hồ Chí Minh | coord_status hiện tại: unverified
  - vhm-royal-island | Vinhomes Royal Island | địa bàn: Vũ Yên | tỉnh hiện hành: Thành phố Hải Phòng | coord_status hiện tại: unverified
  - vhm-phuoc-vinh-tay | Khu đô thị mới Phước Vĩnh Tây | địa bàn: Cần Giuộc, Long An cũ | tỉnh hiện hành: Tây Ninh | coord_status hiện tại: unverified
  - vhm-cam-ranh | Khu đô thị ven vịnh Cam Ranh | địa bàn: Cam Ranh | tỉnh hiện hành: Khánh Hòa | coord_status hiện tại: unverified
NLG (7 dự án):
  - nlg-waterpoint | Waterpoint | địa bàn: Bến Lức, Long An cũ | tỉnh hiện hành: Tây Ninh | coord_status hiện tại: unverified
  - nlg-izumi | Izumi City | địa bàn: Biên Hòa | tỉnh hiện hành: Đồng Nai | coord_status hiện tại: unverified
  - nlg-can-tho | Nam Long II Central Lake | địa bàn: Cái Răng | tỉnh hiện hành: Thành phố Cần Thơ | coord_status hiện tại: unverified
  - nlg-dai-phuoc | Nam Long Đại Phước | địa bàn: Đảo Đại Phước | tỉnh hiện hành: Đồng Nai | coord_status hiện tại: unverified
  - nlg-trellia | Trellia Cove | địa bàn: Nguyễn Văn Linh | tỉnh hiện hành: Thành phố Hồ Chí Minh | coord_status hiện tại: unverified
  - nlg-can-tho-noXH | EHomeS Cần Thơ | địa bàn: Cái Răng | tỉnh hiện hành: Thành phố Cần Thơ | coord_status hiện tại: unverified
  - nlg-an-zen | An Zen Residences | địa bàn: An Hải | tỉnh hiện hành: Thành phố Hải Phòng | coord_status hiện tại: unverified
KDH (8 dự án):
  - kdh-gladia | Gladia by the Waters | địa bàn: Bình Trưng Đông, TP Thủ Đức cũ | tỉnh hiện hành: Thành phố Hồ Chí Minh | coord_status hiện tại: unverified
  - kdh-clarita | The Clarita | địa bàn: Bình Trưng Đông, TP Thủ Đức cũ | tỉnh hiện hành: Thành phố Hồ Chí Minh | coord_status hiện tại: unverified
  - kdh-emeria | Emeria | địa bàn: Bình Trưng Đông, TP Thủ Đức cũ | tỉnh hiện hành: Thành phố Hồ Chí Minh | coord_status hiện tại: unverified
  - kdh-classia | The Classia | địa bàn: TP Thủ Đức cũ | tỉnh hiện hành: Thành phố Hồ Chí Minh | coord_status hiện tại: unverified
  - kdh-tan-tao-a | Khu đô thị Tân Tạo A | địa bàn: Tân Tạo | tỉnh hiện hành: Thành phố Hồ Chí Minh | coord_status hiện tại: unverified
  - kdh-solina | The Solina (11A) | địa bàn: Bình Hưng | tỉnh hiện hành: Thành phố Hồ Chí Minh | coord_status hiện tại: unverified
  - kdh-binh-trung-mo-rong | Bình Trưng mở rộng | địa bàn: Bình Trưng | tỉnh hiện hành: Thành phố Hồ Chí Minh | coord_status hiện tại: unverified
  - kdh-phong-phu-2 | Phong Phú 2 | địa bàn: Bình Hưng | tỉnh hiện hành: Thành phố Hồ Chí Minh | coord_status hiện tại: unverified
NVL (9 dự án):
  - nvl-ho-tram-tropicana | The Tropicana | địa bàn: Hồ Tràm, Bà Rịa – Vũng Tàu cũ | tỉnh hiện hành: Thành phố Hồ Chí Minh | coord_status hiện tại: unverified
  - nvl-ho-tram-wonderland | Wonderland | địa bàn: Hồ Tràm, Bà Rịa – Vũng Tàu cũ | tỉnh hiện hành: Thành phố Hồ Chí Minh | coord_status hiện tại: unverified
  - nvl-victoria | Victoria Village | địa bàn: Cát Lái | tỉnh hiện hành: Thành phố Hồ Chí Minh | coord_status hiện tại: unverified
  - nvl-palm-city | Palm City | địa bàn: Long Trường | tỉnh hiện hành: Thành phố Hồ Chí Minh | coord_status hiện tại: unverified
  - nvl-aqua-waterfront | Aqua Waterfront City | địa bàn: Long Hưng | tỉnh hiện hành: Đồng Nai | coord_status hiện tại: unverified
  - nvl-aqua-riverside | Aqua Riverside City | địa bàn: Long Hưng | tỉnh hiện hành: Đồng Nai | coord_status hiện tại: unverified
  - nvl-aqua-marina | Aqua Marina City | địa bàn: Cụm Aqua City | tỉnh hiện hành: Đồng Nai | coord_status hiện tại: unverified
  - nvl-phoenix-island | Phoenix Island | địa bàn: Cụm Aqua City | tỉnh hiện hành: Đồng Nai | coord_status hiện tại: unverified
  - nvl-kingston | Kingston Residence | địa bàn: Phú Nhuận | tỉnh hiện hành: Thành phố Hồ Chí Minh | coord_status hiện tại: unverified
DXG (4 dự án):
  - dxg-prive | The Privé | địa bàn: Song Hành, TP Thủ Đức cũ | tỉnh hiện hành: Thành phố Hồ Chí Minh | coord_status hiện tại: unverified
  - dxg-gem-sky-world | Gem Sky World | địa bàn: Long Thành | tỉnh hiện hành: Đồng Nai | coord_status hiện tại: unverified
  - dxg-home-park-city | Home Park City | địa bàn: Địa bàn chờ xác minh | tỉnh hiện hành: CHƯA RÕ | coord_status hiện tại: missing
  - dxg-green-vision | Green Vision | địa bàn: Địa bàn chờ xác minh | tỉnh hiện hành: CHƯA RÕ | coord_status hiện tại: missing
PDR (4 dự án):
  - pdr-bac-ha-thanh | Quy Nhơn Iconic (Bắc Hà Thanh) | địa bàn: Tuy Phước, Bình Định cũ | tỉnh hiện hành: Gia Lai | coord_status hiện tại: unverified
  - pdr-everrich-2 | The EverRich 2 | địa bàn: Quận 7 cũ | tỉnh hiện hành: Thành phố Hồ Chí Minh | coord_status hiện tại: unverified
  - pdr-thuan-an-1 | Thuận An 1 | địa bàn: Thuận Giao, Bình Dương cũ | tỉnh hiện hành: Thành phố Hồ Chí Minh | coord_status hiện tại: unverified
  - pdr-thuan-an-2 | Thuận An 2 | địa bàn: Thuận Giao, Bình Dương cũ | tỉnh hiện hành: Thành phố Hồ Chí Minh | coord_status hiện tại: unverified
DIG (7 dự án):
  - dig-nam-vinh-yen | Khu đô thị mới Nam Vĩnh Yên | địa bàn: Vĩnh Yên, Vĩnh Phúc cũ | tỉnh hiện hành: Phú Thọ | coord_status hiện tại: unverified
  - dig-nam-vinh-yen-noxh | Nhà ở xã hội lô E4-29 | địa bàn: Vĩnh Yên, Vĩnh Phúc cũ | tỉnh hiện hành: Phú Thọ | coord_status hiện tại: unverified
  - dig-vi-thanh | Khu dân cư thương mại Vị Thanh | địa bàn: Vị Thanh, Hậu Giang cũ | tỉnh hiện hành: Thành phố Cần Thơ | coord_status hiện tại: unverified
  - dig-dai-phuoc | Khu đô thị du lịch sinh thái Đại Phước | địa bàn: Nhơn Trạch | tỉnh hiện hành: Đồng Nai | coord_status hiện tại: unverified
  - dig-long-tan | Khu đô thị du lịch Long Tân | địa bàn: Nhơn Trạch | tỉnh hiện hành: Đồng Nai | coord_status hiện tại: unverified
  - dig-csj | Cap Saint Jacques (CSJ) | địa bàn: Vũng Tàu, Bà Rịa – Vũng Tàu cũ | tỉnh hiện hành: Thành phố Hồ Chí Minh | coord_status hiện tại: unverified
  - dig-hiep-phuoc | Khu dân cư Hiệp Phước | địa bàn: Nhơn Trạch | tỉnh hiện hành: Đồng Nai | coord_status hiện tại: unverified
CEO (4 dự án):
  - ceo-hana | CEOHomes Hana Garden | địa bàn: Mê Linh | tỉnh hiện hành: Thành phố Hà Nội | coord_status hiện tại: unverified
  - ceo-river-silk | CEOHomes River Silk City | địa bàn: Phủ Lý, Hà Nam cũ | tỉnh hiện hành: Ninh Bình | coord_status hiện tại: unverified
  - ceo-phu-quoc | Sonasea Villas & Resort | địa bàn: Phú Quốc, Kiên Giang cũ | tỉnh hiện hành: An Giang | coord_status hiện tại: unverified
  - ceo-sonasea-van-don | Sonasea Vân Đồn Harbor City | địa bàn: Vân Đồn | tỉnh hiện hành: Quảng Ninh | coord_status hiện tại: unverified
AGG (4 dự án):
  - agg-gio | The Gió Riverside | địa bàn: Dĩ An, Bình Dương cũ | tỉnh hiện hành: Thành phố Hồ Chí Minh | coord_status hiện tại: unverified
  - agg-river-collection | River Collection | địa bàn: Đối chiếu hồ sơ dự án | tỉnh hiện hành: Thành phố Hồ Chí Minh | coord_status hiện tại: unverified
  - agg-westgate-2 | Westgate 2 | địa bàn: Bình Chánh cũ | tỉnh hiện hành: Thành phố Hồ Chí Minh | coord_status hiện tại: unverified
  - agg-la-village | The Lá Village | địa bàn: Đối chiếu hồ sơ dự án | tỉnh hiện hành: Thành phố Hồ Chí Minh | coord_status hiện tại: unverified
TCH (2 dự án):
  - tch-tan-duong-hoa-dong | Khu đô thị Tân Dương – Hoa Động | địa bàn: Thủy Nguyên | tỉnh hiện hành: Thành phố Hải Phòng | coord_status hiện tại: unverified
  - tch-150-to-hieu | 150 Tô Hiệu | địa bàn: Tô Hiệu | tỉnh hiện hành: Thành phố Hải Phòng | coord_status hiện tại: unverified
NTL (4 dự án):
  - ntl-bac-ql32 | Khu đô thị mới Bắc Quốc lộ 32 | địa bàn: Trạm Trôi, Hoài Đức cũ | tỉnh hiện hành: Thành phố Hà Nội | coord_status hiện tại: unverified
  - ntl-dich-vong | Khu đô thị mới Dịch Vọng | địa bàn: Cầu Giấy cũ | tỉnh hiện hành: Thành phố Hà Nội | coord_status hiện tại: unverified
  - ntl-bai-muoi | Khu đô thị Bãi Muối | địa bàn: Hạ Long | tỉnh hiện hành: Quảng Ninh | coord_status hiện tại: unverified
  - ntl-oxh-01 | Nhà ở xã hội OXH-01 | địa bàn: Hạ Long | tỉnh hiện hành: Quảng Ninh | coord_status hiện tại: unverified
HDG (1 dự án):
  - hdg-charm-villas | Hà Đô Charm Villas | địa bàn: Hoài Đức cũ | tỉnh hiện hành: Thành phố Hà Nội | coord_status hiện tại: unverified
VPI (5 dự án):
  - vpi-thuy-nguyen | Vlasta – Thủy Nguyên | địa bàn: Thủy Nguyên | tỉnh hiện hành: Thành phố Hải Phòng | coord_status hiện tại: unverified
  - vpi-terra-bac-giang | The Terra – Bắc Giang | địa bàn: TP Bắc Giang cũ | tỉnh hiện hành: Bắc Ninh | coord_status hiện tại: unverified
  - vpi-phu-thuan | Vlasta Premier – Phú Thuận | địa bàn: Phú Thuận | tỉnh hiện hành: Thành phố Hồ Chí Minh | coord_status hiện tại: unverified
  - vpi-phu-hoi | Vlasta Premier – Phú Hội | địa bàn: Phú Hội | tỉnh hiện hành: Thành phố Huế | coord_status hiện tại: unverified
  - vpi-sam-son | Vlasta – Sầm Sơn | địa bàn: Sầm Sơn | tỉnh hiện hành: Thanh Hóa | coord_status hiện tại: unverified
TAL (3 dự án):
  - tal-central-riverside | Central Riverside Thanh Hóa | địa bàn: TP Thanh Hóa cũ | tỉnh hiện hành: Thanh Hóa | coord_status hiện tại: unverified
  - tal-central-square | Central Square Thái Nguyên | địa bàn: Thái Nguyên | tỉnh hiện hành: Thái Nguyên | coord_status hiện tại: unverified
  - tal-a-la-carte | À La Carte Hạ Long Bay | địa bàn: Hạ Long | tỉnh hiện hành: Quảng Ninh | coord_status hiện tại: unverified
HDC (4 dự án):
  - hdc-light-city | The Light City | địa bàn: Vũng Tàu, Bà Rịa – Vũng Tàu cũ | tỉnh hiện hành: Thành phố Hồ Chí Minh | coord_status hiện tại: unverified
  - hdc-ngoc-tuoc | Ngọc Tước 2 | địa bàn: Vũng Tàu, Bà Rịa – Vũng Tàu cũ | tỉnh hiện hành: Thành phố Hồ Chí Minh | coord_status hiện tại: unverified
  - hdc-dai-duong | Dự án Đại Dương | địa bàn: Bà Rịa – Vũng Tàu cũ | tỉnh hiện hành: Thành phố Hồ Chí Minh | coord_status hiện tại: unverified
  - hdc-wonderland | Vũng Tàu Wonderland | địa bàn: Vũng Tàu, Bà Rịa – Vũng Tàu cũ | tỉnh hiện hành: Thành phố Hồ Chí Minh | coord_status hiện tại: unverified
KOS (2 dự án):
  - kos-cau-go | Kosy Cầu Gồ | địa bàn: Bắc Giang cũ | tỉnh hiện hành: Bắc Ninh | coord_status hiện tại: unverified
  - kos-song-cong | Khu đô thị Kosy Sông Công | địa bàn: Sông Công | tỉnh hiện hành: Thái Nguyên | coord_status hiện tại: unverified
NBB (1 dự án):
  - nbb-garden-iii | NBB Garden III | địa bàn: Phú Định | tỉnh hiện hành: Thành phố Hồ Chí Minh | coord_status hiện tại: unverified
SCR (1 dự án):
  - scr-charmington | Charmington La Pointe | địa bàn: Quận 10 cũ | tỉnh hiện hành: Thành phố Hồ Chí Minh | coord_status hiện tại: unverified
LDG (2 dự án):
  - ldg-viva | Viva Park | địa bàn: Địa chỉ chi tiết chờ đối chiếu | tỉnh hiện hành: Đồng Nai | coord_status hiện tại: unverified
  - ldg-west-intela | West Intela | địa bàn: Tây Sài Gòn | tỉnh hiện hành: Thành phố Hồ Chí Minh | coord_status hiện tại: unverified
DPG (2 dự án):
  - dpg-casamia | Khu đô thị Casamia | địa bàn: Hội An, Quảng Nam cũ | tỉnh hiện hành: Thành phố Đà Nẵng | coord_status hiện tại: unverified
  - dpg-casamia-calm | Khu đô thị Casamia Calm Hội An | địa bàn: Hội An, Quảng Nam cũ | tỉnh hiện hành: Thành phố Đà Nẵng | coord_status hiện tại: unverified

NGUỒN, THEO THỨ TỰ ƯU TIÊN
1. openstreetmap.org: tìm đối tượng way/relation có TÊN KHỚP (landuse=residential/construction/commercial, place=neighbourhood, building, hoặc ranh khu đô thị), ghi OSM way/relation id. Dùng tìm kiếm tên dự án + tên tỉnh/xã. Nếu có công cụ Overpass/Nominatim thì dùng, nhưng link cuối cùng phải là https://www.openstreetmap.org/way/<id> hoặc /relation/<id>.
2. Wikidata/Wikipedia của dự án (nếu có thuộc tính tọa độ).
3. Trang giới thiệu dự án của chủ đầu tư có bản đồ nhúng/tọa độ, hồ sơ quy hoạch 1/500 đã công bố (Sở Quy hoạch-Kiến trúc), ĐTM.
4. KHÔNG dùng: tâm tỉnh/quận/huyện/xã, tọa độ suy từ tên đường, bản đồ do AI tự vẽ, kết quả tìm kiếm không có định danh đối tượng.
Mục này ít bị chặn (OSM công khai); trang chủ đầu tư có thể chặn bot hoặc IP nước ngoài: mở không được thì ghi user_must_download.

QUY ĐỊNH RIÊNG
- coord_status chỉ có ba giá trị: "verified" khi TÊN đối tượng OSM/Wikidata khớp tên dự án (hoặc tên thương mại đã biết) VÀ vị trí nằm đúng tỉnh/xã đã nêu ở danh sách; "unverified" cho còn lại có tọa độ; "missing" chỉ khi không có cả tỉnh (không tạo dòng cho dự án không tìm được: đưa vào not_found).
- lat/lon = tâm khung bao (bounding box) của đối tượng OSM, 5-6 chữ số thập phân, WGS84, lat khoảng 8-24, lon khoảng 102-110. Ngoài khoảng này là sai.
- location_precision: "osm_polygon" (đa giác dự án), "osm_component" (chỉ một thành phần bên trong dự án như quảng trường, cổng, tòa nhà mẫu; coord_status buộc "unverified"), "official_site" (trang chủ đầu tư).
- coord_source: ghi đúng mẫu: OpenStreetMap way/<id> "<tên đối tượng>" (https://www.openstreetmap.org/way/<id>). coord_note: loại đối tượng, tag landuse, diện tích gần đúng (ha) nếu có, và LÝ DO khớp/không khớp tên và tỉnh.
- Dự án chưa rõ tỉnh/địa bàn (dxg-home-park-city, dxg-green-vision, agg-river-collection, agg-la-village, ldg-viva): nếu tìm được địa chỉ chính thức từ BCTN/CBTT thì ghi vào coord_note và dùng đúng địa chỉ đó để tìm OSM.
- Mỗi dự án đưa kèm 1 dòng data_sources cho đối tượng OSM (source_id dạng "osm-way-<id>", doc_type "gov", tier "primary", publisher "OpenStreetMap contributors", published null).

HƯỚNG DẪN NGƯỜI DÙNG XÁC NHẬN (AI in sau bảng tự kiểm, bằng tiếng Việt, đúng nội dung này):
"Với mỗi dự án: bấm link coord_source, đối chiếu ba điều: (1) tên/biển tên trên bản đồ khớp dự án; (2) vị trí nằm đúng phường/xã/tỉnh nêu trong danh sách; (3) hình đa giác bao trọn khu dự án (không chỉ một tòa nhà). Khớp cả ba: đặt coord_status = verified. Khớp tên nhưng chỉ một phần dự án hoặc nghi ngờ vị trí: unverified. Không khớp: xóa dòng đó và để dự án ở trạng thái chưa có tọa độ."

CẤU TRÚC ĐẦU RA (file staging F07_coords_<MÃ>.json):
{
 "projects": [ {"project_id":"...","lat":10.123456,"lon":106.123456,"coord_status":"verified|unverified","coord_source":"OpenStreetMap way/ID \"Tên\" (https://www.openstreetmap.org/way/ID)","coord_note":"...","location_precision":"osm_polygon|osm_component|official_site"} ],
 "data_sources": [ {"source_id":"osm-way-ID","title":"OpenStreetMap way ID - Tên","publisher":"OpenStreetMap contributors","doc_type":"gov","tier":"primary","url":"https://www.openstreetmap.org/way/ID","published":null,"accessed":"2026-12-10","note":null} ],
 "not_found": [ {"project_id":"...","tried":["tên đã tìm"]} ]
}

SAU KHỐI JSON, in bảng tự kiểm đúng mẫu này (điền số thật, không để trống):

| Hạng mục | Giá trị |
|---|---|
| Tổng số dòng JSON (cộng các bảng) | ... |
| Số dòng theo từng bảng | bảng A: n; bảng B: m |
| Số ô null ở cột số quan trọng (liệt kê cột: số ô) | ... |
| Số dòng thiếu quote hoặc page | ... (liệt kê khóa dòng) |
| Số dòng estimate/forecast | ... |
| Số source_id không mở được URL / bị chặn | ... (liệt kê url) |
| Số dòng có published < cuối kỳ | 0 (nếu khác 0 phải sửa trước khi gửi) |
| Số dòng period > 2026-Q3 mang data_type actual | 0 |
| Mục không tìm thấy (not_found) | ... |
| Tài liệu NGƯỜI DÙNG phải tự tải rồi đính kèm (user_must_download) | ... |

Cuối cùng liệt kê tối đa 5 điểm bạn KHÔNG chắc chắn nhất (dòng nào, vì sao).
```


---

## Prompt P8. Hồ sơ dự án cho 11 mã bổ sung + custom metrics DXS/CRE/VRE (nhóm 8)

- Độ khó: 4/5. Rủi ro/chặn: Trung bình: nhiều mã nhỏ ít công bố; PDF scan.
- Chạy ở: Đợt 2.
- Bảng đích: projects (dòng mới), project_ownership, company_custom_metrics, data_sources.
- Cách dùng: dán nguyên khối dưới đây, điền chỗ `______`.

```text
Bạn là trợ lý thu thập dữ liệu cho dashboard bất động sản nhà ở Việt Nam. Bạn KHÔNG nhìn thấy kho mã nguồn; mọi ngữ cảnh cần thiết nằm trong prompt này. Làm việc như một kiểm toán viên: thà bỏ trống còn hơn điền sai.

QUY TẮC CẤM BỊA (bắt buộc, vi phạm = dòng bị loại):
1. Không có số trong tài liệu bạn ĐÃ MỞ được thì để null (không ghi 0, không ghi "n/a", không ước lượng) và đưa vào "not_found". Số 0 chỉ hợp lệ khi tài liệu in đúng chữ 0.
2. Mỗi số phải có đủ: source_id (khớp một dòng trong data_sources), quote = câu/dòng bảng NGUYÊN VĂN chứa số (copy, không diễn đạt lại), page (số trang PDF hoặc tên mục/thuyết minh), url mở được trên trình duyệt thường (ưu tiên PDF trực tiếp; thêm #page=N nếu biết), published (YYYY-MM-DD ngày công bố tài liệu).
3. Cấm dùng Widata/WiData/wi.vn/mcp.widata.vn làm url hoặc nguồn. Cấm dùng link yêu cầu đăng nhập, link rút gọn, link cache của công cụ. Không mở được tài liệu thì KHÔNG điền số từ trí nhớ; ghi vào "user_must_download".
4. Phân biệt TUYỆT ĐỐI bốn trạng thái bán: đặt cọc/giữ chỗ (deposit), đã ký hợp đồng mua bán (spa), đã bàn giao (handed_over), đã ghi nhận doanh thu (recognised). Điền sale_basis đúng chữ tài liệu dùng; tài liệu không nói rõ thì sale_basis = null.
5. Doanh số bán (presales/bookings) KHÔNG phải doanh thu. Không điền doanh thu vào ô presales và ngược lại.
6. Doanh số bán đã ký chưa ghi nhận (unbilled/backlog) KHÔNG phải "người mua trả tiền trước" trên bảng cân đối, cũng không phải "doanh thu chưa thực hiện". Ba khái niệm này không thay thế nhau; chỉ điền khi tài liệu dùng đúng khái niệm cần.
7. Tỷ lệ hấp thụ = đã bán / đã mở bán của chính đợt/dự án đó (không chia cho tổng quy hoạch). Nếu tài liệu chỉ nêu tỷ lệ trên tổng quy hoạch thì ghi vào note, không điền absorption.
8. Không chia kế hoạch năm cho quý, không nội suy, không lấy trung bình, không cộng/trừ các số để "tạo" số mới. Ngoại lệ duy nhất: data_type = "calculated" khi cả hai thành phần đều có quote nguyên văn; ghi công thức ở note.
9. data_type: "actual" = doanh nghiệp tự công bố (BCTC, báo cáo thường niên, bản tin nhà đầu tư, CBTT, nghị quyết); "calculated" = tính từ số actual (có công thức); "estimate" = ước tính của bên thứ ba (CTCK, báo chí, tổ chức tư vấn); "forecast" = kế hoạch/dự phóng (chỉ gắn period năm YYYY, không gắn quý). GDV, RNAV, pipeline luôn là estimate hoặc forecast, tách riêng khỏi số actual, không cộng vào số actual.
10. Số của công ty chứng khoán chỉ ghi data_type = "estimate" hoặc "forecast", note phải có TÊN CTCK + NGÀY phát hành báo cáo + tên báo cáo. Triển vọng, giá mục tiêu, khuyến nghị: không thu thập.
11. period chỉ có hai dạng: "YYYY-Qn" (quý dương lịch) hoặc "YYYY" (cả năm). Lũy kế 6T/9T: period = quý cuối (vd "2026-Q3"), basis = "H1"/"9M". Số actual KHÔNG được có period sau 2026-Q3. Niên độ lệch (vd TCH bắt đầu 01/04) ghi rõ ở note.
12. published phải >= ngày cuối của period (vd period 2026-Q3 thì published >= 2026-09-30). Báo cáo ra trước khi kỳ kết thúc thì đó là forecast/estimate, không phải actual.
13. Một giao dịch lẻ (bán sỉ/bulk sale cho quỹ/đối tác, chuyển nhượng dự án) ghi note "một giao dịch, không phải tổng kỳ".
14. Nhiều nguồn cho cùng một kỳ mà số khác nhau: dòng chính là số của DOANH NGHIỆP (BCTC/bản tin nhà đầu tư); số khác ghi ở note kèm tên nguồn + ngày. Không chọn trung bình, không tự quyết ai đúng.
15. Số cấp cụm/dự án gốc không được chia xuống phân khu; số phân khu không được cộng lại vào dự án gốc. Chỉ dùng project_id có trong danh sách của prompt; dự án chưa có id thì project_id = null và đưa vào "new_projects_seen".
16. Đơn vị: tỷ đồng (số thực, không dấu phân cách nghìn, dấu thập phân là dấu chấm), căn, m², triệu đồng/m², tỷ lệ 0-1. BCTC báo cáo bằng đồng/triệu đồng thì đổi sang tỷ đồng và ghi phép đổi ở note.
17. Chỉ trả về MỘT khối JSON hợp lệ (không chú thích bên trong, không dấu phẩy thừa) rồi bảng tự kiểm. Không viết văn xuôi giữa hai phần.

VAI TRÒ VÀ MỤC TIÊU
Bạn lập hồ sơ cho nhóm mã bổ sung (11 mã), hiện CHƯA có dự án nào trên bản đồ (in_map = false):
(A) Dự án: SJS (Sông Đà Đô thị; Nam An Khánh...), IJC (Becamex IJC), KHG (Khải Hoàn Land), HQC (Hoàng Quân), QCG (Quốc Cường Gia Lai), HPX (Hải Phát Invest), NHA (Nam Hà Nội/Nhà Hà Nội), TIG (Thăng Long Invest Group), CRE (Bất động sản Thế Kỷ): với MỖI MÃ lấy 3 đến 5 dự án LỚN NHẤT theo giá trị hàng tồn kho/chi phí dở dang theo dự án trong thuyết minh BCTC Q3/2026 (hoặc BCTN 2025 nếu thuyết minh không tách).
(B) Chỉ tiêu riêng (company_custom_metrics): DXS và CRE: số giao dịch môi giới (metric_key "brokerage_transactions", đơn vị "giao dịch"); VRE: diện tích sàn cho thuê (metric_key "leasing_gfa", đơn vị "m²"), tỷ lệ lấp đầy/công suất thuê (metric_key "occupancy_rate", đơn vị "tỷ lệ 0-1"), số trung tâm thương mại ghi ở note.
Tên pháp nhân/tên đầy đủ của mã nào bạn không chắc thì để null; các mã có tên gần giống thì đối chiếu bằng BCTC của chính công ty (đừng nhầm).

CHẠY MỖI LẦN MỘT MÃ (MÃ LÀM LẦN NÀY: ______): SJS, IJC, KHG, HQC, QCG, HPX, NHA, TIG, CRE, DXS, VRE (DXS, VRE chỉ làm phần B; CRE làm cả A và B).

NGUỒN, THEO THỨ TỰ ƯU TIÊN
1. Thuyết minh BCTC hợp nhất Q3/2026: "Hàng tồn kho"/"Chi phí SXKD dở dang" theo dự án; "Chi phí xây dựng cơ bản dở dang"; "Đầu tư vào công ty liên doanh, liên kết".
2. Báo cáo thường niên 2025: "Danh mục dự án", quy mô, địa điểm, tiến độ.
3. CBTT và bản tin nhà đầu tư; trang giới thiệu dự án chính thức của công ty.
4. DXS/CRE: báo cáo thường niên (số giao dịch môi giới, số sản phẩm phân phối), bản tin nhà đầu tư. VRE: báo cáo thường niên 2025, bản tin nhà đầu tư/earnings release (GFA cho thuê, occupancy, số TTTM).
5. Báo cáo CTCK/báo chí: chỉ để tìm tên dự án, rồi đối chiếu tài liệu công ty.
Trang quan hệ cổ đông/CBTT chính thức (đã dùng trong repo): VHM ir.vinhomes.vn và vinhomes.vn/vi/quan-he-co-dong (có thể trả 403 cho bot; PDF Earnings Presentation nằm ở storage.googleapis.com/vinhomes-data-02/...), NVL novaland.com.vn/cong-bo-ket-qua-kinh-doanh, NLG namlongvn.com, KDH khangdien.com.vn, DXG datxanh.vn/quan-he-co-dong, PDR phatdat.com.vn, DIG dic.vn, HDG hado.com.vn, HDC hodeco.vn, CEO ceogroup.com.vn, TCH hoanghuy.vn, AGG angia.com.vn, CRE cre.com.vn, DXS datxanhservices.vn, KOS kosy.vn, NRC danhkhoi.com.vn, SCR ttcland.vn, DPG datphuong.com.vn. Mã khác: tìm trang "Quan hệ cổ đông" chính thức của chính công ty.
Với SJS, IJC, KHG, HQC, QCG, HPX, NHA, TIG, VRE: tìm trang "Quan hệ cổ đông" chính thức của công ty (không có URL sẵn trong repo; không đoán URL, chỉ dùng URL bạn mở được).
Trang thường chặn bot hoặc IP nước ngoài (nếu mở không được thì ghi vào user_must_download, KHÔNG đoán số): vinhomes.vn (403), hsx.vn, hnx.vn (cổng CBTT có thể chặn IP ngoài Việt Nam), ssc.gov.vn, trang CTCK cần đăng nhập (VCBS, SSI, VDSC, HSC, Vietcap/Simplize, FiinPro, Fireant), vietstock/cafef/24hmoney (tải BCTC thường cần đăng nhập, chỉ là nguồn secondary). PDF scan/bảng dạng ảnh: không OCR đáng tin, đưa vào user_must_download để người dùng kiểm tay số trang.

QUY ĐỊNH RIÊNG CHO DỰ ÁN MỚI
- project_id mới: "<mã chữ thường>-<slug tên dự án không dấu, gạch nối>" (ví dụ "ijc-xxx-city"); không trùng id hiện có; dự án con thì parent_id = id dự án gốc, top_id = id dự án gốc, is_subproject = true; dự án gốc: parent_id = null, top_id = chính nó, is_subproject = false.
- Chỉ liệt kê dự án CÓ thật trong tài liệu công ty. Không có tọa độ thì lat/lon = null, coord_status = "unverified", location_precision = "province_only" (tọa độ làm ở prompt P7 sau).
- province: 34 tỉnh/thành hiện hành: sáu thành phố viết đủ "Thành phố Hà Nội", "Thành phố Huế", "Thành phố Hải Phòng", "Thành phố Đà Nẵng", "Thành phố Hồ Chí Minh", "Thành phố Cần Thơ"; các tỉnh: Lai Châu, Điện Biên, Sơn La, Lạng Sơn, Quảng Ninh, Thanh Hóa, Nghệ An, Hà Tĩnh, Cao Bằng, Tuyên Quang, Lào Cai, Thái Nguyên, Phú Thọ, Bắc Ninh, Hưng Yên, Ninh Bình, Quảng Trị, Quảng Ngãi, Gia Lai, Khánh Hòa, Lâm Đồng, Đắk Lắk, Đồng Nai, Tây Ninh, Vĩnh Long, Đồng Tháp, Cà Mau, An Giang. Địa danh cũ (huyện/tỉnh trước sáp nhập) ghi ở province_old/district_old/locality nếu nguồn nêu.
- segment: apartment | lowrise | township | resort | social_housing | mixed | unknown. status: selling | construction | legal_pending | proposed | historical | record_only. category chỉ gán khi có căn cứ; không thì bỏ cột. region: N | C | S.
- Quy mô (land_ha, units_total, nsa_m2, gfa_m2): chỉ khi tài liệu nêu, ghi trang/quote ở note.
- Sở hữu (project_ownership): entity = pháp nhân (công ty con/liên doanh), relation (direct | subsidiary | jv | associate | bcc | registered_developer), interest_pct (0 < x <= 100 hoặc null), consolidated (true/false/null), period, role_raw, source_id, note. interest_pct chỉ khi tài liệu nêu tỷ lệ sở hữu/lợi ích; không suy từ vốn góp.
- Môi giới/cho thuê (DXS, CRE, VRE): KHÔNG thêm quỹ đất từ danh sách sản phẩm môi giới/TTTM vào bảng projects (đó không phải quỹ đất). VRE là chủ sở hữu TTTM: số liệu đi vào custom metrics, không đi vào projects.
- company_custom_metrics: khóa ticker+period+basis+metric_key+label; value null thì bỏ dòng; không ghi 0; quote, page bắt buộc.

CẤU TRÚC ĐẦU RA (file staging F08_newtickers_<MÃ>.json):
{
 "projects": [ {"project_id":"...","name":"...","ticker":"XXX","parent_id":null,"top_id":"...","is_subproject":false,"segment":"township","segment_raw":"nhãn gốc","province":"Thành phố Hồ Chí Minh","province_old":null,"district_old":null,"locality":"...","region":"S","status":"construction","status_raw":"nhãn gốc","land_ha":null,"area_scope":null,"units_total":null,"nsa_m2":null,"gfa_m2":null,"lat":null,"lon":null,"coord_status":"unverified","coord_source":null,"coord_note":"chưa có tọa độ","location_precision":"province_only","handover_expected_year":null,"as_of":"2026-09-30","source_ids":["..."],"display_group":"housing","note":"tồn kho dự án = ... tỷ (p.<trang>: «quote»)"} ],
 "project_ownership": [ {"project_id":"...","ticker":"XXX","entity":"...","relation":"subsidiary","interest_pct":null,"consolidated":null,"period":"2026-Q3","effective_from":null,"effective_to":null,"role_raw":"...","source_id":"...","note":"p.<trang>: «quote»"} ],
 "company_custom_metrics": [ {"ticker":"VRE","period":"2025-Q4","basis":"Q|9M|H1|FY","metric_key":"leasing_gfa","label":"Diện tích sàn cho thuê","value":null,"unit":"m²","data_type":"actual","published":"YYYY-MM-DD","source_id":"...","definition":"...","page":"...","quote":"...","note":null} ],
 "data_sources": [ ... ],
 "not_found": [ ],
 "user_must_download": [ ]
}

VÍ DỤ MỘT DÒNG custom metric (số minh họa):
{"ticker":"DXS","period":"2025","basis":"FY","metric_key":"brokerage_transactions","label":"Số giao dịch môi giới","value":12345,"unit":"giao dịch","data_type":"actual","published":"2026-03-30","source_id":"dxs-bctn-2025","definition":"Số giao dịch thành công qua kênh môi giới trong năm","page":"23","quote":"«... nguyên văn ...»","note":null}

data_sources: mảng các dòng {"source_id","title","publisher","doc_type","tier","url","published","accessed","note"}.
 - source_id: slug chữ thường không dấu, dạng "<mã>-<loại>-<kỳ>" (vd "vhm-bctc-2026q3", "nvl-ir-earnings-2026q3", "hnx-cbtt-pdr-20261030"); cùng một tài liệu luôn dùng cùng một source_id.
 - doc_type: BCTC | BCTN | IR | CBTT | gov | news | broker | company_web. tier: primary (nguồn gốc doanh nghiệp/cơ quan nhà nước) | secondary (báo, CTCK).
 - url: PDF trực tiếp mở được; accessed = 2026-12-10 (đổi thành ngày bạn chạy nếu khác).

SAU KHỐI JSON, in bảng tự kiểm đúng mẫu này (điền số thật, không để trống):

| Hạng mục | Giá trị |
|---|---|
| Tổng số dòng JSON (cộng các bảng) | ... |
| Số dòng theo từng bảng | bảng A: n; bảng B: m |
| Số ô null ở cột số quan trọng (liệt kê cột: số ô) | ... |
| Số dòng thiếu quote hoặc page | ... (liệt kê khóa dòng) |
| Số dòng estimate/forecast | ... |
| Số source_id không mở được URL / bị chặn | ... (liệt kê url) |
| Số dòng có published < cuối kỳ | 0 (nếu khác 0 phải sửa trước khi gửi) |
| Số dòng period > 2026-Q3 mang data_type actual | 0 |
| Mục không tìm thấy (not_found) | ... |
| Tài liệu NGƯỜI DÙNG phải tự tải rồi đính kèm (user_must_download) | ... |

Cuối cùng liệt kê tối đa 5 điểm bạn KHÔNG chắc chắn nhất (dòng nào, vì sao).
```


---

## Prompt P9. Quan hệ sở hữu & tỷ lệ lợi ích cho 22 dòng relation = null (nhóm 9)

- Độ khó: 3/5. Rủi ro/chặn: Trung bình: cần thuyết minh công ty con/liên kết; một số dự án lịch sử/đã bán.
- Chạy ở: Đợt 2 (nhẹ).
- Bảng đích: project_ownership, data_sources.
- Cách dùng: dán nguyên khối dưới đây, điền chỗ `______`.

```text
Bạn là trợ lý thu thập dữ liệu cho dashboard bất động sản nhà ở Việt Nam. Bạn KHÔNG nhìn thấy kho mã nguồn; mọi ngữ cảnh cần thiết nằm trong prompt này. Làm việc như một kiểm toán viên: thà bỏ trống còn hơn điền sai.

QUY TẮC CẤM BỊA (bắt buộc, vi phạm = dòng bị loại):
1. Không có số trong tài liệu bạn ĐÃ MỞ được thì để null (không ghi 0, không ghi "n/a", không ước lượng) và đưa vào "not_found". Số 0 chỉ hợp lệ khi tài liệu in đúng chữ 0.
2. Mỗi số phải có đủ: source_id (khớp một dòng trong data_sources), quote = câu/dòng bảng NGUYÊN VĂN chứa số (copy, không diễn đạt lại), page (số trang PDF hoặc tên mục/thuyết minh), url mở được trên trình duyệt thường (ưu tiên PDF trực tiếp; thêm #page=N nếu biết), published (YYYY-MM-DD ngày công bố tài liệu).
3. Cấm dùng Widata/WiData/wi.vn/mcp.widata.vn làm url hoặc nguồn. Cấm dùng link yêu cầu đăng nhập, link rút gọn, link cache của công cụ. Không mở được tài liệu thì KHÔNG điền số từ trí nhớ; ghi vào "user_must_download".
4. Phân biệt TUYỆT ĐỐI bốn trạng thái bán: đặt cọc/giữ chỗ (deposit), đã ký hợp đồng mua bán (spa), đã bàn giao (handed_over), đã ghi nhận doanh thu (recognised). Điền sale_basis đúng chữ tài liệu dùng; tài liệu không nói rõ thì sale_basis = null.
5. Doanh số bán (presales/bookings) KHÔNG phải doanh thu. Không điền doanh thu vào ô presales và ngược lại.
6. Doanh số bán đã ký chưa ghi nhận (unbilled/backlog) KHÔNG phải "người mua trả tiền trước" trên bảng cân đối, cũng không phải "doanh thu chưa thực hiện". Ba khái niệm này không thay thế nhau; chỉ điền khi tài liệu dùng đúng khái niệm cần.
7. Tỷ lệ hấp thụ = đã bán / đã mở bán của chính đợt/dự án đó (không chia cho tổng quy hoạch). Nếu tài liệu chỉ nêu tỷ lệ trên tổng quy hoạch thì ghi vào note, không điền absorption.
8. Không chia kế hoạch năm cho quý, không nội suy, không lấy trung bình, không cộng/trừ các số để "tạo" số mới. Ngoại lệ duy nhất: data_type = "calculated" khi cả hai thành phần đều có quote nguyên văn; ghi công thức ở note.
9. data_type: "actual" = doanh nghiệp tự công bố (BCTC, báo cáo thường niên, bản tin nhà đầu tư, CBTT, nghị quyết); "calculated" = tính từ số actual (có công thức); "estimate" = ước tính của bên thứ ba (CTCK, báo chí, tổ chức tư vấn); "forecast" = kế hoạch/dự phóng (chỉ gắn period năm YYYY, không gắn quý). GDV, RNAV, pipeline luôn là estimate hoặc forecast, tách riêng khỏi số actual, không cộng vào số actual.
10. Số của công ty chứng khoán chỉ ghi data_type = "estimate" hoặc "forecast", note phải có TÊN CTCK + NGÀY phát hành báo cáo + tên báo cáo. Triển vọng, giá mục tiêu, khuyến nghị: không thu thập.
11. period chỉ có hai dạng: "YYYY-Qn" (quý dương lịch) hoặc "YYYY" (cả năm). Lũy kế 6T/9T: period = quý cuối (vd "2026-Q3"), basis = "H1"/"9M". Số actual KHÔNG được có period sau 2026-Q3. Niên độ lệch (vd TCH bắt đầu 01/04) ghi rõ ở note.
12. published phải >= ngày cuối của period (vd period 2026-Q3 thì published >= 2026-09-30). Báo cáo ra trước khi kỳ kết thúc thì đó là forecast/estimate, không phải actual.
13. Một giao dịch lẻ (bán sỉ/bulk sale cho quỹ/đối tác, chuyển nhượng dự án) ghi note "một giao dịch, không phải tổng kỳ".
14. Nhiều nguồn cho cùng một kỳ mà số khác nhau: dòng chính là số của DOANH NGHIỆP (BCTC/bản tin nhà đầu tư); số khác ghi ở note kèm tên nguồn + ngày. Không chọn trung bình, không tự quyết ai đúng.
15. Số cấp cụm/dự án gốc không được chia xuống phân khu; số phân khu không được cộng lại vào dự án gốc. Chỉ dùng project_id có trong danh sách của prompt; dự án chưa có id thì project_id = null và đưa vào "new_projects_seen".
16. Đơn vị: tỷ đồng (số thực, không dấu phân cách nghìn, dấu thập phân là dấu chấm), căn, m², triệu đồng/m², tỷ lệ 0-1. BCTC báo cáo bằng đồng/triệu đồng thì đổi sang tỷ đồng và ghi phép đổi ở note.
17. Chỉ trả về MỘT khối JSON hợp lệ (không chú thích bên trong, không dấu phẩy thừa) rồi bảng tự kiểm. Không viết văn xuôi giữa hai phần.

VAI TRÒ VÀ MỤC TIÊU
Bạn xác định QUAN HỆ SỞ HỮU của công ty niêm yết với từng dự án trong 22 dòng dưới đây (relation hiện null = chưa xác định, bị loại khỏi tổng diện tích/số dự án). Cần: relation (direct = chính công ty niêm yết làm chủ đầu tư; subsidiary = công ty con; jv = liên doanh; associate = liên kết; bcc = hợp đồng hợp tác kinh doanh; registered_developer = pháp nhân khác đứng tên dự án, công ty hưởng lợi ích kinh tế), interest_pct (0-100, tỷ lệ sở hữu/lợi ích kinh tế), consolidated (true/false), pháp nhân chủ đầu tư thực tế, hiệu lực (effective_from/effective_to nếu dự án đã bán/chuyển nhượng).

DÒNG CẦN XỬ LÝ (project_id | ticker | entity hiện ghi | role_raw | source_id hiện tại):
  - vhm-cam-ranh | ticker VHM | entity hiện ghi "VHM" | role_raw: Danh mục theo nguồn thứ cấp | source_id hiện tại VHM_CAM
  - kdh-tan-tao-a | ticker KDH | entity hiện ghi "KDH" | role_raw: Danh mục theo nguồn thứ cấp | source_id hiện tại KDH_PIPE
  - kdh-solina | ticker KDH | entity hiện ghi "KDH" | role_raw: Danh mục theo nguồn thứ cấp | source_id hiện tại KDH_PIPE
  - kdh-binh-trung-mo-rong | ticker KDH | entity hiện ghi "KDH" | role_raw: Danh mục theo nguồn thứ cấp | source_id hiện tại KDH_PIPE
  - kdh-phong-phu-2 | ticker KDH | entity hiện ghi "KDH" | role_raw: Danh mục theo nguồn thứ cấp | source_id hiện tại KDH_PIPE
  - pdr-everrich-2 | ticker PDR | entity hiện ghi "PDR" | role_raw: Có ghi nhận theo BCTC | source_id hiện tại PDR_Q3
  - pdr-thuan-an-1 | ticker PDR | entity hiện ghi "Cao ốc Thiên Long" | role_raw: Lịch sử chuyển nhượng | source_id hiện tại PDR_Q3
  - agg-river-collection | ticker AGG | entity hiện ghi "AGG" | role_raw: Đầu tư dự án theo công bố | source_id hiện tại AGG_AGM
  - tch-tan-duong-hoa-dong | ticker TCH | entity hiện ghi "TCH" | role_raw: Nhà đầu tư trúng thầu theo nguồn | source_id hiện tại TCH_BID
  - tch-150-to-hieu | ticker TCH | entity hiện ghi "TCH" | role_raw: Danh mục theo nguồn thứ cấp | source_id hiện tại TCH_150
  - ntl-dich-vong | ticker NTL | entity hiện ghi "NTL" | role_raw: Có hồ sơ liên quan | source_id hiện tại NTL_DV
  - hdc-light-city | ticker HDC | entity hiện ghi "HDC" | role_raw: Danh mục theo nguồn | source_id hiện tại HDC_RE
  - hdc-ngoc-tuoc | ticker HDC | entity hiện ghi "HDC" | role_raw: Danh mục theo nguồn thứ cấp | source_id hiện tại HDC_RE
  - hdc-dai-duong | ticker HDC | entity hiện ghi "HDC" | role_raw: Danh mục theo nguồn thứ cấp | source_id hiện tại HDC_RE
  - hdc-wonderland | ticker HDC | entity hiện ghi "HDC" | role_raw: Danh mục theo nguồn thứ cấp | source_id hiện tại HDC_RE
  - nrc-nhon-hoi | ticker NRC | entity hiện ghi "NRC" | role_raw: Từng phát triển theo BCTN | source_id hiện tại NRC_AR
  - nrc-ky-co | ticker NRC | entity hiện ghi "NRC" | role_raw: Từng phát triển theo BCTN | source_id hiện tại NRC_AR
  - ldg-viva | ticker LDG | entity hiện ghi "LDG" | role_raw: Danh mục doanh nghiệp lịch sử | source_id hiện tại LDG_WEB
  - ldg-west-intela | ticker LDG | entity hiện ghi "LDG" | role_raw: Danh mục doanh nghiệp lịch sử | source_id hiện tại LDG_WEB
  - nvl-palm-city | ticker NVL | entity hiện ghi "NVL" | role_raw: Danh mục trong dự thảo kế hoạch | source_id hiện tại NVL_AGM
  - nvl-kingston | ticker NVL | entity hiện ghi "NVL" | role_raw: Có trong tài liệu doanh nghiệp | source_id hiện tại NVL_AGM
  - nvl-sun-avenue | ticker NVL | entity hiện ghi "NVL" | role_raw: Có trong tài liệu doanh nghiệp | source_id hiện tại NVL_AGM

NGUỒN, THEO THỨ TỰ ƯU TIÊN
1. Thuyết minh BCTC hợp nhất Q3/2026: "Công ty con", "Đầu tư vào công ty liên doanh, liên kết" (tỷ lệ sở hữu/quyền biểu quyết, hoạt động chính, dự án).
2. Báo cáo thường niên 2025: sơ đồ tổ chức, "Danh sách công ty con, công ty liên kết", danh mục dự án và chủ đầu tư.
3. Giấy chứng nhận đăng ký đầu tư/quyết định chủ trương đầu tư (chủ đầu tư), thông tin đăng ký doanh nghiệp công khai (dangkykinhdoanh.gov.vn).
4. CBTT chuyển nhượng dự án/vốn: dùng để xác định effective_to cho dự án đã bán.
Trang quan hệ cổ đông/CBTT chính thức (đã dùng trong repo): VHM ir.vinhomes.vn và vinhomes.vn/vi/quan-he-co-dong (có thể trả 403 cho bot; PDF Earnings Presentation nằm ở storage.googleapis.com/vinhomes-data-02/...), NVL novaland.com.vn/cong-bo-ket-qua-kinh-doanh, NLG namlongvn.com, KDH khangdien.com.vn, DXG datxanh.vn/quan-he-co-dong, PDR phatdat.com.vn, DIG dic.vn, HDG hado.com.vn, HDC hodeco.vn, CEO ceogroup.com.vn, TCH hoanghuy.vn, AGG angia.com.vn, CRE cre.com.vn, DXS datxanhservices.vn, KOS kosy.vn, NRC danhkhoi.com.vn, SCR ttcland.vn, DPG datphuong.com.vn. Mã khác: tìm trang "Quan hệ cổ đông" chính thức của chính công ty.
Trang thường chặn bot hoặc IP nước ngoài (nếu mở không được thì ghi vào user_must_download, KHÔNG đoán số): vinhomes.vn (403), hsx.vn, hnx.vn (cổng CBTT có thể chặn IP ngoài Việt Nam), ssc.gov.vn, trang CTCK cần đăng nhập (VCBS, SSI, VDSC, HSC, Vietcap/Simplize, FiinPro, Fireant), vietstock/cafef/24hmoney (tải BCTC thường cần đăng nhập, chỉ là nguồn secondary). PDF scan/bảng dạng ảnh: không OCR đáng tin, đưa vào user_must_download để người dùng kiểm tay số trang.

QUY ĐỊNH RIÊNG
- Giữ NGUYÊN các cột khóa: project_id, ticker, entity của dòng hiện tại. Khóa gộp là project_id+ticker+entity; nếu pháp nhân thực tế khác (ví dụ công ty con), đưa tên pháp nhân vào "role_raw" và "note", KHÔNG đổi "entity" (người dùng sẽ quyết định tách dòng sau).
- Nếu cần THÊM một dòng cho pháp nhân khác (ví dụ công ty con đứng tên, công ty liên kết), tạo dòng mới với entity = tên pháp nhân nguyên văn và note "dòng bổ sung, không thay dòng gốc".
- interest_pct chỉ điền khi tài liệu nêu tỷ lệ (sở hữu trực tiếp + gián tiếp thì ghi "trực tiếp x%, gián tiếp y%" ở note; interest_pct = tỷ lệ lợi ích kinh tế tổng nếu tài liệu nêu, không tự nhân).
- Dự án đã chuyển nhượng/không còn thuộc công ty: relation giữ như lịch sử, effective_to = ngày chuyển nhượng (YYYY-MM-DD), kèm quote.
- Không nêu được relation thì relation = null (giữ), ghi vào not_found; không đoán từ tên dự án.
- period = kỳ BCTC/BCTN nguồn; published >= cuối kỳ.

CẤU TRÚC ĐẦU RA (file staging F09_ownership.json):
{
 "project_ownership": [ {"project_id":"...","ticker":"XXX","entity":"<giữ nguyên>","relation":"direct|subsidiary|jv|associate|bcc|registered_developer|null","interest_pct":null,"consolidated":null,"period":"2026-Q3","effective_from":null,"effective_to":null,"role_raw":"...","source_id":"...","note":"p.<trang>: «quote»; pháp nhân thực tế: ..."} ],
 "data_sources": [ ... ],
 "not_found": [ ],
 "user_must_download": [ ]
}

VÍ DỤ MỘT DÒNG (tên minh họa):
{"project_id":"xxx-vi-du","ticker":"XXX","entity":"XXX","relation":"subsidiary","interest_pct":99.0,"consolidated":true,"period":"2026-Q3","effective_from":null,"effective_to":null,"role_raw":"Công ty TNHH ABC (công ty con 99%)","source_id":"xxx-bctc-2026q3","note":"p.44: «Công ty TNHH ABC ... 99%»; pháp nhân thực tế: Công ty TNHH ABC"}

data_sources: mảng các dòng {"source_id","title","publisher","doc_type","tier","url","published","accessed","note"}.
 - source_id: slug chữ thường không dấu, dạng "<mã>-<loại>-<kỳ>" (vd "vhm-bctc-2026q3", "nvl-ir-earnings-2026q3", "hnx-cbtt-pdr-20261030"); cùng một tài liệu luôn dùng cùng một source_id.
 - doc_type: BCTC | BCTN | IR | CBTT | gov | news | broker | company_web. tier: primary (nguồn gốc doanh nghiệp/cơ quan nhà nước) | secondary (báo, CTCK).
 - url: PDF trực tiếp mở được; accessed = 2026-12-10 (đổi thành ngày bạn chạy nếu khác).

SAU KHỐI JSON, in bảng tự kiểm đúng mẫu này (điền số thật, không để trống):

| Hạng mục | Giá trị |
|---|---|
| Tổng số dòng JSON (cộng các bảng) | ... |
| Số dòng theo từng bảng | bảng A: n; bảng B: m |
| Số ô null ở cột số quan trọng (liệt kê cột: số ô) | ... |
| Số dòng thiếu quote hoặc page | ... (liệt kê khóa dòng) |
| Số dòng estimate/forecast | ... |
| Số source_id không mở được URL / bị chặn | ... (liệt kê url) |
| Số dòng có published < cuối kỳ | 0 (nếu khác 0 phải sửa trước khi gửi) |
| Số dòng period > 2026-Q3 mang data_type actual | 0 |
| Mục không tìm thấy (not_found) | ... |
| Tài liệu NGƯỜI DÙNG phải tự tải rồi đính kèm (user_must_download) | ... |

Cuối cùng liệt kê tối đa 5 điểm bạn KHÔNG chắc chắn nhất (dòng nào, vì sao).
```


---

## Prompt P10. GDV theo dự án & P/RNAV từ báo cáo CTCK (nhóm 10, estimate)

- Độ khó: 4/5. Rủi ro/chặn: Cao: báo cáo CTCK thường cần đăng nhập; phải tải PDF.
- Chạy ở: Đợt 3 (sau P1).
- Bảng đích: projects (cột gdv_*), company_market_metrics (p_rnav; XEM LƯU Ý GỘP), data_sources.
- Cách dùng: dán nguyên khối dưới đây, điền chỗ `______`.

```text
Bạn là trợ lý thu thập dữ liệu cho dashboard bất động sản nhà ở Việt Nam. Bạn KHÔNG nhìn thấy kho mã nguồn; mọi ngữ cảnh cần thiết nằm trong prompt này. Làm việc như một kiểm toán viên: thà bỏ trống còn hơn điền sai.

QUY TẮC CẤM BỊA (bắt buộc, vi phạm = dòng bị loại):
1. Không có số trong tài liệu bạn ĐÃ MỞ được thì để null (không ghi 0, không ghi "n/a", không ước lượng) và đưa vào "not_found". Số 0 chỉ hợp lệ khi tài liệu in đúng chữ 0.
2. Mỗi số phải có đủ: source_id (khớp một dòng trong data_sources), quote = câu/dòng bảng NGUYÊN VĂN chứa số (copy, không diễn đạt lại), page (số trang PDF hoặc tên mục/thuyết minh), url mở được trên trình duyệt thường (ưu tiên PDF trực tiếp; thêm #page=N nếu biết), published (YYYY-MM-DD ngày công bố tài liệu).
3. Cấm dùng Widata/WiData/wi.vn/mcp.widata.vn làm url hoặc nguồn. Cấm dùng link yêu cầu đăng nhập, link rút gọn, link cache của công cụ. Không mở được tài liệu thì KHÔNG điền số từ trí nhớ; ghi vào "user_must_download".
4. Phân biệt TUYỆT ĐỐI bốn trạng thái bán: đặt cọc/giữ chỗ (deposit), đã ký hợp đồng mua bán (spa), đã bàn giao (handed_over), đã ghi nhận doanh thu (recognised). Điền sale_basis đúng chữ tài liệu dùng; tài liệu không nói rõ thì sale_basis = null.
5. Doanh số bán (presales/bookings) KHÔNG phải doanh thu. Không điền doanh thu vào ô presales và ngược lại.
6. Doanh số bán đã ký chưa ghi nhận (unbilled/backlog) KHÔNG phải "người mua trả tiền trước" trên bảng cân đối, cũng không phải "doanh thu chưa thực hiện". Ba khái niệm này không thay thế nhau; chỉ điền khi tài liệu dùng đúng khái niệm cần.
7. Tỷ lệ hấp thụ = đã bán / đã mở bán của chính đợt/dự án đó (không chia cho tổng quy hoạch). Nếu tài liệu chỉ nêu tỷ lệ trên tổng quy hoạch thì ghi vào note, không điền absorption.
8. Không chia kế hoạch năm cho quý, không nội suy, không lấy trung bình, không cộng/trừ các số để "tạo" số mới. Ngoại lệ duy nhất: data_type = "calculated" khi cả hai thành phần đều có quote nguyên văn; ghi công thức ở note.
9. data_type: "actual" = doanh nghiệp tự công bố (BCTC, báo cáo thường niên, bản tin nhà đầu tư, CBTT, nghị quyết); "calculated" = tính từ số actual (có công thức); "estimate" = ước tính của bên thứ ba (CTCK, báo chí, tổ chức tư vấn); "forecast" = kế hoạch/dự phóng (chỉ gắn period năm YYYY, không gắn quý). GDV, RNAV, pipeline luôn là estimate hoặc forecast, tách riêng khỏi số actual, không cộng vào số actual.
10. Số của công ty chứng khoán chỉ ghi data_type = "estimate" hoặc "forecast", note phải có TÊN CTCK + NGÀY phát hành báo cáo + tên báo cáo. Triển vọng, giá mục tiêu, khuyến nghị: không thu thập.
11. period chỉ có hai dạng: "YYYY-Qn" (quý dương lịch) hoặc "YYYY" (cả năm). Lũy kế 6T/9T: period = quý cuối (vd "2026-Q3"), basis = "H1"/"9M". Số actual KHÔNG được có period sau 2026-Q3. Niên độ lệch (vd TCH bắt đầu 01/04) ghi rõ ở note.
12. published phải >= ngày cuối của period (vd period 2026-Q3 thì published >= 2026-09-30). Báo cáo ra trước khi kỳ kết thúc thì đó là forecast/estimate, không phải actual.
13. Một giao dịch lẻ (bán sỉ/bulk sale cho quỹ/đối tác, chuyển nhượng dự án) ghi note "một giao dịch, không phải tổng kỳ".
14. Nhiều nguồn cho cùng một kỳ mà số khác nhau: dòng chính là số của DOANH NGHIỆP (BCTC/bản tin nhà đầu tư); số khác ghi ở note kèm tên nguồn + ngày. Không chọn trung bình, không tự quyết ai đúng.
15. Số cấp cụm/dự án gốc không được chia xuống phân khu; số phân khu không được cộng lại vào dự án gốc. Chỉ dùng project_id có trong danh sách của prompt; dự án chưa có id thì project_id = null và đưa vào "new_projects_seen".
16. Đơn vị: tỷ đồng (số thực, không dấu phân cách nghìn, dấu thập phân là dấu chấm), căn, m², triệu đồng/m², tỷ lệ 0-1. BCTC báo cáo bằng đồng/triệu đồng thì đổi sang tỷ đồng và ghi phép đổi ở note.
17. Chỉ trả về MỘT khối JSON hợp lệ (không chú thích bên trong, không dấu phẩy thừa) rồi bảng tự kiểm. Không viết văn xuôi giữa hai phần.

VAI TRÒ VÀ MỤC TIÊU
Bạn trích từ BÁO CÁO CỦA CÔNG TY CHỨNG KHOÁN (không phải số của doanh nghiệp) hai nhóm số ƯỚC TÍNH:
(A) GDV (tổng giá trị phát triển dự kiến, tỷ đồng) theo từng dự án: gdv_bn, gdv_data_type ("estimate" hoặc "forecast"), gdv_source_id, gdv_as_of (ngày báo cáo).
(B) P/RNAV (giá cổ phiếu / RNAV mỗi cổ phiếu) của công ty: chỉ khi báo cáo nêu RNAV/cp (hoặc P/RNAV) và giá tham chiếu cùng ngày.
Mọi số ở đây là data_type = "estimate" (hoặc "forecast" nếu là dự phóng gắn năm). KHÔNG cộng vào số thực tế, KHÔNG dùng làm presales/doanh thu.

MÃ: VHM, NVL, KDH, NLG, DXG, PDR, DIG (MÃ LÀM LẦN NÀY: ______; một mã mỗi lần). Danh sách dự án và project_id:
VHM (15 dòng; top_id = dự án gốc, phân khu ghi 'con của ...'):
  - vhm-wonder | Vinhomes Wonder City | selling | Thành phố Hà Nội | land_ha=133.4
  - vhm-green-city | Vinhomes Green City | selling | Tây Ninh | land_ha=197.2
  - vhm-golden-city | Vinhomes Golden City | selling | Thành phố Hải Phòng | land_ha=240.6
  - vhm-green-paradise | Vinhomes Green Paradise | selling | Thành phố Hồ Chí Minh | land_ha=2870.0
  - vhm-happy-home-trang-cat | Happy Home Tràng Cát | selling | Thành phố Hải Phòng | land_ha=28.1
  - vhm-hai-van-bay | Vinhomes Hải Vân Bay | selling | Thành phố Đà Nẵng | land_ha=512.2
  - vhm-global-gate-ha-long | Vinhomes Global Gate Hạ Long | selling | Quảng Ninh | land_ha=4120.8
  - vhm-saigon-park | Vinhomes Sài Gòn Park | selling | Thành phố Hồ Chí Minh | land_ha=null
  - vhm-ocean-2 | Vinhomes Ocean Park 2 | selling | Hưng Yên | land_ha=null
  - vhm-ocean-3 | Vinhomes Ocean Park 3 | selling | Hưng Yên | land_ha=null
  - vhm-smart-city | Vinhomes Smart City | selling | Thành phố Hà Nội | land_ha=null
  - vhm-royal-island | Vinhomes Royal Island | selling | Thành phố Hải Phòng | land_ha=null
  - vhm-grand-park | Vinhomes Grand Park | selling | Thành phố Hồ Chí Minh | land_ha=null
  - vhm-phuoc-vinh-tay | Khu đô thị mới Phước Vĩnh Tây | legal_pending | Tây Ninh | land_ha=1089.6
  - vhm-cam-ranh | Khu đô thị ven vịnh Cam Ranh | legal_pending | Khánh Hòa | land_ha=1254.0
NVL (15 dòng; top_id = dự án gốc, phân khu ghi 'con của ...'):
  - nvl-aqua-city | Cụm Aqua City | selling | Đồng Nai | land_ha=null
  - nvl-phan-thiet | NovaWorld Phan Thiết | selling | Lâm Đồng | land_ha=null
  - nvl-ho-tram | NovaWorld Hồ Tràm | selling | Thành phố Hồ Chí Minh | land_ha=null
  - nvl-ho-tram-tropicana | The Tropicana | selling | Thành phố Hồ Chí Minh | land_ha=null [con của nvl-ho-tram]
  - nvl-ho-tram-wonderland | Wonderland | selling | Thành phố Hồ Chí Minh | land_ha=null [con của nvl-ho-tram]
  - nvl-grand-manhattan | The Grand Manhattan | legal_pending | Thành phố Hồ Chí Minh | land_ha=null
  - nvl-victoria | Victoria Village | selling | Thành phố Hồ Chí Minh | land_ha=null
  - nvl-sunrise-riverside | Sunrise Riverside | selling | Thành phố Hồ Chí Minh | land_ha=null
  - nvl-palm-city | Palm City | record_only | Thành phố Hồ Chí Minh | land_ha=null
  - nvl-aqua-waterfront | Aqua Waterfront City | selling | Đồng Nai | land_ha=null [con của nvl-aqua-city]
  - nvl-aqua-riverside | Aqua Riverside City | selling | Đồng Nai | land_ha=null [con của nvl-aqua-city]
  - nvl-aqua-marina | Aqua Marina City | selling | Đồng Nai | land_ha=null [con của nvl-aqua-city]
  - nvl-phoenix-island | Phoenix Island | selling | Đồng Nai | land_ha=null [con của nvl-aqua-city]
  - nvl-kingston | Kingston Residence | record_only | Thành phố Hồ Chí Minh | land_ha=null
  - nvl-sun-avenue | The Sun Avenue | record_only | Thành phố Hồ Chí Minh | land_ha=null
KDH (9 dòng; top_id = dự án gốc, phân khu ghi 'con của ...'):
  - kdh-gladia | Gladia by the Waters | record_only | Thành phố Hồ Chí Minh | land_ha=null
  - kdh-clarita | The Clarita | record_only | Thành phố Hồ Chí Minh | land_ha=null [con của kdh-gladia]
  - kdh-emeria | Emeria | record_only | Thành phố Hồ Chí Minh | land_ha=null [con của kdh-gladia]
  - kdh-privia | The Privia | record_only | Thành phố Hồ Chí Minh | land_ha=1.8
  - kdh-classia | The Classia | record_only | Thành phố Hồ Chí Minh | land_ha=null
  - kdh-tan-tao-a | Khu đô thị Tân Tạo A | legal_pending | Thành phố Hồ Chí Minh | land_ha=329.0
  - kdh-solina | The Solina (11A) | legal_pending | Thành phố Hồ Chí Minh | land_ha=16.4
  - kdh-binh-trung-mo-rong | Bình Trưng mở rộng | record_only | Thành phố Hồ Chí Minh | land_ha=18.2
  - kdh-phong-phu-2 | Phong Phú 2 | legal_pending | Thành phố Hồ Chí Minh | land_ha=36.0
NLG (9 dòng; top_id = dự án gốc, phân khu ghi 'con của ...'):
  - nlg-waterpoint | Waterpoint | construction | Tây Ninh | land_ha=355.0
  - nlg-izumi | Izumi City | construction | Đồng Nai | land_ha=170.0
  - nlg-mizuki | Mizuki Park | construction | Thành phố Hồ Chí Minh | land_ha=26.0
  - nlg-akari | Akari City | construction | Thành phố Hồ Chí Minh | land_ha=null
  - nlg-can-tho | Nam Long II Central Lake | construction | Thành phố Cần Thơ | land_ha=null
  - nlg-dai-phuoc | Nam Long Đại Phước | construction | Đồng Nai | land_ha=45.0
  - nlg-trellia | Trellia Cove | construction | Thành phố Hồ Chí Minh | land_ha=null [con của nlg-mizuki]
  - nlg-can-tho-noXH | EHomeS Cần Thơ | construction | Thành phố Cần Thơ | land_ha=null [con của nlg-can-tho]
  - nlg-an-zen | An Zen Residences | construction | Thành phố Hải Phòng | land_ha=null
DXG (5 dòng; top_id = dự án gốc, phân khu ghi 'con của ...'):
  - dxg-prive | The Privé | record_only | Thành phố Hồ Chí Minh | land_ha=6.7
  - dxg-gem-sky-world | Gem Sky World | record_only | Đồng Nai | land_ha=null
  - dxg-home-park-city | Home Park City | record_only | chưa rõ tỉnh | land_ha=null
  - dxg-regal-legend | Regal Legend | record_only | chưa rõ tỉnh | land_ha=null
  - dxg-green-vision | Green Vision | record_only | chưa rõ tỉnh | land_ha=null
PDR (4 dòng; top_id = dự án gốc, phân khu ghi 'con của ...'):
  - pdr-bac-ha-thanh | Quy Nhơn Iconic (Bắc Hà Thanh) | selling | Gia Lai | land_ha=43.1
  - pdr-everrich-2 | The EverRich 2 | record_only | Thành phố Hồ Chí Minh | land_ha=null
  - pdr-thuan-an-1 | Thuận An 1 | historical | Thành phố Hồ Chí Minh | land_ha=1.81
  - pdr-thuan-an-2 | Thuận An 2 | historical | Thành phố Hồ Chí Minh | land_ha=null
DIG (7 dòng; top_id = dự án gốc, phân khu ghi 'con của ...'):
  - dig-nam-vinh-yen | Khu đô thị mới Nam Vĩnh Yên | construction | Phú Thọ | land_ha=null
  - dig-nam-vinh-yen-noxh | Nhà ở xã hội lô E4-29 | record_only | Phú Thọ | land_ha=null [con của dig-nam-vinh-yen]
  - dig-vi-thanh | Khu dân cư thương mại Vị Thanh | record_only | Thành phố Cần Thơ | land_ha=null
  - dig-dai-phuoc | Khu đô thị du lịch sinh thái Đại Phước | construction | Đồng Nai | land_ha=null
  - dig-long-tan | Khu đô thị du lịch Long Tân | record_only | Đồng Nai | land_ha=null
  - dig-csj | Cap Saint Jacques (CSJ) | record_only | Thành phố Hồ Chí Minh | land_ha=null
  - dig-hiep-phuoc | Khu dân cư Hiệp Phước | record_only | Đồng Nai | land_ha=null

NGUỒN, THEO THỨ TỰ ƯU TIÊN (báo cáo CTCK 2026: VCBS, SSI, VDSC, HSC, Vietcap, MBS, SHS, Shinhan, TCBS, KIS...)
1. Báo cáo cập nhật/phân tích doanh nghiệp từng mã (ưu tiên phát hành 2026-06 đến 2026-12): bảng "Định giá RNAV", "Danh mục dự án và GDV".
2. Báo cáo ngành bất động sản nhà ở Q3/2026.
3. Chỉ dùng số đã in trong báo cáo; mỗi dòng nêu TÊN CTCK + NGÀY PHÁT HÀNH + tên báo cáo + số trang. Hai CTCK khác nhau cho cùng dự án: giữ số của báo cáo MỚI NHẤT làm dòng chính, số còn lại ghi ở note.
Trang thường chặn bot hoặc IP nước ngoài (nếu mở không được thì ghi vào user_must_download, KHÔNG đoán số): vinhomes.vn (403), hsx.vn, hnx.vn (cổng CBTT có thể chặn IP ngoài Việt Nam), ssc.gov.vn, trang CTCK cần đăng nhập (VCBS, SSI, VDSC, HSC, Vietcap/Simplize, FiinPro, Fireant), vietstock/cafef/24hmoney (tải BCTC thường cần đăng nhập, chỉ là nguồn secondary). PDF scan/bảng dạng ảnh: không OCR đáng tin, đưa vào user_must_download để người dùng kiểm tay số trang.
Hầu hết báo cáo CTCK cần đăng nhập: không mở được thì ghi vào user_must_download, tuyệt đối không dùng số từ trí nhớ hoặc từ trích dẫn báo chí không có link gốc báo cáo.

QUY ĐỊNH RIÊNG
- gdv_bn là GDV DỰ KIẾN toàn dự án theo CTCK, khác doanh số đã bán. Ghi định nghĩa CTCK dùng (gồm/không gồm thương mại, phân khu nào) vào note.
- RNAV: ghi cả RNAV/cp và giá tham chiếu ở note; p_rnav chỉ điền khi báo cáo nêu hoặc cả hai thành phần có quote (khi đó note ghi "giá / RNAV", data_type vẫn "estimate").
- as_of của dòng p_rnav = NGÀY báo cáo (YYYY-MM-DD); published = cùng ngày phát hành.
- Không điền gdv cho dự án mà báo cáo không nêu riêng; không phân bổ GDV cụm xuống phân khu.

LƯU Ý GỘP: cột gdv_bn, gdv_data_type, gdv_source_id, gdv_as_of nằm trong bảng projects và gộp được bằng --merge-staging (gửi dòng chỉ gồm project_id + các cột đó). company_market_metrics là bảng sinh tự động nên khối p_rnav hiện chưa được gộp (cần bước nạp riêng).

CẤU TRÚC ĐẦU RA (file staging F10_gdv_rnav_<MÃ>.json):
{
 "projects": [ {"project_id":"...","gdv_bn":null,"gdv_data_type":"estimate|forecast","gdv_source_id":"...","gdv_as_of":"YYYY-MM-DD","note":"p.<trang>: «quote»; CTCK ...; định nghĩa GDV ..."} ],
 "company_market_metrics": [ {"ticker":"XXX","as_of":"YYYY-MM-DD","p_rnav":null,"data_type":"estimate","published":"YYYY-MM-DD","source_id":"...","definition":"P/RNAV theo báo cáo <CTCK> ngày <ngày>","note":"RNAV/cp ...; giá tham chiếu ...; p.<trang>: «quote»"} ],
 "data_sources": [ {"source_id":"...","title":"...","publisher":"<tên CTCK>","doc_type":"broker","tier":"secondary","url":"...","published":"YYYY-MM-DD","accessed":"2026-12-10","note":"tên báo cáo"} ],
 "not_found": [ ],
 "user_must_download": [ ]
}

VÍ DỤ MỘT DÒNG projects (số minh họa):
{"project_id":"xxx-vi-du","gdv_bn":50000,"gdv_data_type":"estimate","gdv_source_id":"abc-sec-xxx-20261015","gdv_as_of":"2026-10-15","note":"CTCK ABC, báo cáo XXX 15/10/2026, p.12: «GDV dự kiến ...»"}

data_sources: mảng các dòng {"source_id","title","publisher","doc_type","tier","url","published","accessed","note"}.
 - source_id: slug chữ thường không dấu, dạng "<mã>-<loại>-<kỳ>" (vd "vhm-bctc-2026q3", "nvl-ir-earnings-2026q3", "hnx-cbtt-pdr-20261030"); cùng một tài liệu luôn dùng cùng một source_id.
 - doc_type: BCTC | BCTN | IR | CBTT | gov | news | broker | company_web. tier: primary (nguồn gốc doanh nghiệp/cơ quan nhà nước) | secondary (báo, CTCK).
 - url: PDF trực tiếp mở được; accessed = 2026-12-10 (đổi thành ngày bạn chạy nếu khác).

SAU KHỐI JSON, in bảng tự kiểm đúng mẫu này (điền số thật, không để trống):

| Hạng mục | Giá trị |
|---|---|
| Tổng số dòng JSON (cộng các bảng) | ... |
| Số dòng theo từng bảng | bảng A: n; bảng B: m |
| Số ô null ở cột số quan trọng (liệt kê cột: số ô) | ... |
| Số dòng thiếu quote hoặc page | ... (liệt kê khóa dòng) |
| Số dòng estimate/forecast | ... |
| Số source_id không mở được URL / bị chặn | ... (liệt kê url) |
| Số dòng có published < cuối kỳ | 0 (nếu khác 0 phải sửa trước khi gửi) |
| Số dòng period > 2026-Q3 mang data_type actual | 0 |
| Mục không tìm thấy (not_found) | ... |
| Tài liệu NGƯỜI DÙNG phải tự tải rồi đính kèm (user_must_download) | ... |

Cuối cùng liệt kê tối đa 5 điểm bạn KHÔNG chắc chắn nhất (dòng nào, vì sao).
```


---

## Prompt P11. Kiểm lại số có sẵn: quote thiếu, doanh thu quý âm, NLG 9T, link BCTC, cổ tức (nhóm 11)

- Độ khó: 3/5. Rủi ro/chặn: Thấp-trung bình: mở lại đúng tài liệu đã dùng; cần PDF gốc.
- Chạy ở: Đợt 0 (chạy ĐẦU TIÊN; việc 11d cung cấp URL PDF cho các prompt sau).
- Bảng đích: project_sales_metrics, project_inventory_snapshots, company_segment_financials, company_custom_metrics, data_sources; company_financials và company_market_metrics (XEM LƯU Ý GỘP).
- Cách dùng: dán nguyên khối dưới đây, điền chỗ `______`.

```text
Bạn là trợ lý thu thập dữ liệu cho dashboard bất động sản nhà ở Việt Nam. Bạn KHÔNG nhìn thấy kho mã nguồn; mọi ngữ cảnh cần thiết nằm trong prompt này. Làm việc như một kiểm toán viên: thà bỏ trống còn hơn điền sai.

QUY TẮC CẤM BỊA (bắt buộc, vi phạm = dòng bị loại):
1. Không có số trong tài liệu bạn ĐÃ MỞ được thì để null (không ghi 0, không ghi "n/a", không ước lượng) và đưa vào "not_found". Số 0 chỉ hợp lệ khi tài liệu in đúng chữ 0.
2. Mỗi số phải có đủ: source_id (khớp một dòng trong data_sources), quote = câu/dòng bảng NGUYÊN VĂN chứa số (copy, không diễn đạt lại), page (số trang PDF hoặc tên mục/thuyết minh), url mở được trên trình duyệt thường (ưu tiên PDF trực tiếp; thêm #page=N nếu biết), published (YYYY-MM-DD ngày công bố tài liệu).
3. Cấm dùng Widata/WiData/wi.vn/mcp.widata.vn làm url hoặc nguồn. Cấm dùng link yêu cầu đăng nhập, link rút gọn, link cache của công cụ. Không mở được tài liệu thì KHÔNG điền số từ trí nhớ; ghi vào "user_must_download".
4. Phân biệt TUYỆT ĐỐI bốn trạng thái bán: đặt cọc/giữ chỗ (deposit), đã ký hợp đồng mua bán (spa), đã bàn giao (handed_over), đã ghi nhận doanh thu (recognised). Điền sale_basis đúng chữ tài liệu dùng; tài liệu không nói rõ thì sale_basis = null.
5. Doanh số bán (presales/bookings) KHÔNG phải doanh thu. Không điền doanh thu vào ô presales và ngược lại.
6. Doanh số bán đã ký chưa ghi nhận (unbilled/backlog) KHÔNG phải "người mua trả tiền trước" trên bảng cân đối, cũng không phải "doanh thu chưa thực hiện". Ba khái niệm này không thay thế nhau; chỉ điền khi tài liệu dùng đúng khái niệm cần.
7. Tỷ lệ hấp thụ = đã bán / đã mở bán của chính đợt/dự án đó (không chia cho tổng quy hoạch). Nếu tài liệu chỉ nêu tỷ lệ trên tổng quy hoạch thì ghi vào note, không điền absorption.
8. Không chia kế hoạch năm cho quý, không nội suy, không lấy trung bình, không cộng/trừ các số để "tạo" số mới. Ngoại lệ duy nhất: data_type = "calculated" khi cả hai thành phần đều có quote nguyên văn; ghi công thức ở note.
9. data_type: "actual" = doanh nghiệp tự công bố (BCTC, báo cáo thường niên, bản tin nhà đầu tư, CBTT, nghị quyết); "calculated" = tính từ số actual (có công thức); "estimate" = ước tính của bên thứ ba (CTCK, báo chí, tổ chức tư vấn); "forecast" = kế hoạch/dự phóng (chỉ gắn period năm YYYY, không gắn quý). GDV, RNAV, pipeline luôn là estimate hoặc forecast, tách riêng khỏi số actual, không cộng vào số actual.
10. Số của công ty chứng khoán chỉ ghi data_type = "estimate" hoặc "forecast", note phải có TÊN CTCK + NGÀY phát hành báo cáo + tên báo cáo. Triển vọng, giá mục tiêu, khuyến nghị: không thu thập.
11. period chỉ có hai dạng: "YYYY-Qn" (quý dương lịch) hoặc "YYYY" (cả năm). Lũy kế 6T/9T: period = quý cuối (vd "2026-Q3"), basis = "H1"/"9M". Số actual KHÔNG được có period sau 2026-Q3. Niên độ lệch (vd TCH bắt đầu 01/04) ghi rõ ở note.
12. published phải >= ngày cuối của period (vd period 2026-Q3 thì published >= 2026-09-30). Báo cáo ra trước khi kỳ kết thúc thì đó là forecast/estimate, không phải actual.
13. Một giao dịch lẻ (bán sỉ/bulk sale cho quỹ/đối tác, chuyển nhượng dự án) ghi note "một giao dịch, không phải tổng kỳ".
14. Nhiều nguồn cho cùng một kỳ mà số khác nhau: dòng chính là số của DOANH NGHIỆP (BCTC/bản tin nhà đầu tư); số khác ghi ở note kèm tên nguồn + ngày. Không chọn trung bình, không tự quyết ai đúng.
15. Số cấp cụm/dự án gốc không được chia xuống phân khu; số phân khu không được cộng lại vào dự án gốc. Chỉ dùng project_id có trong danh sách của prompt; dự án chưa có id thì project_id = null và đưa vào "new_projects_seen".
16. Đơn vị: tỷ đồng (số thực, không dấu phân cách nghìn, dấu thập phân là dấu chấm), căn, m², triệu đồng/m², tỷ lệ 0-1. BCTC báo cáo bằng đồng/triệu đồng thì đổi sang tỷ đồng và ghi phép đổi ở note.
17. Chỉ trả về MỘT khối JSON hợp lệ (không chú thích bên trong, không dấu phẩy thừa) rồi bảng tự kiểm. Không viết văn xuôi giữa hai phần.

VAI TRÒ VÀ MỤC TIÊU
Bạn kiểm toán lại số liệu ĐÃ CÓ trong bộ dữ liệu. Không thêm số mới ngoài các mục dưới đây. Sáu việc; chạy MỘT việc mỗi lần nếu dung lượng không đủ (VIỆC LÀM LẦN NÀY: ______, chọn 11a..11f).

VIỆC 11a. 9 dòng NVL thiếu quote/page (cộng 3 dòng custom metrics dẫn xuất từ chúng). Mở lại PDF và điền quote NGUYÊN VĂN + số trang; nếu số trong PDF khác số đang có thì trả số MỚI và ghi chênh lệch ở note.
 - 6 dòng bán hàng (project_sales_metrics, source NVL_NOV = Earnings Call 3Q2026 do Novaland công bố 06/11/2026, file dạng "20261106_NVLG_Earnings Call 3Q2026_VI_Final.pdf" trên novaland.com.vn mục quan hệ đầu tư): kỳ 2026-Q3, basis 9M: Cụm Aqua City (project_id nvl-aqua-city) bàn giao 267 căn và thu tiền 836 tỷ; NovaWorld Hồ Tràm (nvl-ho-tram) bàn giao 31 căn, thu tiền 136 tỷ; NovaWorld Phan Thiết (nvl-phan-thiet) bàn giao 19 căn, thu tiền 30 tỷ. Metric: handover_units và cash_collected_bn.
 - 3 dòng tồn kho (project_inventory_snapshots, source NVL_IR = Earnings Call 4Q2025, công bố 11-12/02/2026): bàn giao LŨY KẾ đến 31/12/2025 (period 2025-Q4, sale_basis handed_over, trường handed_over_units): nvl-phan-thiet 1.486; nvl-ho-tram-tropicana 303; nvl-ho-tram-wonderland 164.
 - Số cấp cụm không phân bổ xuống phân khu. Ba số bàn giao 9T (267, 31, 19) cũng là nguồn của 3 dòng company_custom_metrics (metric_key handover_by_project, NVL, 2026-Q3, 9M, label "Bàn giao: Cụm Aqua City", "Bàn giao: NovaWorld Hồ Tràm", "Bàn giao: NovaWorld Phan Thiết"): điền cùng quote.
 - Các dòng custom metrics dẫn xuất khác cũng thiếu quote (điền quote nguyên văn từ thuyết minh BCTC Q3/2026): DXG brokerage_revenue Q3 410,448 và 9T 1.273,119; DIG building_materials Q3 17,52 và 9T 17,55; HDG energy_segment 9T 1.353,43; CRE brokerage_revenue 9T 497,171; DXS brokerage_revenue Q3 58,178 và 9T 281,829 (BCTC công ty mẹ).

VIỆC 11b. 13 quý doanh thu thuần ÂM (nguồn đang là VNDirect finfo, chưa đối chiếu BCTC gốc). Mở BCTC hợp nhất gốc của quý đó, ghi doanh thu thuần (mã số 10 báo cáo KQKD "Doanh thu thuần về bán hàng và cung cấp dịch vụ") nguyên văn:
  - NRC | 2024-Q2 | doanh thu thuần quý đang là -2.8203 tỷ
  - NRC | 2025-Q4 | doanh thu thuần quý đang là -33.2392 tỷ
  - LDG | 2023-Q3 | doanh thu thuần quý đang là -0.5547 tỷ
  - LDG | 2023-Q4 | doanh thu thuần quý đang là -36.9946 tỷ
  - LDG | 2024-Q1 | doanh thu thuần quý đang là -130.1692 tỷ
  - LDG | 2024-Q2 | doanh thu thuần quý đang là -19.2174 tỷ
  - LDG | 2024-Q3 | doanh thu thuần quý đang là -25.1884 tỷ
  - LDG | 2026-Q1 | doanh thu thuần quý đang là -9.8315 tỷ
  - LDG | 2026-Q3 | doanh thu thuần quý đang là -5.705 tỷ
  - NBB | 2026-Q2 | doanh thu thuần quý đang là -24.9504 tỷ
  - KHG | 2023-Q2 | doanh thu thuần quý đang là -38.6028 tỷ
  - HQC | 2024-Q4 | doanh thu thuần quý đang là -111.8277 tỷ
  - HQC | 2025-Q2 | doanh thu thuần quý đang là -18.0536 tỷ
 Với mỗi quý nêu: số trong BCTC gốc (khớp/lệch), nguyên nhân do công ty giải thích (hoàn/hủy hợp đồng, điều chỉnh giảm trừ...), báo cáo là hợp nhất hay riêng, có tái trình bày kỳ sau không. Quý Q4 kiểm cả báo cáo cả năm: Q4 = FY - 9T chỉ là calculated, ghi công thức. Output: khối company_financials chỉ có cột revenue_bn (đã đối chiếu), published, source_id, note (quote).

VIỆC 11c. NLG - xác nhận cột "kỳ này" của thuyết minh doanh thu 2026-Q3 là QUÝ 3 hay LŨY KẾ 9 THÁNG. Số hiện có: property_sale 1.248,573; bulk_sale 489,62; construction 105,642; service 144,365; leasing 34,029 (tổng 2.022,229 tỷ), đang ghi 9M. Kiểm bằng doanh thu thuần hợp nhất 9T/2026 và doanh thu thuần Q3 riêng trên báo cáo KQKD cùng BCTC. (Đối chiếu nội bộ: tổng 2.022,2 bằng Q1 1.279,4 + Q2 415,1 + Q3 327,7 theo dữ liệu hiện có nên nhiều khả năng là 9M, nhưng phải có quote cột "9 tháng"/"quý 3" để khẳng định.) Output: dòng company_segment_financials đúng basis (nếu sai thì trả dòng đúng và ghi chênh lệch), kèm quote và page thuyết minh.

VIỆC 11d. Thay LINK TRANG IR bằng LINK PDF mở được cho 11 nguồn BCTC (data_sources, giữ nguyên source_id, chỉ thay url, thêm page nếu có, ghi tên file ở note):
  - vhm-bctc-hn-2026q1 | BCTC hợp nhất Q1/2026, thuyết minh 27 (doanh thu) | url hiện tại (trang IR, KHÔNG phải PDF): https://vinhomes.vn/vi/quan-he-co-dong | ngày CBTT 2026-04-29
  - vhm-bctc-hn-2026q2 | BCTC hợp nhất Q2/2026, thuyết minh 27 | url hiện tại (trang IR, KHÔNG phải PDF): https://vinhomes.vn/vi/quan-he-co-dong | ngày CBTT 2026-07-31
  - vhm-bctc-hn-2026q3 | BCTC hợp nhất Q3/2026, thuyết minh 27-28 (doanh thu, giá vốn) | url hiện tại (trang IR, KHÔNG phải PDF): https://vinhomes.vn/vi/quan-he-co-dong | ngày CBTT 2026-10-31
  - nvl-bctc-hn-2026q3 | BCTC hợp nhất Q3/2026, thuyết minh 31 | url hiện tại (trang IR, KHÔNG phải PDF): https://www.novaland.com.vn/cong-bo-ket-qua-kinh-doanh | ngày CBTT 2026-10-31
  - kdh-bctc-hn-2026q3 | BCTC hợp nhất Q3/2026, thuyết minh 26-27 | url hiện tại (trang IR, KHÔNG phải PDF): https://www.khangdien.com.vn | ngày CBTT 2026-10-30
  - nlg-bctc-hn-2026q3 | BCTC hợp nhất Q3/2026, thuyết minh 29.1 | url hiện tại (trang IR, KHÔNG phải PDF): https://www.namlongvn.com | ngày CBTT 2026-10-30
  - dxg-bctc-hn-2026q3 | BCTC hợp nhất Q3/2026, thuyết minh 28.1 | url hiện tại (trang IR, KHÔNG phải PDF): https://datxanh.vn/quan-he-co-dong | ngày CBTT 2026-10-30
  - dig-bctc-hn-2026q3 | BCTC hợp nhất Q3/2026, thuyết minh doanh thu và giá vốn | url hiện tại (trang IR, KHÔNG phải PDF): https://www.dic.vn | ngày CBTT 2026-10-30
  - hdg-bctc-hn-2026q3 | BCTC hợp nhất Q3/2026, thuyết minh VI.1-2 | url hiện tại (trang IR, KHÔNG phải PDF): https://hado.com.vn | ngày CBTT 2026-11-01
  - cre-bctc-hn-2026q3 | BCTC hợp nhất Q3/2026, thuyết minh 24 | url hiện tại (trang IR, KHÔNG phải PDF): https://www.cre.com.vn | ngày CBTT 2026-11-01
  - dxs-bctc-me-2026q3 | BCTC công ty mẹ Q3/2026, thuyết minh 20-21 | url hiện tại (trang IR, KHÔNG phải PDF): https://datxanhservices.vn | ngày CBTT 2026-10-30
 Mỗi url mới phải là PDF trực tiếp của BCTC hợp nhất đúng kỳ (không phải trang chủ, không phải trang liệt kê, không phải Widata). Mở được thì ghi "url_ok": true; bị chặn (VHM thường 403) thì giữ url cũ và ghi user_must_download.

VIỆC 11e. Đối chiếu CỔ TỨC TIỀN MẶT 11 mã (company_market_metrics, nguồn VNDirect events, chưa có nguồn gốc doanh nghiệp). 36 dòng hiện có:
  - DPG | ex_date 2022-06-15 | pay_date 2022-07-06 | 1000 đ/cp | năm cổ tức 2021
  - DPG | ex_date 2023-06-14 | pay_date 2023-07-05 | 1000 đ/cp | năm cổ tức 2022
  - DPG | ex_date 2024-06-11 | pay_date 2024-07-05 | 1000 đ/cp | năm cổ tức 2023
  - DPG | ex_date 2025-06-11 | pay_date 2025-07-04 | 1000 đ/cp | năm cổ tức 2024
  - DPG | ex_date 2026-06-11 | pay_date 2026-07-06 | 600 đ/cp | năm cổ tức 2025
  - HDG | ex_date 2022-03-17 | pay_date 2022-04-20 | 1000 đ/cp | năm cổ tức 2021
  - HDG | ex_date 2024-06-24 | pay_date 2024-07-05 | 500 đ/cp | năm cổ tức 2023
  - HDG | ex_date 2026-03-12 | pay_date 2026-03-25 | 500 đ/cp | năm cổ tức 2025
  - IJC | ex_date 2023-06-29 | pay_date 2024-01-31 | 1400 đ/cp | năm cổ tức 2022
  - IJC | ex_date 2024-09-26 | pay_date 2024-12-26 | 700 đ/cp | năm cổ tức 2023
  - IJC | ex_date 2025-09-16 | pay_date 2025-10-07 | 500 đ/cp | năm cổ tức 2024
  - IJC | ex_date 2026-06-29 | pay_date 2026-10-07 | 500 đ/cp | năm cổ tức 2025
  - NLG | ex_date 2022-05-24 | pay_date 2022-06-30 | 559 đ/cp | năm cổ tức 2021
  - NLG | ex_date 2022-12-13 | pay_date 2022-12-23 | 300 đ/cp | năm cổ tức 2022
  - NLG | ex_date 2023-05-29 | pay_date 2023-06-30 | 200 đ/cp | năm cổ tức 2022
  - NLG | ex_date 2024-05-29 | pay_date 2024-06-28 | 499 đ/cp | năm cổ tức 2023
  - NLG | ex_date 2025-06-05 | pay_date 2025-06-30 | 499 đ/cp | năm cổ tức 2024
  - NLG | ex_date 2026-06-12 | pay_date 2026-06-30 | 500 đ/cp | năm cổ tức 2025
  - NLG | ex_date 2026-12-17 | pay_date 2026-12-30 | 250 đ/cp | năm cổ tức 2026
  - NTL | ex_date 2022-01-04 | pay_date 2022-01-21 | 1500 đ/cp | năm cổ tức 2021
  - NTL | ex_date 2022-06-21 | pay_date 2022-07-08 | 1000 đ/cp | năm cổ tức 2021
  - NTL | ex_date 2023-12-15 | pay_date 2023-12-26 | 2500 đ/cp | năm cổ tức 2022
  - NTL | ex_date 2024-05-14 | pay_date 2024-05-22 | 2500 đ/cp | năm cổ tức 2023
  - NTL | ex_date 2024-10-03 | pay_date 2024-10-11 | 1200 đ/cp | năm cổ tức 2024
  - NTL | ex_date 2025-12-16 | pay_date 2025-12-25 | 1000 đ/cp | năm cổ tức 2025
  - SJS | ex_date 2019-05-23 | pay_date 2022-12-30 | 500 đ/cp | năm cổ tức 2017
  - TAL | ex_date 2024-08-28 | pay_date 2024-09-12 | 1500 đ/cp | năm cổ tức 2023
  - TAL | ex_date 2025-07-07 | pay_date 2025-07-30 | 1500 đ/cp | năm cổ tức 2024
  - TAL | ex_date 2026-05-27 | pay_date 2026-06-15 | 500 đ/cp | năm cổ tức 2025
  - TCH | ex_date 2022-07-22 | pay_date 2022-08-22 | 300 đ/cp | năm cổ tức 2021
  - TCH | ex_date 2022-12-01 | pay_date 2022-12-14 | 1200 đ/cp | năm cổ tức 2022
  - TCH | ex_date 2023-08-31 | pay_date 2023-09-15 | 500 đ/cp | năm cổ tức 2023
  - VHM | ex_date 2022-05-31 | pay_date 2022-06-22 | 2000 đ/cp | năm cổ tức 2021
  - VHM | ex_date 2026-06-29 | pay_date 2026-07-22 | 6000 đ/cp | năm cổ tức 2025
  - VPI | ex_date 2023-02-16 | pay_date 2023-02-27 | 1000 đ/cp | năm cổ tức 2022
  - VRE | ex_date 2026-06-30 | pay_date 2026-07-22 | 1000 đ/cp | năm cổ tức 2025
 Với mỗi dòng: tìm nghị quyết ĐHĐCĐ/HĐQT hoặc thông báo chốt quyền (CBTT trên HOSE/HNX/IR) và trả: ngày giao dịch không hưởng quyền (ex_date), ngày thanh toán (pay_date), mức đ/cp, năm cổ tức, hình thức (tiền mặt hay cổ phiếu: nếu là cổ phiếu thưởng thì dòng hiện có SAI, nêu rõ), có thay thế/hủy không; kèm quote và url PDF/CBTT. Ngoài danh sách, nếu thấy đợt cổ tức tiền mặt 2022-2026 của 11 mã này chưa có dòng thì thêm (đánh dấu "dòng mới").

VIỆC 11f. (kiểm cuối) liệt kê mọi sai khác bạn phát hiện giữa số đang có (trong danh sách trên) và tài liệu gốc, ở khối "discrepancies".
Trang thường chặn bot hoặc IP nước ngoài (nếu mở không được thì ghi vào user_must_download, KHÔNG đoán số): vinhomes.vn (403), hsx.vn, hnx.vn (cổng CBTT có thể chặn IP ngoài Việt Nam), ssc.gov.vn, trang CTCK cần đăng nhập (VCBS, SSI, VDSC, HSC, Vietcap/Simplize, FiinPro, Fireant), vietstock/cafef/24hmoney (tải BCTC thường cần đăng nhập, chỉ là nguồn secondary). PDF scan/bảng dạng ảnh: không OCR đáng tin, đưa vào user_must_download để người dùng kiểm tay số trang.

QUY ĐỊNH RIÊNG
- Giữ nguyên khóa dòng (ticker, project_id, period, basis, metric/segment/source_id...) để gộp ghi đè đúng dòng. Chỉ điền thêm quote, page, url hoặc số đã sửa. Số sửa phải có "note": "số cũ X, số mới Y, tài liệu Z p.N".
- Mọi số bạn đổi phải có tài liệu gốc mở được; không mở được thì giữ số cũ và ghi vào not_found.

LƯU Ý GỘP: gộp được bằng --merge-staging: project_sales_metrics, project_inventory_snapshots, company_segment_financials, company_custom_metrics, data_sources (url mới ghi đè url cũ). Khối company_financials (11b) và company_market_metrics (11e) là bảng sinh tự động nên hiện chưa được gộp (cần bước nạp riêng); đặt ở khối riêng như dưới đây.

CẤU TRÚC ĐẦU RA (file staging F11_verify_<VIỆC>.json):
{
 "project_sales_metrics": [ {"ticker":"NVL","project_id":"nvl-aqua-city","period":"2026-Q3","basis":"9M","metric":"handover_units","value":267,"unit":"căn","sale_basis":null,"data_type":"actual","definition":"...","published":"2026-11-06","source_id":"NVL_NOV","quote":"...","note":"p.<trang>"} ],
 "project_inventory_snapshots": [ {"project_id":"nvl-phan-thiet","period":"2025-Q4","published":"2026-02-12","handed_over_units":1486,"sale_basis":"handed_over","data_type":"actual","definition":"Sản phẩm bàn giao lũy kế tại 31/12/2025 (theo IR Novaland)","source_id":"NVL_IR","quote":"...","page":"...","note":null} ],
 "company_custom_metrics": [ {"ticker":"NVL","period":"2026-Q3","basis":"9M","metric_key":"handover_by_project","label":"Bàn giao: Cụm Aqua City","value":267,"unit":"căn","data_type":"actual","published":"2026-11-06","source_id":"NVL_NOV","definition":"...","page":"...","quote":"..."} ],
 "company_segment_financials": [ ],
 "company_financials": [ {"ticker":"LDG","period":"2024-Q1","basis":"Q","revenue_bn":null,"published":"YYYY-MM-DD","data_type":"actual","source_id":"...","note":"p.<trang>: «quote»; khớp/lệch với VNDirect"} ],
 "company_market_metrics": [ {"ticker":"XXX","period":"2025-Q2","as_of":null,"cash_dps_vnd":1000,"ex_date":"YYYY-MM-DD","pay_date":"YYYY-MM-DD","dividend_year":2025,"data_type":"actual","published":"YYYY-MM-DD","source_id":"...","definition":"Cổ tức tiền mặt","note":"quote ...; hình thức: tiền mặt"} ],
 "data_sources": [ {"source_id":"vhm-bctc-hn-2026q3","url":"<PDF mới>","title":"...","publisher":"...","doc_type":"BCTC","tier":"primary","published":"YYYY-MM-DD","accessed":"2026-12-10","note":"p.<trang>"} ],
 "discrepancies": [ {"table":"...","key":"...","old":"...","new":"...","doc":"url p.N"} ],
 "not_found": [ ],
 "user_must_download": [ ]
}
(Ví dụ cash_dps_vnd = 1000 chỉ minh họa cấu trúc; dòng thật phải là mức đ/cp tìm được trong tài liệu.)

data_sources: mảng các dòng {"source_id","title","publisher","doc_type","tier","url","published","accessed","note"}.
 - source_id: slug chữ thường không dấu, dạng "<mã>-<loại>-<kỳ>" (vd "vhm-bctc-2026q3", "nvl-ir-earnings-2026q3", "hnx-cbtt-pdr-20261030"); cùng một tài liệu luôn dùng cùng một source_id.
 - doc_type: BCTC | BCTN | IR | CBTT | gov | news | broker | company_web. tier: primary (nguồn gốc doanh nghiệp/cơ quan nhà nước) | secondary (báo, CTCK).
 - url: PDF trực tiếp mở được; accessed = 2026-12-10 (đổi thành ngày bạn chạy nếu khác).

SAU KHỐI JSON, in bảng tự kiểm đúng mẫu này (điền số thật, không để trống):

| Hạng mục | Giá trị |
|---|---|
| Tổng số dòng JSON (cộng các bảng) | ... |
| Số dòng theo từng bảng | bảng A: n; bảng B: m |
| Số ô null ở cột số quan trọng (liệt kê cột: số ô) | ... |
| Số dòng thiếu quote hoặc page | ... (liệt kê khóa dòng) |
| Số dòng estimate/forecast | ... |
| Số source_id không mở được URL / bị chặn | ... (liệt kê url) |
| Số dòng có published < cuối kỳ | 0 (nếu khác 0 phải sửa trước khi gửi) |
| Số dòng period > 2026-Q3 mang data_type actual | 0 |
| Mục không tìm thấy (not_found) | ... |
| Tài liệu NGƯỜI DÙNG phải tự tải rồi đính kèm (user_must_download) | ... |

Cuối cùng liệt kê tối đa 5 điểm bạn KHÔNG chắc chắn nhất (dòng nào, vì sao).
```
