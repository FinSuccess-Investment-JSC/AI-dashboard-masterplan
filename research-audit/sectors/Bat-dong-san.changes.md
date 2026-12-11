# Bat-dong-san: thay đổi đợt 2 (11/12/2026)

Phạm vi: worktree `wt-research-audit`, chưa commit. Playwright cổng 8925, 1440x900, `?lazy=0`.

## Đo trước / sau
| | Trước | Sau |
|---|---|---|
| Chart tổng (manifest) | 117 (mt1 7, mt2 47, mt14 48, mt15 15) | 117 (giống hệt từng tab) |
| Lỗi console / pageerror | 0 | 0 |
| Chart đổi số điểm | | Giao dịch Bộ XD (Chu kỳ) 16 -> 19; FDI theo ngành 2 -> 9; FDI năm 2 -> 7; FDI tháng 2 -> 36 |
Ảnh: `shots/Bat-dong-san-{before,after}-{buc-tranh,chu-ky}.png`; manifest `shots/Bat-dong-san-manifest-{before,after}.json`.

## Finding -> trạng thái
| Finding | Trạng thái | Chi tiết |
|---|---|---|
| RE-01 (proxy tín dụng 46,7%) | partial | Không đổi chuỗi/chart. Ghi vào mapping `no_source_chart_reason` và config. Thêm chart gốc cùng chuỗi vào Bức tranh và đổi nhãn hiển thị cần sửa `sector-cycle.js` / thêm chart: handoff |
| RE-02 (Chu kỳ thiếu bằng chứng thật) | not-fixed | Cần thêm chỉ báo tồn kho/hấp thụ/giá; `data/cycle/SCHEMA.md` giới hạn 4-8 chỉ báo và đã đủ 8, thay chỉ báo = bỏ series. Handoff điều phối |
| RE-03 (txn thiếu Q3/2024, Q3/2026) | fixed | `re_txn_q.json`: thêm 2023Q3=121.000 (WiData; khớp 29.700+91.200=120.900), 2024Q3=141.363 (moc_quarterly; WiData 121.000 trùng), 2026Q3=92.004; chạy lại builder. n YoY: 12 -> 14 (npat), p_adj lệch 0,00063/0,0016 -> 1,0, vẫn insufficient. Q2/2024 150.876 vs 150.785: CONFLICT, giữ |
| RE-04 (TPDN hai phiên bản) | not-fixed (CONFLICT) | WiData vs HNX, không có căn cứ chọn; giữ cả hai, ghi trong `transform_note` và mapping |
| RE-05 (GDP BĐS hai phiên bản, chart 11 quý) | not-fixed (CONFLICT) | Hai vintage lệch 1-3% ở mọi quý 2024-2025 (86.991 vs 85.914...). Không nối lịch sử Wi vào chart vì tạo bước nhảy giả ở YoY |
| RE-06 (hợp nhất vs cổ đông mẹ) | fixed (nhãn) | re-finance.js: "LNST hợp nhất", sub-title ROE nói rõ; chưa thêm tùy chọn npat_parent (đổi số chart) |
| RE-07 | fixed | bds-02: "Mốc so sánh", ghi đỉnh 2022Q2 282.097 |
| RE-08 | fixed | −9% QoQ, −6% YoY (CBRE), Q4/2025 −13% (90 -> 78); thêm hàng hấp thụ HCM 73% -> 45% |
| RE-09 | not-fixed | cùng lý do RE-02 |
| RE-10, RE-12, RE-20 | not-fixed | cần sửa `sector-cycle.js` (dùng chung): handoff |
| RE-11 | fixed | bds-03 và insight chCpiHousing đổi sang tên tab hiện tại |
| RE-13 | not-fixed | `valuation-backtest.js` dùng chung: handoff |
| RE-14 | fixed | FDI, thép, lãi vay mua nhà: bỏ khẳng định không số; Q4 > Q3 đếm động từ chuỗi hiển thị |
| RE-15 | fixed | Nối lịch sử FDI từ `data/realestate-wi-data.js` (kỳ trước điểm đầu của số công khai; kỳ trùng giữ số công khai). refi rate: Wi chỉ từ 2024-01, không có thêm lịch sử. Xi măng: không có dữ liệu thêm |
| RE-16 | not-fixed | Số gõ cứng và price_unit HN Q1/2026 cần bản gốc CBRE (không thu thập mới) |
| RE-17 | fixed | bds-35: +11,69% YTD / +16,81% YoY tự tính, số báo chí giữ trong ngoặc |
| RE-18 | not-fixed | Tin trễ cần dữ liệu mới; xóa link `catalyst-board.css` có thể đổi hiển thị, để điều phối quyết |
| RE-19 | fixed | `fin_exceptions` thêm KDH và TCH |

