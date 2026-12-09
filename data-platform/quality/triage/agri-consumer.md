# DQ triage: agri / consumer sectors (2026-12-09, triage-agent agri-consumer)

Scope: livestock, pangasius, seafood, company, shrimp, fmc, agri, beer, dairy, sugar, retail, pharma, auto, moto, textile.
Verdicts: `data-platform/quality/DQ_VERDICTS.d/<sector>.json` (15 files, 106 verdict entries). Engine re-run done (P0 = 0 overall).
Context: update-status.json shows run_at 2026-12-04, errors 0, all sources ok. The GitLab scheduled refresh has not
committed since 2026-12-04, so anything that should have moved after that date (e.g. NTL/CAP Q3 filings) may simply be waiting for the pipeline.

## P1 counts (stale + missing_periods_gt20pct) before -> after

| sector | P1 before | P1 after | verdicts |
|---|---|---|---|
| agri | 238 | 46 | EXPECTED (LTG, CF blanking), CONFIRMED CAP |
| auto | 426 | 0 | all EXPECTED (sparse press data, raw/bronze, discontinued) |
| beer | 156 | 0 | all EXPECTED (Comtrade, Euromonitor, CF), checks FP |
| company | 39 | 24 | CONFIRMED NTL (8) + valuation backfill (16); vendor history EXPECTED |
| dairy | 46 | 0 | EXPECTED (annual sources), checks FP |
| fmc | 48 | 0 | EXPECTED (irregular bulletins) |
| livestock | 491 | 0 | FP (USDA release vintages 464) + EXPECTED/FP financials |
| moto | 11 | 0 | EXPECTED |
| pangasius | 357 | 0 | EXPECTED (Comtrade lags, snapshots) + FP (NOAA sparse rows) |
| pharma | 76 | 0 | EXPECTED + FP (checks log) |
| retail | 39 | 0 | EXPECTED + FP (ICT split by source) |
| seafood | 91 | 0 | EXPECTED + FP (checks log) |
| shrimp | 35 | 0 | EXPECTED (CNA lag) + FP (press tables, status split) |
| sugar | 40 | 0 | EXPECTED + FP (checks log) |
| textile | 110 | 2 | CONFIRMED TNG income; rest EXPECTED/FP |
| total | 2203 | 72 | 2131 moved to INFO; remaining 72 are CONFIRMED by design |

## Patterns decided once (apply to many files)

1. `data/<x>-financials.json` (livestock, beer, dairy, pharma, retail, seafood, sugar, textile, auto) and agri-data `fin`, pharma-production `financial`:
   - `checks.*` block (cf_year_mismatch etc.) = QA log, FALSE_POSITIVE.
   - Quarterly cash-flow lines missing = EXPECTED: build_<x>_financials.py nulls quarterly CF when the 4-quarter sum differs from annual CFO; annual CF (cf_annual) reaches 2025 for all tickers; every ticker has 2026Q3 revenue/assets/NPAT (verified programmatically; only agri LTG and CAP are behind).
2. UN Comtrade annual (beer-demand, beer-input/malt_imports): Vietnam has not filed 2024 (stated in file scope) -> EXPECTED.
3. Euromonitor 2025 edition (beer market): 2024 latest actual year -> EXPECTED.
4. Press/company-quoted sparse data (auto-sales, moto, shrimp vn_exports, pangasius nso_output, fmc bulletins): nulls are unpublished months -> EXPECTED/FALSE_POSITIVE.
5. Engine splits series by source/status/vintage (retail ICT imp_phone_total, shrimp vn_monthly c3, USDA PSD [release=], dairy vnm_geo): FALSE_POSITIVE.
6. raw/bronze CSVs (auto raw, moto raw) whose processed output is current (auto-sales to 2026-10): EXPECTED.

## CONFIRMED items (ranked)

| # | file | series | cause | next action | dashboard |
|---|---|---|---|---|---|
| 1 | data/company-valuation.json | history.SMC/TLH/TVN/VGS.c1-c4 (16) | steel tickers added 2026-11-03 miss 11-23..26 and 12-02; update_valuation.py only appends daily snapshots, no backfill | backfill 5 sessions from VNDirect finfo ratio history in update_valuation.py, re-run | Thep valuation tabs (company-valuation block, sector valuation-daily) |
| 2 | data/agri-data.json | fin.data.CAP.* (46) | CAP has no 2026Q3 BCTC (others do): late filer or VNDirect lag; pipeline outage since 2026-12-04 | re-run fetch_public_fs.py + agri build after schedule resumes; if still missing check HNX filing, fill via WiData | Nong-nghiep nn-80, nn-81 (registry agri.industry-financials) |
| 3 | data/company-comparison.json | companies[NTL].history.* (3) | NTL history/latest quarter stops at Q2/2026 while peers reach Q3/2026 (stockanalysis.com) | re-run update_company_comparison.py; check HOSE filing | company comparison tab (realestate group) |
| 4 | data/company-quarterly.json | companies[NTL].* (5) | same NTL Q3 gap | rebuild after NTL Q3 fetched | Company quarterly margins |
| 5 | data/textile-inputs.js + data/textile/inputs.json | textile_average_worker_income.series[TNG] (1 each) | TNG 2025 worker income not yet backfilled though BCTN 2025 is out | add TNG 2025 from BCTN (tier C, WiData document source) | Det-may dm-49..52 (registry textile.inputs) |

No P0 in these sectors. All other P1 were decided EXPECTED or FALSE_POSITIVE; reasons are stored in the verdict files and surfaced in DATA_QUALITY_ISSUES.csv detail.

## Per-sector notes

- agri: LTG stopped reporting after 2024Q1 and has no price since 2024-09-27 (company-valuation errors) -> EXPECTED, but the dashboard should show LTG as "ngung cong bo".
- auto: VAMA total, VinFast, brands reach 2026-10; Hyundai TC total stops at 2026-09 (Oct bulletin not found; guessed URL 404, not decided); 2026-10 segment split fails validation (sum 30,957 vs total 28,957).
- beer/dairy: annual sources lag by design; dairy WDI/FAOSTAT 2025 not yet released.
- livestock/pangasius/seafood/shrimp: sparse flows, USDA vintages, Comtrade reporter lags (China stops 2024-12). Ecuador CNA latest May 2026 (source side).
- retail: SBV deposits (2026-08) lag credit (2026-09), documented. imp_phone_total reaches 2025.
- fmc: bulletin cadence irregular; run update_fmc_monthly.py --backfill only if new bulletins are suspected.
- textile: WiData commodity series mix quarter-end and monthly points (FALSE_POSITIVE).

## Not decided / caveats

- Hyundai Thanh Cong October 2026 bulletin missing from tc_hyundai.csv (not flagged by engine as stale; slug guess 404). Check thanhcong.vn news list.
- Dairy WDI demography (cbr, gdppc, pop) 2025: may exist at the source; treated as annual lag.
- Engine only detects dashboards indirectly; where.page cited from registry, no browser QA done.
