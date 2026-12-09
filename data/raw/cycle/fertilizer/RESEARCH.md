# Phân bón: nghiên cứu chu kỳ và dữ liệu (10/12/2026)

## Chuỗi kinh tế
Cầu nông nghiệp (vụ mùa, giá nông sản, thu nhập nông dân, thời tiết) và giá phân thế giới (urê/DAP/kali; Trung Quốc, Ấn Độ, giá khí châu Âu quyết định cung biên) -> sản lượng + giá bán (ASP) -> biên gộp = ASP - chi phí đầu vào (khí neo dầu/FO cho DPM/DCM; than cho DHB; quặng apatit/lưu huỳnh/amoniac cho lân/DAP; urê/kali nhập cho NPK phối trộn) -> LNST (có độ trễ tồn kho 1-2 quý, hợp đồng khí) -> dòng tiền (vốn lưu động, tồn kho) -> giá cổ phiếu (giá cổ phiếu thường đi trước lợi nhuận 1-2 quý, theo kỳ vọng giá urê/giá dầu và cổ tức).
Ai trả tiền: nông dân/đại lý (cầu mang tính vụ: Đông Xuân, Hè Thu, Thu Đông; mùa vụ rõ). Cầu nội địa kém co giãn; biến động chủ yếu do giá (ASP) và biên, không do sản lượng. Giá urê VN bám giá thế giới và xuất khẩu; chính sách xuất khẩu Trung Quốc (hạn ngạch/kiểm tra) là cú sốc cung chính. Phân biệt: chu kỳ kinh doanh (giá+biên), chu kỳ lợi nhuận (trễ tồn kho), chu kỳ cổ phiếu (đi trước).

## Chỉ báo đề xuất (file trong series/)
| id | vai trò | chiều | trễ công bố | nguồn | phủ | trạng thái |
|---|---|---|---|---|---|---|
| urea_wb | coincident (giá bán) | + | ~3 ngày | WB Pink Sheet | 2015-01..2026-11 (M) | actual |
| urea_zce_m (+urea_zce_d) | leading (giá kỳ hạn, nhạy chính sách TQ) | + | 0 | Sina/ZCE UR0 | 2019-08..2026-12-09 (D chỉ từ 2025-11) | actual |
| dap_wb | coincident (lân/DDV,LAS) | + | ~3 | WB | 2015..2026-11 | actual |
| potash_wb | coincident (NPK đầu vào/giá) | +/- | ~3 | WB | 2015..2026-11 | actual |
| brent_wb | leading chi phí khí | - | ~3 | WB | 2015..2026-11 | proxy (không phải giá khí thực) |
| urea_output / npk_output | coincident (sản lượng VN) | + | ~7 | NSO | 2018-01..2026-10 | actual |
| exp_fert_qty, imp_fert_qty | coincident / lagging | + | ~9 | Hải quan | 2019-01..2026-11 (tháng cuối sơ bộ) | actual |
| exp_rice_usd, rice5_angiang | leading cầu nông nghiệp | + | 9 / 30 | Hải quan / FAO | 2019-01..2026-11 | actual |
| india_fert_import, china_fert_export | leading cung-cầu thế giới | -/+ | ~60 (ước) | UN Comtrade | 2019-01..2026-08 / 2019-01..2024-12 | partial |
| noaa_oni | leading yếu (thời tiết) | - | ~12 | NOAA | 2015..2026-10 | actual |
Còn: coal_au_wb (proxy than DHB), gas_us/gas_eu_wb, phosrock_wb, fin_<nhóm>_{revenue,gross,npat,gm} (quý, 2019Q1..2026Q3, known = cuối quý+40 ngày, nguồn VNDirect; origin data/fertilizer-data.json mục fin).

## Chỉ báo điều khiển pha (op) đề xuất
Chuỗi vận hành tháng = biên-giá: tăng trưởng 3 tháng so cùng kỳ của giá urê (urea_wb, hoặc trung bình chuẩn hóa urê+DAP theo nhóm) làm g; d = đổi hướng g. Lý do: lợi nhuận ngành nhạy với giá bán (chi phí khí cố định tương đối theo hợp đồng) nên giá > sản lượng. Cho lân: dap_wb trừ chi phí quặng (spread DAP - phosrock, composite có công thức). Sản lượng NSO làm xác nhận. Xác nhận lợi nhuận: fin_<nhóm>_npat/gm theo quý.

