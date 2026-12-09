# Data Quality Report

Run 2026-12-09T00:20:02+00:00 | commit `5efeaadbe1` | as-of date 2026-12-08

## Totals
- Files in data/: 1824 (raw bronze, inventory only: 755). Scanned JSON/JS/CSV: 895 (+113 .js twins of .json skipped), parsed: 877, file-level unrecognised/unparsed: 565, path-level unrecognised: 987
- Series profiled: 41686 (skipped as too short/unparseable: 3002); frequency mix: quarterly 15359, monthly 9790, annual 8742, daily 4049, irregular 2083, weekly 1663
- Median coverage (series with an expectation): 1.0; stale series: 10437
- Issues: P0 0, P1 122, P2 1374, P3 3088, INFO (triaged) 24502

## Issues by check
- INFO `all_null`: 2297
- INFO `descending_order`: 215
- INFO `duplicate_period_conflict`: 1
- INFO `duplicate_period_same_value`: 1
- INFO `missing_metadata`: 23
- INFO `missing_periods_gt20pct`: 3095
- INFO `missing_unit`: 51
- INFO `mixed_granularity_dropped`: 888
- INFO `non_numeric_value`: 2
- INFO `numeric_as_string`: 2
- INFO `out_of_order_periods`: 41
- INFO `outlier_signal`: 5039
- INFO `small_gaps`: 2690
- INFO `stale`: 10157
- P1 `missing_periods_gt20pct`: 19
- P1 `stale`: 103
- P2 `missing_metadata`: 39
- P2 `out_of_order_periods`: 36
- P2 `small_gaps`: 1299
- P3 `all_null`: 270
- P3 `declared_frequency_mismatch`: 18
- P3 `descending_order`: 65
- P3 `missing_periods_gt20pct`: 10
- P3 `missing_unit`: 80
- P3 `mixed_granularity_dropped`: 7
- P3 `numeric_as_string`: 5
- P3 `outlier_signal`: 2456
- P3 `stale`: 177

