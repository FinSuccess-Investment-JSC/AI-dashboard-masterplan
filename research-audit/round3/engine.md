# Vòng 3: Cycle engine và config (chủ sở hữu engine)

Ngày 11/12/2026. Worktree wt-research-audit. Không commit. Không thu thập dữ liệu mới.

## Mục backlog -> trạng thái

| Mục | Trạng thái | Ghi chú |
|---|---|---|
| Q-02 nhãn rổ adClose vs VN-Index (giá) | done | `CONVENTIONS` nêu rổ dựng từ adClose (lợi suất gần tổng, không phải price return thuần), VN-Index là chỉ số giá, so rổ với VN-Index lệch có lợi cho rổ phần cổ tức tiền. SCHEMA.md ghi lại. Nhãn "price return" ở `sector_cycle_research.py` giữ vì backtest pha tính trên price return thật (cycle_research basis price). |
| hac_t bậc tự do | done | Hàm mới `hac_p` (thay `hac_t`+t(n-2) trong `validate`): phương sai x n/(n-2), t với df hiệu dụng = max(2, floor(n/(lag+1)) - 2). Mô phỏng H0 iid 3000 lần: bác bỏ 4,1/6,2/4,1/5,9% tại n=16/24/27/40 (bản cũ 14,7/11,4/11,8/10,1%). Item có thêm `hac_df`. `hac_t` giữ nguyên (test và SI dùng). |
| event A/B và early_vs_wait trừ phí | done | `ce.EVENT_COST` (mua 0,35%, bán 0,45%). Thêm khóa `ret_net`/`excess_net_pp` (post1/3/6), `early_net`/`wait_net`/`diff_pp_net`/`cost`, `hold_net`/`reduce_net`/`diff_pp_net`. Khóa gộp phí cũ giữ nguyên bit-for-bit. Áp cả `build_power_cycle.py` (chỉ thêm khóa; so với bản trước: 0 khác biệt ngoài khóa mới, logic pha Điện không đổi). |
| Seafood TS-02 | skip (UI) | hiển thị đường shrimp_export_value cạnh op cần `sector-cycle.js`. Phần config: `mode_reason` nêu pha Tôm là chu kỳ CẦU của cả ngành (Tôm 37-43% kim ngạch), note `seafood_export_total` cảnh báo có thể lệch với chuỗi tôm riêng (T01/T13, không hard-code số). |
| TS-06 | done | note `soymeal_usd` và text driver `d_cost`: 50-70% -> khoảng 84% giá thành cá tra (pg-502, Funan 05/2026), tôm chưa có số riêng. Rổ chFeedIdx 0,15 bột cá nằm ở Ca-tra JS: handoff. |
| TS-10 | done qua mapping | `transform_note` định nghĩa HS (us_pang_fillet, us_shrimp) đã có trong config từ mapping; thêm sửa note "xuất xứ Việt Nam" (F12). |
| TS-11 | partial | `pang_fry_price` lag_range [0,6] -> [0,9]. Mục tiêu "giá cá NL yoy t+k" skip: `TARGET` trong `assets/sector-cycle-core.js` (dùng chung) không có nhãn cho mục tiêu mới, thêm sẽ hiện nhãn trống. Handoff. |
| TS-12 | done | op `pang_raw_price.resolution` {step 1, step_pct_of_last 0,0286, band_g 0,03} xuất ra JSON; note chỉ báo nêu bước làm tròn ~ band_g. Cờ "lặp" không còn gắn trên chuỗi làm tròn thô (xem TX-19). UI chưa đọc `resolution`: handoff. |
| TS-15, F13, T10 | done | `series()` seafood gắn `flag` cho tháng chưa chốt: 2026-11 (pang_export ước tính, shrimp_export sơ bộ) và mọi tháng shrimp_export không phải số công bố (đọc từ `data/shrimp/vn_exports.json` data_status). Số giữ nguyên, không nội suy. Chỉ báo không điều khiển pha nên pha không đổi. |
| TS-18 | done | `validation.by_ticker` (seafood, auto): `item.by_ticker` = corr mô tả từng mã tại lag đã chọn (n < 8 -> null). Chỉ mô tả, không p. |
| steel dynamic:true | done | th-rb-29, th-30, th-rb-27, th-rb-28, th-rb-21 (6 spec) thêm `dynamic: true` (đều có `tab: mt2`). id kiểm thật: cả 5 id nằm trong `Thep/app/steel-*.js` (K.card id), không có id sai. Kết quả Playwright: liên kết thuận hiện 3/5 -> 5/5 ở Chu kỳ Thép khi tải lạnh. |
| VLXD dynamic:true | done | xd-asph-dem, xd-cement-coal, xd-glass-fuel, xd-glass-demand (cùng cơ chế panel() ghép 'xd-'+id). |
| Dược import_api_usd | done | source_chart chỉ còn `duoc-p-api` (dynamic, khớp 106/106); bỏ `pm-duoc-m-142` (lệch 27/94, vintage khác) khỏi danh sách vì cycle-link ưu tiên phần tử đầu có trong DOM nên chart lười luôn rơi về 142. Thêm `dynamic` cho `duoc-p-origin` (import_api_china_share). Liên kết thuận Dược: 5/6 -> 6/6. |
| chloralkali note r(LNST) | done | Tính lại bằng builder: bỏ 2021Q2-2023Q1 (n=19): r(LNST) 0,18 (xút) và 0,20 (P4), r(doanh thu) 0,44 và 0,45. |
| SUG-06 min_base npat_yoy | done | `validation.npat_min_base` (sugar = 10 tỷ): bỏ quý nền LNST < 10 tỷ khỏi mục tiêu npat_yoy (2020Q2 nền 3,2 tỷ, +9094%). Chỉ áp kiểm định; số hiển thị ở fin giữ nguyên (không đổi metric_kind vì UI gán chữ "nền LNST <= 0"). Opt-in, ngành khác không đổi. |
| SUG-17 known 2026Q3 | skip | `fin_gm_q` (known 2026-11-14) chỉ có trong raw, không là chỉ báo trong config/JSON; không có gì để thống nhất. |
| VT-08 kiểm định sai phân | done | `validation.diff_check` (ship): `item.diff` = corr sai phân quý-quý; supported mà sai phân ngược dấu hoặc |r|<0,3 thì ghi chú và `diff_robust=false`; verdict không đổi. Bỏ giai đoạn Hormuz: không làm (cần định nghĩa giai đoạn, regime_flags đã có `stress` cho độ nhạy trong research). |
| TX-19 cờ lặp chuỗi làm tròn thô | done | `cycle_adapters._coarse_resolution`: không gắn "lặp đúng số tháng trước" khi trung vị |thay đổi tháng| <= 3 bước làm tròn. Cờ MAD giữ nguyên. Chuỗi giá phẳng thật (vd thép CB300 14,21) vẫn bị gắn cờ (có test). |
| F06 Auto nhãn Ổn định bỏ qua g3 | partial | Không đổi luật pha (đổi nhãn toàn 25 ngành, cần quyết định). Thêm `op.rows[].stable_level` ('up'|'down') cho hàng stable mà |g3| vượt vùng chết g; UI chưa đọc. |
| F05 Auto VEA chi phối validation | done (phần dữ liệu) | `by_ticker` bật cho auto: corr từng mã (HAX, SVC, CTF, TMT, VEA). |
| CS-03 metric xác nhận Cao su (GVR) | skip | Đổi `metric_kind` sang 'gross' làm `assets/sector-cycle-core.js:106` in sai câu "nền LNST <= 0 nên dùng lợi nhuận gộp". Cần sửa UI trước. `npat_yoy_ex_top` và `top_share` đã có sẵn trong JSON. |
| RE-02/09 thêm chỉ báo tồn kho/hấp thụ/giá HN | skip | SCHEMA và test giới hạn 4-8 chỉ báo; cần quyết định nới giới hạn và đổi test. Dữ liệu moc_quarterly/hn_series có trong repo. |
| Builder chép source_chart/transform_note (agri, beer, oil, kcn, port, ...) | đã có | `cycle_link_merge.py --check` toàn 25 key = 0 khác biệt (exit 0). Builder đã chép hai khóa, build lại 25 key đưa vào JSON. |
| Điện T03 / F-10 / F-02 / F-03 | skip | Đợi người dùng quyết (ngưỡng pha cố định 1%); không đổi logic pha. |
| TS-03/04, soymeal IMF vs CBOT, JKM, GSO vs EVN, crack/Dubai, XC-05/07 | skip | CONFLICT cần người dùng chọn nguồn. |
| Các mục UI (sector-cycle.js, cycle-link.js, valuation-backtest.js, peer-valuation.js) | skip | Ngoài sở hữu, xem Handoff. |