## Phân ngành + mã (từ data/fertilizer-data.json mục fin; 31 quý đủ)
- Đạm urê từ khí: DPM, DCM (2 mã, thiếu ngưỡng >=3 -> gộp với DHB thành "Đạm urê" 3 mã).
- Đạm urê than: DHB (1 mã).
- Lân & DAP: DDV, LAS, VAF, NFC (4 mã; DDV/LAS thanh khoản tốt hơn, VAF/NFC kém).
- NPK phối trộn: BFC, SFG (2 mã).
Đề xuất: 2 view = "Đạm" (DPM, DCM, DHB; urê WB/ZCE + brent) và "Lân & NPK" (DDV, LAS, VAF, NFC, BFC, SFG; DAP + kali + phosrock); không tách đạm khí/than vì thiếu mã. Chưa có DGC/ mã khác trong tập tài chính repo (thêm cần xác minh).

## Chế độ
`cycle` (hàng hóa nông nghiệp, giá/biên xoay vòng rõ; không phải tăng trưởng cấu trúc). 

## Lỗ hổng / blocker
1. Trung Quốc xuất khẩu phân bón (Comtrade) dừng 2024-12; cần GACC hoặc tin chính sách (hạn ngạch xuất khẩu 2025-2026). Chính sách chỉ có dạng sự kiện, chưa có chuỗi số.
2. Không có giá khí thực của DPM/DCM (neo FO/Brent theo hợp đồng PVGas) -> brent chỉ là proxy; không có giá bán urê nội địa theo tháng (chỉ giá WB/ZCE).
3. Sản lượng NSO chỉ từ 2018; công suất sử dụng, tồn kho ngành không có. Tồn kho từng DN lấy được từ bảng cân đối quý (trường inventory trong fin.data, chưa chép).
4. Tiến độ gieo trồng (crop_progress) bất định kỳ, tích lũy theo vụ -> chưa chuẩn hóa thành chuỗi tháng; chưa đưa vào series.
5. BCTC bắt đầu 2019Q1 (VNDirect); chu kỳ trước 2019 (2015-2018) thiếu phần lợi nhuận. DHB có 1 quý gross thiếu (cogs_zero 2023Q4) nên fin_urea_coal_gross/gm và fin_all_gross/gm chỉ 30 quý.
6. WB Pink Sheet: tháng 2026-11 là số tháng, lag giả định 3 ngày; Comtrade lag 60 ngày ước lượng; ZCE tháng 2026-12 chưa trọn.

## Câu hỏi phương pháp
- Dùng giá urê thế giới hay spread (urê - chi phí khí) làm g? DPM/DCM có giá khí neo FO nên spread gần giá-brent.
- Lag của giá urê -> LNST (1-2 quý do tồn kho) cần kiểm định riêng cho đạm và lân.
- Các mã lân/NPK có doanh thu mùa vụ mạnh (LAS, BFC, SFG): dùng YoY 4 quý.

## Quyết định (10/12/2026, agent cấu hình ngành)
- Chế độ `cycle`. Chuỗi điều khiển pha là GIÁ, không phải spread: Toàn ngành = chỉ số giá (50% urê + 50% DAP so TB 2015-2019, công thức trong CONFIG); Đạm = urê WB; Lân & NPK = DAP WB. Lý do: giá khí DPM/DCM neo FO theo hợp đồng và không có số khí thực công khai, nên spread đạm sẽ chỉ là Brent giả; spread DAP - 1,7 x quặng chỉ làm chỉ báo giải thích (proxy có công thức).
- 3 view: Toàn ngành (9 mã), Đạm (DPM, DCM, DHB), Lân & NPK (DDV, LAS, VAF, NFC, BFC, SFG). Không tách đạm khí/than (thiếu mã).
- Mùa vụ (LAS, BFC, SFG): pha và tăng trưởng quý đều so cùng kỳ (YoY 4 quý) nên mùa vụ triệt tiêu; sản lượng NSO/NPK gắn season=true.
- Ngưỡng pha: confirm 3 kỳ, band_g 5%, band_d 3% (giá hàng hóa biến động mạnh hơn sản lượng nên rộng hơn pilot thép).
- Ngoại lệ: cú sốc giá 2026 (urê 857 -> 453 USD/tấn) giữ nguyên. ZCE tháng 2026-12 chưa trọn kỳ -> loại. DHB 2023Q4 thiếu giá vốn -> quý đó tổng hợp không gồm DHB (fin_cov 0,6). Không nội suy.
- Kết quả kiểm định: urê WB là chỉ báo ĐỒNG PHA (lag 0-2 tháng với doanh thu/biên, supported); ZCE, DAP-spread, gạo, Brent: weak (CI chứa 0) nên không được coi là dẫn dắt dù nhãn role là giả thuyết; LNST yoy không đạt p hiệu chỉnh (tồn kho + hợp đồng khí). Sản lượng NSO không tương quan doanh thu (công suất cố định).
- Chưa chạy được/để trống: Comtrade Trung Quốc sau 2024-12, giá khí thực, tồn kho ngành.
