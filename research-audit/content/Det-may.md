# Content log: Dệt may (Det-may), đợt 2, 11/12/2026

Mọi chữ bị thay hoặc bỏ. Không xóa bảng dữ liệu doanh nghiệp, dự án, key financials, valuation assumptions, nguồn hay cảnh báo phương pháp. Cách khôi phục chung: `git checkout HEAD -- <file>` cho file ghi trong cột "Vị trí" (hoặc dán lại nguyên văn bên dưới).

## C1. dm-02 "Vị trí trong chu kỳ", đoạn 1
- Vị trí: Det-may/index.html (card `data-block-id="dm-02"`, đoạn đầu).
- Nguyên văn cũ: `<mark class="key-phrase">Xuất khẩu đi ngang, phân hóa.</mark> 9T/2026 dệt may <b>35,72 tỷ USD (+3,3%)</b>, nhanh hơn 6T (+1,7%); may mặc 28,24 tỷ USD (+2,2%). Mục tiêu phấn đấu của VITAS: <b>48 tỷ USD</b> (trước đây nêu 49–49,5); Q4 cần ~12,3 tỷ USD.`
- Lý do: số VITAS (9T 35,72 tỷ) và chuỗi Hải quan nhóm "Hàng dệt, may" ở chart (9T 30,26 tỷ, +1,7%; 11T 36,85 tỷ, +2,4%) khác phạm vi nhưng đặt cạnh nhau không nhãn (TX-01). CONFLICT: không có căn cứ chọn một bộ số, nên giữ cả hai kèm nhãn nguồn.
- Bỏ hẳn: "nhanh hơn 6T (+1,7%)" (so sánh theo VITAS, đã lỗi thời), "(trước đây nêu 49–49,5)", "Q4 cần ~12,3 tỷ USD" (suy ra từ nền VITAS, không so được với nền 39,6 tỷ của chart). Số 49–49,5 còn ở data/textile/news.json (topic orders, ev6 "48–49 tỷ").
- Nội dung thay thế: dòng đầu của đoạn nay lấy động từ chuỗi Hải quan (span `#dm02-live`, điền ở Det-may/app/textile-dashboard.js): "11T/2026 36,85 tỷ USD (+2,4%) so cùng kỳ; Mỹ chiếm 46% (12 tháng đến T10/26)". Số VITAS 35,72 tỷ (+3,3%), may mặc 28,24 tỷ (+2,2%), mục tiêu 48 tỷ vẫn giữ, kèm câu nêu rõ phạm vi chưa đối chiếu được.

## C2. dm-02, đoạn 2 (thuế Mỹ)
- Nguyên văn cũ: giữ nguyên, chỉ THÊM câu: "Ngày 25/11/2026 USTR đề xuất thêm tối đa 35% (Mục 301 dư thừa công suất; 20% nếu ký hiệp định đối ứng), quyết định muộn nhất 11/03/2027." (lấy từ data/textile/news.json topic us_tariff). Không có chữ bị bỏ.

## C3. dm-02, đoạn 3 (chi phí)
- Nguyên văn cũ: `Lương tối thiểu vùng <b>+7,2%</b> từ 01/01/2026; bông ICE và xơ PSF cùng tăng trong 2026. Nhãn hàng: ...`
- Mới: "bông ICE và xơ PSF cùng tăng trong 2026" thay bằng span `#dm02-cost` điền từ dữ liệu: "; bông Cotlook A (IMF) +20% so cùng kỳ (T10/26), xơ PSF +19% (T12/26)". Lý do: chuỗi là IMF Cotlook A, không phải ICE (TX-18); số lấy động.
- Phần "Nhãn hàng: Nike, Gap ... Mỹ nhập may mặc 8T/2026 −7,4%, từ Việt Nam −0,8%" giữ nguyên.

## C4. dm-02, dòng nguồn
- Cũ: `Phân tích AI ngày 28/10/2026 · Nguồn: ...`. Mới: `Phân tích AI ngày 28/10/2026, số chuỗi Hải quan và chi phí tự cập nhật theo dữ liệu · Nguồn: ...` (liên kết giữ nguyên).

