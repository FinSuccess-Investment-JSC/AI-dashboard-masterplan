# Data Quality Report

Run 2026-12-08T17:24:50+00:00 | commit `edabd7c6fc` | as-of date 2026-12-08

## Totals
- Files in data/: 1774 (raw bronze, inventory only: 718). Scanned JSON/JS/CSV: 888 (+107 .js twins of .json skipped), parsed: 870, file-level unrecognised/unparsed: 565, path-level unrecognised: 776
- Series profiled: 38033 (skipped as too short/unparseable: 3022); frequency mix: quarterly 15108, monthly 8007, annual 7158, daily 3725, irregular 2372, weekly 1663
- Median coverage (series with an expectation): 1.0; stale series: 7157
- Issues: P0 0, P1 9847, P2 3837, P3 11001, INFO (triaged) 4

## Issues by check
- INFO `duplicate_period_conflict`: 1
- INFO `duplicate_period_same_value`: 1
- INFO `out_of_order_periods`: 1
- INFO `outlier_signal`: 1
- P1 `missing_periods_gt20pct`: 2690
- P1 `stale`: 7157
- P2 `missing_metadata`: 62
- P2 `non_numeric_value`: 2
- P2 `out_of_order_periods`: 81
- P2 `small_gaps`: 3692
- P3 `all_null`: 2610
- P3 `declared_frequency_mismatch`: 18
- P3 `descending_order`: 302
- P3 `missing_unit`: 131
- P3 `mixed_granularity_dropped`: 895
- P3 `numeric_as_string`: 7
- P3 `outlier_signal`: 7038

