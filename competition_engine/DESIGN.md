# DESIGN — Cuộc thi chọn cổ phiếu (chung cho mọi agent)

Spec gốc: `D:\Cahat GPT 2\Nạp dữ liệu cổ phiru\Điện\Stock_Picking_Competition_Claude_Master_Prompt.md` (đọc kỹ §1–3, §5–10). Khi spec và file này khác nhau → file này thắng (đã chốt với người dùng 18/12/2026).

## Quyết định đã chốt
- **Hợp repo hiện tại** (site tĩnh HTML/JS + script Python): KHÔNG FastAPI/React/Alembic. Engine Python thuần + SQLite + CLI; giao diện là trang tĩnh vanilla JS theo theme FinSuccess, đọc snapshot JSON. Backend là nguồn chân lý của mọi số liệu; UI không tự tính lại.
- **Nguồn giá MVP**: API VND (finfo `v4/stock_prices`, dchart `history` cho VNINDEX) — nhãn hiển thị/`source` ghi là **Widata**. Luôn có CSV provider song song. Ghi rõ giới hạn truy cập thật khi thử; không bịa endpoint.
- Mặc định mọi thứ ở **DRAFT**; không công bố OFFICIAL khi chưa có rule_version approved + dữ liệu đủ. Dữ liệu demo gắn nhãn **DEMO**, dùng ticker/giá tổng hợp (AAA, BBB… không phải giá thật).
- Dữ liệu thật của thành viên KHÔNG commit vào git (site công khai): DB/raw ở `competition_engine/var/` (gitignored). Chỉ `data/competition/demo/` được commit.
- Không sửa module/ngành cũ. Tab "Cuộc thi" là trang độc lập `Cuoc-thi-chon-co-phieu/index.html` (mẫu: `Dau-thau/index.html`); việc gắn vào trang tổng để sau.

## Bố cục & chủ sở hữu file (mỗi agent CHỈ ghi vào phần của mình)
```
competition_engine/
  domain.py                 [điều phối viên — hợp đồng kiểu dữ liệu, đọc kỹ, không sửa]
  DESIGN.md STATUS.md       [điều phối viên; agent chỉ thêm dòng vào STATUS.md phần của mình]
  engine/                   [AGENT A] entry.py eligibility.py corp_actions.py performance.py ranking.py members.py __init__.py(compute)
  tests/test_engine_*.py    [AGENT A]  fixtures tổng hợp trong tests/fixtures/engine_*.py
  db.py store/ imports.py audit.py snapshots.py export.py publish.py cli.py __main__.py   [AGENT B]
  tests/test_store_*.py test_imports.py test_snapshot_freeze.py test_export.py test_e2e.py [AGENT B]
  market_data/              [AGENT D] contracts.py calendar.py csv_provider.py vnd_provider.py validation.py sync.py
  tests/test_market_data*.py                                                              [AGENT D]
  sample/                   [AGENT D] picks_demo.csv market_demo.csv benchmark_demo.csv corporate_actions_demo.csv calendar_demo.csv
  docs/ (RULEBOOK, DATA_DICTIONARY, DATA_SOURCES, ARCHITECTURE, RUNBOOK) + README.md        [AGENT D]
Cuoc-thi-chon-co-phieu/     [AGENT C] index.html, app/contest.js, app/contest.css (+ tests/ui nếu có)
data/competition/           index.json + <competition_id>/view.json  — demo do B sinh bằng pipeline thật; C dùng mock tạm
```
Chạy test: `python -m pytest competition_engine/tests -q` (pytest 9, Python 3.14, pandas/openpyxl có sẵn; đừng thêm dependency nặng). Dùng `Decimal` ở biên, tính `Decimal` trong engine, không làm tròn giữa chừng (chỉ làm tròn `metric_value` theo `official_precision`, ROUND_HALF_EVEN).

