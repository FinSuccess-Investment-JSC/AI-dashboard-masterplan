# Cross-dataset consistency

Same benchmark in different files, compared on overlapping periods of the same frequency.
DIFFERENT is a review signal, not proof of error (spot vs average, source, scope).

| concept | series found | files | IDENTICAL | CLOSE (<1%) | SCALE_DIFF | DIFFERENT |
|---|---:|---:|---:|---:|---:|---:|
| brent_price | 48 | 10 | 11 | 6 | 0 | 21 |
| wti_price | 2 | 2 | 0 | 0 | 0 | 0 |
| henry_hub | 2 | 2 | 0 | 0 | 0 | 0 |
| jkm_lng | 1 | 1 | 0 | 0 | 0 | 0 |
| coal_newcastle | 3 | 3 | 0 | 0 | 0 | 1 |
| usd_vnd | 9 | 9 | 9 | 27 | 0 | 0 |
| hrc_price | 0 | 0 | 0 | 0 | 0 | 0 |
| urea_price | 6 | 2 | 2 | 0 | 0 | 2 |
| vn_power_output | 17 | 1 | 0 | 0 | 0 | 0 |

## DIFFERENT pairs (largest overlap first, up to 25)

- brent_price daily: `data/daily-data.js#$SECTOR_DAILY.sources.brent.records.value` vs `data/rubber-data.json#$.series.brent_fut_d.records.value` — overlap 494, median diff 2.00%, worst 2026-10-02: 135.51 vs 102.25
- brent_price monthly: `data/fertilizer-data.json#$.series.brent.records.value` vs `data/plastic-prices.json#$.series.brent.records.c1` — overlap 142, median diff 1.12%, worst 2026-04: 120.4 vs 102.814
- brent_price monthly: `data/oil-refinery.js#$OIL_REFINERY.refinery_crude_benchmarks.records.brent` vs `data/plastic-prices.json#$.series.brent.records.c1` — overlap 142, median diff 1.12%, worst 2026-04: 120.4 vs 102.814
- brent_price monthly: `data/oil/refinery/refinery_crude_benchmarks.json#$.records.brent` vs `data/plastic-prices.json#$.series.brent.records.c1` — overlap 142, median diff 1.12%, worst 2026-04: 120.4 vs 102.814
- brent_price monthly: `data/plastic-prices.json#$.series.brent.records.c1` vs `data/rubber-data.json#$.series.brent.records.value` — overlap 142, median diff 1.12%, worst 2026-04: 102.814 vs 120.4
- brent_price monthly: `data/agri-data.json#$.series.wb_brent.records.value` vs `data/shipping-public-data.json#$.blocks.commodity.series.brent.records.value` — overlap 131, median diff 3.19%, worst 2020-03: 33.0 vs 14.85
- brent_price monthly: `data/oil-refinery.js#$OIL_REFINERY.refinery_crude_benchmarks.records.brent` vs `data/shipping-public-data.json#$.blocks.commodity.series.brent.records.value` — overlap 131, median diff 3.19%, worst 2020-03: 33.0 vs 14.85
- brent_price monthly: `data/oil/refinery/refinery_crude_benchmarks.json#$.records.brent` vs `data/shipping-public-data.json#$.blocks.commodity.series.brent.records.value` — overlap 131, median diff 3.19%, worst 2020-03: 33.0 vs 14.85
- brent_price monthly: `data/rubber-data.json#$.series.brent.records.value` vs `data/shipping-public-data.json#$.blocks.commodity.series.brent.records.value` — overlap 131, median diff 3.19%, worst 2020-03: 33.0 vs 14.85
- brent_price monthly: `data/fertilizer-data.json#$.series.brent.records.value` vs `data/shipping-public-data.json#$.blocks.commodity.series.brent.records.value` — overlap 130, median diff 3.19%, worst 2020-03: 33.0 vs 14.85
- brent_price monthly: `data/plastic-prices.json#$.series.brent.records.c1` vs `data/shipping-public-data.json#$.blocks.commodity.series.brent.records.value` — overlap 130, median diff 3.16%, worst 2020-03: 33.947 vs 14.85
- brent_price monthly: `data/oil-crude.json#$.steo.prices.brent` vs `data/shipping-public-data.json#$.blocks.commodity.series.brent.records.value` — overlap 60, median diff 2.39%, worst 2026-03: 103.13 vs 126.69
- brent_price monthly: `data/oil-crude.json#$.steo.prices.brent` vs `data/plastic-prices.json#$.series.brent.records.c1` — overlap 58, median diff 1.25%, worst 2026-10: 123.93 vs 108.413
- brent_price monthly: `data/oil-crude.json#$.steo.prices.brent` vs `data/shipping-wi-data.json#$.blocks.commodity.series.brent.records.value` — overlap 39, median diff 2.99%, worst 2026-09: 114.16 vs 97.52
- brent_price monthly: `data/shipping-public-data.json#$.blocks.commodity.series.brent.records.value` vs `data/shipping-wi-data.json#$.blocks.commodity.series.brent.records.value` — overlap 39, median diff 2.37%, worst 2026-09: 115.91 vs 97.52
- brent_price monthly: `data/agri-data.json#$.series.wb_brent.records.value` vs `data/shipping-wi-data.json#$.blocks.commodity.series.brent.records.value` — overlap 38, median diff 3.02%, worst 2026-09: 116.8 vs 97.52
- brent_price monthly: `data/oil-refinery.js#$OIL_REFINERY.refinery_crude_benchmarks.records.brent` vs `data/shipping-wi-data.json#$.blocks.commodity.series.brent.records.value` — overlap 38, median diff 3.02%, worst 2026-09: 116.8 vs 97.52
- brent_price monthly: `data/oil/refinery/refinery_crude_benchmarks.json#$.records.brent` vs `data/shipping-wi-data.json#$.blocks.commodity.series.brent.records.value` — overlap 38, median diff 3.02%, worst 2026-09: 116.8 vs 97.52
- brent_price monthly: `data/rubber-data.json#$.series.brent.records.value` vs `data/shipping-wi-data.json#$.blocks.commodity.series.brent.records.value` — overlap 38, median diff 3.02%, worst 2026-09: 116.8 vs 97.52
- brent_price monthly: `data/fertilizer-data.json#$.series.brent.records.value` vs `data/shipping-wi-data.json#$.blocks.commodity.series.brent.records.value` — overlap 37, median diff 2.93%, worst 2026-09: 116.8 vs 97.52
- brent_price monthly: `data/plastic-prices.json#$.series.brent.records.c1` vs `data/shipping-wi-data.json#$.blocks.commodity.series.brent.records.value` — overlap 37, median diff 2.75%, worst 2026-06: 84.488 vs 73.68
- coal_newcastle monthly: `data/construction-public-data.json#$.blocks.commodity.series.coal_newcastle.records.value` vs `data/construction-wi-data.json#$.blocks.commodity.series.coal_newcastle.records.value` — overlap 24, median diff 6.32%, worst 2025-04: 123.8 vs 97.25
- urea_price monthly: `data/agri-data.json#$.series.wb_urea.records.value` vs `data/fertilizer-data.json#$.series.urea_output.records.value` — overlap 105, median diff 38.97%, worst 2022-04: 925.0 vs 140.0881
- urea_price monthly: `data/agri-data.json#$.series.wb_urea.records.value` vs `data/fertilizer-data.json#$.series.urea_zce.records.value` — overlap 88, median diff 81.87%, worst 2020-02: 214.4 vs 1749.0

## Review notes (2026-12-09)

- Brent monthly exists in 10 files under at least four definitions: World Bank Pink Sheet monthly average
  (`agri-data`, `oil/refinery`, `rubber`, `fertilizer`), ICE futures front month C1 (`plastic-prices`), EIA STEO
  (`oil-crude`), and EIA spot **month-end** close (`shipping-public-data`, labelled "EIA, cuối tháng"). The 2020-03
  gap (33.0 vs 14.85) is month-average vs month-end in the March 2020 crash — EXPECTED, keep as separate series.
- The six files carrying the same Pink Sheet average are copies built by different sector scripts. Proposal
  (REVIEW_REQUIRED, P2-pilot-oil): one canonical `oil.brent.monthly_avg.wb_pink` produced once and read by all
  sectors; same for USD/VND (9 copies, all IDENTICAL/CLOSE).
- Daily Brent: `daily-data` (EIA spot) vs `rubber-data brent_fut_d` (futures) differ by definition (spot vs futures).
