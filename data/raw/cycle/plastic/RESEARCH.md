# Nhựa (Nhua/, key plastic) - nghiên cứu chu kỳ + dữ liệu (10/12/2026)

## Chuỗi kinh tế
Cầu cuối (xây dựng/cấp thoát nước/hạ tầng, tiêu dùng-xuất khẩu bao bì, điện tử-xe máy) -> sản lượng (IIP) và ASP -> giá vốn = hạt nhựa nhập khẩu (PE/PP/PVC, theo dầu/naphtha/khí/điện thạch than) -> biên gộp = ASP - giá hạt (độ trễ tồn kho 1-3 tháng) -> LNST -> cổ phiếu.
Đặc thù: DN nhựa là "người nhận giá" nguyên liệu (VN nhập gần hết hạt). Biên chịu hai pha: giá hạt tăng nhanh làm hụt biên rồi bù sau khi nâng giá bán; giá giảm thì lãi tồn kho âm/biên mỏng nếu giá bán giảm theo. Nhựa xây dựng (BMP, NTP, DNP) có định giá, thương hiệu, phụ thuộc đầu tư công/BĐS/nước sạch; bao bì (AAA, TDP, TPP) phụ thuộc đơn hàng xuất khẩu và giá hạt; tech (NHH, VTZ) theo ô tô-xe máy; phụ gia/hạt (HII, PLP, HCD) theo thương mại hạt nhựa và vật liệu.
Phân biệt: chu kỳ kinh doanh = sản lượng/IIP; chu kỳ lợi nhuận = biên gộp theo spread; giá cổ phiếu đi trước cả hai.

## Chuỗi đã thu (data/raw/cycle/plastic/series/, đủ định dạng brief)
| id | vai trò | chiều | tần suất, phủ | nguồn | trễ | trạng thái |
|---|---|---|---|---|---|---|
| vn_iip_rubber_plastic | coincident | + | M 2015-01..2026-11 | NSO qua Wi (202912) | ~6 ngày | actual (GỘP cao su, đã là yoy) |
| vn_resin_import_usd | coincident (volume x giá) | + | M 2015-01..2026-11 | Hải quan/NSO qua Wi (92760) | ~12 ngày | actual |
| vn_resin_import_price | leading (chi phí) | - | M 2015-01..2026-11 | Wi (93000) | ~12 ngày | actual |
| pvc_china, pp_china, lldpe_china | leading (chi phí) | - | M cuối tháng 2021-01..2026-11 (+Q 2017-2020 riêng, hậu tố _q_2017_2020) | Wi commodity (spot CN) | 0 | actual/partial |
| hdpe_china | leading | - | M cuối tháng 2018-01..2026-11 | Wi (203200) | 0 | actual |
| us_resin_ppi | leading | - | M 2015-01..2026-10 | FRED WPU066 (repo) | ~15 ngày | actual |
| brent | leading | - | M 2015-01..2026-10 | FRED (repo) | ~10 ngày | actual |
Điểm 2026-12 của 4 chuỗi giá CN là ngày 08/12 (chưa đủ tháng): loại. Wi chỉ cho tối đa ~10 năm và nén daily thành M/Q/Y theo độ dài khoảng nên đã gọi theo khoảng 3 năm để có tháng; số 2017-2020 chỉ có cuối quý (trừ HDPE).
Tài chính quý: data/plastic-financials.json (2019Q1..2026Q3, 11 mã, doanh thu/giá vốn/gộp/LNST...), data/raw/public/fs_plastic_full_vndirect.json. Dùng để dựng biên gộp, xác nhận lợi nhuận.

## Đề xuất chỉ báo điều khiển pha (op)
Op = IIP cao su-plastic (vn_iip_rubber_plastic, đã yoy; g = TB 3 tháng, d = đổi hướng) hoặc nhập khẩu hạt nhựa theo khối lượng (chưa có khối lượng: kim ngạch / đơn giá = khối lượng suy ra, ghi formula: volume_kg = usd*1e6/price; có thể tính được từ hai chuỗi). Ưu tiên khối lượng suy ra làm op vì ít nhiễu giá hơn IIP gộp cao su; IIP làm đối chiếu. Dẫn dắt: giá PVC/PE/PP, đơn giá nhập khẩu, Brent (leading chi phí, chiều -; tính spread cần giá bán: KHÔNG có chuỗi giá bán ống/bao bì công khai). Xác nhận: biên gộp quý theo nhóm.