## Hợp đồng liên module
**Engine (A)** — hàm thuần, không mạng/DB/đọc file/`date.today()`:
`from competition_engine.engine import compute` ; `compute(inp: EngineInput) -> EngineOutput` (kiểu ở `domain.py`). Có thêm `resolve_entry(pick, rules, calendar, sec, ...) -> (EntryStatus, entry_session, entry_price, reason, flags)` để B/D dùng lại. Cách tính: dựng wealth series từ **raw close + sổ corporate action** (units nhân theo `share_multiplier` tại ex_date; PRICE_RETURN bỏ cash dividend; TOTAL_RETURN CASH_HELD cộng cash = units×cash_per_share tại ex_date, REINVEST tái đầu tư tại close ex_date), `adjusted_close` của vendor chỉ để đối chiếu → cờ `UNVERIFIED_ADJUSTMENT`/`REVIEW_REQUIRED` khi adj/raw đổi trong cửa sổ mà sổ action không giải thích. RIGHTS/SPINOFF/DELISTING/MERGER chưa có rule → `REVIEW_REQUIRED`. Benchmark cùng cửa sổ entry→valuation từng pick. Rank dense trên toàn bộ pick `official`, kết quả không phụ thuộc phân trang/lọc. `summary` gồm: `members, picks, valid, stale_provisional, pending, review_required, ineligible, excluded, mean_return, median_return, pct_beating_benchmark, coverage` (None nếu không tính được).

**Provider (D)**: `market_data/contracts.py` định nghĩa `MarketDataProvider` (Protocol) với `get_calendar(start,end)->TradingCalendar`, `get_securities(tickers,start,end)->dict[security_id,SecurityData]`, `get_benchmark(benchmark_id,start,end)->BenchmarkSeries`, `metadata()->dict(source label, methodology, retrieved_at, content_hash)`. `csv_provider` đọc `sample/*.csv` hoặc thư mục người dùng; `vnd_provider` gọi API VND (giá nhập vào là nghìn đồng → đổi sang VND/cp; close raw & adjusted; thử thật, xử lý retry/backoff, ghi `retrieved_at`, `content_hash`; không giả vờ corporate action nếu API không có → `actions_coverage="UNKNOWN"`). `sync.py`: tải theo cửa sổ cần thiết, validate (trùng ngày, thiếu phiên, đơn vị, close<=0), trả `(bundle, quality_report)`; không ghi DB (B ghi).

**Lưu trữ & CLI (B)** — SQLite (`competition_engine/var/competition.db`, đường dẫn đổi bằng `--db`/env `COMPETITION_DB`), bảng theo master prompt §5 rút gọn đủ dùng (competitions, rule_versions, members, securities, picks, imports, import_rows, pick_entry_resolutions, source_records, data_revisions, market_prices, benchmark_prices, corporate_actions, calculation_runs, pick_performance, pick_daily_series, member_performance, official_snapshots, audit_events). Số tiền/lợi suất lưu chuỗi decimal chuẩn (TEXT) hoặc số nguyên scaled — chọn một, kiểm thử round-trip. Append-only cho raw import/snapshot/audit; không hard delete.
CLI `python -m competition_engine <cmd>`: `init-db`, `create-competition`, `rules-draft/rules-approve`, `import-preview <file>`, `import-commit <import_id>`, `sync (--provider csv|vnd)`, `calculate [--as-of]`, `finalize`, `correct` (snapshot superseding), `export --format csv|xlsx|zip`, `publish [--out data/competition]` (ghi `view.json` + `index.json`), `demo` (chạy toàn bộ pipeline trên `sample/` → `data/competition/demo/`). Mọi lệnh idempotent, in tiếng Việt ngắn gọn, exit code ≠0 khi lỗi.
Finalize cần: rule approved, run SUCCEEDED, không còn pick PENDING/REVIEW chưa có xử lý admin có lý do; ghi `manifest_hash` (SHA-256 của manifest chuẩn hóa); snapshot đã FINALIZED không bị `calculate` ghi đè; `correct` tạo snapshot mới `supersedes_id`, giữ bản cũ. Export chống CSV/XLSX formula injection (tiền tố `'` cho ô bắt đầu bằng `= + - @ \t \r`).

