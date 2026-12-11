# STRENGTH DATA AUDIT (10/12/2026)

Phạm vi: `data/sector-intel/weekly-stocks.json` (300 mã, 463 tuần 2018-W01..2026-W50, tuần cuối 2026-W50 chưa hoàn thành => bỏ; 462 tuần hoàn thành, tuần cuối hoàn thành 2026-W49). Số liệu chi tiết: `strength-data-audit.json` (script tạm, chỉ đọc dữ liệu). Mọi số dưới đây đo thật trên dữ liệu; không nội suy.

## 1. Kết luận ngắn
- **adc dùng được**: nhất quán, hệ số adc/c đổi ở 2.560 tuần-mã (sự kiện cổ tức/chia tách/thưởng), 179 tuần có hệ số >30%. Không phát hiện bước nhảy nghi corporate action chưa điều chỉnh.
- **103 tuần-mã |ret adc|>40%** (102 tăng, 1 giảm): 102/103 có ret_c = ret_adc, shares ngầm định (mcap/c) không đổi => là biến động giá thật của mã nhỏ/kém thanh khoản (2020–2021 chiếm 50/103), không phải lỗi điều chỉnh. 11 cái đảo chiều >25% tuần sau, 12 nằm trong 4 tuần đầu sau niêm yết, 2 tuần chỉ ≤2 phiên. Lọc ADTV tại t-1 loại 72 (engine cũ 0.2 tỷ: còn 31), 78 (0.5 tỷ: còn 25), 80 (1 tỷ: còn 23). Phần còn lại => winsorize ±40%.
- **Winsorize ±40%** thay đổi EW tích lũy 215.4% -> 199.7%, chênh tối đa 28.5bp/tuần: nhỏ nhưng có hệ thống ở 2021.
- **mcap lịch sử** theo tuần, phủ 99,79% quan sát có giá (275 thiếu) => cap-weight tuần t dùng mcap t-1 là khả thi. 6 cặp tuần shares ngầm định nhảy rồi đảo: nghi lỗi mcap 1 tuần.
- **Free-float chỉ snapshot** (Vietcap IQ, 2026-12-10, đủ 300/300): FFMCW không point-in-time.
- **Survivorship**: rổ = danh sách hiện tại; chỉ LTG (ngừng giá từ 2026-W35) là mã "ngừng" trong dữ liệu.
- **Benchmark**: VN-Index price; EW(adc) trội EW(c) +8,5 điểm %/năm (CW +10,3), EW(adc) trội VN-Index +7,2 điểm %/năm; EW(c) kém VN-Index -1,3 điểm %/năm. Cần benchmark EW-universe adc.

## 2. Coverage theo ngành (primary_sector, trung bình 462 tuần hoàn thành)
Cột eligible = số mã đủ điều kiện tuần 2026-W49 với ADTV13W median ≥ 0.2/0.5/1 tỷ (daily-ADTV = val/days, ≥13 tuần lịch sử, tỷ lệ phiên ≥0.8). Giá/GTGD/mcap = % mã primary có dữ liệu trung bình theo tuần. stale = % tuần-mã giá đứng yên (c và adc không đổi); zero = % tuần-mã khối lượng 0. Nhảy = số tuần-mã |ret|>40%. Top1/ENeff = tỷ trọng mcap lớn nhất / số mã hiệu dụng (mcap cuối).

