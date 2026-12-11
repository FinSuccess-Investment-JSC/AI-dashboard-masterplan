# Content log Nông nghiệp (11/12/2026)

Không xóa bảng dữ liệu, nguồn, cảnh báo phương pháp. Chỉ thay chữ chứa số cứng hoặc mốc ngày sẽ lỗi thời bằng giá trị đọc từ dữ liệu. Khôi phục: `git diff -- Nong-nghiep/app/agri.js` rồi hoàn tác hunk tương ứng.

| Vị trí | Nguyên văn cũ | Lý do | Nội dung tương đương còn ở đâu | Khôi phục |
|---|---|---|---|---|
| mt2 sub 03, thẻ nn-33 (nút ⓘ) | `World Bank cũng có gạo Việt Nam 5% (413,9 USD/tấn tháng 10/2026), khác nguồn nên vẽ riêng ở 3.2.` | số cứng lỗi thời (WB T11/2026 = 437,1) | cùng câu, số và kỳ lấy từ series `wb_rice_vn5`, thêm số FAO cùng kỳ | agri.js, `const c3 = card('nn-33'` |
| mt2 sub 04, tiêu đề panel 4.2 | `Cà phê 10 tháng: lượng tăng 18,7% sao kim ngạch giảm 5%?` | số cứng, chỉ đúng với bản tin tháng 10 | cùng câu, % lấy từ obs `MAE_OCT26` (đổi khi nạp bản tin mới) | agri.js, `const q2 = panel(` |
| mt2 sub 04, thẻ nn-41 (ⓘ) | `(lượng +18,7%, trị giá −5%) ... (1 − 0,05)/(1 + 0,187) − 1` | số cứng | công thức dựng từ obs; thêm dòng đối chiếu Hải quan T1-T10 (trị giá, lượng, đơn giá) | agri.js, `info:` của nn-41 |
| mt1 sub 02, bảng HYP dòng Cà phê | tiêu đề `Cà phê: vì sao lượng +18,7% mà kim ngạch −5%?` | số cứng | `outlook()` dựng lại tiêu đề từ obs, có ghi kỳ (10T/2026, Bộ NN&MT) | agri.js, `const HYP` và `cfTitle` |
| mt1 sub 02, bảng HYP cột "Kỳ xác nhận" | `Hải quan T10–T11, Pink Sheet tháng 11`; `FAO giá tuần; USDA PSD tháng 12`; `Bản tin Bộ tháng 11; danh sách mã vùng trồng` | mốc đã qua (Hải quan, Pink Sheet T11 đã có), sẽ lỗi thời mỗi tháng | thay bằng `... tháng kế tiếp`; lịch cụ thể ở bảng 2.2 | agri.js, `const HYP` |
| mt2 sub 04, thẻ nn-45 (ⓘ) | (không có câu về kỳ mới nhất) | tiêu đề T4/2026 trong khi chuỗi Hải quan đến T11 | giữ nguyên bảng T4; thêm câu chỉ tới 4.1, 4.3, bảng lũy kế | agri.js, `info:` của nn-45 |
| mt2 sub 05, thẻ nn-51 | nhãn `(DB)`; sub `triệu tấn (cột) · % (đường) ...` | nhãn khó hiểu; cột và đường cùng một trục | `(dự báo)`; sub nói rõ đọc giá trị ở tooltip | agri.js, `const d2` |
| mt14 sub 02, thẻ nn-80 | nhãn `P/E`, hiển thị số khi pe > 0 | SSC 353,6x trong khi LNST TTM âm | `P/E (trailing)`; `N/M` khi LNST mẹ TTM ≤ 0; dấu `*` + tooltip khi P/E > 100x hoặc có quý > 2 lần trung vị | agri.js, hàm `peCell` |
| mt14 sub 02, tiêu đề thẻ | `So sánh 25 doanh nghiệp theo kỳ` | sai số mã (21) | `${ALL.length}` | agri-listed.js |

## Ứng viên tinh gọn chưa làm (để analyst/điều phối viên quyết định)
- nn-06 cột "Câu hỏi" lặp số với nn-41 và Đánh giá ngành t-coffee: chỉ làm tiêu đề dòng cà phê động, giữ nguyên các cột còn lại.
- ⓘ của nn-43, nn-45 còn số cứng (189.894 tấn, 822,54 triệu USD là bản sơ bộ T4 có nguồn, được giữ vì là so sánh hai vintage).
- KPI sub của mt2 và 3 luận điểm Đánh giá ngành (`data/sector-assessment/agri.json`) lặp số KPI: không đụng (dữ liệu analyst).
