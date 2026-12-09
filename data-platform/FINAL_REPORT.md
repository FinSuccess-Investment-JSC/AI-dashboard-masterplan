# Báo cáo tổng kết nâng cấp nền tảng dữ liệu

Sinh tự động bởi `scripts/platform/final_report.py` lúc 2026-12-09 02:21 UTC. Mọi số liệu đọc từ file trong `data-platform/`, `automation/night-worker/` và git; không có số gõ tay.
Nhánh `data-platform-overhaul` @ `5100aff7d`, base `2f70fabfd` (main 2026-12-08), **60** commit nền tảng. Hai MR sửa dữ liệu đã merge vào main: `3480f2cfb` (2026-12-09), `0f88553a1` (2026-12-09).

## 1. Tóm tắt

- **Chất lượng dữ liệu:** P0 0 → 0, P1 433 → 109 (lần chạy DQ đầu → hiện tại); 24,510 cảnh báo được triage về INFO có lý do.
- **Phạm vi kiểm toán:** 895 file dữ liệu quét, 41,686 chuỗi profile, 59 nhóm ngành; 312 verdict triage (EXPECTED 206, FALSE_POSITIVE 68, CONFIRMED 30, LEGACY_HIDDEN 8).
- **Công thức:** 47 công thức audit (OK 19, RISK 11, BUG 11, DIVERGED_COPY 5, UNCLEAR 1); 5 bản ghi sửa trong DATA_CORRECTIONS.csv, mỗi bản ghi có test.
- **Nguồn:** 134 URL riêng biệt, 114 truy cập được; 20 lỗi/chặn (UNREACHABLE 5, FORBIDDEN 7, RATE_LIMITED 1, WALL_SUSPECTED 4, TIMEOUT 1, NOT_FOUND 2).
- **Trình duyệt (hiện tại):** 30/30 route, 113 tab, 4,057 card; JS exception: 0 trang, console error: 0 trang, thẻ NaN: 1.
- **Hồi quy:** tương tác 187 pass / 0 fail / 25 skip; visual 525 ảnh so sánh, 22 cần review. Blocked cần người dùng: 2 task + 1 verdict chờ quyết định.

## 2. Trước / sau

| Chỉ số | Trước | Sau | Ghi chú |
|---|---|---|---|
| P0 (DQ engine) | 0 | 0 | before: NIGHTLY_REPORT.md run 1; after: dq_summary.json |
| P1 (DQ engine) | 433 | 109 | trước = sau lượt triage đầu (số thô lần chạy đầu tiên: 9,847, xem CHECKPOINT); sau = 100% có verdict CONFIRMED + next_action |
| P2 / P3 | 1,648 / 2,912 | 1,370 / 3,085 |  |
| Trang có JS exception | 0 | 0 | baseline-run1 vs data-platform/browser |
| Trang có console error | 1 | 0 | baseline-run1 vs data-platform/browser |
| Chart blank | 1 | 0 | baseline-run1 vs data-platform/browser |
| Chart rỗng | 0 | 0 | baseline-run1 vs data-platform/browser |
| SVG rỗng | 3 | 0 | baseline-run1 vs data-platform/browser |
| Thẻ chứa NaN/undefined/null | 1 | 1 | baseline-run1 vs data-platform/browser |
| HTTP lỗi cùng origin | 1 | 0 | baseline-run1 vs data-platform/browser |
| Kiểm thử thất bại (FAILED_TESTS) | 12 | 2 | baseline-run1 vs data-platform/browser |
| Formula BUG (audit) | 11 | xem DATA_CORRECTIONS | 4 lỗi công thức đã sửa có test; RISK 11, DIVERGED 5 còn mở |
| Nguồn truy cập được | chưa đo | 114/134 | source_validation_summary.json (đo 1 lần) |

Sửa lỗi đã ghi (DATA_CORRECTIONS.csv):

| ID | Loại | Phạm vi | Kiểm chứng trình duyệt |
|---|---|---|---|
| COR-0001 | formula | 25 copies <Sector>/app/sector-companies.js (rowsOf yoy) | night-worker run 1 |
| COR-0002 | formula | 25 copies <Sector>/app/sector-companies.js (group card 'Lãi ròng 4 quý') | night-worker run 1 |
| COR-0003 | formula | 26 copies <Sector>/app/industry-fin.js ratio() | night-worker run 1 |
| COR-0004 | formula | 29 copies <Sector>/app/chart-types.js (right-click %Δ cùng kỳ / %Δ kỳ trước) | night-worker run 1 |
| COR-0005 | rendering | Van-tai-bien/app/vtb-policy.js, Xut-clo/app/xc-policy.js gantt() | night-worker run 1 |

