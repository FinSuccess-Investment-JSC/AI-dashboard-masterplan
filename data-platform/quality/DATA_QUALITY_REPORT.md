# Data Quality Report

Run 2026-12-09T00:06:27+00:00 | commit `618e6457c9` | as-of date 2026-12-08

## Totals
- Files in data/: 1824 (raw bronze, inventory only: 755). Scanned JSON/JS/CSV: 895 (+113 .js twins of .json skipped), parsed: 876, file-level unrecognised/unparsed: 565, path-level unrecognised: 776
- Series profiled: 41877 (skipped as too short/unparseable: 3022); frequency mix: quarterly 15407, monthly 9850, annual 8789, daily 4049, irregular 2119, weekly 1663
- Median coverage (series with an expectation): 1.0; stale series: 10455
- Issues: P0 4, P1 3936, P2 1947, P3 3567, INFO (triaged) 19758

## Issues by check
- INFO `all_null`: 2330
- INFO `descending_order`: 187
- INFO `duplicate_period_conflict`: 1
- INFO `duplicate_period_same_value`: 1
- INFO `missing_metadata`: 23
- INFO `missing_periods_gt20pct`: 2618
- INFO `missing_unit`: 51
- INFO `mixed_granularity_dropped`: 888
- INFO `non_numeric_value`: 2
- INFO `numeric_as_string`: 2
- INFO `out_of_order_periods`: 42
- INFO `outlier_signal`: 4641
- INFO `small_gaps`: 2131
- INFO `stale`: 6841
- P0 `non_numeric_value`: 4
- P1 `missing_periods_gt20pct`: 499
- P1 `stale`: 3437
- P2 `missing_metadata`: 39
- P2 `out_of_order_periods`: 44
- P2 `small_gaps`: 1864
- P3 `all_null`: 280
- P3 `declared_frequency_mismatch`: 18
- P3 `descending_order`: 115
- P3 `missing_periods_gt20pct`: 10
- P3 `missing_unit`: 80
- P3 `mixed_granularity_dropped`: 7
- P3 `numeric_as_string`: 25
- P3 `outlier_signal`: 2855
- P3 `stale`: 177

## Coverage by sector (top 40 by series count)
| sector | page | files | series | median cov | stale | P0 | P1 | P2 |
|---|---|---|---|---|---|---|---|---|
| steel | Thep | 12 | 4159 | 1.0 | 2697 | 0 | 28 | 47 |
| hydro | Dien | 21 | 4115 | 1.0 | 1524 | 0 | 2 | 104 |
| vlxd |  | 2 | 3210 | 1.0 | 3071 | 0 | 3524 | 507 |
| bot |  | 4 | 2710 | 1.0 | 48 | 0 | 0 | 2 |
| company | Ca-tra | 3 | 2050 | 1.0 | 8 | 0 | 8 | 421 |
| agri | Nong-nghiep | 6 | 1701 | 1.0 | 109 | 0 | 46 | 154 |
| oil | Dau-khi | 13 | 1395 | 1.0 | 148 | 0 | 0 | 9 |
| construction | Xay-dung | 4 | 1384 | 1.0 | 22 | 0 | 0 | 7 |
| power | Dien | 6 | 1303 | 1.0 | 28 | 0 | 0 | 3 |
| rubber | Cao-su | 4 | 1150 | 1.0 | 124 | 0 | 24 | 108 |
| auto | O-to-xe-may | 13 | 1023 | 1.0 | 310 | 0 | 0 | 35 |
| beer | Bia | 11 | 938 | 1.0 | 121 | 0 | 0 | 83 |
| livestock | Chan-nuoi | 4 | 906 | 1.0 | 471 | 0 | 0 | 0 |
| port | Cang-bien | 10 | 867 | 1.0 | 38 | 0 | 12 | 13 |
| kcn | Bat-dong-san-KCN | 12 | 864 | 1.0 | 72 | 0 | 12 | 18 |
| re | Bat-dong-san | 1 | 863 | 1.0 | 18 | 0 | 0 | 0 |
| textile | Det-may | 11 | 791 | 1.0 | 25 | 0 | 0 | 13 |
| telecom | Vien-thong | 6 | 790 | 1.0 | 78 | 0 | 0 | 0 |
| plastic | Nhua | 4 | 760 | 1.0 | 26 | 0 | 0 | 0 |
| pharma | Duoc | 12 | 749 | 1.0 | 6 | 0 | 0 | 35 |
| electricity-consumption |  | 2 | 734 | 0.8333 | 87 | 0 | 0 | 0 |
| fertilizer | Phan-bon | 1 | 715 | 1.0 | 49 | 0 | 0 | 7 |
| aviation | Hang-khong | 4 | 688 | 1.0 | 20 | 0 | 0 | 22 |
| solar | Dien | 2 | 612 | 1.0 | 136 | 0 | 0 | 0 |
| pangasius |  | 17 | 571 | 0.9855 | 238 | 0 | 0 | 13 |
| retail | Ban-le | 7 | 547 | 1.0 | 9 | 0 | 0 | 29 |
| seafood | Ca-tra | 3 | 530 | 1.0 | 18 | 0 | 0 | 14 |
| ship |  | 1 | 491 | 1.0 | 8 | 0 | 0 | 0 |
| offshore-rigs |  | 5 | 448 | 0.898 | 35 | 0 | 0 | 0 |
| valuation-daily |  | 21 | 436 | 0.9527 | 12 | 0 | 0 | 45 |
| dairy | Sua | 9 | 395 | 1.0 | 32 | 0 | 0 | 61 |
| xd | Vat-lieu-xay-dung | 2 | 367 | 1.0 | 227 | 0 | 237 | 23 |
| valuation |  | 1 | 366 | 0.9893 | 8 | 0 | 0 | 0 |
| electricity | Dien | 1 | 353 | 0.7826 | 147 | 0 | 0 | 0 |
| sugar | Sugar | 3 | 347 | 1.0 | 9 | 0 | 0 | 14 |
| realestate | Bat-dong-san | 7 | 336 | 1.0 | 17 | 0 | 0 | 10 |
| bank | Bank | 2 | 325 | 1.0 | 246 | 0 | 0 | 9 |
| chloralkali | Xut-clo | 7 | 226 | 1.0 | 11 | 0 | 0 | 3 |
| glass |  | 2 | 187 | 1.0 | 5 | 0 | 5 | 8 |
| shrimp | Tom | 6 | 183 | 1.0 | 18 | 0 | 0 | 3 |

