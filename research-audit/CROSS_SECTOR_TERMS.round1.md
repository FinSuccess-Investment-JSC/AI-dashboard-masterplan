# Kiểm thuật ngữ liên ngành (draft, chỉ đọc) — 10/12/2026

Phạm vi: Chu kỳ 25 ngành (`assets/sector-cycle*.js`, `scripts/cycle_engine.py`, `sector_cycle_build.py`), Điện (`Dien/app/power-cycle*.js`, `build_power_cycle.py`), Sector-Intelligence (`si-*.js`, `build_sector_intel.py`), `data/valuation-backtest` (kể cả `rs.json`), hub. `catalyst-board.js` và `valuation-history-chart.js`: chỉ liên quan ở mục Valuation Percentile; hub `index.html` không định nghĩa thuật ngữ nào trong phạm vi này. Chi tiết: `terms.findings.json` (T01-T15).

## 1. Kết luận chính
1. **Excess return có 4 công thức** (hiệu số đ.p., tỷ số, hiệu net NAV, hiệu log) dưới cùng chữ "vượt/kém/relative return"; UI SI nói "trừ" nhưng code chia (T01).
2. **Cơ sở giá lệch và nhãn sai**: rổ Chu kỳ/SI dùng `adClose` (đã cộng cổ tức tiền) nhưng ghi "price return"; backtest định giá loại cổ tức; benchmark luôn là VN-Index giá, không có VNAllshare/TR (T02, T15).
3. **Điện không cùng chuẩn với 25 ngành**: ngưỡng cố định 1%, confirm 2, không có "Ổn định", "Chưa rõ pha" = dao động nhỏ; 25 ngành: vùng chết 0,5xMAD, "Ổn định", "Chưa rõ" = thiếu số (T03).
4. **Percentile định giá có 3 định nghĩa** (SI harmonic EW 260 tuần gồm t, không PIT; Backtest Σvốn hóa/ΣLNST 60 tháng trước t, PIT; chart mã trung vị 5 năm) (T07).
5. **Ranking/Rotation không so được với nhau** (tuần/tháng, 28/24/25 ngành, EW/CW, cửa sổ khác) và trong SI có hai "RS" (T09, T10).

## 2. Bảng định nghĩa hiện tại và đề xuất chuẩn