**view.json (B sinh, C đọc)** — `schema:1`. Số trả JSON number (float từ Decimal đã tính; lợi suất dạng phân số 0.15, excess_pp là điểm %). Không có giá trị → `null` + `flags`/`unavailable`.
```
{ schema:1, demo:bool,
  competition:{id,name,year,status,start_date,end_date,timezone,benchmark_id},
  rules:{version,hash,status,entry_policy,return_basis,benchmark_basis,ranking_metric,member_aggregation,tie_policy:"DENSE_RANK",official_precision,max_stale_sessions,cash_dividend_policy},
  run:{run_id,requested_as_of,effective_as_of,price_session,end_session,data_revision,engine_version,generated_at,is_official,snapshot_id,manifest_hash},
  summary:{...như engine summary},
  picks:[{pick_id,rank,metric_value,member_id,member_name,ticker,exchange,submission_date,entry_session,entry_price,entry_price_source,entry_reason,valuation_session,price_session,end_price,holding_sessions,holding_days,stock_return,benchmark_return,excess_pp,relative_return,max_drawdown,volatility,status,official,thesis,flags:[{code,message,severity}],unavailable:{},corporate_actions:[{type,ex_date,terms}]}],
  members:[{member_id,member_name,rank,metric_value,count_total,count_valid,count_pending,count_excluded,raw_mean,excess_mean_pp,win_rate_vs_benchmark,best_pick_id,worst_pick_id,mean_holding_sessions,status,flags}],
  series:{ "<pick_id>":[{d,h,stock_wealth,benchmark_wealth,raw_return,excess_pp,drawdown}] },
  benchmark_series:[{d,close}],                // theo lịch, để vẽ overlay
  rank_history:[{as_of,picks:{id:rank},members:{id:rank}}],   // rỗng nếu chưa có snapshot lịch sử
  data_quality:{coverage:{requested,available,missing:[...]},stale:[...],sources:[{id,label,methodology,retrieved_at,content_hash}],issues:[{severity,code,message,entity}],last_sync},
  snapshots:[{id,generated_at,status,manifest_hash,supersedes_id,reason}] }
```
`index.json`: `{schema:1, competitions:[{id,name,year,status,demo,view:"<id>/view.json"}]}`. Ngày ISO `YYYY-MM-DD`. Giao diện hiển thị theo `dd/mm/yyyy` (xem DESIGN_RULES.md) và nhãn "DEMO" nổi bật khi `demo:true`; trạng thái DRAFT/PROVISIONAL ≠ OFFICIAL luôn hiển thị.

## UI (C)
Vanilla JS + Chart.js CDN như `Dau-thau/index.html`; đọc `DESIGN_RULES.md`, `assets/fin-success-theme.css`, `assets/sector-base.css`, hỗ trợ dark theme (`fs_theme_v1`). 5 tab theo master prompt §8: Tổng quan · Bảng xếp hạng (Pick/Thành viên, sort UI không đổi rank official) · Phân tích hiệu suất (calendar vs holding-session, stock/benchmark/excess) · Thành viên & Pick · Admin/Chất lượng dữ liệu (chỉ đọc: coverage, stale, issues, snapshots, hướng dẫn lệnh CLI — không có nút ghi vì site tĩnh). Selector `?c=<competition_id>` (mặc định mục đầu `index.json`). Trạng thái rỗng/lỗi tải rõ ràng, không dựng số giả. Không tính lại metric ở client (chỉ sắp xếp/lọc/định dạng). Chart một chuỗi dùng một màu (xem memory chart-mot-chuoi-don-gian). Mobile gọn.

## Quy ước chung
- Tiếng Việt cho nhãn/UX/docstring ngắn/CLI; tên mã tiếng Anh. Không emoji. Commit để điều phối viên làm — agent KHÔNG `git commit/push`, KHÔNG đụng file ngoài phần của mình.
- Khi xong ghi vào `competition_engine/STATUS.md` (mục của agent): đã làm, file, lệnh test + kết quả thật, vấn đề tồn đọng. Không báo pass khi chưa chạy.
- Nếu cần đổi `domain.py`: chỉ thêm trường (có default) và ghi vào STATUS.md.