## Tác động lớn cần biết (hac_p)

Số cặp `supported` trên 25 key (660 cặp): 91 -> 23 sau khi sửa bậc tự do. Chỉ còn các cặp tương quan mạnh (vd xút/P4 chloralkali 6/6, hàng không 4, bia IIP đồ uống 1, thủy sản 2). Đây là hệ quả của p cũ bác bỏ H0 quá nhiều (audit Q-04 đợt 1), không phải lỗi dữ liệu. Chữ cứng ở trang/config nêu "supported" cần rà: đã sửa note `ore_spot` (thép); chữ ở UI/trang ngành do agent ngành rà (handoff). Danh sách cặp trước/sau: `git diff HEAD -- data/cycle/<key>.json` (validation.items).

## File đổi (trước -> sau)

- scripts/cycle_engine.py: + `EVENT_COST`; `path_stats(..., cost=None)`, `early_vs_wait(..., cost=None)` (tham số tùy chọn, mặc định không đổi hành vi).
- scripts/sector_cycle_build.py: `hac_p`, `diff_check`, `add_by_ticker`, `target_series(npat_min_base)`, EVENT_COST vào events, `stable_level`, `resolution`, CONVENTIONS/method chữ mới.
- scripts/cycle_adapters.py: `_coarse_resolution` + `flag_outliers`.
- scripts/build_power_cycle.py: chi phí sự kiện (chỉ thêm khóa). data/power-cycle.json|js, power-cycle-research.json|js dựng lại.
- scripts/cycle_configs: auto (by_ticker), chloralkali (note), construction_materials (dynamic x4), pharma (source_chart, dynamic), seafood (flag, note, lag_range, resolution, by_ticker, driver text), ship (diff_check), steel (dynamic x6, note), sugar (npat_min_base, note).
- data/cycle/*.json|js (25 key) dựng lại bằng builder; data/cycle/*-research.json|js (25 key) chạy lại `sector_cycle_research.py`; data/cycle/SCHEMA.md: mục "Khóa bổ sung vòng 3".
- tests/test_cycle_round3.py: 8 test mới.

## Kiểm thử

- `python -m py_compile` 3 file engine: ok. Không sửa JS nên không cần node --check; `node tests/cycle-link.test.cjs`, `power-cycle.test.cjs`, `sector-cycle.test.cjs`: đạt.
- `pytest tests/test_cycle*.py tests/test_sector_cycle*.py tests/test_valuation_cycle_join.py`: 391 passed, 1 skipped (+8 test mới trong test_cycle_round3.py). Lần chạy đầu có 1 lỗi `test_loader_and_copies_in_sync` do agent khác đang sửa `assets/cycle-link.js`, tự hết sau khi họ đồng bộ.
- `cycle_link_merge.py <25 key> --check` = exit 0. `sector_cycle_build.py <key> --check` OK (25 key đã build).
- Playwright Python (Chromium) 5 trang Thep, Duoc, Vat-lieu-xay-dung, Ca-tra, Van-tai-bien: 0 lỗi console/pageerror trước và sau; số canvas/card/bảng mỗi tab không đổi; liên kết thuận ở Chu kỳ: Thép 3/5 -> 5/5, Dược 5/6 -> 6/6, VLXD 7/7, Cá tra 5/6, Vận tải biển 3/3. Cổng 9102 bị bộ phân loại quyền từ chối khi mở `http.server`, nên đo bằng `page.route` phục vụ file từ đĩa trên origin giả `http://localhost:9102` (không mở cổng thật). Không có ảnh chụp.

## Handoff

1. UI chung (sector-cycle.js, sector-cycle-core.js): đọc `events[].*_net`/`early_vs_wait.diff_pp_net` (nếu muốn hiển thị sau phí), `views.*.op.resolution`, `op.rows[].stable_level`, `validation.items[].by_ticker|diff|diff_robust|hac_df`; thêm nhãn mục tiêu cho TS-11 (giá cá NL yoy t+k); CS-03 chữ cho `metric_kind='gross'` nền > 0.
2. Rà chữ cứng nêu "supported"/p_adj trong index.html và app/*.js các ngành (supported giảm 91 -> 23): agent từng ngành.
3. Ca-tra JS: rổ chFeedIdx (0,15 bột cá) so chPangFeedMix; TS-01 (Cà Mau vs shrimp50).
4. scripts/build_sector_smoothing_backtest.py:609,673 và build_sector_intel.py (Q-11): ngoài sở hữu.
5. `scripts/prepare_release.py` chưa chạy (cấm): hash ?v= các file data/cycle/*.js cần cập nhật khi phát hành.
6. Quyết định người dùng: F06 luật nhãn Ổn định; RE-02/09 nới giới hạn 4-8 chỉ báo; mức `npat_min_base` cho ngành khác ngoài Đường; chi phí sự kiện (0,15% + 0,2% spread + 0,1% thuế bán là giả định).
