# Data Quality Report

Run 2026-12-08T23:30:26+00:00 | commit `48ead774d0` | as-of date 2026-12-08

## Totals
- Files in data/: 1774 (raw bronze, inventory only: 718). Scanned JSON/JS/CSV: 888 (+107 .js twins of .json skipped), parsed: 870, file-level unrecognised/unparsed: 565, path-level unrecognised: 776
- Series profiled: 38033 (skipped as too short/unparseable: 3022); frequency mix: quarterly 15108, monthly 8007, annual 7158, daily 3725, irregular 2372, weekly 1663
- Median coverage (series with an expectation): 1.0; stale series: 7157
- Issues: P0 0, P1 246, P2 1648, P3 3099, INFO (triaged) 19696

## Issues by check
- INFO `all_null`: 2330
- INFO `descending_order`: 187
- INFO `duplicate_period_conflict`: 1
- INFO `duplicate_period_same_value`: 1
- INFO `missing_metadata`: 23
- INFO `missing_periods_gt20pct`: 2610
- INFO `missing_unit`: 51
- INFO `mixed_granularity_dropped`: 888
- INFO `non_numeric_value`: 2
- INFO `numeric_as_string`: 2
- INFO `out_of_order_periods`: 42
- INFO `outlier_signal`: 4632
- INFO `small_gaps`: 2123
- INFO `stale`: 6804
- P1 `missing_periods_gt20pct`: 70
- P1 `stale`: 176
- P2 `missing_metadata`: 39
- P2 `out_of_order_periods`: 40
- P2 `small_gaps`: 1569
- P3 `all_null`: 280
- P3 `declared_frequency_mismatch`: 18
- P3 `descending_order`: 115
- P3 `missing_periods_gt20pct`: 10
- P3 `missing_unit`: 80
- P3 `mixed_granularity_dropped`: 7
- P3 `numeric_as_string`: 5
- P3 `outlier_signal`: 2407
- P3 `stale`: 177

## Coverage by sector (top 40 by series count)
| sector | page | files | series | median cov | stale | P0 | P1 | P2 |
|---|---|---|---|---|---|---|---|---|
| steel | Thep | 12 | 4159 | 1.0 | 2697 | 0 | 28 | 47 |
| hydro | Dien | 21 | 4115 | 1.0 | 1524 | 0 | 2 | 104 |
| bot |  | 4 | 2710 | 1.0 | 48 | 0 | 0 | 2 |
| company | Ca-tra | 3 | 2050 | 1.0 | 8 | 0 | 24 | 657 |
| agri | Nong-nghiep | 6 | 1701 | 1.0 | 109 | 0 | 46 | 154 |
| oil | Dau-khi | 13 | 1395 | 1.0 | 148 | 0 | 6 | 15 |
| construction | Xay-dung | 4 | 1384 | 1.0 | 22 | 0 | 0 | 7 |
| power | Dien | 6 | 1303 | 1.0 | 28 | 0 | 0 | 3 |
| rubber | Cao-su | 4 | 1150 | 1.0 | 124 | 0 | 26 | 108 |
| auto | O-to-xe-may | 13 | 1023 | 1.0 | 310 | 0 | 0 | 35 |
| beer | Bia | 11 | 938 | 1.0 | 121 | 0 | 0 | 83 |
| livestock | Chan-nuoi | 4 | 906 | 1.0 | 471 | 0 | 0 | 0 |
| port | Cang-bien | 10 | 867 | 1.0 | 38 | 0 | 13 | 13 |
| kcn | Bat-dong-san-KCN | 12 | 864 | 1.0 | 72 | 0 | 12 | 18 |
| re | Bat-dong-san | 1 | 863 | 1.0 | 18 | 0 | 0 | 0 |
| textile | Det-may | 11 | 791 | 1.0 | 27 | 0 | 2 | 13 |
| telecom | Vien-thong | 6 | 790 | 1.0 | 78 | 0 | 32 | 0 |
| plastic | Nhua | 4 | 760 | 1.0 | 26 | 0 | 0 | 0 |
| pharma | Duoc | 12 | 749 | 1.0 | 6 | 0 | 0 | 35 |
| electricity-consumption |  | 2 | 734 | 0.8333 | 87 | 0 | 0 | 0 |
| fertilizer | Phan-bon | 1 | 715 | 1.0 | 50 | 0 | 1 | 7 |
| aviation | Hang-khong | 4 | 688 | 1.0 | 20 | 0 | 0 | 22 |
| solar | Dien | 2 | 612 | 1.0 | 136 | 0 | 0 | 0 |
| pangasius |  | 17 | 571 | 0.9855 | 238 | 0 | 0 | 13 |
| retail | Ban-le | 7 | 547 | 1.0 | 9 | 0 | 0 | 29 |
| seafood | Ca-tra | 3 | 530 | 1.0 | 18 | 0 | 0 | 14 |
| ship |  | 1 | 491 | 1.0 | 8 | 0 | 0 | 0 |
| offshore-rigs |  | 5 | 448 | 0.898 | 35 | 0 | 0 | 0 |
| valuation-daily |  | 21 | 436 | 0.9527 | 12 | 0 | 6 | 45 |
| dairy | Sua | 9 | 395 | 1.0 | 32 | 0 | 0 | 61 |
| valuation |  | 1 | 366 | 0.9893 | 8 | 0 | 4 | 0 |
| electricity | Dien | 1 | 353 | 0.7826 | 147 | 0 | 0 | 0 |
| sugar | Sugar | 3 | 347 | 1.0 | 9 | 0 | 0 | 14 |
| realestate | Bat-dong-san | 7 | 336 | 1.0 | 20 | 0 | 0 | 10 |
| bank | Bank | 2 | 325 | 1.0 | 246 | 0 | 0 | 9 |
| chloralkali | Xut-clo | 7 | 226 | 1.0 | 11 | 0 | 0 | 3 |
| shrimp | Tom | 6 | 183 | 1.0 | 18 | 0 | 0 | 3 |
| fuel |  | 8 | 182 | 1.0 | 33 | 0 | 12 | 13 |
| daily |  | 1 | 148 | 1.0 | 1 | 0 | 1 | 22 |
| insurance | Bao-hiem | 2 | 143 | 1.0 | 12 | 0 | 0 | 10 |

