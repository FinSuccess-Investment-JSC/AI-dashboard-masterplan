# Formula audit: sector dashboards (09/12/2026)

Full table: `FORMULA_AUDIT.csv` (47 rows). Tests: `node tests/platform/formula_audit.test.cjs`. The suite stays green. Confirmed bugs are listed under `KNOWN_BUGS` and print `STILL PRESENT` or `FIXED`. No dashboard, app or data file was changed.

**Verdicts:** 19 OK · 11 BUG · 11 RISK · 5 DIVERGED_COPY · 1 UNCLEAR. Severity of the bugs: 2 × P0, 2 × P1, 5 × P2, 2 × P3 (F-SV-01 and F-PY-04).

## Modules reviewed
- **JS, shared:** `data-math`, `industry-fin`, `peer-valuation`, `company-trend`, `sector-companies`, `financial-comparison`, `sector-smart`, `sector-visuals` (yoyAt), `chart-types` (the right-click `%Δ` / `%Δ cùng kỳ` / `Rebase` menu), `tab-recap` (deltas in the recap tiles), `share-image` (growth arrows and CAGR), `sector-consensus`.
- **JS, single sector:** the CAGR functions in `Bia/app/beer-market.js` and `Det-may/app/textile-export.js`.
- **Python:** `update_company_comparison.py` (feeds the financial-comparison table in 22 pages), `build_*_financials.py` (template `build_power_financials.py`, 20 builders that feed every `*_FIN`), `build_insurance_wi.py`, `build_realestate_wi.py`.
- **Real-data checks:** all 20 `data/*-financials.js` files have contiguous quarters (0 gaps). Index-based TTM and YoY in `industry-fin` and `sector-companies` are therefore valid on today's data.

## Diverged copies (1465 app files hashed by basename)
| Module | Copies / variants | Formula impact |
|---|---|---|
| `industry-fin.js` | 26 / 2 | **Hang-khong** adds `ratio(..., {posDen})` (null when the denominator ≤ 0). The other 25 copies lack this fix (F-IF-06). |
| `sector-visuals.js` | 18 / 7 | **Duoc** passes series with `basis: 'yoy_pct'` through unchanged. The other copies would compute a YoY of a YoY series (F-SV-02). There is no live impact today because only the pharma data has such series. |
| `company-trend.js` | 24 / 4 | Shared metric definitions are identical. 5 sectors have 22 metrics, 19 sectors have 11. Dien and KCN differ in notes and UI (F-CT-06). |
| `peer-valuation.js` | 26 / 4 | `metrics()` is identical in all 27 files (incl. `assets/`). Only the profiles and table toggles differ (Dau-khi, Dien, Thep). |
| `sector-smart.js` | 24 / 6 | UI and search only; no formulas. |
| `chart-types.js`, `tab-recap.js` | 28 / 6, 26 / 5 | The calculation blocks (`viewModel`, `lag`) are identical in every copy. |
| `data-math.js`, `financial-comparison.js`, `sector-companies.js` | 22 / 23 / 25 copies | Identical. |

## Confirmed bugs (all reproduced by executing the real code)
1. **F-SC-01 · P0 · `*/app/sector-companies.js:22` (25 pages).** In the per-company YoY, `(ni/|b| − sgn b)·100·sgn b` reverses the sign whenever the base quarter is a loss.
   - Repro: −10 → +5 gives **−150%** (should be +150% or null). −10 → −20 gives **+100%** (should be −100%).
   - Live Q3/2026 values: NVL shows −227% (should be +227%), DTK shows +4881% (should be −4881%). Also affected: HAX, BCC, IDP, TNH, PPC, HND, VNA, POM, SMC, VTC, GIL.
   - Affected chart: "Lãi ròng quý gần nhất so cùng kỳ" in the "Doanh nghiệp niêm yết" tab of every page that loads `sector-companies.js`. Both the bar direction and the colour are wrong.
2. **F-SC-02 · P0 · `sector-companies.js:47`.** The group card "Lãi ròng 4 quý" computes `(tt/|tp| − 1)·100·sgn tp`.
   - Repro: tp −10, tt 5 gives +50% (should be +150%).
   - Live: Ô tô "Sản xuất & lắp ráp" shows +1% (should be +199%). Dược "Bệnh viện" shows **+241% while the loss widened** (should be −41%). Thép "Thương mại thép" shows +11% (should be +189%).
3. **F-IF-03 / F-CT-03 · P1 · `industry-fin.js:94-95` (25 copies), used by `company-trend.js:50`.** `ratio()` accepts a negative denominator.
   - Repro: npat −10 per quarter and equity −200 gives ROE **+20%**.
   - Live: Thép POM (average equity −642) gets ROE TTM +125%, drawn clamped at 100 in the company-trend ROE line.