## C5. Insight dưới chart (Det-may/app/textile-dashboard.js, hàm `insight()`)
| Chart | Nguyên văn cũ | Mới | Lý do |
|---|---|---|---|
| chExportMkt | "Mỹ chiếm khoảng một nửa kim ngạch nên thuế Mỹ quyết định nhịp ngành. ..." | "Mỹ chiếm {x}% kim ngạch (12 tháng đến T10/26), nên thuế Mỹ tác động lớn nhất tới nhịp ngành. ..." (x tính từ exp_textile_us / exp_textile) | "một nửa" không khớp 45-46% (TX-06) |
| chUsRetail | "Bán lẻ quần áo Mỹ là cầu cuối cùng của khoảng một nửa kim ngạch dệt may Việt Nam. Tăng trưởng dương và ổn định giúp nhãn hàng giải phóng tồn kho rồi đặt đơn mới sau 1–2 quý." | "Mỹ chiếm {x}% kim ngạch dệt may Việt Nam (12 tháng đến T10/26); bán lẻ quần áo Mỹ T10/26 +3,1% so cùng kỳ. Độ liên hệ với doanh thu, LNST doanh nghiệp niêm yết xem ở tab Chu kỳ ngành." | Bỏ khẳng định "sau 1–2 quý": kiểm định chu kỳ chọn độ trễ 0 (không dẫn trước) |
| chUsIS | "Tỷ lệ 2,1 lần là thấp nhất trong chuỗi từ 2019 trừ 2021: ..." | "Tỷ lệ tồn kho/doanh số T9/26 là 2,01 lần; chỉ 9/93 tháng từ 2019 có tỷ lệ thấp hơn (thấp nhất 1,78 lần, T6/21). Kênh bán lẻ Mỹ không dư hàng là điều kiện cần cho đơn hàng mới, chưa đủ nếu thuế làm giảm biên nhãn hàng." | Câu cũ cứng và sai hạng (TX-07) |
| chGarment | "Sản lượng đo việc làm của nhà máy, xuất khẩu đo doanh thu: sản lượng tăng nhanh hơn kim ngạch nghĩa là đơn giá gia công đang giảm hoặc chuyển sang hàng đơn giản." | "Sản lượng quần áo T11/26 +13,5% so cùng kỳ, kim ngạch xuất khẩu dệt may +6,4%. Hai chuỗi từng lệch lớn: 2023 sản lượng +28,5% khi kim ngạch −11,4% (nghi gãy chuỗi gốc NSO). Kiểm định ở tab Chu kỳ ngành cho dấu ngược với doanh thu, LNST nên không dùng sản lượng này làm tín hiệu." | Suy luận "đơn giá gia công giảm" không có bằng chứng, mâu thuẫn với dấu ngược (TX-02) |

## C6. Mảng dự phòng gõ tay `isr` (chUsIS)
- Vị trí: Det-may/app/textile-dashboard.js.
- Nguyên văn cũ: `const isr=[['2019',2.30],['2020',2.25],['2021',2.09],['2022',2.37],['2023',2.27],['2024',2.22],['2025',2.15],['T1/26',2.16],['T2/26',2.10],['T3/26',2.11],['T4/26',2.13],['T5/26',2.11],['T6/26',2.14],['T7/26',2.11]];`
- Lý do: số gõ tay lệch FRED (12/2025 2,06; 01/2026 2,08), chỉ dùng khi chuỗi FRED rỗng. Nay chart chỉ vẽ từ `us_apparel_is` (141 tháng, 93 tháng từ 2019, không đổi). Không mất dữ liệu đang hiển thị.

## C7. Hero "Đọc nhanh" và nhãn
- `Bông ICE ${...} cent/lb` thành `Bông Cotlook A (IMF) ${...} cent/lb`; `P/E ngành may ${...}x.` thành `P/E rổ May (VNDirect, gồm GIL) ${...}x.` (TX-18, TX-11). Số không đổi.

## C8. dm-35 (chart hiện ẩn trong layout, giữ nguyên chart)
- Tiêu đề cũ: "Kho Mỹ dẫn trước đơn hàng Việt Nam: tồn kho/doanh số (đảo chiều, dịch +6 tháng) và XK dệt may sang Mỹ YoY". Mới: "Tồn kho/doanh số Mỹ (đảo chiều, dịch 6 tháng) và XK dệt may sang Mỹ YoY". Thêm một câu vào ⓘ Lưu ý dữ liệu: quan hệ dẫn trước không ổn định; Chu kỳ ngành xếp đồng thời (lag 0). (TX-08)

## C9. dm-13 chart-sub
- Cũ: "lần · rổ mã theo dõi (VNDirect) · mỗi 5 phiên · P/B ở bảng". Mới: "lần · P/E trailing VNDirect · rổ May: TCM, TNG, MSH, GIL (có GIL; khác rổ 7 mã ở tab Chu kỳ ngành) · mỗi 5 phiên · P/B ở bảng". (TX-11)

## C10. data/textile/news.json (ev6, ev7 key_figures[0])
- Cũ: "XK 10T/2026: 39,836 tỷ USD, +3,9%" / "XK 9T/2026: 35,721 tỷ USD, +3,3%". Mới: thêm hậu tố phạm vi nguồn và số tương ứng của chuỗi Hải quan nhóm Hàng dệt, may (10T 33,66 tỷ, +2,0%; 9T 30,26 tỷ, +1,7%). Không xóa sự kiện (CC-02 gộp ev6/ev7: KHÔNG làm, vì hai sự kiện khác phạm vi và nguồn; chỉ gắn nhãn). data/textile-news.js dựng lại bằng scripts/build_textile_news.py.
- Giữ nguyên "Mỹ khoảng 40%" trong news (trích bài, nền VITAS ~46 tỷ USD). CONFLICT với 45-46% theo nền Hải quan: không chọn, xem changes.md.

## C11. Chart chImpYoy (nhãn)
- Cũ: "Tổng nhập khẩu (4 nhóm)". Mới: "Tổng 4 nhóm (gồm nguyên phụ liệu)" và THÊM đường "Vải + bông + xơ sợi (3 nhóm, như chỉ báo Chu kỳ)" (bật mặc định cạnh đường tổng). Chú thích chân chart được nối thêm. Không bỏ đường nào.

## Không đụng (ứng viên nhưng giữ)
- CC-03 (nhiều mốc ngày ở hero tag/fiscbar): chưa thống nhất vì cần quyết định biên tập (mốc nào là "dữ liệu đến"); các dải ngày hiện là mốc có nguồn riêng (08/10, 09/11, 28/10, 28/11).
- CC-04 TARIFF_ROWS: giữ dữ liệu.
