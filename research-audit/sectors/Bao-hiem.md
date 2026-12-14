# Audit Bảo hiểm (chỉ đọc)

Phạm vi: Bao-hiem/cu.html + app/insurance-dashboard.js + data/insurance-*. Trang sống `index.html` là iframe ngoài repo (xem hạn chế).

Chart: 25 (6 KPI sparkline + 1 sơ đồ + 17 chart/bảng-chart). Tab Chu kỳ: KHÔNG có. Điểm trước: 38/100.

## Điểm (trước)
- data_consistency: 10 (-: 11/22 cột Wi, 3 chart rỗng, hai định nghĩa tỷ lệ bồi thường, 2 chuỗi TPCP lệch 33 đcb, KPI lãi suất 3 số; +: bảng và source-note đầy đủ)
- economic_logic: 10 (+: cơ chế float và underwriting đúng; -: kết luận 'pha tốt/lãi suất tăng' không bám dữ liệu)
- investment_insight: 9 (+: bảng độ nhạy và nguồn lợi nhuận là ý hay nhưng một nửa rỗng)
- integration: 0 (0: không có tab Chu kỳ)
- quant: 4 (lag 2 quý không kiểm định, ngưỡng tùy ý, mẫu nhỏ)
- viz: 3 (chart rỗng, trục trộn)
- crosstab: 2 (trang sống là iframe, cu.html mồ côi)