| Ngành | n mã | Eligible 0.2/0.5/1 tỷ | Giá % | GTGD % | Mcap % | Stale % | Zero % | Nhảy | Top1 / N_eff |
|---|---|---|---|---|---|---|---|---|---|
| bank | 27 | 23/23/23 | 87.9 | 87.8 | 87.7 | 6.3 | 0.0 | 1 | 17% / 12.6 |
| securities | 43 | 29/28/25 | 80.5 | 78.0 | 80.3 | 12.0 | 3.1 | 33 | 19% / 11.05 |
| insurance | 13 | 7/4/2 | 90.1 | 89.4 | 89.8 | 9.2 | 0.7 | 5 | 52% / 3.12 |
| steel | 8 | 7/6/5 | 100.0 | 99.9 | 99.8 | 5.6 | 0.1 | 1 | 88% / 1.28 |
| re | 13 | 13/13/13 | 94.9 | 94.9 | 94.7 | 2.8 | 0.0 | 3 | 74% / 1.81 |
| kcn | 9 | 9/8/7 | 96.7 | 96.7 | 96.5 | 2.8 | 0.1 | 4 | 37% / 4.08 |
| construction | 10 | 10/10/9 | 98.9 | 97.1 | 98.7 | 6.8 | 1.9 | 1 | 25% / 6.32 |
| materials | 7 | 7/6/5 | 100.0 | 99.7 | 99.8 | 5.5 | 0.2 | 2 | 60% / 2.49 |
| plastic | 11 | 7/6/6 | 94.9 | 93.0 | 94.8 | 9.4 | 2.1 | 2 | 32% / 4.49 |
| retail | 7 | 7/7/7 | 99.5 | 99.5 | 99.3 | 3.2 | 0.0 | 0 | 38% / 3.27 |
| auto | 5 | 3/3/2 | 98.9 | 97.9 | 98.7 | 5.5 | 1.0 | 0 | 90% / 1.24 |
| power | 20 | 13/11/10 | 98.2 | 96.8 | 98.0 | 8.7 | 1.4 | 1 | 21% / 8.8 |
| oil | 8 | 7/7/7 | 99.5 | 99.5 | 99.3 | 4.1 | 0.0 | 0 | 46% / 3.06 |
| port | 9 | 7/5/3 | 100.0 | 99.6 | 99.8 | 6.3 | 0.4 | 1 | 47% / 3.56 |
| ship | 8 | 7/5/5 | 100.0 | 99.7 | 99.8 | 6.9 | 0.3 | 5 | 40% / 3.34 |
| aviation | 8 | 8/6/6 | 100.0 | 100.0 | 99.8 | 3.9 | 0.0 | 0 | 41% / 3.12 |
| agri | 9 | 5/5/4 | 97.8 | 95.7 | 97.6 | 8.6 | 2.1 | 7 | 51% / 3.05 |
| rubber | 13 | 7/7/7 | 98.1 | 94.2 | 97.9 | 10.3 | 4.1 | 12 | 83% / 1.45 |
| textile | 9 | 7/5/5 | 98.9 | 98.9 | 98.7 | 4.2 | 0.0 | 2 | 30% / 5.94 |
| seafood | 7 | 5/5/3 | 100.0 | 100.0 | 99.8 | 2.5 | 0.0 | 1 | 41% / 3.93 |
| fertilizer | 9 | 6/6/5 | 100.0 | 91.6 | 99.7 | 13.9 | 8.4 | 3 | 40% / 3.72 |
| chloralkali | 3 | 3/2/2 | 99.9 | 99.4 | 99.7 | 6.3 | 0.5 | 0 | 82% / 1.44 |
| sugar | 5 | 3/2/2 | 100.0 | 99.2 | 99.8 | 4.4 | 0.8 | 1 | 51% / 2.19 |
| dairy | 4 | 3/2/2 | 83.2 | 76.3 | 83.1 | 17.8 | 8.2 | 3 | 86% / 1.33 |
| beer | 12 | 2/1/1 | 99.5 | 92.0 | 99.3 | 20.1 | 7.5 | 3 | 85% / 1.37 |
| livestock | 5 | 5/5/5 | 68.7 | 68.7 | 68.6 | 2.7 | 0.0 | 1 | 34% / 4.29 |
| pharma | 7 | 4/3/0 | 95.2 | 95.2 | 95.0 | 4.5 | 0.0 | 0 | 37% / 4.62 |
| telecom | 11 | 4/4/4 | 95.9 | 95.4 | 95.7 | 7.5 | 0.5 | 11 | 81% / 1.48 |

Lưu ý: số mã primary ≠ rổ đầy đủ (vd agri 9/25, chloralkali 3, dairy 4). Ngành n_eligible<5 (chloralkali, dairy, auto, sugar, beer, telecom ở 0.5 tỷ) và livestock/chloralkali/dairy có <5 mã có giá trong phần lớn lịch sử (livestock 419/462 tuần, chloralkali & dairy 462/462) => reliability thấp.

