# Triage: finance and transport sectors (2026-12-09, triage-agent finance)

Verdicts: `data-platform/quality/DQ_VERDICTS.d/<sector>.json` (14 files). Engine re-run done; EXPECTED and
FALSE_POSITIVE issues are INFO. Remaining P1 = CONFIRMED items only (nothing undecided).
Note: the GitLab scheduled refresh has not committed since 2026-12-04, which affects several "unrecoverable" gaps.

## P0/P1 before -> after, per sector (issue counts)

| sector | before | after | EXPECTED | FALSE_POS | CONFIRMED (groups) |
|---|---|---|---|---|---|
| bank | 249 | 167 | 3 groups | 1 | 4 |
| telecom | 155 | 32 | 6 | 1 | 1 |
| kcn | 150 | 12 | 3 | 2 | 1 |
| port | 103 | 13 | 2 | 3 | 3 |
| re | 80 | 0 | 1 | 1 | 0 |
| ship | 78 | 0 | 1 | 1 | 0 |
| aviation | 37 | 0 | 2 | 4 | 0 |
| realestate | 35 | 0 | 4 | 2 | 0 |
| valuation-daily | 45 | 6 | 14 files | 0 | 2 |
| valuation | 28 | 4 | 1 | 0 | 1 |
| shipping | 31 | 15 | 0 | 2 | 2 |
| realestate-market | 25 | 14 | 0 | 1 | 1 |
| insurance | 22 | 20 | 2 | 0 | 2 |
| daily | 1 | 1 | 0 | 0 | 1 |
| total | 1039 | 284 | | | |

## Reasons behind the bulk downgrades (all verified in files/scripts)
- *-financials (kcn, port, re, ship, telecom, aviation): quarterly cash-flow items are nulled by the builder
  when 4 quarters differ >5% from the VNDirect annual figure, or VNDirect has no quarterly CF; annual CF is kept in
  `cf_annual`. `$.checks.cf_year_mismatch` is a QA block (FALSE_POSITIVE). chg_* ending 2026Q2 = direct-method reporters.
- valuation-daily / valuation-history: P/E, P/B <= 0 are null by design (`scripts/build_valuation_daily.py`).
  Checked against `npat_parent`/`equity`: HNG, TAR, TNH, STK, NTL, VTC, POM earnings negative; POM and HVN equity
  negative in the null windows; DXS, VGI, MFS etc. are pre-listing gaps.
- Series split by attribute (source_name, price_unit, precision, cohort): aviation dom_share, realestate-market
  USD/VND bases, kcn-market PRE/POST cohorts; latest periods exist in sibling series.
- SBV monthly money/credit tables (bank funding/credit, insurance/realestate macro): latest Aug-2026, lag ~99 d,
  within the registry's "1-3 months" window (EXPECTED, re-check mid-Dec).

## CONFIRMED items, ranked

1. **Bank quarterly blocks stuck at 2026Q2** (`data/bank-wi-data.js`: bank-ratios 112, yield-funding 36,
   asset-quality 10, other-funding 2). Q3/2026 BCTC published late Oct; `bank-wi-status.json` (12-02) still
   says 2026Q2. Cause: Wi ratio_bank_ttm/sector_ratio_bank not carrying Q3 or routine did not re-pull.
   Action: re-run Wi bank.wi.quarterly, fallback VNDirect BCTC, `python scripts/build_bank_wi.py`.
   Page: Bank/index.html.
2. **Telecom MFS has no quarterly financials after 2019Q1** (`data/telecom-financials.json` `$.data.MFS.*`, 32
   series). Verified at VNDirect finfo: only 2019-03-31 exists; MFS listed UPCoM 2019-04-16. Also drives MFS P/E,
   P/B ending 2026-06/07 in `valuation-daily/telecom.json` and `valuation-history.json` (4 series each).
   Action: get quarterly BCTC from WiData/IR or mark MFS annual-only. Page: Vien-thong/index.html.
3. **Bank sector P/B-P/E daily ends 2026-10-08** (`bank-wi-data.js` valuation.sector_daily) vs bank snapshot
   2026-12-01. Cause: raw `data/raw/wi/sector_ratio_daily_107.json` not re-pulled. Action: re-pull, rebuild.
4. **Bank HNX auction sessions end 2026-10-21** (bonds-macro.sessions) while yields run to 12-02. Action: re-pull
   gbond primary auctions (6 Wednesdays missing). Page: Bank/index.html.
5. **HCMC Q3/2026 housing market all null** (`realestate-market/hcm_series.json`; note "CBRE Q3/2026 not found,
   checked 2026-10-28"). Hanoi has Q3. Action: re-search CBRE/Savills HCMC Q3, fill with source links, run
   `build_realestate_market.py`. Page: Bat-dong-san/index.html (bds-08).
6. **Drewry WCI composite missing 2026-08-27..10-01** (`port-public-data.json` wci, 6 weeks) and **FBX missing
   11-23..11-30, 12-02, 12-03** (`port-public-data.json` and `shipping-public-data.json`). Sources show only the
   latest value, so unrecoverable except via press archives. Action: backfill WCI from Drewry releases, label FBX
   gap, keep daily capture alive. Pages: Cang-bien, Van-tai-bien.
7. **TCE tanker weekly missing 2026-10-09 and 10-16** (`shipping-daily-public-data.json`, 5 routes). Action:
   backfill from Affinity Tanker Weekly PDFs (Hellenic Shipping News). Page: Van-tai-bien (TCE chart).
8. **KCN segment balances stale** (`data/kcn/segments.json`: KBC, NTC, SIP end 2026Q1, LHG 2026Q2). User-triggered
   BCTC reading; Q2/Q3 not appended. Action: read Q2/Q3 BCTC. Page: Bat-dong-san-KCN/index.html.
9. **Cat Lai throughput lacks full-year 2024/2025** (`port-corridors.js`, `port/corridors/hcm.json`; only
   2021-2023 and 4T/2024). Action: add TCL/SNP annual figures. Page: Cang-bien (HCM corridor).
10. **Insurance BVH revenue-mix (ratio_ins c4-c8) null 2024Q1-Q4 and 2026Q1-Q3** (insurance-public-data.json and
    insurance-wi-data.json, 10 series). Action: check Wi vs BCTC notes or hide BVH for those quarters.
    Page: Bao-hiem/index.html.
11. **LTG P/E and P/B null since 2024-09-30** (`valuation-daily/agri.json`, 2 series): LTG financials null since
    2024Q2 in `agri-data.json`. Action: check LTG listing/BCTC status. Page: Nong-nghiep valuation.
12. **Frozen `vn_power_daily` solar feed ends 2024-06-03** (`data/daily-data.js`, 1 series); still read by
    `assets/sector-layout.js` and `catalyst-board.js`. Action: refresh from EVN/NLDC or retire. Page: Dien/index.html.

## Not verified
- Whether WiData already has Bank Q3/2026 and SBV Sep/Oct monthly data (WiData lookup was not run; only
  bank-wi-status.json and raw files were checked).
- Telecom ITU 2025 and NSO 2023Q1 gaps are marked EXPECTED on the basis of release lag and age, not checked at source.
- Dashboard rendering was not opened in a browser.
