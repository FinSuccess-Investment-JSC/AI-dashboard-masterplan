# Kiểm kê dữ liệu Đá & cát trước khi làm lại (agent audit, 09/12/2026)

Phạm vi: tab VLXD > Bức tranh ngành > Đá & cát (`?section=stone#mt2`, `stonePane` trong `Vat-lieu-xay-dung/app/xd-frame.js`). Không sửa/xóa giá hiện có.

## 1. Bảng chart / ô số - dataset

| Vị trí | Dataset (đường dẫn) | Nguồn | Kỳ đầu-cuối | Tần suất | Thiếu | Lặp | Hardcode? | Ghi chú / kết luận |
|---|---|---|---|---|---|---|---|---|
| Chart 3.1 `stonePriceChart`, ô `kStoneWi` | `CONSTRUCTION_WI.blocks.commodity.series.stone_1x2` (`data/construction-wi-data.json`, hợp đồng `data/construction-wi-contract.json`, script `scripts/wi_capture*.py`/`wi_ingest.py`) = WiData chỉ tiêu 80968 "Đá 1x2", bảng 296, nguồn ghi "Sở xây dựng", `nghìn VND/tấn`, spot | WiData; không nêu tỉnh/mỏ/điều kiện giao/VAT | dashboard 2023-10..2026-10 (37 điểm); WiData có từ 2023-01 (46 điểm) - dashboard cắt 9 tháng đầu vì `from_time=2023-10-01` | tháng | không thiếu tháng nào | 6 mức/46 tháng: 151,9 (2023-01..2024-02, 14 th), 153,9 (2024-03..2025-06, 16 th), 154,2 (2025-07..12, 6 th), 159,2 (2026-01..02), 165,2 (2026-03), 169,2 (2026-04..10, 7 th). Đổi giá 5 lần/45 bước | không (API) | KHÔNG kết luận được là ffill hay thật; xem mục 2. Phạm vi địa phương không rõ nên không dùng làm "giá đá" tổng quát |
| Ô `kStone` (+ thẻ tóm tắt `stone()` dòng 172) | `CONSTRUCTION_PUBLIC.blocks.commodity.series.stone_1x2` (`data/construction-public-data.json`; `scripts/fetch_sxd_hanoi.py` + `build_sector_public.py` dòng 272; thô `data/raw/public/sxd-hanoi*`) | Sở XD Hà Nội "Công bố giá một số VLXD quý N", Phụ lục 1, trung vị các mỏ/bãi nhóm II, chưa VAT, đ/m3 | 2026-Q1 (625.000, n=4, min 580.000, max 650.000), 2026-Q3 (675.000, n=3, min 527.273, max 700.000) | quý | chỉ 2 điểm; thiếu Q2/2026 và mọi kỳ trước 2026 | - | trung vị do pipeline tự tính (là chỉ tiêu dẫn xuất, trái luật đề) | Hà Nội hiện còn công bố THEO THÁNG (vd số 01.02/2026/CBGVL-SXD ngày 24/4/2026, https://kinhtexaydung.gov.vn/wp-content/uploads/2026/07/t4cong-bo-gia-t42026-1781229342967759252709.pdf) nhưng pipeline chỉ lấy quý |
| Ô `kSand` | `...series.sand_yellow` cùng file/nguồn | Sở XD Hà Nội, trung vị các bãi cát vàng, đ/m3 chưa VAT | 2026-Q1 (650.000, n=6), 2026-Q3 (663.333,5, n=4) | quý | như trên | - | trung vị tự tính (số lẻ 663.333,5 là dấu hiệu) | như trên |
| Chart 3.2 `gmChart`/`revChart` (VLB, KSB, DHA), ô `kGm` | `XD_FIN` = `data/construction-financials.json` (`scripts/build_xd_financials.py`) | BCTC hợp nhất VNDirect finfo, tỷ đồng | 2019Q1..2026Q3 (31 quý) mỗi mã | quý | không thiếu quý nào trong span (revenue) | - | không | Là số toàn doanh nghiệp (VLB, KSB còn BĐS/KCN, DHA còn xi măng/xây lắp), không phải riêng mảng đá. Biên gộp = lợi nhuận gộp/doanh thu do dashboard tính (chỉ tiêu dẫn xuất) |
| Rổ vật liệu (Xây dựng, `construction-dashboard.js` dòng 108-230) | `W8 = {stone: 37,5; ...}` dùng `stone_1x2` Wi | - | - | tháng | - | - | tỷ trọng hardcode 37,5% | Đá trong rổ dùng chính chuỗi 80968 -> mọi kết luận về ffill ảnh hưởng cả rổ. Chỉ số rổ là chỉ tiêu tự tính |
| Không hiển thị ở tab đá | `data/material-prices.json` (`scripts/build_material_prices.py`, `ivc_material_prices.py`; module `xd-material-prices.js`) | Viện Kinh tế xây dựng - Bộ XD, báo cáo quý (phụ lục), bình quân đá (1x2, 2x4, 4x6, hộc, CPĐD lớp trên/dưới) và cát (đắp, vàng, xây trát), đ/m3 | 2022Q1..2025Q4 (16 quý), vùng V1..V6 + HN + HCM | quý | 2026 chưa có; Q4/2025 là kỳ cuối | giá trị vùng V2=HN, V5=HCM trùng nhau (cờ `identical_to`) | không | Là bình quân nhiều quy cách -> không dùng làm giá 1x2; trạng thái audit PASS nhưng là chỉ số tổng hợp |
| Không hiển thị | `data/raw/vlxd-prices/*` (`fetch_vlxd_prices.py`) | Mirror PDF Sở XD (media.vatlieuxaydung.org.vn) chỉ từ 2026 | 2026-01..2026-10 theo tỉnh | tháng | - | - | - | CHỈ trích nhựa đường 60/70 và gạch; không có đá/cát. Nhưng manifest cho thấy kho PDF Sở XD 10 tỉnh/tháng tải được, có thể mở rộng sang đá/cát |
| Chỉ tiêu WiData khác trong catalog | xem mục 3 | | | | | | | |

Không có file hardcode giá đá/cát trong `data/`; mọi giá đá/cát tới từ 3 nguồn trên (WiData 80968, Sở XD Hà Nội quý, IVC quý).

## 2. Chart 1x2 WiData 80968 - kết luận về đoạn đi ngang

Metadata WiData (wi_data_commodity list_indicators, 09/12/2026): bảng 296 "Nhóm hàng hóa: Vật liệu xây dựng"; name_vi "Đá 1x2"; source "Sở xây dựng"; contract_type spot; monthly; `Nghìn VND/tấn`; observation_start 2023-01-01; last_updated 2026-11-12T02:12:15+07:00 (CÙNG một mốc cho toàn bộ điểm của cả 4 chỉ tiêu đá và xi măng, bê tông, cọc... nghĩa là WiData nạp lô, KHÔNG có ngày cập nhật/ngày công bố theo từng điểm; `by_time=updated_at` không trả thêm trường nào). Điểm mới nhất 2026-10-01; chưa có 2026-11.

WiData KHÔNG nêu: tỉnh/thành, tên mỏ/doanh nghiệp, giá tại mỏ hay giao, VAT, phương pháp tổng hợp (một văn bản hay trung bình nhiều nơi). Không có trường mô tả nào khác qua MCP (search, list_indicators, list_tables). Gợi ý duy nhất: tên nguồn "Sở xây dựng"; bộ phân tích VLXD của Wi gọi nhóm này "Giá vật liệu xây dựng trong nước" và gắn cờ `cement-aggregates`. Dashboard tự viết "giá bán của doanh nghiệp có mỏ" và "phạm vi địa phương theo WiData": cả hai là suy đoán, WiData không xác nhận. TỈNH KHÔNG XÁC ĐỊNH ĐƯỢC.

Bằng chứng thu được (không có bằng chứng quyết định):
1. Chuỗi bậc thang rất thưa. Qua chỉ tiêu "% thay đổi tháng" 227274 (cùng dòng 1x2) WiData lưu lịch sử từ 2018-10, trong đó chỉ 8 tháng khác 0 trên 53 tháng 2018-10..2023-03 (04/2019 -10%, 01/2020 -7,4%, 08/2020 +36%, 05/2021 -17,6%, 10/2021 +6,1%, 11/2021 -2,3%, 04/2022 +10,3%). Tức trước 2023 cũng có chuỗi nhưng bản giá trị chỉ lộ từ 2023-01 (giá trị gốc trước 2023 tồn tại nhưng API chỉ trả từ 2023-01; KHÔNG suy ngược giá từ % vì là chỉ tiêu dẫn xuất).
2. Bốn chỉ tiêu đá không đồng bộ nhau hoàn toàn: đá hộc 185 một tháng (2026-06) rồi quay về 172; mi sàng đổi 2023-10, -11, -12, 2024-01 liên tiếp trong khi 1x2/0-4 đứng yên 14 tháng. Vì vậy không phải một cơ chế "chép cả bảng cũ" cho mọi chỉ tiêu; nhưng cũng không chứng minh 1x2 mỗi tháng đều in lại.
3. Hiệu 1x2 - 0-4 = 60,1 (2023-2024) rồi đúng 60,0 (2025-07..2026-03), sau đó 60,0 (04/2026: 169,2-106,2=63; 05/2026+ 60,0). Hiệu gần hằng số gợi ý một văn bản/một nhà cung cấp niêm yết có phụ phí cố định, không phải trung vị nhiều mỏ.
4. Nhiều đợt đổi giá trùng nhau giữa chỉ tiêu: 2024-03 (+2,0 cho 1x2 và 0-4), 2025-07 (+0,3/+0,4), 2026-01 (+5), 2026-03 (+6/+11/+3...), cho thấy cùng một văn bản gốc sinh ra cả bốn dòng.

Đối chiếu văn bản Sở gốc: KHÔNG thực hiện được vì không biết tỉnh. Đã thử xác định:
- Tải PDF bản sao Sở XD tháng 3/2026 (media.vatlieuxaydung.org.vn/media/gia-vlxd/2026/sxd_<tỉnh>_gia_vlxd_t3_2026.pdf) của 18 tỉnh (ninh_binh, hung_yen, hai_phong, quang_tri, khanh_hoa, dak_lak, an_giang, can_tho, gia_lai, da_nang, hue, quang_ninh, bac_ninh, thai_nguyen, lang_son, tuyen_quang, dien_bien, lai_chau; hcm, dong_nai, dong_thap, tay_ninh, vinh_long, ca_mau, lam_dong, quang_ngai, lao_cai, phu_tho, cao_bang, son_la, thanh_hoa, nghe_an, ha_tinh trả lỗi/không có trên mirror) và tìm "165.200" (giá 1x2 của WiData tháng 3/2026): các khớp duy nhất là ống HDPE, không phải đá. Vậy không tỉnh nào trong 18 tỉnh đó là nguồn của 80968 (hoặc Sở in đơn vị đồng/m3 và 80968 là bản quy đổi/ trung bình).
- Văn bản Hà Nội tháng 4/2026 (https://kinhtexaydung.gov.vn/wp-content/uploads/2026/07/t4cong-bo-gia-t42026-1781229342967759252709.pdf, 1,77 MB) không chứa 169,2/109,2/111,2. Hà Nội niêm yết đá bằng đ/m3 (625.000-675.000), không khớp.
- Tỉnh còn lại khả dĩ chưa kiểm: Đồng Nai/HCM/Đồng Tháp/Tây Ninh/Thanh Hóa/Nghệ An (mirror không có) - cần agent khác đọc trực tiếp site Sở nếu muốn đóng câu hỏi này.

KẾT LUẬN: các đoạn đi ngang của chart 1x2 hiện tại (14 th, 16 th, 6 th, 7 th) KHÔNG thể được xác nhận là "văn bản Sở tháng nào cũng in cùng giá". Nguồn không công bố tỉnh/điều kiện giao/ngày công bố từng điểm. Theo luật của đề (không ffill; lặp nhiều tháng chỉ ghi khi văn bản tháng đó thực sự in số đó), chuỗi này phải xếp "chưa xác minh", use_in_chain=no cho tới khi tìm được văn bản gốc từng tháng. Không nên dán nhãn là "giá đá công bố tháng của Sở XD" hay dùng để kết luận "đang tăng hay đi ngang".

## 3. Chỉ tiêu đá/cát khác tìm thấy trong WiData

Toàn bộ catalog WiData (search "cát", "đá", "đá theo tỉnh", "sản lượng khai thác đá cát") chỉ có 4 chỉ tiêu đá, KHÔNG có cát, KHÔNG có theo tỉnh, KHÔNG có sản lượng đá/cát (chỉ có IIP khai khoáng tổng và BGS khoáng sản kim loại/ khác không liên quan; "đường cát trắng" là đường). Bảng 296 cũng có Xi măng 80961, Bê tông thương phẩm 80962, ... (ngoài phạm vi).

| indicator_id | Tên | Đơn vị | Giá trị từ | Đến | Số điểm | Mức đứng yên dài nhất | Số lần đổi |
|---|---|---|---|---|---|---|---|
| 80968 | Đá 1x2 | nghìn VND/tấn | 2023-01 | 2026-10 | 46/46 tháng | 16 th (153,9) | 5 |
| 80966 | Đá 0-4 | nghìn VND/tấn | 2023-01 | 2026-10 | 46/46 | 16 th (93,8) | 6 |
| 80967 | Đá mi sàng | nghìn VND/tấn | 2023-01 | 2026-10 | 46/46 | 11 th (80,8) | 10 |
| 80969 | Đá hộc | nghìn VND/tấn | 2023-01 | 2026-10 | 46/46 | 24 th (132) | 5 (có điểm 185 tháng 6/2026) |

Đi kèm mỗi chỉ tiêu có chg_pct_1m / chg_pct_1y bắt đầu 2018-10/2019-09 (227264/5, 227269/70, 227274/5, 227279/80): chỉ tiêu dẫn xuất, không đưa vào chuỗi.

Đã xuất `data/raw/stone-sand/obs_audit.csv` (184 dòng = 4 chỉ tiêu x 46 tháng): source_name "WiData (Sở XD, tỉnh không nêu)", verification `api`, data_status `unverified`, use_in_chain `no` (tỉnh/mỏ/giao/VAT "không nêu"; chưa đối chiếu văn bản gốc). value = nghìn đồng x 1000 (đơn vị: dong_per_tonne).

## 4. Việc chưa làm / đề xuất
- Tìm tỉnh nguồn của 80968-69 (hỏi bộ phận Wi qua `wi_tool_report_issue`/hỗ trợ Wi: tỉnh, đơn vị niêm yết, ngày công bố từng điểm).
- Hà Nội công bố theo THÁNG từ 2026 (T4/2026...) -> có thể làm chuỗi tháng thật từ trang soxaydung.hanoi.gov.vn thay vì trung vị quý.
- Mirror media.vatlieuxaydung.org.vn có PDF tháng 2026 của >=18 tỉnh với bảng đá/cát (đ/m3 hoặc đ/tấn); chỉ từ 2026.
- Lịch sử trước 2026: kinhtexaydung.gov.vn (IVC, quý) và web từng Sở.