| Thuật ngữ | Đang có (file:dòng) | Khớp? | Định nghĩa chuẩn đề xuất | Nơi lệch |
|---|---|---|---|---|
| Relative Strength (RS) | SI: `rs_score` = tổ hợp percentile liên ngành 4/13/26/52W trọng số .25/.35/.25/.15 (`build_sector_intel.py:36`) và relative return 1 cửa sổ do người dùng chọn (`si-core.js:149`); RS module: rank 0-100 của M12-1 log, tháng (`valuation_rs.py:525`); Chu kỳ: tỷ số rổ/VN-Index gốc 100 (`sector-cycle.js:259`) | Không | "RS score (SI)": 0-100, tuần. "RS 12-1 (Backtest)": 0-100, tháng, bỏ 1 tháng cuối. "Đường RS (Chu kỳ)": tỷ số gốc 100. Luôn kèm [tần suất, vũ trụ N, trọng số, benchmark] | T09, T10 |
| Excess Return | hiệu số đ.p. (`sector-cycle-core.js:71`); tỷ số (`build_sector_intel.py:433`); hiệu net (`METHODOLOGY.md:165`); hiệu log (`valuation_rs.py:525`) | Không | Excess = R_ngành - R_VN-Index (điểm %) cùng cửa sổ, cùng cơ sở giá. Tỷ số chỉ dùng cho đường RS | T01 |
| Earnings Momentum | g3 và d của chỉ báo vận hành (`cycle_engine.py:164-167`); fundamental score SI; B = LNST yoy >=70% mã (`build_power_cycle.py:574`) | Không (3 khái niệm) | Tách "Operating momentum" (tháng, g3 & d) và "Earnings confirmation" (quý, LNST cổ đông mẹ yoy) | T11 |
| Liquidity / ADTV | SI: median 13 tuần >=0,2 tỷ (`build_sector_intel.py:29-30`); Chu kỳ & Backtest: median 60 phiên >=1 tỷ (`cycle_research.py:429`, `METHODOLOGY.md:32`) | Không | "Rổ thanh khoản" = median 60 phiên >=1 tỷ/phiên; SI gọi "đủ điều kiện (ADTV>=0,2 tỷ)". Ghi ngưỡng trên chip | T08 |
| Market Breadth | SI: %MA10/%MA40/%vượt benchmark 13W/median rel 13W, >=3 mã; RS module `breadth: None`; Chu kỳ: không có | Chỉ SI có | "% mã trên MA (tuần)" chỉ ở SI; nơi khác ghi "không có" | T11 |
| Valuation Percentile | SI 260 tuần gồm t, harmonic EW, không PIT; Backtest 60 tháng trước t, mid-rank, đủ 60/60, PIT (`METHODOLOGY.md:164`); chart mã median5 (`valuation-history-chart.js:3`) | Không | Chuẩn = Backtest (PIT, cap, 60T trước t). SI/Chart gắn nhãn "chưa PIT" | T07 |
| Cycle Phase | 5 giá trị: Phục hồi/Mở rộng/Giảm tốc/Suy giảm + Ổn định (vùng chết) + Chưa rõ (`cycle_engine.py:126-138`); Điện: 4 pha + Chưa rõ, không Ổn định (`power-cycle-core.js:37`); mode momentum: Tăng tốc/Ổn định/Chậm lại | Không | Giữ 4 pha cho mode cycle; "Ổn định" = |d|<=db_d; "Chưa rõ" = thiếu số; momentum giữ nhãn riêng, tooltip phân biệt | T03, T04, T05 |
| Deadband | 25 ngành: k=0,5xMAD expanding, min_n 12 (`cycle_engine.py:92`); Điện: không có | Không | Một engine cho mọi ngành; cho phép config ghi đè k, floor và hiện trên UI | T03, T04 |
| Phase confirm / lag d | confirm 2/3/4; lag d 1/3/6 tháng (`cycle_configs/*.py`) | Không công khai | Hiện "so với N tháng trước, xác nhận M kỳ" trên thẻ pha | T04 |
| Leading Indicator | role = dẫn dắt/đồng thời là giả thuyết, lag kiểm định lại (`agri.py:14`, `sector_cycle_build.py` Newey-West+Holm) | Khớp trong Chu kỳ | Giữ: "Dẫn dắt" chỉ khi kiểm định lag đạt (verdict) | không lệch |
| Forward Return | SI 1/4/13/26 tuần, phí 25+15bps; Backtest 1/3/6/12/24 tháng, phí 0,15+0,15+0,1%; Chu kỳ post1/3/6 tháng không phí | Không | Ghi [horizon, mốc vào, phí, benchmark] trên mọi bảng forward | T13 |
| Benchmark | VN-Index giá (mọi nơi); EW ngành tùy chọn ở SI; VNAllshare/TR chưa có (`power_backtest_bench.py:13`) | Khớp mặc định, nhãn lệch | Mặc định VN-Index giá; rổ = price return loại cổ tức tiền; TR chỉ phụ, cờ mismatch | T02, T15 |
| Data freshness (asof) | giá 2026-12-09; asof.op 2026-09..2026-11; SI W49 | Trộn kỳ | Hiện "kỳ cuối chỉ báo vận hành" + cờ cũ | T12 |

## 3. 4 pha có bị áp khuôn không?
- Có áp khuôn một phần: mọi ngành mode `cycle` dùng chung biến đổi `yoy3m`, deadband k=0,5xMAD, cùng quy tắc dấu g/d. Config riêng (`band_g`, `band_d`) chỉ là fallback 12 tháng đầu (`cycle_engine.py:117-118`), không ngành nào khai deadband riêng (0/27 file config).
- Cơ chế riêng có thật: 7 ngành `momentum` (agri, beer, dairy, pharma, retail, sugar, telecom) không ép 4 pha (`sector_cycle_build.py:122`); lag d và confirm khác nhau theo ngành.
- Điện là ngoại lệ chưa đồng bộ engine (T03).

## 4. Sector Ranking/Rotation
Không so cùng điều kiện: SI tuần 28 ngành EW/FF-CW cửa sổ 4-52W; RS module tháng 24 ngành cap RS 12-1; rổ Chu kỳ EW tháng/quý. Chỉ so được trong từng module. Đề xuất nhãn bắt buộc (T10), không gộp, không bỏ chart.

## 5. Thứ tự sửa gợi ý (đều cục bộ, giữ chart)
1. Sửa nhãn (T01 chữ si-specs.js:112, T02 chữ sector-cycle.js:856, T05, T06, T08, T09, T13, T14): thay chữ/tooltip, không động dữ liệu.
2. Ghi chú PIT/không PIT cho Valuation Stretch SI (T07).
3. Đồng bộ engine Điện (T03) cần chạy lại build, làm riêng và so sánh trước/sau.
