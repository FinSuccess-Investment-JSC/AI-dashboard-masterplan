# DQ triage: energy and materials sectors (2026-12-09)

By triage-agent energy. Verdict files: `data-platform/quality/DQ_VERDICTS.d/<sector>.json` (20 files). Engine re-run done (`python scripts/platform/dq_engine.py`, 47 s): overall P0 0, P1 433.
Scope: checks `stale`, `missing_periods_gt20pct` (no `duplicate_period_conflict` in these sectors). EXPECTED/FALSE_POSITIVE verdicts move the issue to INFO with the reason; CONFIRMED stay P1 by design.

## Per sector: P1 before -> after, verdicts (EXPECTED / FALSE_POSITIVE / CONFIRMED, counted as verdict rules)

| sector | P1 before | P1 after | rules E/FP/C |
|---|---|---|---|
| steel | 3258 | 28 | 8/5/2 |
| hydro | 1542 | 2 | 4/4/2 |
| electricity (bundle .js) | 237 | 0 | 1/0/0 |
| electricity-consumption | 142 | 0 | 15/1/0 |
| solar | 136 | 0 | 2/0/0 |
| power | 115 | 0 | 2/2/0 |
| oil | 272 | 6 | 4/2/2 |
| oil-output | 12 | 0 | 0/1/0 |
| gas | 20 | 0 | 2/1/0 |
| gas-supply | 8 | 0 | 0/3/0 |
| offshore | 20 | 0 | 1/0/0 |
| offshore-rigs | 124 | 0 | 5/0/0 |
| fuel | 37 | 12 | 5/1/1 |
| material | 50 | 2 | 1/0/1 |
| construction | 154 | 0 | 3/1/0 |
| bot | 60 | 0 | 3/3/0 |
| fertilizer | 109 | 1 | 4/2/1 |
| chloralkali | 14 | 0 | 4/5/0 |
| plastic | 82 | 0 | 2/1/0 |
| rubber | 213 | 26 | 6/1/4 |
| total | 6605 | 77 | |

Note: "bad before" is dominated by a few structural misreads: `shfe-rb-daily.json` (1316, contract codes read as years), Comtrade bronze CSVs (1275), `hydro/sbh.json` + `others_a.json` (one series per monthly source_id, ~1075).

## Main classes (why most issues fell to INFO)

- Quarterly cash-flow nulls (all `*-financials.json`, fertilizer/chloralkali/rubber `fin`): by design, documented in `scripts/build_*_financials.py` (quarterly LCTT nulled when the 4 quarters do not reconcile with the annual figure; annual in `cf_annual`). `checks.cf_year_mismatch` is a QC list (FALSE_POSITIVE).
- Series split by key columns (monthly `source_id`, `metric_definition`, `original_value=0`, flag columns, NSO status): FALSE_POSITIVE, the underlying plant/series is current (hydro to 2026-12-03, gas to 2026-10).
- Source-side limits: Comtrade (China no monthly after 2024-12, Viet Nam years late), FAOSTAT/WDI 2024, JODI country-level reporting, IVC reports (latest Q4/2025, checked live), SJD sheet (2025 row last), Westwood offshore editions (own coverage_report.json), NASA POWER final (~3 months).
- Seed/archive: `hydro-reservoirs-seed.json` (live file `hydro-reservoirs.js` ends 2026-12-08), `oil-crude.json` STEO vintage 0, `fuel/import_2015_2018.json`.

## CONFIRMED items, ranked (still P1)

