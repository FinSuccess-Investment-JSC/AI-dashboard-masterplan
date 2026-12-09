# INDUSTRY CYCLE ROLLOUT — Master plan (10/12/2026)

Nhánh `industry-cycle-rollout`, worktree `D:/Github/Repo-phan-tich-nganh/wt-cycle-rollout`. Chuẩn vàng: tab **Chu kỳ ngành của Điện** (`Dien/app/power-cycle.js`, `power-cycle-core.js`, `power-cycle.css`, `scripts/build_power_cycle.py`, `run_power_cycle_research.py`, `cycle_engine.py`, `cycle_research.py`, `data/power-cycle*.json`). Không sửa giao diện/logic Điện ngoài việc rút phần dùng chung khi an toàn.

Tiến độ: `INDUSTRY_CYCLE_PROGRESS.json` (nguồn sự thật), `INDUSTRY_CYCLE_CHECKPOINT.md`, `INDUSTRY_CYCLE_DATA_GAPS.md`, `INDUSTRY_CYCLE_QA_REPORT.md`.

## Kiến trúc dùng chung

```
scripts/cycle_engine.py, cycle_research.py     (đã có, hàm thuần; KHÔNG đổi hành vi, chỉ thêm)
scripts/sector_cycle_build.py                  builder chung: config -> data/cycle/<key>.json/.js
scripts/sector_cycle_research.py               rổ cổ phiếu, thanh khoản, backtest -> data/cycle/<key>-research.json/.js
scripts/cycle_configs/<key>.py                 cấu hình riêng từng ngành (CONFIG) + adapter dữ liệu
assets/sector-cycle.js / .css                  UI chung (bản gốc), chép vào <Trang>/app/ khi release
data/cycle/SCHEMA.md                           hợp đồng dữ liệu (xem dưới)
tests/test_sector_cycle*.py, tests/sector-cycle.test.cjs
```

## Hợp đồng dữ liệu (superset của schema Điện)

`window.SECTOR_CYCLE[key]` = cấu trúc `window.POWER_CYCLE` hiện có (config, phases, vn_index, views, view_order, weekly_prices, ticker_group, dividends, asof, meta; views[vk] gồm label, tickers, fin_tickers, fin_excluded, op{rows[{p,v,g,d,phase,regime,signal,known}]}, fin[], basket[], rebalance[], events[]) CỘNG:

- `schema: "sector-cycle/1"`, `key`, `page`, `label`, `benchmark`.
- `mode`: `"cycle"` (có pha Phục hồi/Mở rộng/Giảm tốc/Suy giảm) hoặc `"momentum"` (ngành tăng trưởng cấu trúc: chỉ động lượng vận hành, không ép 4 pha). Lý do ghi ở `meta.mode_reason`.
- `indicators[]`: `{id,label,unit,freq:'M|Q|D',source,source_url,role:'leading|coincident|lagging',direction:+1|-1,transform:'level|yoy|yoy3m|mom|index',season:bool,views:[vk],status:'actual|partial|proxy',known_lag_days,formula?,note,rows:[{p,v,known}]}`. 4–8 chỉ báo có logic kinh tế; chỉ báo tổng hợp phải có `formula` tái lập được.
- `drivers[]`: chuỗi Economic driver → Volume/ASP/Input cost → Margin → Earnings: `{id,stage,label,text,indicators:[id]}`.
- `validation`: kiểm định chỉ báo → doanh thu/LNST/biên (quý): `[{indicator,target,lag_m,corr,n,ci95,p,p_adj,verdict:'supported|weak|insufficient'}]`, lag riêng từng chỉ báo, Newey-West/HAC khi chồng lấn, hiệu chỉnh kiểm định bội.
- `data_quality`: `{indicators:{id:{status,first,last,n,gaps}},notes[]}`; thiếu là `null`, không 0, không nội suy.

`window.SECTOR_CYCLE_RESEARCH[key]` = cấu trúc `POWER_CYCLE_RESEARCH` (daily_dates, daily_vnindex, tickers_daily, views[vk]{chart{ew,liq,liqw_price,liqw_total…}, rebalance_summary, contrib, valuation…}, assumptions, cost_note, data_quality, survivorship). Backtest theo pha: 1/3/6/12 tháng, mean/median/excess/win rate tuyệt đối & tương đối/MDD/vol/n/n chu kỳ độc lập/CI bootstrap khối/ổn định giữa các giai đoạn/HAC/walk-forward; ba rổ: equal-weight, free-float (nếu có), liquidity-adjusted (GTGD trung vị 60 phiên ≥1 tỷ, ≥95% ngày có giao dịch, ≥120 phiên niêm yết, trần 30%/mã, giới hạn lệnh theo %GTGD, tái cân bằng quý). Ngành vượt VN-Index chủ yếu nhờ mã kém thanh khoản → ghi rõ "không khả thi đầu tư". Không đủ bằng chứng → `verdict: "insufficient"`, UI hiện "Chưa đủ bằng chứng", KHÔNG tạo win rate.

