# Dữ liệu mở rộng cho Điện › Chu kỳ ngành: nguồn mới, từ điển trường, data gap

Thu thập 09/12/2026 bằng `scripts/fetch_power_cycle_market.py` (nguồn VNDirect finfo công khai, không token, nghỉ 0,5 giây giữa request, không quét hàng loạt ID). Cập nhật số cổ phiếu ngầm định không cần gọi mạng: `python scripts/fetch_power_cycle_market.py --derive-only`. Khóa cũ (`prices` = `[ngày, close, adClose]`, `index`, `events`, `report_dates`) giữ nguyên.

Đơn vị chung: giá = nghìn đồng/cổ phiếu (close 13,0 = 13.000 đồng); khối lượng = cổ phiếu; giá trị, vốn hóa = đồng.

## 1. Khóa JSON mới trong `power-cycle-market.json`

| Khóa | Dạng | Trạng thái | Ý nghĩa |
|---|---|---|---|
| `liquidity[T]` | `[[date, nmVolume, nmValue_vnd, ptVolume, ptValue_vnd, ceilingPrice, floorPrice, basicPrice, exchange], ...]` | actual | Một dòng mỗi phiên có close>0, cùng tập ngày với `prices[T]`. nm = khớp lệnh, pt = thỏa thuận. Trần/sàn/tham chiếu theo ngày. Cột nằm ở `meta.new_blocks_09_12_2026.liquidity.cols`. |
| `no_trade[T]` | `[date, ...]` | derived | Phiên close>0 nhưng nmVolume=0 và ptVolume=0 (giá chuyển tiếp từ tham chiếu, không phải giá giao dịch). Engine nên loại hoặc đánh dấu khi tính biến động/thanh khoản. |
| `exchange_history[T]` | `[[ngày đầu tiên, sàn], ...]` | derived | Lần đổi sàn theo cột floor của stock_prices (UPCOM/HNX/HOSE). |
| `listing[T]` | `{status, floor, listedDate, delistedDate, companyName, faceValue}` | actual | Hồ sơ niêm yết hiện tại từ `v4/stocks`. `listedDate` finfo đôi khi lệch so với phiên đầu có giá (ví dụ POW ghi 2019-01-14 là ngày lên HOSE). |
| `valuation_daily[T]` | `[[date, marketcap_vnd, pe, pb], ...]` | vendor_derived | VNDirect ratios 51003/51006/51012 theo ngày. PE/PB do VNDirect tính (LNST/VCSH họ chọn, không công bố rõ cách ghép kỳ), không phải số tái tính point-in-time từ `report_dates`. Có thể null (lỗ). |
| `implied_shares[T]` | `[[date_from, shares, matched_days], ...]` | derived | Số cổ phiếu lưu hành ngầm định, xem mục 3. Bước thang: hiệu lực từ `date_from` tới điểm kế tiếp. |
| `foreign_room[T]` | `[[date, totalRoom, currentRoom], ...]` | actual | Room nước ngoài (cổ phiếu); sở hữu NN ≈ totalRoom − currentRoom. Không phải free-float. |
| `delisted[T]` | `{prices, liquidity, no_trade, exchange_history, events, listing, valuation_daily, implied_shares, foreign_room, listed:false, first_price_date, last_price_date}` | actual | Mã đã hủy niêm yết, ngoài universe `TICKERS` nên không lẫn vào `prices`. |

Metadata nguồn, URL endpoint, ngày thu thập (`fetched_at`) và định nghĩa nằm ở `meta.sources`, `meta.fetched_at`, `meta.new_blocks_09_12_2026`.

Endpoint: `https://api-finfo.vndirect.com.vn/v4/stock_prices` (trường nmVolume, nmValue, ptVolume, ptValue, ceilingPrice, floorPrice, basicPrice, floor, close, adClose), `/v4/ratios` (itemCode 51003 MARKETCAP, 51006 PRICE_TO_EARNINGS, 51012 PRICE_TO_BOOK), `/v4/foreigns`, `/v4/stocks`.

## 2. Độ phủ (20 mã trong universe)