## Phát hiện chính
- **BH-01 [P0]** insurance-dashboard.js:183,201-210,235-248 vs data/insurance-public-data.json ratio_ins.columns: Hợp đồng Wi (data/insurance-wi-contract.json:80) xin 22 cột nhưng dữ liệu chỉ có 11 cột (mọi commit 27/11 và 02/12/2026). Code tra cột không tồn tại: claim_ratio_life_insurance (đường 'BVH (nhân thọ)' chClaimQ luôn null), claim_ratio_motor/health/property/fire (chClaimLines rỗng), pct_investment_* (chInvMix rỗng, window.__insInv  
  Sửa: Tách lời gọi Wi ratio_ins thành 2 lần (<=11 cột mỗi lần) và gộp trong build_insurance_wi.py; trước mắt thêm nhãn 'chưa có dữ liệu' khi chart rỗng và ẩn insight chứa số tĩnh. Không xóa chart. (auto=False)
- **BH-02 [P0]** insurance-dashboard.js:250-271 (tbl-sens + insight): Bảng độ nhạy chỉ tính được PVI (9,8% LNTT), PTI (10,1%), BVH (46,9%); BIC, VNR, MIG, BMI hiện '—' (do BH-01). Insight tĩnh vẫn viết 'PVI, BIC, VNR nhạy 10-15% LNTT' và 'BVH +1.670 tỷ, gần nửa LNTT 2025 -> cổ phiếu lãi suất thuần'. Với BVH nhân thọ, lãi tiền gửi phần lớn là quỹ dự phòng chịu lãi suất cam kết với khách (chính note  
  Sửa: Đổi insight thành dạng động (chỉ nêu mã có số) và ghi rõ 'cận trên, trước chia cho khách'; thêm cột 'LNTT 2025 nguồn/ngày'. Bỏ cụm 'cổ phiếu lãi suất thuần'. (auto=True)
- **BH-03 [P0]** cu.html:94-95; insurance-dashboard.js:305-315: Kết luận 'Phi nhân thọ đang ở pha tốt' và headline JS ('pha tốt nhất nhiều năm' khi phí gốc >12%) không bám bằng chứng tổng hợp: Q3/2026 phí gốc +15,4% nhưng chi bồi thường +15,5% (fs 285: 8.593->9.918; 1.966->2.270), tỷ lệ chi/phí thuần 36,3%->36,2% đi ngang. Per-mã Wi: trung vị bồi thường thuần 5 mã 30,4% (Q3/25) -> 37,1% (Q3/  
  Sửa: Viết lại câu kết luận theo dữ liệu hiện có (phí +15%, bồi thường +15%, biên chưa cải thiện, tỷ lệ bồi thường mã yếu đi); tách 'TPCP tăng' và 'tiền gửi giảm'; ghi ngưỡng 40/45%, +8%, 0,3 đcb là quy ước chưa kiểm định. (auto=True)
- **BH-04 [P0]** insurance-dashboard.js:310,312: Hàng catalyst 'Định giá' hardcode 'tái bảo hiểm ~1,15x' trong khi P/B VNR hiện 0,83x (sector_ratio 154 ngày 09/12/2026: 0,8338; 1 năm trước 1,0129). Tiêu đề 'PNT rẻ đi, BVH đắt lên': P/B BVH 1,627 (05/12/2025) -> 1,638 (09/12/2026) = đi ngang, không 'đắt lên' (chỉ so với 1,359 đầu 2024); BVH P/E 12,41 thấp hơn trung vị 5 năm 18,  
  Sửa: Tính '1,15x' từ sec['154'] động; đổi tiêu đề thành mô tả trung tính hoặc tính động theo thay đổi P/B 1 năm; thêm so sánh với median5. (auto=True)
- **BH-05 [P1]** data/insurance-public-data.json gbond vs data/insurance-wi-data.json gbond: Hai chuỗi TPCP 10N cùng ngày lệch: 31/03/2026 HNX 4,028 vs Wi 4,362 (+33 đcb); 29/05 4,289 vs 4,458; 31/07 4,422 vs 4,537; 16/10 4,468 vs 4,580. Chart dùng bản public chỉ 34 điểm cuối tháng, dừng 16/10/2026 (điểm giữa tháng, stale ~8 tuần, build 10/12) trong khi Wi có chuỗi ngày đến 02/12/2026 = 4,541. Độ lệch ảnh hưởng 'tăng X   
  Sửa: Ghi rõ định nghĩa (par yield HNX vs Wi 234526), dùng một nguồn cho cả KPI/chart/catalyst và hiển thị ngày điểm cuối; không dựng so sánh YoY khi điểm cuối là giữa tháng. (auto=False)
- **BH-06 [P1]** insurance-dashboard.js:296; cu.html:95: KPI 'Lãi huy động 12 tháng' = Vietcombank 5,40% (T12/26; chuỗi 3 điểm) nhưng delta ('NHTM lớn ... điểm % YoY') tính trên chuỗi NHTM lớn 5,64%; quick-read hero dùng 5,64%; text 'Big4 5,9% đầu 10/2026' trái với VCB 5,40% cùng tháng (Wi nhóm lớn 5,97%). Một trang có 3 số cho cùng nhãn.  
  Sửa: Chỉ dùng một chuỗi (NHTM lớn Wi có lịch sử) cho KPI + delta; VCB chỉ như ghi chú. (auto=True)
- **BH-07 [P1]** insurance-dashboard.js:87,108-115,189-199: Hai định nghĩa 'tỷ lệ bồi thường' cùng nhãn: (a) chNlLoss/KPI = tổng chi bồi thường gộp / phí thuần (fs, 36,2% Q3/26); (b) chClaimQ = net/net Wi (PVI 40,2%, PTI 65,3%, MIG 28,4%). Tử gộp / mẫu thuần luôn phóng đại và không so được với (b); note ở JS:112 có thừa nhận nhưng KPI không ghi. BVH ('nhân thọ', sector 151, P/B 'Nhân thọ  
  Sửa: Đổi nhãn KPI thành 'chi bồi thường gộp / phí thuần', và đổi nhãn BVH thành 'BVH hợp nhất (nhân thọ + PNT)' ở KPI, chFin, chSectorVal, fs name. (auto=True)
- **BH-08 [P1]** index.html; assets/site-navigation.js:163-176; Bao-hiem/cu.html: Trang sống Bao-hiem/index.html chỉ là iframe tới bank-dashboard-kappa-seven.vercel.app/bh.html (ngoài repo); toàn bộ dashboard trong repo (cu.html, insurance-dashboard.js, data/insurance*) chỉ vào được khi mở cu.html trực tiếp. Không có tab Chu kỳ, không backtest định giá, không khóa insurance trong data/cycle hay scripts/cycle_  
  Sửa: Quyết định nguồn chân lý (embed hay cu.html); nếu giữ cu.html thì thêm tab 'Chu kỳ' (P/B vs ROE, tỷ lệ bồi thường, lãi suất) theo SCHEMA.md. Cần dữ liệu ROE và ngày công bố BCTC. (auto=False)
- **BH-09 [P1]** cu.html:141 (bh-13 bảng), cu.html:94: Tỷ trọng nghiệp vụ không khớp tổng 75.057: sức khỏe 27.777 = 37,0% (ghi 35,7%), xe cơ giới 16.290 = 21,7% (ghi 23,1%), tài sản & kỹ thuật 20.928 = 27,9% (ghi 27,7%). Ba mẫu số khác nhau (~77,8k; 70,5k; 75,6k). Cầu 'sức khỏe 23,7% bồi thường' cũng không có chuỗi dữ liệu.  
  Sửa: Đối chiếu evidence.json, thống nhất mẫu số hoặc ghi 'tỷ trọng theo nguồn (mẫu số khác)'. (auto=False)
- **BH-10 [P1]** insurance-dashboard.js:274-284: chYieldLag khẳng định 'LN tài chính đi theo lãi suất 2 quý trước'. Kiểm lại trên dữ liệu: tương quan mức (n=7-11, TPCP từ 2024) NL: lag0 0,37; lag1 0,53; lag2 0,34; lag3 0,68; BVH 0,84-0,95 ở mọi lag (cùng xu hướng tăng, tương quan giả). Lag 2 quý không phải lag tốt nhất cho NL. Cùng 1 trục cho 3 chuỗi khác đơn vị (trăm tỷ/nghìn  
  Sửa: Ghi 'chưa kiểm định, n nhỏ' vào chú thích; dùng Δ (YoY) thay mức hoặc dịch lag theo dữ liệu; sửa câu đáy thành '2,1-2,4% đầu 2024'. (auto=True)
- **BH-11 [P1]** insurance-dashboard.js:212-222: chProfitMix chỉ lấy 1 quý gần nhất và loại |x|>300% bằng ngưỡng tùy ý: BVH Q3/26 nghiệp vụ -50,72%, tài chính 348,22% (vì LNTT nhỏ), BMI Q4/25 7.835%, PVI Q4/25 -424% vừa bị loại vừa là sự kiện thật (PVI lỗ 55 tỷ quý đó, company-quarterly). Kết luận 'BVH: LN gần như toàn bộ từ tài chính' dựa trên 1 quý nhiễu.  
  Sửa: Dùng TTM (4 quý) cho cơ cấu; ghi tiêu chuẩn loại giá trị. (auto=False)
- **BH-12 [P1]** insurance-dashboard.js:156-166; data/company-valuation.json: chSectorVal: aggregate theo vốn hóa (PVI chi phối rổ PNT), không có median/percentile dù company-valuation có median5 từng mã (PVI P/E 11,9 vs 13,8; BMI P/B 0,63 vs 1,02; MIG 1,10 vs 1,49; PTI 0,67 vs 1,33). Lịch sử chỉ 2,9 năm (từ 02/01/2024), không dùng P/B-ROE dù assets/valuation-backtest.js:26 viết 'Bảo hiểm định giá theo vố  
  Sửa: Thêm đường median5 và bảng P/B so median5 theo mã, ghi trailing. Không bỏ series. (auto=False)
- **BH-13 [P1]** insurance-dashboard.js:169; cu.html:173-176: chMarket: cột '9T/2025 (suy ra)' vẽ cùng kiểu cột actual với 9T/2026; số PNT 74,1 (Cục Thống kê, +15,1%) khác 75,057 (Hiệp hội, +16,6%) dùng ở bh-02/chNlLines/bh-t2 trong cùng tab; tổng 175,8 chỉ cộng được với số CTK nên hai nguồn lẫn nhau. Mẫu 2 điểm.  
  Sửa: Tô khác (hatched) cột suy ra; ghi nguồn từng cột ngay trên chart. (auto=True)
- **BH-14 [P1]** data/insurance-public-data.json macro car_output vs insurance-wi-data.json: car_output public (NSO) và Wi (indicator 82112) khác ở 82/94 tháng chung: 01/2019 27,99 vs 42,18; 02/2019 14,75 vs 15,57; 10/2026 50,5 vs 54,1. Hai định nghĩa khác (sản xuất/lắp ráp?). Chart chNlDemand dùng public, thiếu T03/2018. Insight 'sản lượng xe là chỉ báo dẫn của phí xe cơ giới' không có kiểm định; cu.html bh-13 lại ghi   
  Sửa: Ghi định nghĩa chuỗi và bỏ 'chỉ báo dẫn' hoặc kiểm tương quan YoY với phí xe cơ giới. (auto=True)
- **BH-15 [P2]** cu.html:270-282 (bh-60): Bảng Key players giữ số 6T/2026 trong khi company-quarterly đã có Q3/2026 cho cả 7 mã. BIC: ghi 'LNTT 6T 288,8 (+37%)' và '267 (-33%)' chưa đối chiếu; LNST Q1+Q2/2026 trong company-quarterly = 87,2+128,3 = 215,5 tỷ (LNTT ước ~270) khớp 267. Cột 'Rủi ro' lẫn nhận định.  
  Sửa: Dùng company-quarterly để chốt số BIC; thêm cột Q3/2026. (auto=False)
- **BH-16 [P2]** insurance-dashboard.js:114,284; cu.html:94: Số hardcode trong chuỗi insight: 'đỉnh Q3/2024 ~49%' (dữ liệu 47,8%), 'APAC ROL -19% 1/7/2026' (không có file dữ liệu), 'hoa hồng+chi phí QL thường 30-40% phí' (không nguồn), 'mã dưới 35% (MIG, BIC)' trong khi PVI cũng 26-27% Q1-Q2/26.  
  Sửa: Chuyển sang giá trị tính từ dữ liệu hoặc ghi nguồn/ngày. (auto=True)
- **BH-17 [P2]** insurance-dashboard.js:117-124,232: chNlDemand dùng xe máy/10 để chung trục 'chục nghìn chiếc'; chYieldLag 3 đơn vị 1 trục; chNlLines hbar trộn bồi thường gốc với nghiệp vụ phí.  
  Sửa: Dual axis hoặc ghi rõ nhãn trục; tách màu 'bồi thường'. (auto=False)
- **BH-18 [P2]** cu.html:94-95; JS 16 chart-insight: Nhiều insight nhắc lại số đã có trên chart (phí +x%, bồi thường +y%). Ứng viên tinh gọn chỉ chữ.  
  Sửa: Giữ 1 câu 'so what' mỗi chart. (auto=False)

## Chu kỳ / truy xuất
Không có data/cycle/insurance*.json, cycle_config, mt5 hay backtest. 0 chỉ báo truy được. Đề xuất 6 chỉ báo ứng viên (xem audit.json indicator_mapping), gồm kiểm tra lag TPCP (BH-10).

## Driver map
Cầu: chNlPrem, chLifePrem, chMarket. Chi phí: chNlLoss, chClaimQ. Float: chYield, chFin, chYieldLag, tbl-sens. Định giá: chSectorVal. Thiếu: combined ratio, ROL, vốn/RBC, ROE.

## Hạn chế
- Trang sống là iframe ngoài repo (bank-dashboard vercel): không audit được bh.html/dn.html; audit dựa trên Bao-hiem/cu.html + app/insurance-dashboard.js
- Không mở trình duyệt: trạng thái chart rỗng (BH-01) suy ra từ code + dữ liệu, chưa quan sát render
- Không có tab Chu kỳ, không backtest: mapping chỉ báo là đề xuất
- Không truy cập nguồn ngoài (bài báo hardcode không đối chiếu)