## 3. Corporate action / bước nhảy
- `by_sector.<key>.suspicious_jumps`: từng tuần-mã với ret_adc, ret_c, ret_mcap, shares ngầm định, phiên, volume, lớp (class), có/không đảo chiều.
- Lớp: 100 `genuine_or_unexplained_move`, 2 `thin_week_move`, 1 `adjusted_ok` (VTC 2022-W12, adc 51,3% vs c 44,7%: có điều chỉnh).
- Top: SIP 2019-W25 +100%, AIC 2021-W02 +97,9% (đảo -33,8%), CSI 2019-W12 +96%, VSF 2023-W31 +95,2% (và W30 +84,8%), UPS 2026-W13 +93,1%, MCM 2020-W52 +90,5%. Mã lặp nhiều: DRG 7, VSF 6, ART 4, BMS 4, DSC 4, VIG 4, SIP 4, VTC 4.
- adc != c ở tuần hoàn thành cuối với 8 mã (BID, DPR, FOX, MSB, PRE, TV2, VAF, VHC): adc đã lùi hệ số cho sự kiện ex-date trong tuần 2026-W50 chưa hoàn thành (DPR 0,5x). Chỉ ảnh hưởng nếu so mức adc với c; lợi suất từ tỷ số adc[t]/adc[t-1] không đổi.

## 4. Stale / không giao dịch / niêm yết muộn / ngừng
- Mã stale ≥15% tuần (≥26 tuần): 42 mã, đầu bảng UPS 67%, ART 55%, NFC 50%, BSH 47%, TPP 41%, IDP 41%, PHS 39%, DTK 38%, DHB 38%, THB 37% (danh sách đủ ở JSON).
- Mã zero-trade ≥10% tuần: 18 mã (ART 45%, NFC 40%, BSH 35%, UPS 33%, DHB 32%, DTK 27%, IDP 27%...).
- Giá có nhưng val=0: 2.172 quan sát; 23 quan sát val=0 với sessions>0.
- Niêm yết muộn: 258 mã có giá từ 2018-W01, 42 mã sau đó (2019: 9, 2020: 13, 2021: 9, 2022: 1, 2023: 2, 2024: 1, 2025: 3, 2026: 4); <26 tuần giá: KAI (14), LPS (17).
- Ngừng/hủy: LTG (giá cuối 2026-W35).
- Tuần ít phiên: 1 tuần 1 phiên, 10 tuần 2 phiên, 13 tuần 3 phiên, 24 tuần 4 phiên.
- PE đầy đủ 86,9% ô mã-tuần (chưa dùng trong strength).

## 5. Look-ahead / survivorship trong engine cũ (`scripts/build_sector_intel.py`)
Đã đúng (đọc code): eligibility chỉ dùng cửa sổ ≤t và áp tại t-1 cho lợi suất t; trọng số CW = mcap t-1 x ff; tuần provisional (t>Lc) loại; backtest vào lệnh t+1; fundamental lag 60 ngày giả định.
Rủi ro còn lại:
1. Free-float snapshot hiện tại áp cho toàn lịch sử (look-ahead nhẹ).
2. Rổ ngành, primary_sector là danh sách hiện tại (survivorship + hindsight phân loại; mã hủy niêm yết/sáp nhập không có mặt).
3. Không có bộ lọc giá đứng yên (chỉ session ratio ≥0.8, ADTV 0.2 tỷ). 
4. EW/CW dùng `members` (rổ đầy đủ, mã nhiều ngành) còn dòng tiền dùng `primary` => hai tập khác nhau (agri: 25 vs 9).
5. min_stocks_index=3: chỉ số ngành có thể do 3 mã.
6. Không winsorize lợi suất cổ phiếu.
7. adc điều chỉnh hồi tố theo ngày tải dữ liệu: dùng tỷ số liên tiếp thì an toàn.