| Mã | Sàn nay | Liquidity từ | Số phiên | Phiên không giao dịch | valuation_daily từ | implied_shares từ | Số điểm | foreign_room từ |
|---|---|---|---|---|---|---|---|---|
| BTP | HOSE | 2013-01-02 | 3474 | 35 | 2017-12-15 | 2017-12-15 | 1 | 2018-08-30 |
| CHP | HOSE | 2013-01-02 | 3466 | 51 | 2017-12-15 | 2017-12-15 | 4 | 2018-08-30 |
| DTK | HNX | 2016-12-15 | 2486 | 1141 | 2017-12-15 | 2017-12-15 | 2 | 2018-08-30 |
| GEG | HOSE | 2017-03-21 | 2424 | 34 | 2017-12-15 | 2019-09-19 | 7 | 2018-08-30 |
| GEX | HOSE | 2015-10-26 | 2775 | 0 | 2017-12-15 | 2018-01-18 | 13 | 2018-08-30 |
| HDG | HOSE | 2013-01-02 | 3474 | 39 | 2017-12-15 | 2017-12-15 | 14 | 2018-08-30 |
| HND | UPCOM | 2016-10-05 | 2543 | 188 | 2017-12-15 | 2018-02-08 | 1 | 2018-08-30 |
| NT2 | HOSE | 2013-01-02 | 3467 | 129 | 2017-12-15 | 2017-12-15 | 1 | 2018-08-30 |
| PC1 | HOSE | 2016-11-16 | 2511 | 0 | 2017-12-15 | 2017-12-15 | 11 | 2018-08-30 |
| PGV | HOSE | 2018-03-21 | 2171 | 202 | 2018-03-21 | 2018-08-16 | 3 | 2018-08-30 |
| POW | HOSE | 2018-03-06 | 2181 | 0 | 2018-03-06 | 2019-01-14 | 3 | 2018-08-30 |
| PPC | HOSE | 2013-01-02 | 3474 | 0 | 2017-12-15 | 2017-12-15 | 1 | 2018-08-30 |
| QTP | UPCOM | 2017-03-16 | 2433 | 130 | 2017-12-15 | 2018-01-09 | 1 | 2018-08-30 |
| REE | HOSE | 2013-01-02 | 3474 | 0 | 2017-12-15 | 2017-12-15 | 11 | 2018-08-30 |
| SBA | HOSE | 2013-01-02 | 3474 | 50 | 2017-12-15 | 2017-12-15 | 6 | 2018-08-30 |
| SHP | HOSE | 2013-01-02 | 3469 | 251 | 2017-12-15 | 2017-12-15 | 2 | 2018-08-30 |
| TMP | HOSE | 2013-01-02 | 3474 | 509 | 2017-12-15 | 2017-12-15 | 1 | 2018-08-30 |
| TTA | HOSE | 2020-09-18 | 1553 | 0 | 2020-09-18 | 2020-09-18 | 5 | 2020-09-18 |
| TV2 | HOSE | 2013-01-02 | 3469 | 211 | 2017-12-15 | 2017-12-15 | 8 | 2018-08-30 |
| VSH | HOSE | 2013-01-02 | 3474 | 25 | 2017-12-15 | 2017-12-15 | 2 | 2018-08-30 |

Liquidity, trần/sàn: không có ô null. Mỗi năm đầy đủ phiên giao dịch (ví dụ POW 242–252 phiên/năm 2019–2025).

## 3. Số cổ phiếu lưu hành point-in-time (derived)

Không có endpoint finfo nào trả số cổ phiếu theo thời gian (`v4/shares`, `v4/ratio_items`, `company_profiles` không có hoặc không chứa trường này). Cách dựng: VNDirect marketcap hằng ngày (51003) = close thô × số cổ phiếu, nên `shares = marketcap / (close × 1000)`.

- Chỉ nhận ngày chia hết chính xác (sai số < 0,5 cổ phiếu). UPCoM (HND, QTP, và GE2/DTE... lúc ở UPCoM) VNDirect tính vốn hóa theo giá bình quân nên hầu hết ngày không khớp; bỏ các ngày đó, không làm tròn, không nội suy.
- Chỉ giữ đoạn >= 5 ngày khớp liên tiếp cùng một giá trị (loại trùng hợp). Chỉ ghi điểm đổi.
- Kiểm tra với sự kiện `LISTED` ("GD bổ sung", `numberOfShares`): mức tăng giữa hai điểm khớp một sự kiện (±1 cổ phiếu) ở các mã sau, trong đó POW cả hai mốc đều đối chiếu được:
  - POW: 2.341.871.600 → 2.786.821.096 (+444.949.496) khớp sự kiện LISTED 444.949.496; → 3.067.845.688 (+281.024.592) = 276.606.691 + 4.417.901 (hai sự kiện LISTED). Số 3.067.845.688 trùng `ratios/latest` itemCode 51025 ngày 08/12/2026.
  - HDG: 7 bước khớp sự kiện LISTED (2021-12 đến 2026-06). PC1: 5 bước. DTK, SHP, GEG (3 bước), GEX (3 bước), SBA, TTA, CHP (bước 2025-12), PGV (bước 2026-08).