Lỗi trình duyệt hiện còn: pane_text_token 1, text_token_null 1.

Nhất quán chéo giữa module: 79 cặp so sánh (CLOSE 33, DIFFERENT 24, IDENTICAL 22).

Hồi quy giao diện/tương tác:

- Interaction: 187 pass / 0 fail / 25 skip trên 31 route (viewport 1440x900), version `20261209T003946Z-platform-sync`.
- Visual: mode `current`, viewport 1920x1080, 1440x900, 1366x768, 768x1024, 375x812, 525 ảnh; overflow ngang 0, card tràn 43, chồng header/nav 565, tiêu đề cắt 20.

## 3. 20 sản phẩm bàn giao

| # | Sản phẩm | File / bằng chứng | Trạng thái |
|---|---|---|---|
| 1 | Data Catalog | `data-platform/inventory/DATA_CATALOG.json` (1069 file) + `scripts/platform/inventory.py` | Đã triển khai, chưa xác minh |
| 2 | Source Registry | `data-platform/inventory/SOURCE_REGISTRY.json` (380 nguồn) + `SOURCE_VALIDATION.csv` (134 URL đã kiểm) | Đã triển khai, chưa xác minh |
| 3 | Data Dictionary / metric registry | `data-platform/schema/METRIC_REGISTRY.json` (387 metric), `UNIT_REGISTRY.json` (46 đơn vị), `METHODOLOGY_REGISTRY.json` | Đã triển khai và kiểm thử |
| 4 | Canonical schema | `data-platform/schema/SCHEMA_SPEC.md` v1.0.0 + `scripts/platform/schema_registry.py`; chỉ là adapter đọc, frontend chưa chuyển sang | Đã triển khai và kiểm thử |
| 5 | Lineage | `data-platform/inventory/DATA_LINEAGE.json` | Đã triển khai, chưa xác minh |
| 6 | DQ engine | `scripts/platform/dq_engine.py`, `tests/platform/test_dq_engine.py`, `data-platform/quality/` | Đã triển khai và kiểm thử |
| 7 | Backfill | chỉ có script lẻ (`scripts/fetch_noaa_whitefish_backfill.py`, `hydro_capture_run.sh`); chưa có khung chung | Đề xuất, chưa triển khai |
| 8 | Crawler framework | chưa có code mới; hiện có 108 script giống crawler rời rạc | Đề xuất, chưa triển khai |
| 9 | Source adapters | adapter schema (đọc lossless) trong `schema_registry.py`, `adapter_field_origins.json`; chưa có adapter nguồn tải dữ liệu thống nhất (468 script fetch/build hiện hữu) | Đề xuất, chưa triển khai |
| 10 | Incremental pipeline | có sẵn, chưa hợp nhất: `scripts/refresh_release.py`, `scripts/polling_policy.py`, `scripts/update_scheduler.py` + `.gitlab-ci.yml` | Đã triển khai, chưa xác minh |
| 11 | Revision tracking | schema có trường revision (SCHEMA_SPEC.md); chưa có kho lịch sử/diff số liệu | Đề xuất, chưa triển khai |
| 12 | Quarantine | chưa có thư mục/cơ chế quarantine; DQ verdict (EXPECTED/FALSE_POSITIVE/...) chỉ hạ mức, không cách ly | Đề xuất, chưa triển khai |
| 13 | Browser suite | `scripts/platform/browser_smoke.py`, `data-platform/browser/` (30 route) | Đã triển khai và kiểm thử |
| 14 | Regression infra | `visual_regression.py`, `interaction_tests.py`, `tests/platform/` (py + `formula_audit.test.cjs`) | Đã triển khai và kiểm thử |
| 15 | Data Ops Center | chưa có dashboard vận hành; chỉ có `update-status.json`/NIGHTLY_REPORT.md | Đề xuất, chưa triển khai |
| 16 | Night worker | `automation/night-worker/` + `scripts/platform/task_queue.py`; 54 task (PAUSED 33, QUEUED 11, COMPLETED 6, BLOCKED 2, REVIEW_REQUIRED 2). Chạy tự động trên cloud: `P0-cloud-execution` BLOCKED | Đã triển khai và kiểm thử |
| 17 | Migration / rollback docs | SCHEMA_SPEC.md (mục Migration path, rollback) + `MIGRATION_PARITY_REPORT.md`: values identical after mapping: 19752 (100.0000%) | Đã triển khai, chưa xác minh |
| 18 | Before/after report | `data-platform/FINAL_REPORT.md`, `browser/PERFORMANCE_REPORT.md` (tài liệu này) | Đã triển khai, chưa xác minh |
| 19 | PR/MR | MR dữ liệu đã merge: `3480f2cfb`, `0f88553a1`; chưa thấy bằng chứng MR cho nhánh nền tảng trong repo | Đang làm dở |
| 20 | Chạy tự động trên cloud / lịch refresh CI | `P0-cloud-execution`, `P0-ci-refresh-stalled` | Blocked do cloud environment |