## 6. Benchmark (tuần hoàn thành, 461 tuần)
| Năm | EW adc | EW c | VN-Index | adc-c (điểm %) |
|---|---|---|---|---|
| 2018 | -3,4% | -13,0% | -11,9% | 9,6 |
| 2019 | 6,6% | -1,7% | 8,0% | 8,3 |
| 2020 | 47,3% | 36,9% | 12,6% | 10,4 |
| 2021 | 97,8% | 81,8% | 36,2% | 16,0 |
| 2022 | -31,6% | -37,9% | -30,9% | 6,3 |
| 2023 | 35,8% | 25,5% | 10,7% | 10,3 |
| 2024 | 14,6% | 6,1% | 12,9% | 8,4 |
| 2025 | 11,9% | 3,5% | 35,7% | 8,5 |
| 2026 (đến W49) | -11,8% | -18,6% | -4,1% | 6,8 |

EW trên 300 mã (không lọc eligibility) => nghiêng mã nhỏ (2020–2021 vượt VN-Index mạnh; 2025 kém vì VN-Index do mã vốn hóa lớn). Chênh adc-c gộp cổ tức tiền và điều chỉnh quyền; dữ liệu không tách được. Vì vậy dùng VN-Index price để tính excess return là so khác cơ sở; ghi rõ limitation và thêm benchmark EW-universe adc.

## 7. mcap và free-float
- mcap: 129.950 quan sát có giá, 275 không có mcap (0,21%, chủ yếu 1 tuần/mã). Có lịch sử đủ cho MCW theo mcap t-1.
- Shares ngầm định mcap/c nhảy >25% ở 343 tuần-mã (phát hành, thưởng CP: mcap là point-in-time, c không điều chỉnh); 6 cặp đảo chiều: ACV 2025-W28/29, DHB 2021-W24/25, HNM 2020-W25/26, IDP 2022-W45/46, VSF 2019-W50/51, VUA 2026-W01/02 => nghi mcap sai 1 tuần.
- Concentration (mcap cuối): top1 >50%: steel 88%, auto 90%, beer 85%, dairy 86%, rubber 83%, chloralkali 82%, telecom 81%, re 74%, materials 60%, insurance 52%, agri 51%, sugar 51%. N_eff<2: steel 1,28, auto 1,24, dairy 1,33, beer 1,37, chloralkali 1,44, rubber 1,45, telecom 1,48, re 1,81.
- Free-float: 300/300 mã, snapshot, không PIT.

## 8. Đề xuất cho engine
1. Dùng adc cho mọi lợi suất; không loại mã vì corporate action (không phát hiện lỗi).
2. Winsorize lợi suất cổ phiếu tuần ±40% trước khi gộp; đồng thời đã có cờ trong JSON.
3. Eligibility tại t-1: ADTV13W median ≥0.5 tỷ (hoặc ngưỡng chọn), session ratio ≥0.8, ≥26 tuần giá, tỷ lệ tuần giá đứng yên 13W ≤40%; bỏ tuần ≤4 sau niêm yết.
4. Gắn cờ low_coverage (n_eligible<5) và cap_infeasible (n_eligible×cap<1 hoặc top1 cố định >cap); ngành N_eff<2 chọn EW hoặc ghi rõ.
5. Đối với mcap nghi lỗi 1 tuần (6 cặp) dùng cờ hoặc min(mcap[t-1], mcap[t-2]).
6. Benchmark kép (VN-Index price + EW-universe adc); nhãn limitation về cổ tức.
7. Limitations hiển thị: survivorship, free-float snapshot, primary_sector hiện tại, rổ ngành hiện tại.
8. Chuẩn hóa tập mã: dùng `primary_sector` thống nhất cho EW/CW/dòng tiền/breadth (hoặc ghi rõ khác biệt).

## Hạn chế của audit
- Không có dữ liệu corporate action độc lập (chỉ suy luận từ adc/c, mcap/c) nên không thể chứng minh 100% không có sự kiện chưa điều chỉnh dưới ngưỡng 40%.
- Không tách được cổ tức khỏi chia tách trong chênh lệch adc-c.
- Không kiểm tra chéo giá với nguồn thứ hai.