- Lưu ý ngày: bước của marketcap thường sớm hơn `effectiveDate` của sự kiện LISTED từ vài tuần đến khoảng hai tháng (POW 2025-12-10 so với 2026-01-27). Vốn hóa point-in-time dùng số cổ phiếu này có thể sớm hơn thời điểm cổ phiếu mới thực sự niêm yết. Không có tiêu chí để quyết ngày đúng; engine nên ghi nhận độ lệch.
- Một số bước nhỏ không có sự kiện LISTED (ESOP, chia thưởng ghi dưới loại khác, hoặc chênh làm tròn như REE ±10.000): vẫn giữ vì chính marketcap/close khớp chính xác.

Gap chưa khắc phục:
- Trước 2017-12-15 (với POW, PGV, TTA trước ngày niêm yết) không có marketcap hằng ngày, nên không có số cổ phiếu cho 2013–2017. Không áp ngược số hiện tại. Dựng ngược bằng sự kiện LISTED/STOCKDIV không được làm vì ngày sự kiện lệch tới hai tháng và chỉ khoảng một nửa số bước khớp sự kiện.
- UPCoM (HND, QTP): chỉ có 1 điểm (500 triệu và 450 triệu cổ phiếu, 2018); các ngày sau không kiểm tra được hằng ngày nhưng giá trị ngầm định trung vị gần số này, chưa thấy sự kiện thay đổi trong `events`.
- BTP, NT2, PPC, TMP chỉ có 1 điểm (2017-12-15) và DTK 2 điểm, SHP, VSH 2 điểm: có thể do vốn ít đổi, nhưng chưa đối chiếu độc lập các thay đổi giữa kỳ; dùng thận trọng.
- Free-float lịch sử: không có. `v4/shareholders` chỉ có ảnh chụp hiện tại (cổ đông lớn, 37 dòng cho POW, ngày hiệu lực 2025-12 đến 2026-01). `foreign_room` chỉ là sở hữu nước ngoài, không thay thế free-float. Cần nguồn bên ngoài (VSD, HOSE FTSE/VN-Index free-float) hoặc WiData; chưa thử WiData vì phiên này không bắt buộc và response WiData phải lưu theo hợp đồng riêng.

## 4. Survivorship: mã ngành điện đã hủy niêm yết có giá lịch sử

Lấy qua `v4/stocks?q=status:delisted~companyName:*...*` rồi lọc tên chứa điện/thủy điện/nhiệt điện/năng lượng, kiểm có giá trong `stock_prices`. `listed=false`, giá trong `delisted[T].prices`.

| Mã | Công ty | Sàn cuối | Giá từ | Ngày cuối có giá | Hủy niêm yết (finfo) |
|---|---|---|---|---|---|
| GE2 | Tổng Công ty Phát điện 2 | UPCOM | 2021-05-07 | 2022-12-28 | 2022-12-29 |
| NCP | Nhiệt điện Cẩm Phả (TKV) | UPCOM | 2017-09-25 | 2021-12-24 | 2021-12-27 |
| EAD | Thủy điện Điện lực Đắk Lắk | UPCOM | 2016-09-30 | 2022-06-20 | 2022-06-21 |
| DTV | Phát triển Điện Trà Vinh (cần xác minh phạm vi, có thể không phải phát điện thuần) | UPCOM | 2013-01-02 | 2024-07-08 | 2024-07-09 |
| EBA | Điện Bắc Nà | HNX | 2019-12-31 | 2021-08-31 | 2021-09-01 |
| PBK | Điện lực Dầu khí Bắc Kạn | UPCOM | 2017-11-20 | 2020-12-14 | 2020-12-15 |
| SCH | Thủy điện Sông Chảy 5 | UPCOM | 2016-12-23 | 2018-05-24 | 2018-05-25 |
| TIC | Đầu tư điện Tây Nguyên | HOSE | 2013-01-02 | 2017-10-11 | 2017-10-12 |
| NLC | Thủy điện Nà Lơi | HNX | 2013-01-02 | 2014-11-26 | 2014-11-27 |
| RHC | Thủy điện Ry Ninh II | HNX | 2013-01-02 | 2013-12-10 | 2013-12-11 |
| DTE | Đầu tư Năng lượng Đại Trường Thành Holdings (cần xác minh phạm vi) | UPCOM | 2020-12-31 | 2026-06-02 | 2026-06-03 |