Ghi chú trạng thái: "kiểm thử" = có test tự động trong `tests/platform/` hoặc kết quả chạy suite; số 20 là hàng bổ sung cho các blocker hạ tầng.

## 4. P1 còn mở theo hành động tiếp theo

30 verdict CONFIRMED; 109 dòng P1 trong `DATA_QUALITY_ISSUES_P0_P1.csv`.

### Sửa dữ liệu / lấy nguồn (agent làm được) (29 verdict)

| File | Dòng P1 | Hành động tiếp theo |
|---|---|---|
| data/kcn/segments.json | 16 | Read KBC 6M/9M and NTC 9M/2026 BCTC notes (same PDFs as rev_cost rows) and append balances in data/raw/kcn/bctc-notes-2023Q4-2026Q3.csv, then build_kcn_segments.py. |
| data/fuel/normalized.csv | 12 | Open https://www.pvoil.com.vn/media/7/vi_baocaothuongnien_2025pdf.pdf manually (pages ~26, 31) and add OIL retail/wholesale volumes; mark PLX market_share/stores 2025 'kh |
| data/agri-data.json | 46 | Re-run scripts/fetch_public_fs.py (agri set) and the agri-data build after the GitLab schedule resumes. If CAP still lacks Q3, check HNX/CafeF for the filing and fill via |
| data/company-comparison.json | 3 | Re-run scripts/update_company_comparison.py once the schedule is back; if NTL Q3/2026 is still absent check the HOSE filing and fill from VNDirect/WiData, or leave the Q2 |
| data/company-quarterly.json | 5 | Re-run the quarterly build after fetching NTL Q3 2026 (update_company_comparison.py); verify the filing date. |
| data/company-valuation.json | - | Backfill the 5 missing sessions for SMC/TLH/TVN/VGS from VNDirect finfo ratio history in update_valuation.py, then re-run; do not overwrite stored rows. |
| data/daily-data.js | - | Decide: refresh vn_power_daily from its source (EVN/NLDC daily output) or retire the feed and its readers. Page Dien/index.html (power flow chart). |
| data/fertilizer-data.json | - | Run python scripts/fetch_fertilizer_markets.py && python scripts/build_fertilizer.py now; add the fetch_fertilizer_* scripts to scripts/ci_public_feeds.sh (and the GitHub |
| data/fuel/normalized.csv | 12 | Add 2025 annual values (MOIT, Petrolimex, OIL BCTN 2025) to data/fuel/raw/01..03 sheets, or mark the PLX/OIL sub-series discontinued if no longer disclosed; then python s |
| data/hydro-monitor.js | - | Run scripts/hydro/fetch_others_b.py (HYDRO_NO_RAW=1) and check DRL monthly disclosure for Sep/Oct 2026, then python scripts/build_hydro_monitor.py |
| data/hydro-monitor.js | - | Same as DRL revenue (fetch_others_b.py then build_hydro_monitor.py) |
| data/kcn/segments.json | 16 | Read Q2 and Q3/2026 BCTC for KBC, NTC, SIP, LHG and append balances (ask user or fetch company PDFs). Page Bat-dong-san-KCN/index.html. |
| data/oil-public-data.js | - | Backfill 2022-02..2025-03 with scripts/fetch_customs.py over an explicit range (--recent 70 does not reach) then python scripts/build_oil_public.py |
| data/oil-public-data.js | - | Debug scripts/fetch_nso.py row matching for the Dec-2025..Jun-2026 workbooks (table/row label change), rerun fetch_nso.py --recent 70 then build_oil_public.py |
| data/port-corridors.js | - | Find Tan Cang-Sai Gon (SNP) / TCL annual 2024-2025 Cat Lai TEU and add rows in data/port/corridors/hcm.json (rebuild port-corridors.js). Page Cang-bien/index.html (corrid |
| data/port/corridors/hcm.json | - | Find Tan Cang-Sai Gon (SNP) / TCL annual 2024-2025 Cat Lai TEU and add rows in data/port/corridors/hcm.json (rebuild port-corridors.js). Page Cang-bien/index.html (corrid |
| data/port-public-data.json | - | Backfill 27/08-01/10/2026 from Drewry press releases/archive or mark the gap in the chart; keep weekly capture running. Page Cang-bien/index.html (WCI block). |
| data/port-public-data.json | - | Accept and label the gap; ensure daily capture runs (GitLab scheduled refresh has not committed since 2026-12-04). Page Cang-bien/index.html (FBX block). |
| data/realestate-market/hcm_series.json | 4 | Re-search CBRE/Savills HCMC Q3/2026 market report and fill price, new_supply, absorption with source links, then python3 scripts/build_realestate_market.py. Page Bat-dong |
| data/rubber-data.json | - | Backfill Oct-2025..Jan-2026 from the DOSM monthly rubber statistics release pages into data/rubber/demand.json, then python scripts/build_rubber.py |
| data/rubber/demand.json | - | Backfill Oct-2025..Jan-2026 from the DOSM monthly rubber statistics release pages into data/rubber/demand.json, then python scripts/build_rubber.py |
| data/rubber-data.json | - | Read DRI and GVR BCTN 2025 and add the 2025 annual row to data/rubber/ops.json (manual tier C), then python scripts/build_rubber.py |
| data/rubber/ops.json | - | Read DRI and GVR BCTN 2025 and add the 2025 annual row to data/rubber/ops.json (manual tier C), then python scripts/build_rubber.py |
| data/shipping-daily-public-data.json | - | Backfill from the Affinity Tanker Weekly PDFs of 09/10 and 16/10/2026 on Hellenic Shipping News; keep the weekly read. Page Van-tai-bien/index.html (TCE chart). |
| data/shipping-public-data.json | - | Accept and label the gap; ensure daily capture runs. Page Van-tai-bien/index.html (FBX block). |
| data/steel/hrc/hrc-monitor.js | - | Re-read HPG/Formosa offer notes for 2026-09..2026-11, append to the HRC monitor source, then python scripts/build_steel_hrc.py |
| data/steel/rebar/rebar-monitor.js | 22 | Ingest newer VSA monthly (Apr-Nov 2026), HPG Q3/2026 pipe volumes and billet/coking/HMS report prints into data/steel/rebar/sources, then python scripts/build_steel_rebar |
| data/textile-inputs.js | - | Add TNG 2025 average monthly income from TNG BCTN 2025 (tier C, WiData document source) to textile.inputs, keeping the series' own definition. |
| data/textile/inputs.json | - | Add TNG 2025 average monthly income from TNG BCTN 2025 (tier C, WiData document source) to textile.inputs, keeping the series' own definition. |

### USER DECISION (1 verdict)

| File | Dòng P1 | Hành động tiếp theo |
|---|---|---|
| data/agri-data.json | 46 | USER DECISION (same as NTL): allow a second source (WiData via the capture pipeline, never hand-copied) when VNDirect lacks a quarter; then add a Wi fallback in fetch_agr |

## 5. Blocker cần người dùng

| Task BLOCKED | Cần làm |
|---|---|
| P0-ci-refresh-stalled | No fisc-data-bot commit on main since 2026-12-04 16:23 +07. glab not installed and personal token not used by agent; user must check GitLab > CI/CD > Schedules (REFRESH_ENABLED, owner, runner). |
| P0-cloud-execution | Claude cloud routines need GitHub; repo lives on self-hosted GitLab and GitHub push is forbidden. Options: GitLab runner + claude -p (needs user's setup-token in CI variable) or claude/ branch on GitHub (needs user exception). Remote Control only works while t |

| Verdict chờ quyết định | Nội dung |
|---|---|
| data/agri-data.json data/agri-data.json#$.fin.data.CAP | USER DECISION (same as NTL): allow a second source (WiData via the capture pipeline, never hand-copied) when VNDirect lacks a quarter; then add a Wi fallback in fetch_agri_financials.py with source flag per cell. |

Cần review: `P1-cross-consistency`, `P4-ci`.

## 6. Chạy lại toàn bộ

```bash
export PYTHONIOENCODING=utf-8 PYTHONUTF8=1
python scripts/platform/inventory.py            # inventory, catalog, registry, lineage (~1 phút)
python scripts/platform/dq_engine.py            # DQ (~60 s); đọc DQ_VERDICTS*.json
python scripts/platform/schema_registry.py      # schema, metric/unit registry, parity (~5 s)
python scripts/platform/cross_consistency.py    # đối chiếu chéo (~20 s)
python scripts/platform/source_validation.py    # kiểm nguồn (cần mạng)
python scripts/platform/browser_smoke.py        # trình duyệt (~45 phút, nền)
python scripts/platform/visual_regression.py --baseline   # lần đầu mỗi máy; sau đó chạy không cờ
python scripts/platform/interaction_tests.py
python scripts/platform/final_report.py         # tài liệu này + PERFORMANCE_REPORT.md
python -m pytest tests/platform -q && node tests/platform/formula_audit.test.cjs
python scripts/platform/task_queue.py status    # hàng đợi night worker; `next` để tiếp tục
```