## Coverage by sector (top 40 by series count)
| sector | page | files | series | median cov | stale | P0 | P1 | P2 |
|---|---|---|---|---|---|---|---|---|
| steel | Thep | 12 | 4159 | 1.0 | 2697 | 0 | 28 | 47 |
| hydro | Dien | 21 | 4115 | 1.0 | 1524 | 0 | 0 | 96 |
| vlxd |  | 2 | 3210 | 1.0 | 3071 | 0 | 0 | 0 |
| bot |  | 4 | 2698 | 1.0 | 44 | 0 | 0 | 2 |
| company | Ca-tra | 3 | 2050 | 1.0 | 8 | 0 | 8 | 421 |
| agri | Nong-nghiep | 6 | 1620 | 1.0 | 109 | 0 | 46 | 154 |
| oil | Dau-khi | 13 | 1395 | 1.0 | 148 | 0 | 0 | 9 |
| construction | Xay-dung | 4 | 1384 | 1.0 | 22 | 0 | 0 | 7 |
| power | Dien | 6 | 1303 | 1.0 | 28 | 0 | 0 | 3 |
| rubber | Cao-su | 4 | 1150 | 1.0 | 124 | 0 | 0 | 78 |
| auto | O-to-xe-may | 13 | 1023 | 1.0 | 310 | 0 | 0 | 35 |
| beer | Bia | 11 | 938 | 1.0 | 121 | 0 | 0 | 83 |
| livestock | Chan-nuoi | 4 | 906 | 1.0 | 471 | 0 | 0 | 0 |
| port | Cang-bien | 10 | 867 | 1.0 | 38 | 0 | 2 | 13 |
| kcn | Bat-dong-san-KCN | 12 | 864 | 1.0 | 72 | 0 | 20 | 18 |
| re | Bat-dong-san | 1 | 863 | 1.0 | 18 | 0 | 0 | 0 |
| textile | Det-may | 11 | 791 | 1.0 | 25 | 0 | 0 | 13 |
| telecom | Vien-thong | 6 | 790 | 1.0 | 78 | 0 | 0 | 0 |
| plastic | Nhua | 4 | 760 | 1.0 | 26 | 0 | 0 | 0 |
| pharma | Duoc | 12 | 749 | 1.0 | 6 | 0 | 0 | 35 |
| electricity-consumption |  | 2 | 734 | 0.8333 | 87 | 0 | 0 | 0 |
| fertilizer | Phan-bon | 1 | 715 | 1.0 | 49 | 0 | 0 | 7 |
| aviation | Hang-khong | 4 | 645 | 1.0 | 20 | 0 | 0 | 21 |
| solar | Dien | 2 | 612 | 1.0 | 136 | 0 | 0 | 0 |
| pangasius |  | 17 | 570 | 0.9855 | 238 | 0 | 0 | 13 |
| retail | Ban-le | 7 | 547 | 1.0 | 9 | 0 | 0 | 29 |
| seafood | Ca-tra | 3 | 530 | 1.0 | 18 | 0 | 0 | 14 |
| ship |  | 1 | 491 | 1.0 | 8 | 0 | 0 | 0 |
| offshore-rigs |  | 5 | 448 | 0.898 | 35 | 0 | 0 | 0 |
| valuation-daily |  | 21 | 436 | 0.9527 | 12 | 0 | 0 | 45 |
| dairy | Sua | 9 | 395 | 1.0 | 32 | 0 | 0 | 61 |
| xd | Vat-lieu-xay-dung | 2 | 367 | 1.0 | 227 | 0 | 0 | 4 |
| valuation |  | 1 | 366 | 0.9893 | 8 | 0 | 0 | 0 |
| electricity | Dien | 1 | 353 | 0.7826 | 147 | 0 | 0 | 0 |
| sugar | Sugar | 3 | 347 | 1.0 | 9 | 0 | 0 | 14 |
| realestate | Bat-dong-san | 7 | 336 | 1.0 | 17 | 0 | 0 | 10 |
| bank | Bank | 2 | 325 | 1.0 | 246 | 0 | 0 | 9 |
| chloralkali | Xut-clo | 7 | 226 | 1.0 | 11 | 0 | 0 | 3 |
| shrimp | Tom | 6 | 183 | 1.0 | 18 | 0 | 0 | 3 |
| fuel |  | 8 | 182 | 1.0 | 33 | 0 | 12 | 13 |

## Files with lowest median coverage (>=3 series)
- `data/oil-crude-export.json` median coverage 0.40 over 4 series
- `data/steel/hrc/hrc-monitor.js` median coverage 0.45 over 84 series
- `data/oil-output/conflicts.csv` median coverage 0.52 over 6 series
- `data/auto/sales/raw/press_vama.csv` median coverage 0.59 over 9 series
- `data/fmc/verified.json` median coverage 0.59 over 12 series
- `data/shrimp/vn_exports.json` median coverage 0.60 over 24 series
- `data/fmc-monthly.js` median coverage 0.61 over 13 series
- `data/fmc/normalized.json` median coverage 0.61 over 13 series
- `data/fmc/observations.csv` median coverage 0.61 over 12 series
- `data/auto/sales/raw/press_customs.csv` median coverage 0.63 over 5 series
- `data/realestate-market/hcm_series.json` median coverage 0.67 over 8 series
- `data/auto/sales/raw/press_vinfast.csv` median coverage 0.71 over 9 series
- `data/offshore-rigs/processed/rig_contracting_activity.json` median coverage 0.73 over 7 series
- `data/offshore-rigs/processed/global_offshore_weekly.json` median coverage 0.75 over 16 series
- `data/electricity-consumption.js` median coverage 0.78 over 199 series