Lý do hủy niêm yết (sáp nhập, tự nguyện, vi phạm công bố thông tin) chưa được xác minh từ nguồn công khai trong lần này; cột ngày là của finfo. NLC, RHC, TIC không có marketcap/số cổ phiếu hằng ngày (ratios chỉ có 28 dòng cuối 2017 hoặc không có), SCH và EBA chỉ có 1 điểm số cổ phiếu. Các mã này không có `report_dates`/BCTC trong power-financials (chưa lấy BCTC). Chuyển sàn của mã còn niêm yết lưu ở `exchange_history` (CHP, DTK, GEG, GEX, NT2, PGV, POW, SHP, TV2 từng ở UPCoM/HNX).

Chưa đưa vào danh sách: mã điện còn niêm yết ngoài universe 20 mã (ví dụ SJD, TBC, VPD, NBP, DNA, HJS, AVC, BHA, DRL, SEB, PIC, GHC, S4A, SBH, ISH, QPH, TV1, TV3, TV4, VSH đã có). Thuộc phạm vi mở rộng universe, không phải survivorship.

## 5. Điện gió và điện mặt trời: khả năng dựng chuỗi tháng

- `data/daily-data.js` (`sources.vn_power_daily`, EVN/NSMO bản tin ngày): 1.254 ngày từ 2023-05-30 đến 2026-12-08. Trường `wind`, `solar`, `solar_farm`, `rooftop_solar`, `rooftop_solar_terminal` (triệu kWh/ngày). Tháng có đủ ngày từ 2023-07 (bỏ 2023-05 và 2023-06 thiếu ngày, 2024-05 thiếu do các ngày bị loại, 2026-12 dở dang). `wind` có đủ ngày trong 44 tháng có dữ liệu; `solar` chung đến 03/06/2024, sau đó tách `solar_farm` và `rooftop_solar` (rooftop chỉ có từ 2024-06). Chuỗi tháng điện mặt trời liên tục cần cộng `solar` (trước 06/2024) với `solar_farm + rooftop_solar` (sau), cơ sở thương phẩm; không cộng lẫn đầu cực. Khả thi từ 2023-07, với quy tắc loại tháng thiếu ngày.
- `data/raw/evn-monthly/evn-monthly-source.json` (EVN tháng, trích bài báo): `wind` 29 tháng (2019-05 đến 2024-10), `solar` 46 tháng (2019-05 đến 2024-10), `re` 57 tháng (2019-09 đến 2024-12); nguồn phân mảnh, nhiều tháng thiếu, đơn vị triệu kWh. Chỉ dùng cho tháng có giá trị, không điền tháng thiếu. Kết hợp với daily có chồng 2023-05 đến 2024-12 để kiểm chéo.
- Chưa có chuỗi tháng gió/mặt trời liên tục 2019–2026 từ repo. Khoảng trống 2024-11 trở đi của EVN tháng có thể thay bằng tổng ngày (tháng đủ ngày).
- Doanh nghiệp niêm yết nhóm `re` trong `data/power-financials.json`: GEG (gió, mặt trời, mái nhà; có thủy điện nhỏ), TTA (mặt trời 111,8 MWp; thủy điện 82,4 MW). Có mảng mặt trời trong nhóm hydro: CHP (Cư Jút 50 MWp), TMP (50 MWp). Nhóm đa ngành có năng lượng: REE, HDG, PC1. Tỷ trọng mảng gió/mặt trời trong doanh thu/EBITDA: repo chưa có; `companies[].note` chỉ có công suất định tính, không có doanh thu theo mảng. Cần BCTC thuyết minh theo mảng hoặc báo cáo thường niên.