## Files with lowest median coverage (>=3 series)
- `data/steel/hrc/hrc-monitor.js` median coverage 0.45 over 84 series
- `data/oil-output/conflicts.csv` median coverage 0.52 over 6 series
- `data/pangasius/chain/nso_output.json` median coverage 0.53 over 3 series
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
- P1 `data/valuation-daily/telecom.json#$.tickers.MFS.pe` missing_periods_gt20pct: 1137/1880 expected periods missing (60%); longest gap 183
- P1 `data/valuation-daily/telecom.json#$.tickers.MFS.pb` missing_periods_gt20pct: 766/1880 expected periods missing (41%); longest gap 182
- P1 `data/valuation-history.json#$.tickers.MFS.c1` missing_periods_gt20pct: 212/377 expected periods missing (56%); longest gap 36
- P1 `data/valuation-history.json#$.tickers.MFS.c2` missing_periods_gt20pct: 138/377 expected periods missing (37%); longest gap 36
- P1 `data/oil-public-data.js#$OIL_PUBLIC.customs.series.exp_crude` missing_periods_gt20pct: 38/95 expected periods missing (40%); longest gap 38
- P1 `data/oil-public-data.js#$OIL_PUBLIC.customs.series.exp_crude_q` missing_periods_gt20pct: 38/95 expected periods missing (40%); longest gap 38
- P1 `data/oil-public-data.js#$OIL_PUBLIC.customs.series.exp_fuel` missing_periods_gt20pct: 38/95 expected periods missing (40%); longest gap 38
- P1 `data/steel/rebar/rebar-monitor.js#$STEEL_REBAR.meta.vsa.sales.month.v` missing_periods_gt20pct: 35/74 expected periods missing (47%); longest gap 11
- P1 `data/port-public-data.json#$.blocks.fbx.changes.FBX` missing_periods_gt20pct: 10/30 expected periods missing (33%); longest gap 8
- P1 `data/port-public-data.json#$.blocks.fbx.changes.FBX01` missing_periods_gt20pct: 10/30 expected periods missing (33%); longest gap 8
- P1 `data/port-public-data.json#$.blocks.fbx.changes.FBX03` missing_periods_gt20pct: 10/30 expected periods missing (33%); longest gap 8
- P1 `data/port-public-data.json#$.blocks.fbx.changes.FBX11` missing_periods_gt20pct: 10/30 expected periods missing (33%); longest gap 8
- P1 `data/port-public-data.json#$.blocks.fbx.changes.FBX13` missing_periods_gt20pct: 10/30 expected periods missing (33%); longest gap 8
- P1 `data/port-public-data.json#$.blocks.fbx.days.FBX` missing_periods_gt20pct: 10/30 expected periods missing (33%); longest gap 8
- P1 `data/port-public-data.json#$.blocks.fbx.days.FBX01` missing_periods_gt20pct: 10/30 expected periods missing (33%); longest gap 8

## Unrecognised / unparsed
- skipped_mixed_granularity: 768 (see UNRECOGNISED.csv)
- no_time_series_recognised: 547 (see UNRECOGNISED.csv)
- unparsed_js: 18 (see UNRECOGNISED.csv)
- skipped_unparsed_labels: 8 (see UNRECOGNISED.csv)

## Method notes
- Daily series without weekend observations assume Mon-Fri (`calendar=assumed_business_days`); holiday-sized gaps (<=6% missing, run <=6) are not raised as issues. Daily series observed on weekends use all days.
- Periods after the as-of date, labelled E/F, or quarters/years not yet complete are excluded from coverage.
- Outliers (|robust z|>6 on log-diffs) are P3 signals only.
- Irregular series (no regular frequency) are profiled but have no coverage/staleness expectation.