1. **Fertilizer feeds never scheduled** (`data/fertilizer-data.json`, `$.series.urea_zce_daily`): ends 2026-11-24. Cause: `fetch_fertilizer_markets.py` (and the other `fetch_fertilizer_*`) are "chay tay" per registry `fertilizer.public.markets`, absent from `scripts/ci_public_feeds.sh`; last fetch 2026-11-25 (predates the GitLab outage). Action: run `fetch_fertilizer_markets.py && build_fertilizer.py`, then add fetchers to `ci_public_feeds.sh` (and the GitHub workflow copy). Page: Phan-bon/index.html (pb-00, pb-10..pb-18, pb-c-*).
2. **Rebar monitor manual inputs stale** (`data/steel/rebar/rebar-monitor.js`, 20 issues): VSA monthly/quarterly sales end 2026-03, HPG pipe-house quarterlies end 2026Q2, billet/coking monthly end 2026-04, HMS 2025-11, CB300 VJS 2026-07. Cause: tier C manual report entries not refreshed (`build_steel_rebar.py` only auto-refreshes iron ore). Action: ingest newer VSA (Apr-Nov 2026) and report prints into `data/steel/rebar/sources`, run `build_steel_rebar.py`. Page: Thep/index.html (th-rb-29, th-17; registry steel.docs.vsa-hrc, steel.wi.daily).
3. **HRC premium quotes stop at 2026-08** (`data/steel/hrc/hrc-monitor.js`, `$STEEL_HRC.premium.hpg|fhs`): Sep-Nov 2026 offers not entered (tier C). Action: re-read HPG/Formosa offers, `build_steel_hrc.py`. Page: Thep/index.html (th-hrc-px; steel.docs.hrc-monitor).
4. **NSO crude/gas/LPG output gap 2025-12..2026-06** (`data/oil-public-data.js` `$OIL_PUBLIC.nso.series`): `nso-monthly.json` lists those workbooks but the series is empty (parser/row label change). Crude and gas are bridged by `data/oil-output/*.csv` (137 months), LPG is not. Action: debug `scripts/fetch_nso.py` for those workbooks, rerun, `build_oil_public.py`. Page: Dau-khi/index.html (oil.vn-production, dau-khi-15 for crude/gas).
5. **Customs crude/fuel export gap 2022-02..2025-03** (`data/oil-public-data.js` `customs.series.exp_*`, 38 months): never backfilled between history and the `--recent 45` window. Action: `fetch_customs.py` over explicit range, `build_oil_public.py`. Page: Dau-khi/index.html (upstream block uses oil-crude-export.js, this is the secondary extract).
6. **Rubber company annuals stop at 2024** (`data/rubber/ops.json`, `rubber-data.json` `$.ops.companies`: DRI area/volumes/ASP, GVR purchased_t; GVR yield only 2021). BCTN 2025 is out. Action: add 2025 rows (tier C, rubber.manual.company), `build_rubber.py`. Page: Cao-su/index.html (cs-cs-01..06, cs-04/56/59/60).
7. **Malaysia NR production missing 2025-10..2026-01** (`data/rubber/demand.json` `my_production`): hand-entered between two DOSM releases. Action: backfill from DOSM monthly rubber statistics. Page: Cao-su/index.html (rubber.manual.demand).
8. **Fuel tracker annual series end 2020-2024** (`data/fuel/normalized.csv`, 12 series; market consumption/refinery/supply_traders to 2024, PLX/OIL volumes and stores to 2020-2023): no 2025 values; unverified whether PLX/OIL still disclose each breakdown. Action: add 2025 from MOIT/BCTN or mark discontinued, `build_fuel_tracker.py`. Page: Dau-khi/index.html (05 Phan phoi).
9. **DRL (Dray H'Linh 2) hydro revenue/avg price end 2026-08** (`data/hydro-monitor.js`; `others_b.json` last_data_date 2026-08-31) while peers reach 2026-10. Action: `scripts/hydro/fetch_others_b.py`, check DRL Sep/Oct disclosure, `build_hydro_monitor.py`. Page: Dien/index.html (hydro monitor).
10. **VJS rebar brand missing Aug-Nov 2026** (`data/material-prices.json` `brand_monthly` cb240/d10): other 8 brands reach 2026-11. Cause: Wi steel_brand copy has no VJS quote. Action: check `data/raw/material-prices/wi`, rerun Wi routine or mark brand discontinued. Page: Vat-lieu-xay-dung/index.html (xd-mp-brand; materials.wi.steel_brand).

## Pipeline outage note

`data/update-status.json` run_at is 2026-12-04 with 0 errors; no tier-A feed in these sectors was found stale only because of the missing GitLab refreshes (hydro, offshore, JODI, electricity, solar, gas are current to 2026-12-03..08 or at source limit). Nothing above is explained by the outage except that all feeds in `ci_public_feeds.sh` will be 5+ days behind until the schedule resumes.

## Not decided / observations

- Fuel PLX/OIL annual series: cannot tell if disclosure stopped (kept CONFIRMED).
- Electricity-consumption 2025-07-scope series (e.g. EVNNPC to 2026-06, EVNCPC to 2026-09) set EXPECTED on the irregular-publication basis; not verified against EVN press releases.
- Outside scope but noticed: `cf_annual` `da` is 0.0 for most years for HRC, DRC, BRR (rubber) and SBA (power) in VNDirect annual CF; likely a missing code coded as 0 (check with the data owner).
- Fertilizer `fin` was captured 2026-11-25 and already has 2026Q3; chloralkali `fin` 2026-11-26.