4. **F-PV-01 · P2 · `peer-valuation.js:113,119,133`.** Same root cause as bug 3. The code hides ROE only when |ROE| > 100, so a loss-making company with negative equity can appear in the "P/B vs ROE" and "biên gộp vs ROE" scatter charts with a positive ROE. POM is hidden today only because its ROE is above 100.
5. **F-CT-02 · P2 · `company-trend.js:52`.** Net debt ÷ EBITDA with a negative EBITDA returns a negative multiple. Repro: −20x, which reads like net cash. Live data has PDR at −38.7x and THB/HAT at +2.3x, but the metric is not in those sectors' current sets. The `peer-valuation` table already guards this case (`dv` requires b > 0).
6. **F-CHT-01/02/03 · P2 · `chart-types.js:344,352` (29 copies).** `yoyLag` returns 4 only if the first label starts with "Q", otherwise 12 rows.
   - On an annual chart, "%Δ cùng kỳ" compares 2025 with 2013: +11.9% instead of +0.9%.
   - Labels like `2024Q1` get lag 12, so the result is null instead of +20%.
   - `%Δ` with a negative base gives −150% for −10 → 5.
   - Affects every time chart through the right-click menu. It is not the default view.
7. **F-SV-01 · P3 · `sector-visuals.js:23-27`.** In the YoY heatmap, a negative base gives an inverted sign (−10 → 5 = −150%). No live case in the 16 pages that use the base copy.
8. **F-PY-04 · P3 · `scripts/build_insurance_wi.py:24`.** `(r.get(x) or 0)/BN` turns a missing premium, claim or financial-revenue value into 0.0 (Python repro). No affected rows in the current data.

## Risks (no confirmed wrong output on live data, or behaviour is intended)
- **F-PV-02 (P2):** EV = market cap + (debt‖0) − (cash‖0). When the balance sheet is missing, EV equals the market cap (repro: 1000), which distorts the default "P/E vs EV/CF" chart. The profile EV (`evn`) is correctly null in the same case. **F-PV-03:** `at()` falls back to the latest available quarter.
- **F-TR-01/02 (`tab-recap.js:85-92`):** YoY is positional, so a missing month shifts the comparison. Repro: −45% labelled "cùng kỳ" when the true value is +10%. When the previous value is null, the tile compares with an older period but still labels it "kỳ trước".
- **F-CT-05 (UNCLEAR, Dien only):** "Cộng gộp nhóm" combined with a sector metric (ROE, EBITDA…) reads `L.s[key]`, which is undefined. This could break the chart. It was not executed because it needs a DOM, so it needs a browser check.
- **F-DM-03:** `periodClose` returns null for a week whose last row is null, even if an earlier close exists (documented behaviour).
- **F-CAGR-02:** CAGR returns NaN, not null, when the end value is negative (beer, textile).
- **F-IF-07:** totals cover only the companies with data, so changes in coverage can make the trend jump. `cov` is returned but not always shown.
- **F-PY-03:** quarterly cash flow is checked against the annual figure, but the current incomplete year and the income-statement quarters are never reconciled, so a YTD-shaped quarter could get through.
- **F-PY-05:** in `build_realestate_wi.py:190`, a missing market cap becomes 0.
- **F-SCN-01:** "P/E TTM ngành" excludes loss makers. The method is stated on the page.

## Rules that pass
- **TTM and annual totals:** TTM needs 4 consecutive quarters. Annual flows need all 4 quarters, balance-sheet items take Q4, and averages use (end + year-ago)/2. No balance-sheet items are summed across dates (`industry-fin`, `company-trend annual`).
- **Weighted ratios:** sector ratios are Σ numerator ÷ Σ denominator over the same company set. They are never averages of company ratios.
- **YoY:**
  - `industry-fin.growth` and `company-trend` use the same period one year earlier. They are like-for-like, return null when the base is missing, zero or negative, and never fall back to another period.
  - `sector-visuals` matches the same month by label, so it is gap-safe.
- **Profit fields:** ROE uses consolidated profit (incl. NCI) over equity that also includes NCI, so the two are consistent. `sector-companies` uses `npat_parent`. `financial-comparison` uses "Net Income to Common", and its label says so.
- **Python comparison builder:** `update_company_comparison.ratio()` returns None when the denominator is ≤ 0. ROE and ROA use the average of the opening and closing balances, require an exact prior date, and quarterly values are not annualised.

## Suggested order of fixes (methodology unchanged)
1. In `sector-companies` (both formulas), use `(x − b)/|b|` or return null when b ≤ 0, matching what `industry-fin` already does.
2. Make `posDen` from Hang-khong the default in `industry-fin` for ROE, ND/EBITDA and ND/E, then sync to `assets/` and every copy.
3. In `chart-types`, take `yoyLag` from the label frequency and return null when the base is ≤ 0.
4. Port the Duoc `basis` handling to `assets/sector-visuals.js`.

When a fix lands, its `KNOWN_BUGS` entry prints `FIXED`. Move it into the asserted tests at that point.