## 6. Định giá lịch sử: power-financials có đủ không

`data/power-financials.json` (`periods` 2019Q1–2026Q3 = 31 quý, đơn vị tỷ đồng, nguồn VNDirect finfo BCTC hợp nhất, chụp 2026-12-09):
- `data[T].npat_parent` (LNST cổ đông công ty mẹ, theo quý, dạng flow) và `data[T].equity` (VCSH gồm lợi ích cổ đông không kiểm soát, dạng stock cuối quý), `nci` (lợi ích cổ đông không kiểm soát, stock): có cho cả 20 mã.
- VCSH cổ đông mẹ = `equity − nci`. P/E TTM = vốn hóa / tổng 4 quý `npat_parent`; P/B = vốn hóa / (equity − nci); ROE TTM = tổng 4 quý `npat_parent` / bình quân VCSH mẹ. Tính được từ 2019Q4 (cần đủ 4 quý liên tiếp từ 2019Q1).
- Điểm point-in-time: dùng `report_dates[T][kỳ].createdDate` (cận trên ngày thị trường biết số, loại `bulk_load=true`). Số trong file là số hiện hành (có thể đã điều chỉnh sau soát xét), không phải số công bố lần đầu; cần ghi giới hạn. Không có dữ liệu trước 2019Q1, nên P/E TTM không tính được cho 2018 và 2019Q1–Q3 (kể cả mã niêm yết sớm hơn). `valuation_daily[T].pe/pb` của VNDirect có từ 2017-12-15 như một đối chiếu, không dùng thay.
- Vốn hóa point-in-time = `implied_shares` (mục 3) × close thô tại ngày, hoặc `valuation_daily.marketcap_vnd` trực tiếp (khớp cho HOSE, sai cho UPCoM vì dùng giá bình quân).

## 7. Lãi suất phi rủi ro (chỉ báo cáo)

- `data/raw/public/hnx-yield-10y.json`: lợi suất TPCP 10 năm (par yield HNX) theo tháng, từ 2024-01 đến 2026-10 (31 điểm, tháng 2026-10 chưa final), trích từ đường cong HNX; thêm `deposit_12m` (Vietcombank 12 tháng) chỉ 3 điểm gần đây (2026-10 đến 2026-12).
- Không có lợi suất TPCP kỳ hạn ngắn (1–5 năm) theo ngày/tháng trong `data/`; grep `gbond`/`TPCP` chỉ thấy tệp ngân hàng/bảo hiểm Wi và tệp HNX 10 năm ở trên. Công cụ `wi_data_gbond` của WiData có trong môi trường nhưng chưa gọi; nếu cần chuỗi dài hơn 2024, lấy qua WiData và lưu raw theo hợp đồng Wi riêng.
- Với `cash_rate` hiện trong CONFIG của builder: nếu dùng lãi suất tiền gửi/TPCP lịch sử thì phải bổ sung nguồn trước 2024.

## 8. Tóm tắt giới hạn

1. Vốn hóa và số cổ phiếu point-in-time chỉ từ 2017-12-15 (hoặc ngày niêm yết sau đó); 2013–2017 là gap.
2. Số cổ phiếu ngầm định có thể sớm hơn ngày niêm yết bổ sung thực tế (vài tuần đến hai tháng).
3. UPCoM: vốn hóa VNDirect không dùng close nên số cổ phiếu ngầm định ít điểm (HND, QTP 1 điểm).
4. Free-float lịch sử: không có. `foreign_room` chỉ là proxy sở hữu nước ngoài.
5. PE/PB VNDirect là số của vendor; tái tính từ BCTC chỉ từ 2019Q4 và dùng số hiện hành.
6. Mã hủy niêm yết (11 mã) chỉ có giá và chỉ số của finfo; không có BCTC; lý do hủy chưa xác minh.
7. Lợi suất TPCP kỳ hạn ngắn và tỷ trọng gió/mặt trời theo doanh nghiệp: chưa có trong repo.
8. Chưa kiểm tra bằng trình duyệt hay chạy lại builder `build_power_cycle.py` trong lần này (chỉ đổi raw và script fetch); khóa `prices` giữ nguyên định dạng.