## Phân ngành và mã (từ data/plastic-financials.json)
- Xây dựng: BMP, NTP, DNP (3, DNP hỗn hợp nước sạch)
- Bao bì: AAA, TDP, TPP (3, AAA có thương mại hạt)
- Tech/gia dụng: NHH, VTZ (chỉ 2, VTZ từ 2021) - không đủ ≥3, gộp vào "Khác"
- Phụ gia/hạt: HII, PLP, HCD (3, HCD hỗn hợp thép; HII và AAA cùng APH)
Đề xuất: view "Toàn ngành" (11 mã) + 3 view con (Xây dựng, Bao bì, Phụ gia-hạt); tech chỉ có trong toàn ngành. Mẫu nhỏ, thanh khoản nhiều mã thấp (cần lọc thanh khoản ở backtest).

## Mode
`cycle`, nhưng lực phân biệt pha vừa phải: ngành chu kỳ chi phí-biên; bằng chứng backtest có thể yếu do ít mã/chu kỳ độc lập; nếu validation insufficient vẫn hiển thị "Chưa đủ bằng chứng".

## Lỗ hổng/blocker
1. Không có khối lượng/đơn giá bán sản phẩm (ống, màng): không dựng spread thật; chỉ spread proxy từ biên gộp quý.
2. Nhập khẩu theo khối lượng không có sẵn (chỉ USD và USD/kg); suy ra bằng công thức.
3. Hải quan VN theo HS3901-3904/3917/3920 không có công khai theo tháng: Comtrade VN chỉ tới 2023 (đã thử, preview 1 kỳ/lần). Có thể bổ sung HS 39 mirror/Comtrade 2015-2023 nếu cần.
4. Giá hạt CN trước 2021 chỉ quý (trừ HDPE); giá CN không phải giá VN (có chênh, dùng làm proxy xu hướng).
5. Mốc 2026: giá hạt PP/PE tăng ~50% từ 2026-03 cùng Brent >100 USD/thùng; IIP 29,9% yoy 11/2026 - kiểm tra trước khi dùng (cú sốc dầu/giai đoạn đặc biệt, khả năng hồi phục tồn kho).
6. Chưa có tồn kho DN, công suất nhựa, PMI công khai (không tải).
Câu hỏi phương pháp: dùng khối lượng suy ra hay IIP gộp làm op; có tách known của chuỗi cuối tháng (ngày giao dịch) so với yoy trên tháng chưa đủ.

## Quyết định (agent cấu hình, 10/12/2026)
- Op (điều khiển pha) = khối lượng nhập hạt nhựa suy ra (kim ngạch / đơn giá, nghìn tấn/tháng, 2015-01..2026-11); IIP cao su-plastic chỉ là chỉ báo đối chiếu (đã là % yoy, gộp cao su). Mode `cycle`, yoy 3 tháng, xác nhận 3 kỳ.
- 8 chỉ báo: khối lượng nhập (proxy, có formula), IIP, đơn giá nhập, PVC/PP/HDPE TQ (từ 2021/2021/2018; LLDPE bỏ vì trùng HDPE), Brent, PPI hạt nhựa Mỹ. Brent gắn nhãn đồng thời vì kiểm định chỉ có liên hệ lag 0. Chuỗi quý 2017-2020 không ghép. Điểm 2026-12 loại.
- Phân ngành: Toàn ngành (11 mã), Xây dựng (BMP, NTP, DNP), Bao bì (AAA, TDP, TPP), Phụ gia-hạt (HII, PLP, HCD); NHH, VTZ chỉ trong Toàn ngành. Các view dùng chung op vì không có sản lượng theo phân ngành.
- Cú sốc 2026-03+ (hạt +50%, Brent >100) và Covid, Tết: gắn cờ, không xóa số.
- Spread giá bán - giá hạt không dựng được; biên gộp quý BCTC là proxy duy nhất.