## Files with lowest median coverage (>=3 series)
- `data/oil-crude-export.json` median coverage 0.40 over 4 series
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

## Top issues
- **P0** `data/asphalt-fin.json#$.plc.segments_ytd_source.asphalt.revenue.page` non_numeric_value: 6 non-numeric value(s) in numeric series (2025-Q1='25-26'; 2025-Q2='25-26'; 2025-Q3='25-26')
- **P0** `data/asphalt-fin.json#$.plc.segments_ytd_source.chemicals.revenue.page` non_numeric_value: 6 non-numeric value(s) in numeric series (2025-Q1='25-26'; 2025-Q2='25-26'; 2025-Q3='25-26')
- **P0** `data/asphalt-fin.json#$.plc.segments_ytd_source.lubricants.revenue.page` non_numeric_value: 6 non-numeric value(s) in numeric series (2025-Q1='25-26'; 2025-Q2='25-26'; 2025-Q3='25-26')
- **P0** `data/asphalt-fin.json#$.plc.segments_ytd_source.other.revenue.page` non_numeric_value: 6 non-numeric value(s) in numeric series (2025-Q1='25-26'; 2025-Q2='25-26'; 2025-Q3='25-26')
- P1 `data/vlxd-trade.json#$.mirror.690740.reporters.458.value_usd` missing_periods_gt20pct: 82/87 expected periods missing (94%); longest gap 48
- P1 `data/vlxd-trade.json#$.mirror.7004.reporters.699.value_usd` missing_periods_gt20pct: 80/90 expected periods missing (89%); longest gap 42
- P1 `data/vlxd-trade.json#$.mirror.7008.reporters.392.net_kg` missing_periods_gt20pct: 77/80 expected periods missing (96%); longest gap 42
- P1 `data/vlxd-trade.json#$.mirror.7008.reporters.392.tonnes` missing_periods_gt20pct: 77/80 expected periods missing (96%); longest gap 42
- P1 `data/vlxd-trade.json#$.mirror.7008.reporters.392.unit_price` missing_periods_gt20pct: 77/80 expected periods missing (96%); longest gap 42
- P1 `data/vlxd-trade.json#$.mirror.7008.reporters.392.value_usd` missing_periods_gt20pct: 77/80 expected periods missing (96%); longest gap 42
- P1 `data/vlxd-trade.json#$.mirror.7003.reporters.392.net_kg` missing_periods_gt20pct: 76/91 expected periods missing (84%); longest gap 66
- P1 `data/vlxd-trade.json#$.mirror.7003.reporters.392.tonnes` missing_periods_gt20pct: 76/91 expected periods missing (84%); longest gap 66
- P1 `data/vlxd-trade.json#$.mirror.7003.reporters.392.unit_price` missing_periods_gt20pct: 76/91 expected periods missing (84%); longest gap 66
- P1 `data/vlxd-trade.json#$.mirror.7003.reporters.392.value_usd` missing_periods_gt20pct: 76/91 expected periods missing (84%); longest gap 66
- P1 `data/vlxd-trade.json#$.mirror.7003.reporters.702.value_usd` missing_periods_gt20pct: 76/85 expected periods missing (89%); longest gap 39
- P1 `data/vlxd-trade.json#$.mirror.700530.reporters.392.value_usd` missing_periods_gt20pct: 74/88 expected periods missing (84%); longest gap 24
- P1 `data/vlxd-trade.json#$.mirror.690723.reporters.458.value_usd` missing_periods_gt20pct: 73/93 expected periods missing (78%); longest gap 28
- P1 `data/vlxd-trade.json#$.mirror.7008.reporters.764.net_kg` missing_periods_gt20pct: 73/87 expected periods missing (84%); longest gap 33
- P1 `data/vlxd-trade.json#$.mirror.7008.reporters.764.tonnes` missing_periods_gt20pct: 73/87 expected periods missing (84%); longest gap 33

## Unrecognised / unparsed
- skipped_mixed_granularity: 768 (see UNRECOGNISED.csv)
- no_time_series_recognised: 546 (see UNRECOGNISED.csv)
- unparsed_js: 18 (see UNRECOGNISED.csv)
- skipped_unparsed_labels: 8 (see UNRECOGNISED.csv)
- invalid_json: 1 (see UNRECOGNISED.csv)

## Method notes
- Daily series without weekend observations assume Mon-Fri (`calendar=assumed_business_days`); holiday-sized gaps (<=6% missing, run <=6) are not raised as issues. Daily series observed on weekends use all days.
- Periods after the as-of date, labelled E/F, or quarters/years not yet complete are excluded from coverage.
- Outliers (|robust z|>6 on log-diffs) are P3 signals only.
- Irregular series (no regular frequency) are profiled but have no coverage/staleness expectation.