## Quy tắc cứng

- Không số giả/hardcode win rate; thiếu = `null`. Không look-ahead (mọi chỉ báo có `known`: ngày thông tin thực sự công bố). Không ghép chuỗi khác định nghĩa. Không dùng dự báo làm số thực tế. Mỗi chuỗi có nguồn, đơn vị, định nghĩa, ngày công bố.
- Dữ liệu từ 2015 trở đi nếu tin cậy; cập nhật tới kỳ mới nhất thực sự đã công bố 2026.
- Nguồn Wi được dùng (AGENTS.md); WiData hiển thị theo `source-label.js`; không link ngoài trên trang.
- Pipeline idempotent, lỗi giữ file cũ, không ghi đè bằng dữ liệu trống.
- UI: ngôn ngữ thiết kế Điện (FISC), chart-first, ít chữ, tiếng Việt, light/dark, 1440 và 390 không tràn ngang. Quy tắc DESIGN_RULES.md, DASHBOARD_WORKFLOW.md (chú thích chart, phân loại dữ liệu, QA).
- Git: mỗi agent KHÔNG chạy `git commit/push/rebase/checkout`, KHÔNG `prepare_release`, KHÔNG sửa file dùng chung (DASHBOARD_WORKFLOW.md, updates/registry.json, data/site-release.json, `.gitlab-ci.yml`, `scripts/ci_*.sh`, các file INDUSTRY_CYCLE_*). Chỉ ghi file của ngành mình: `scripts/cycle_configs/<key>.py`, `data/cycle/<key>*`, `data/raw/cycle/<key>/*` (dữ liệu thô tải thêm), `tests/test_cycle_<key>.py`, và `<Trang>/index.html` + `<Trang>/app/*` thuộc ngành (chỉ thêm tab Chu kỳ, không xóa gì). Điều phối viên (main session) commit, rebase, release, MR.
- Báo cáo agent: ngắn, tiếng Việt, gồm: file đã ghi, số chỉ báo/chuỗi mới (kèm nguồn), kết quả backtest (hoặc "chưa đủ bằng chứng" + lý do), blocker, kết quả test/QA trình duyệt, ghi chú phương pháp.

## Quy trình mỗi ngành (DISCOVER → … → CHECKPOINT)

1. Đọc `data/cycle/SCHEMA.md`, `scripts/cycle_configs/steel.py` (pilot) và cấu hình Điện.
2. Nghiên cứu bản chất chu kỳ (chuỗi kinh tế, ai trả tiền, volume/ASP/cost/margin, biến dẫn dắt, độ trễ).
3. Tìm/tải dữ liệu (trong repo trước: `data/`, `data/raw/*`, WiData qua hook `scripts/wi_capture.py`; sau đó nguồn công khai VN/quốc tế). Ghi `data/raw/cycle/<key>/`.
4. Viết `scripts/cycle_configs/<key>.py` → chạy builder + research → `data/cycle/<key>.*`.
5. Gắn tab vào trang, kiểm thử Playwright (1440 sáng/tối, 390), `python -m pytest`, so số liệu thô với JSON.
6. Báo cáo; điều phối viên cập nhật progress/QA/gaps.

## Thứ tự ưu tiên

A (dữ liệu tốt, chu kỳ rõ): Thép, Cảng biển, Hàng không, Vận tải biển, Dầu khí, Phân bón, Nhựa, Đường, Chăn nuôi, Dệt may, Ô tô, Xây dựng, VLXD, BĐS, BĐS KCN. B (cần dữ liệu niche): Xút-clo, Cao su, Nông nghiệp, Cá tra, Tôm, Bán lẻ, Ngân hàng. C (ít chu kỳ → chế độ `momentum`): Sữa, Bia, Dược, Viễn thông.

Ngoài phạm vi (ghi lý do ở PROGRESS.json): Bảo hiểm, Chứng khoán (dashboard riêng), Thủy sản (stub), Đầu thầu, Đầu tư công, duong, Masterplan.
