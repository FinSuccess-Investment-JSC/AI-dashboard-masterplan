# Baseline report (Phase 0)

- Generated: 2026-12-09T00:40:58+00:00  
- Base commit: `77847a1a95c5fdff636a2f2873afb607323e3e9d`  
- Regenerate: `python scripts/platform/inventory.py`

## Counts (script-counted)

| Item | Count |
|---|---:|
| routed_sector_pages | 30 |
| unrouted_pages | 3 |
| static_tabs | 248 |
| static_blocks | 684 |
| registry_blocks | 1431 |
| data_files | 1069 |
| data_files_json | 673 |
| data_files_js | 282 |
| data_files_by_layer | {'evidence': 24, 'silver': 662, 'gold-wrapper': 98, 'gold': 264, 'unreferenced': 21} |
| raw_snapshot_folders | 11 |
| raw_snapshot_files | 755 |
| registry_items | 380 |
| scripts | 468 |
| crawler_like_scripts | 108 |
| tests | 108 |
| app_js_modules | 1467 |

## Sources by pipeline tier

- A: 117
- B: 43
- C: 197
- D: 16
- static: 7

## Automation class

- MANUAL_REVIEW_REQUIRED: 205
- FULLY_AUTOMATABLE: 117
- AUTHENTICATION_REQUIRED: 42
- PARTIALLY_AUTOMATABLE: 16

## Publisher reliability hint (domain-based, to be reviewed)

- Unverified: 273
- Tier 1: 97
- Tier 2: 10

## Public feed status (data/update-status.json, run_at 2026-12-04T03:20:28.177798+00:00)

- Feeds tracked: 34, not ok: 0

## Data hygiene signals

- JSON files without any source/unit/updated metadata field: 165
- Data files referenced by no page, app script or pipeline script: 21 (orphan candidates — review, never auto-delete)
  - `data/beer/overview/chain.json`
  - `data/beer/overview/plans.json`
  - `data/beer/overview/targets.json`
  - `data/chloralkali-wi-contract.json`
  - `data/dairy/overview/chain.json`
  - `data/dairy/overview/plans.json`
  - `data/dairy/overview/targets.json`
  - `data/electricity-consumption/prompts/prompt_1_evnnpc_evnspc.md`
  - `data/electricity-consumption/prompts/prompt_2_evn_botc_nso.md`
  - `data/electricity-consumption/prompts/prompt_3_evncpc_evnhcmc_evnhanoi_tinh.md`
  - `data/electricity-consumption/prompts/prompt_4_iip.md`
  - `data/electricity-consumption/research/ai_supplement_20261207.md`
  - `data/electricity-consumption/research/evn_national.md`
  - `data/electricity-consumption/research/evncpc.md`
  - `data/electricity-consumption/research/evnhanoi.md`
  - `data/electricity-consumption/research/evnhcmc.md`
  - `data/electricity-consumption/research/evnnpc.md`
  - `data/electricity-consumption/research/evnspc.md`
  - `data/electricity-consumption/research/iip_nso.md`
  - `data/electricity-consumption/research/provincial_pc.md`
  - `data/steel-wi-daily-contract.json`


## Pages

| Route | File | Static tabs | Static blocks | Data scripts |
|---|---|---:|---:|---:|
| home | `index.html` | 0 | 0 | 1 |
| oil | `Dau-khi/index.html` | 9 | 40 | 32 |
| sugar | `Sugar/index.html` | 7 | 21 | 12 |
| bank | `Bank/index.html` | 6 | 0 | 6 |
| securities | `Chung-khoan/index.html` | 0 | 0 | 1 |
| power | `Dien/index.html` | 12 | 33 | 31 |
| realestate | `Bat-dong-san/index.html` | 16 | 59 | 15 |
| industrial | `Bat-dong-san-KCN/index.html` | 10 | 10 | 19 |
| textile | `Det-may/index.html` | 11 | 58 | 17 |
| port | `Cang-bien/index.html` | 10 | 51 | 16 |
| agri | `Nong-nghiep/index.html` | 4 | 9 | 8 |
| seafood | `Thuy-san/index.html` | 0 | 0 | 0 |
| shipping | `Van-tai-bien/index.html` | 12 | 54 | 15 |
| aviation | `Hang-khong/index.html` | 9 | 32 | 14 |
| steel | `Thep/index.html` | 9 | 20 | 20 |
| construction | `Xay-dung/index.html` | 13 | 29 | 16 |
| materials | `Vat-lieu-xay-dung/index.html` | 10 | 24 | 19 |
| plastic | `Nhua/index.html` | 9 | 28 | 13 |
| insurance | `Bao-hiem/index.html` | 0 | 0 | 1 |
| retail | `Ban-le/index.html` | 9 | 36 | 17 |
| livestock | `Chan-nuoi/index.html` | 9 | 32 | 13 |
| dairy | `Sua/index.html` | 9 | 12 | 16 |
| beer | `Bia/index.html` | 9 | 24 | 17 |
| auto | `O-to-xe-may/index.html` | 9 | 32 | 15 |
| pharma | `Duoc/index.html` | 8 | 16 | 18 |
| fertilizer | `Phan-bon/index.html` | 4 | 1 | 5 |
| chloralkali | `Xut-clo/index.html` | 6 | 7 | 6 |
| telecom | `Vien-thong/index.html` | 4 | 0 | 11 |
| rubber | `Cao-su/index.html` | 4 | 1 | 7 |
| pangasius | `Ca-tra/index.html` | 11 | 28 | 18 |
| shrimp | `Tom/index.html` | 11 | 27 | 14 |
| (unrouted) | `Dau-tu-cong/index.html` | 0 | 0 | 0 |
| (unrouted) | `duong/index.html` | 0 | 0 | 0 |
| (unrouted) | `Masterplan/index.html` | 8 | 0 | 0 |

Runtime chart counts, JS errors, load times and screenshots: see `data-platform/browser/`.
Series coverage and missing periods: see `data-platform/quality/`.