## Thay đổi cụ thể
- `scripts/cycle_configs/re.py`: `source_chart` + `transform_note` cho 5/8 chỉ báo (`adv_customers` -> `re-fin-advance-host` / `re-fin-advance` mt14 (dựng động; phụ `chBacklogCover` bds-53), `txn` -> `chMocTx` bds-07, `bond_issuance` -> `chBondIssuance` bds-28, `gdp_re` -> `chGdpRe` bds-04, `bond_late` -> `chBondLate` bds-30); `credit_other`, `yield10y`, `eligible` không có chart gốc (lý do trong mapping). KDH/TCH vào `fin_exceptions`; ghi chú txn cập nhật. Builder chưa chép `source_chart`: điều phối build lại.
- `data/raw/cycle/re/series/re_txn_q.json`, `data/cycle/re.json|js` (qua builder).
- `Bat-dong-san/index.html`: bds-02, bds-03, bds-35; thêm `<script src="../data/realestate-wi-data.js">` (chưa có `?v=`, chạy prepare_release).
- `Bat-dong-san/app/realestate-dashboard.js`: nối FDI, 4 insight, hàm `q4note`.
- `Bat-dong-san/app/re-finance.js`: nhãn LNST hợp nhất.
- `tests/test_cycle_re.py`: cập nhật kiểm Q3/2023-24-26, thêm test `source_chart` tồn tại trong trang, test KDH/TCH.
- `research-audit/mapping/re.json` (8 chỉ báo, backtest sao chép từ validation), `research-audit/content/Bat-dong-san.md`.

## Logic kinh tế đã hiệu chỉnh
- Fundamentals (bàn giao, backlog) tách khỏi giá cổ phiếu/định giá ở bds-02.
- "Giá quay đầu" hạ thành một quan sát có mix-effect; thép, FDI, lãi vay mua nhà: từ khẳng định sang giả thuyết/nêu giới hạn dữ liệu.

## Kiểm thử
`node --check` realestate-dashboard.js, re-finance.js; pytest test_cycle_re/test_re_explorer/test_re_infra/test_re_map/test_realestate_policy/test_cycle_research: 113 passed; manifest trước/sau 117 = 117, 0 lỗi. Chart insight `.chart-insight` không hiển thị khi chạy (đã bị ẩn bởi lớp khác), nên câu `q4note` chưa kiểm bằng mắt.

## Handoff
- `sector-cycle.js`: cột `p` ẩn khi insufficient (RE-20); ghi chú n=11, 4/11 ngoài BCTC, VHM chi phối (RE-10); đường "ngoại trừ VHM" (RE-12).
- `valuation-backtest.js`: ngày as-of cạnh P/E, P/B và ghi "trailing, VHM ~73%" (RE-13).
- `data/cycle/SCHEMA.md`: nới 4-8 chỉ báo để thêm tồn kho, hấp thụ HN, giá HN (RE-02/09); dữ liệu nguồn có trong `moc_quarterly.json`, `hn_series.json`.
- Builder chu kỳ: chép `source_chart`, `transform_note`; chạy lại `prepare_release.py` để gắn `?v=` cho script realestate-wi-data.js.
- `data/realestate-market/hn_series.json` price_unit Q1/2026 (RE-16) cần đối chiếu CBRE.

## Limitation
Không kiểm bằng mắt câu mới trong chart-insight; ảnh after chỉ chụp 2 tab.

## scorecard_after
| Mục | Trước | Sau | Bằng chứng |
|---|---|---|---|
| Nhất quán dữ liệu | 12 | 14 | RE-03/06/07/17 sửa; RE-04/05 còn CONFLICT |
| Logic kinh tế | 13 | 14 | RE-08, RE-14, tách fundamentals/giá |
| Insight đầu tư | 13 | 13 | thêm hàng hấp thụ HCM; chưa thêm chỉ báo mới |
| Bức tranh x Chu kỳ | 6 | 8 | 5/8 chỉ báo có source_chart (chưa hiển thị tới khi build lại); RE-01/02/09 còn |
| Quant | 5 | 5 | txn n tăng nhưng vẫn insufficient; không sửa kiểm định |
| Viz | 4 | 4 | FDI 2 -> 7/36 điểm; không đổi layout |
| Cross-tab | 3 | 4 | tên tab cũ đã sửa |
Tổng: 56 -> 62.


## Vòng 3

- RE-01/02/09: skip (cần sửa sector-cycle.js / SCHEMA 4-8 chỉ báo).
- RE-04, RE-05: skip CONFLICT (WiData vs HNX; hai vintage GDP), giữ nguyên.
- RE-10/12/20, RE-13: skip (sector-cycle.js, valuation-backtest.js dùng chung).
- RE-16: skip (cần đối chiếu bản gốc CBRE, dữ liệu mới).
- RE-18: skip (tin trễ cần dữ liệu mới).
- Builder chu kỳ `re`: đã có source_chart/transform_note; `--check` OK, không cần chạy lại.
- Tinh gọn chữ: không làm (không có chỗ details/tooltip an toàn).
- File sửa: không có.