## Top issues
- P1 `data/steel/rebar/rebar-monitor.js#$STEEL_REBAR.meta.vsa.sales.month.v` missing_periods_gt20pct: 35/74 expected periods missing (47%); longest gap 11
- P1 `data/steel/rebar/rebar-monitor.js#$STEEL_REBAR.series.hms_vn_usd.pts.c1` missing_periods_gt20pct: 8/16 expected periods missing (50%); longest gap 8
- P1 `data/realestate-market/hcm_series.json#$[city=HCMC|price_unit=VND mn/m2 (thong thuy, excl. VAT & maintenance)]` missing_periods_gt20pct: 6/15 expected periods missing (40%); longest gap 3
- P1 `data/realestate-market/hcm_series.json#$[city=HCMC|price_unit=VND mn/m2 (thong thuy, excl. VAT & maintenance)]` missing_periods_gt20pct: 5/11 expected periods missing (45%); longest gap 3
- P1 `data/kcn/segments.json#$.balances[t=SIP|ptype=quý|scope=hợp nhất|unit=tỷ đồng|page=Trang PDF 7|n=Doanh thu chư` missing_periods_gt20pct: 3/10 expected periods missing (30%); longest gap 2
- P1 `data/kcn/segments.json#$.balances[t=SIP|ptype=quý|scope=hợp nhất|unit=tỷ đồng|page=Trang PDF 7|n=Doanh thu chư` missing_periods_gt20pct: 3/10 expected periods missing (30%); longest gap 2
- P1 `data/kcn/segments.json#$.balances[t=SIP|ptype=quý|scope=hợp nhất|unit=tỷ đồng|page=Trang PDF 7|n=Người mua trả` missing_periods_gt20pct: 3/12 expected periods missing (25%); longest gap 1
- P1 `data/kcn/segments.json#$.balances[t=SIP|ptype=quý|scope=hợp nhất|unit=tỷ đồng|page=Trang PDF 7|n=Người mua trả` missing_periods_gt20pct: 3/12 expected periods missing (25%); longest gap 1
- P1 `data/realestate-market/hcm_series.json#$[city=HCMC|price_unit=VND mn/m2 (thong thuy, excl. VAT & maintenance)]` missing_periods_gt20pct: 3/13 expected periods missing (23%); longest gap 2
- P1 `data/steel/rebar/rebar-monitor.js#$STEEL_REBAR.meta.house.ong_p.v` missing_periods_gt20pct: 3/7 expected periods missing (43%); longest gap 3
- P1 `data/steel/rebar/rebar-monitor.js#$STEEL_REBAR.meta.house.ong_u.v` missing_periods_gt20pct: 3/7 expected periods missing (43%); longest gap 3
- P1 `data/steel/rebar/rebar-monitor.js#$STEEL_REBAR.meta.vsa.dom.quarter.v` missing_periods_gt20pct: 3/10 expected periods missing (30%); longest gap 2
- P1 `data/steel/rebar/rebar-monitor.js#$STEEL_REBAR.meta.vsa.exp.quarter.v` missing_periods_gt20pct: 3/10 expected periods missing (30%); longest gap 2
- P1 `data/steel/rebar/rebar-monitor.js#$STEEL_REBAR.meta.vsa.prod.quarter.v` missing_periods_gt20pct: 3/10 expected periods missing (30%); longest gap 2
- P1 `data/steel/rebar/rebar-monitor.js#$STEEL_REBAR.meta.vsa.sales.quarter.v` missing_periods_gt20pct: 3/10 expected periods missing (30%); longest gap 2

## Unrecognised / unparsed
- skipped_mixed_granularity: 768 (see UNRECOGNISED.csv)
- no_time_series_recognised: 547 (see UNRECOGNISED.csv)
- metadata_field: 211 (see UNRECOGNISED.csv)
- unparsed_js: 18 (see UNRECOGNISED.csv)
- skipped_unparsed_labels: 8 (see UNRECOGNISED.csv)

## Method notes
- Daily series without weekend observations assume Mon-Fri (`calendar=assumed_business_days`); holiday-sized gaps (<=6% missing, run <=6) are not raised as issues. Daily series observed on weekends use all days.
- Periods after the as-of date, labelled E/F, or quarters/years not yet complete are excluded from coverage.
- Outliers (|robust z|>6 on log-diffs) are P3 signals only.
- Irregular series (no regular frequency) are profiled but have no coverage/staleness expectation.
