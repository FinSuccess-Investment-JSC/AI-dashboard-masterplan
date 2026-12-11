# RS & Flow (tab 05 Sức mạnh giá & dòng tiền) — phương pháp

Engine: `scripts/build_rs_flow.py --sector power [--no-fetch] [--asof YYYY-MM-DD] [--out DIR]` (module ở `scripts/rsflow/`, tham số ở `config/rs-flow/power.json`). Kết quả: `data/rs-flow/power.json` và `power.js` (`window.RS_FLOW.power`). Kiểm thử: `python tests/rs-flow.test.py`.

## Nguyên tắc
- PIT: giá trị tại tuần t chỉ dùng dữ liệu đến hết tuần t (test so sánh bản cắt `--asof` với bản đầy đủ).
- Thiếu dữ liệu = null, không bao giờ 0; không forward-fill giá/lợi suất.
- Tuần ISO, lịch = phiên VNINDEX. Tuần chưa hoàn tất vẫn có trong mảng nhưng phần trăm xếp hạng = null, không dùng cho trạng thái/backtest.
- Giá = adClose (VNDirect điều chỉnh), chỉ số giá VN100/VNINDEX: so sánh cùng loại (price return).

## Dữ liệu ngày
- Phiên giao dịch: nmVolume > 0. Lợi suất ngày chỉ tính khi hôm nay và phiên liền trước đều có giao dịch (loại cả ngày đầu tiên sau chuỗi nghỉ).
- Giá tuần = adClose của phiên có giao dịch cuối tuần; cả tuần không giao dịch -> null. GTGD tuần = tổng nmValue (khớp lệnh, không gồm thỏa thuận).

## Đủ điều kiện thanh khoản (theo từng tuần, chỉ quá khứ)
≥ 252 phiên kể từ lần giao dịch đầu (trong dữ liệu từ 2018-03); median nmValue 60 phiên (phiên không giao dịch = 0) ≥ 100 triệu đồng (độ nhạy: 100 tr → 15 mã, 200 tr → 12, 500 tr → 11, 1 tỷ → 9 mã đủ điều kiện tại 10/12/2026; 200 tr loại gần hết thủy điện nhỏ); tỷ lệ phiên giao dịch 60 ≥ 0,80; tỷ lệ phiên giá đóng cửa không đổi (trên phiên có giao dịch) ≤ 0,60. Không đạt: không xếp hạng (null) nhưng vẫn được vẽ.

## Chỉ số ngành
- Thành viên tại tuần k = mã đủ điều kiện ở cuối tuần k-1 thuộc nhóm hydro, coal, gas, re, diversified (epc có xếp hạng nhưng không vào chỉ số). Cần ≥ 3 thành viên, ngược lại null.
- Trọng số = vốn hóa phiên cuối tuần k-1, trần 20% (phân bổ lại lặp; khi n×20% < 100% thì dùng trọng số đều 1/n). Trọng số cố định trong tuần; mỗi ngày lấy lợi suất gia quyền, mã thiếu lợi suất ngày đó thì chuẩn hóa lại trọng số trên các mã còn lại; chỉ số = tích lũy lợi suất ngày (cơ sở 100).
- EW: trọng số đều. LOO của mã T: bỏ T khỏi thành viên (≥ 3 mã còn lại). Chỉ số nhóm: thành viên thuộc nhóm lọc (Thủy điện, Than, Khí, Tái tạo, Khác), ≥ 3 mã. LOO nhóm cần ≥ 3 mã khác trong nhóm, nếu không dùng LOO toàn ngành và gắn `group_fallback = "sector"` (theo tuần cuối).
- Mức tuần = mức ngày tại phiên cuối tuần, null nếu tuần đó thiếu thành viên.

## Sức mạnh tương đối (điểm)
`rs_sector`, `rs_market` = Σ w_h · [ln(P_t/P_{t−h}) − ln(B_t/B_{t−h})], h = 4/13/26/52 tuần, w = 0,20/0,35/0,30/0,15; B = LOO ngành (cho rs_sector) hoặc VN100/VNINDEX. Thiếu một khung = null. Không chia biến động.

## Động lượng phần dư (xếp hạng mặc định, VN100)
- Hồi quy ngày r_i = α + β_m·r_m + β_s·f_s + ε trên cửa sổ 252 phiên kết thúc t−1 (≥ 150 quan sát hợp lệ), áp cho ngày t: ε là phần dư ngoài mẫu. r_m = VN100 hoặc VNINDEX (tính cả hai).
- f_s = phần dư của LOO ngành theo r_m. Vì span{1, r_m, f_s} = span{1, r_m, LOO} nên ε giống hệt khi hồi quy trực tiếp trên [1, r_m, LOO]; code dùng dạng này (vector hóa bằng tổng cộng dồn), β_m/β_s không xuất ra.
- Mỗi khung h (4/13/26/52 tuần): z = Σε / (σ_ε · √n_hợp_lệ), σ_ε của cửa sổ ước lượng tại phiên cuối tuần t; cần ≥ 60% số phiên hợp lệ; winsorize ±3; tổng hợp theo trọng số trên (cần đủ 4 khung).

## Xếp hạng
Phần trăm tại tuần t trong các mã đủ điều kiện có điểm: `100·(rank−1)/(N−1)`, rank trung bình khi hòa, làm tròn nguyên; N < 2 null. Phạm vi `sector` (toàn rổ) và `group` (trong nhóm lọc, N < 3 null; N < 5 chỉ tham khảo). `rank.n`/`n_group` đếm mã đủ điều kiện có điểm phần dư VN100.

## Dòng tiền, áp lực, trạng thái, chất lượng
Do `flow.py`, `pressure.py`, `states.py`, `quality.py` tính (xem docstring); build chỉ gọi và ghi kết quả. Vòng quay dùng vốn hóa toàn bộ (không có free-float theo thời điểm); áp lực là CMF xấp xỉ từ OHLCV, không phải mua/bán chủ động. Khối ngoại ròng 20 phiên chia cho tổng GTGD khớp lệnh + thỏa thuận (netVal của nguồn gồm cả thỏa thuận), kẹp trong [-1, 1].

## Hạn chế
CMF là xấp xỉ; vòng quay theo vốn hóa; rổ hiện tại (thiên lệch sống sót) và không có thành phần ngành theo thời điểm; nhóm nhỏ nên N thấp; adClose do VNDirect điều chỉnh, benchmark là chỉ số giá; lịch sử niêm yết suy ra từ dữ liệu giao dịch. Với ngưỡng 100 triệu/phiên, 15/20 mã đủ điều kiện; nhóm phân ngành chỉ 2–5 mã nên phần trăm nội bộ phân ngành thường null (N<3). Vốn hóa tuần thiếu ở nguồn (vd 2024-W13) mang giá trị tuần trước tối đa 2 tuần.

## Rổ mã
20 mã của `data/power-financials.json` (nhóm theo file đó) + `extra_tickers` trong config, mỗi mã ghi căn cứ phân nhóm: SJD, DRL, GHC (thủy điện, thêm 11/12/2026, đủ ngưỡng thanh khoản). Các mã điện khác đã kiểm (VPD, HNA, TBC, KHP, NED, SBH, ISH, BSA, HPD...) dưới ngưỡng 100 triệu/phiên nên chưa thêm.