## Coverage by sector (top 40 by series count)
| sector | page | files | series | median cov | stale | P0 | P1 | P2 |
|---|---|---|---|---|---|---|---|---|
| steel | Thep | 12 | 4159 | 1.0 | 2697 | 0 | 3258 | 366 |
| hydro | Dien | 21 | 4115 | 1.0 | 1524 | 0 | 1542 | 205 |
| bot |  | 4 | 2710 | 1.0 | 48 | 0 | 60 | 48 |
| company | Ca-tra | 3 | 2050 | 1.0 | 8 | 0 | 39 | 657 |
| agri | Nong-nghiep | 6 | 1701 | 1.0 | 109 | 0 | 238 | 154 |
| oil | Dau-khi | 13 | 1395 | 1.0 | 148 | 0 | 272 | 117 |
| construction | Xay-dung | 4 | 1384 | 1.0 | 22 | 0 | 154 | 27 |
| power | Dien | 6 | 1303 | 1.0 | 28 | 0 | 115 | 80 |
| rubber | Cao-su | 4 | 1150 | 1.0 | 124 | 0 | 213 | 180 |
| auto | O-to-xe-may | 13 | 1023 | 1.0 | 310 | 0 | 426 | 117 |
| beer | Bia | 11 | 938 | 1.0 | 121 | 0 | 156 | 93 |
| livestock | Chan-nuoi | 4 | 906 | 1.0 | 471 | 0 | 491 | 43 |
| port | Cang-bien | 10 | 867 | 1.0 | 38 | 0 | 103 | 114 |
| kcn | Bat-dong-san-KCN | 12 | 864 | 1.0 | 72 | 0 | 150 | 34 |
| re | Bat-dong-san | 1 | 863 | 1.0 | 18 | 0 | 80 | 58 |
| textile | Det-may | 11 | 791 | 1.0 | 27 | 0 | 110 | 19 |
| telecom | Vien-thong | 6 | 790 | 1.0 | 78 | 0 | 155 | 88 |
| plastic | Nhua | 4 | 760 | 1.0 | 26 | 0 | 82 | 48 |
| pharma | Duoc | 12 | 749 | 1.0 | 6 | 0 | 76 | 36 |
| electricity-consumption |  | 2 | 734 | 0.8333 | 87 | 0 | 142 | 29 |
| fertilizer | Phan-bon | 1 | 715 | 1.0 | 50 | 0 | 109 | 9 |
| aviation | Hang-khong | 4 | 688 | 1.0 | 20 | 0 | 37 | 113 |
| solar | Dien | 2 | 612 | 1.0 | 136 | 0 | 136 | 0 |
| pangasius |  | 17 | 571 | 0.9855 | 238 | 0 | 357 | 128 |
| retail | Ban-le | 7 | 547 | 1.0 | 9 | 0 | 39 | 42 |
| seafood | Ca-tra | 3 | 530 | 1.0 | 18 | 0 | 91 | 18 |
| ship |  | 1 | 491 | 1.0 | 8 | 0 | 78 | 46 |
| offshore-rigs |  | 5 | 448 | 0.898 | 35 | 0 | 124 | 146 |
| valuation-daily |  | 21 | 436 | 0.9527 | 12 | 0 | 45 | 112 |
| dairy | Sua | 9 | 395 | 1.0 | 32 | 0 | 46 | 68 |
| valuation |  | 1 | 366 | 0.9893 | 8 | 0 | 28 | 346 |
| electricity | Dien | 1 | 353 | 0.7826 | 147 | 0 | 237 | 27 |
| sugar | Sugar | 3 | 347 | 1.0 | 9 | 0 | 40 | 14 |
| realestate | Bat-dong-san | 7 | 336 | 1.0 | 20 | 0 | 35 | 20 |
| bank | Bank | 2 | 325 | 1.0 | 246 | 0 | 249 | 10 |
| chloralkali | Xut-clo | 7 | 226 | 1.0 | 11 | 0 | 14 | 17 |
| shrimp | Tom | 6 | 183 | 1.0 | 18 | 0 | 35 | 3 |
| fuel |  | 8 | 182 | 1.0 | 33 | 0 | 37 | 28 |
| daily |  | 1 | 148 | 1.0 | 1 | 0 | 1 | 22 |
| insurance | Bao-hiem | 2 | 143 | 1.0 | 12 | 0 | 22 | 12 |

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
- P1 `data/hydro/sba.json#$.hydrology[plant_id=sba-khe-dien|source_id=s_month].operating_capacity_mw` missing_periods_gt20pct: 2044/3146 expected periods missing (65%); longest gap 1283
- P1 `data/hydro/sba.json#$.hydrology[plant_id=sba-khe-dien|source_id=s_month].rainfall_mm` missing_periods_gt20pct: 2044/3146 expected periods missing (65%); longest gap 1283
- P1 `data/valuation-daily/aviation.json#$.tickers.HVN.pe` missing_periods_gt20pct: 1194/2325 expected periods missing (51%); longest gap 1133
- P1 `data/valuation-daily/telecom.json#$.tickers.MFS.pe` missing_periods_gt20pct: 1137/1880 expected periods missing (60%); longest gap 183
- P1 `data/valuation-daily/steel.json#$.tickers.TLH.pe` missing_periods_gt20pct: 1123/2325 expected periods missing (48%); longest gap 453
- P1 `data/valuation-daily/steel.json#$.tickers.SMC.pe` missing_periods_gt20pct: 984/2325 expected periods missing (42%); longest gap 658
- P1 `data/valuation-daily/aviation.json#$.tickers.HVN.pb` missing_periods_gt20pct: 918/2325 expected periods missing (39%); longest gap 822
- P1 `data/valuation-daily/telecom.json#$.tickers.MFS.pb` missing_periods_gt20pct: 766/1880 expected periods missing (41%); longest gap 182
- P1 `data/valuation-daily/auto.json#$.tickers.TMT.pe` missing_periods_gt20pct: 743/2325 expected periods missing (32%); longest gap 457
- P1 `data/valuation-daily/oil.json#$.tickers.PVB.pe` missing_periods_gt20pct: 682/2325 expected periods missing (29%); longest gap 263
- P1 `data/valuation-daily/agri.json#$.tickers.HNG.pe` missing_periods_gt20pct: 674/1043 expected periods missing (65%); longest gap 588
- P1 `data/valuation-daily/construction.json#$.tickers.BCC.pe` missing_periods_gt20pct: 653/2196 expected periods missing (30%); longest gap 584
- P1 `data/realestate-wi-data.json#$.blocks.macro.series.refi_rate.records.value` missing_periods_gt20pct: 649/741 expected periods missing (88%); longest gap 24
- P1 `data/valuation-daily/aviation.json#$.tickers.AST.pe` missing_periods_gt20pct: 626/2323 expected periods missing (27%); longest gap 544
- P1 `data/valuation-daily/agri.json#$.tickers.MML.pe` missing_periods_gt20pct: 625/1805 expected periods missing (35%); longest gap 502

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
