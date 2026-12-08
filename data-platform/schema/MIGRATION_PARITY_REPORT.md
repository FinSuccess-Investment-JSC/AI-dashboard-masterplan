# Migration parity report (read-only adapters)

- Generated 2026-12-08T17:52:40+00:00, commit `9420d763313538aeebf3f55eb6875fbbf5c43c22`, schema 1.0.0
- Datasets in canonical-like dialects: 70; records: 19752; values identical after mapping: 19752 (100.0000%)
- Validation: ERROR 955, WARN 11064, INFO 9012 (detail: SCHEMA_VALIDATION.csv)
- Conflicting duplicates (same series/period/revision/value_type, different value): 43
- Units observed: 19205 records, 110 distinct, unmapped: 66
- Metrics discovered: 387; with more than one unit: 26

Frontend files are untouched; this proves the canonical mapping is lossless for `value` before any migration.

| dataset | records | parity | mismatches |
|---|---:|---:|---|
| `data/agri/observations.csv` | 592 | 100.00% |  |
| `data/agri/seed-observations.csv` | 592 | 100.00% |  |
| `data/auto/sales/raw/dlkt_series.csv` | 1546 | 100.00% |  |
| `data/auto/sales/raw/press_customs.csv` | 168 | 100.00% |  |
| `data/auto/sales/raw/press_vama.csv` | 1138 | 100.00% |  |
| `data/auto/sales/raw/press_vinfast.csv` | 177 | 100.00% |  |
| `data/aviation-data.json` | 363 | 100.00% |  |
| `data/aviation/observations.json` | 363 | 100.00% |  |
| `data/beer/market.json` | 102 | 100.00% |  |
| `data/beer/overview/plans.json` | 4 | 100.00% |  |
| `data/dairy/overview/plans.json` | 6 | 100.00% |  |
| `data/fmc/observations.csv` | 187 | 100.00% |  |
| `data/fuel-tracker.json` | 120 | 100.00% |  |
| `data/fuel/normalized.csv` | 513 | 100.00% |  |
| `data/fuel/raw/01_Thi_truong.csv` | 60 | 100.00% |  |
| `data/fuel/raw/02_San_luong.csv` | 128 | 100.00% |  |
| `data/fuel/raw/03_Cua_hang.csv` | 32 | 100.00% |  |
| `data/fuel/raw/04_Gia_the_gioi.csv` | 45 | 100.00% |  |
| `data/fuel/raw/05_Gia_noi_dia.csv` | 4 | 100.00% |  |
| `data/fuel/raw/06_Cau_phan_thue.csv` | 14 | 100.00% |  |
| `data/fuel/raw/07_Nhap_khau.csv` | 230 | 100.00% |  |
| `data/gas-supply/domestic_gas_landed.json` | 3 | 100.00% |  |
| `data/gas-supply/domestic_gas_production_annual.json` | 46 | 100.00% |  |
| `data/gas-supply/domestic_gas_production_monthly.json` | 442 | 100.00% |  |
| `data/gas-supply/gas_associated_vs_nonassociated.json` | 8 | 100.00% |  |
| `data/gas-supply/gas_field_operational_uptime.json` | 66 | 100.00% |  |
| `data/gas-supply/gas_supply_derived_metrics.json` | 1 | 100.00% |  |
| `data/gas-supply/gas_system_capacity.json` | 2 | 100.00% |  |
| `data/gas-supply/lng_confirmed_receipts.json` | 12 | 100.00% |  |
| `data/gas-supply/lng_imports_by_origin.json` | 48 | 100.00% |  |
| `data/gas-supply/lng_imports_monthly.json` | 39 | 100.00% |  |
| `data/gas-supply/lng_imports_thirdparty.json` | 6 | 100.00% |  |
| `data/gas-supply/lng_mirror_exports.json` | 33 | 100.00% |  |
| `data/gas-supply/lng_regasified_volume.json` | 1 | 100.00% |  |
| `data/gas-supply/lng_terminal_capacity.json` | 14 | 100.00% |  |
| `data/gas-supply/lng_terminal_project_milestones.json` | 13 | 100.00% |  |
| `data/gas-supply/lng_trade_derived_metrics.json` | 2 | 100.00% |  |
| `data/gas-supply/pm3_caa_quarterly.json` | 264 | 100.00% |  |
| `data/gas-supply/regional_gas_availability.json` | 101 | 100.00% |  |
| `data/gas-supply/regional_gas_deliveries.json` | 188 | 100.00% |  |
| `data/gas-supply/vsp_gas.json` | 6 | 100.00% |  |
| `data/kcn-market.json` | 295 | 100.00% |  |
| `data/material-prices/observations.csv` | 3022 | 100.00% |  |
| `data/moto/raw/vinfast.csv` | 35 | 100.00% |  |
| `data/offshore-rigs/processed/global_jackup_monthly.json` | 595 | 100.00% |  |
| `data/offshore-rigs/processed/global_offshore_weekly.json` | 1110 | 100.00% |  |
| `data/offshore-rigs/processed/jackup_dayrates.json` | 11 | 100.00% |  |
| `data/offshore-rigs/processed/offshore_rigs_long.csv` | 3578 | 100.00% |  |
| `data/offshore-rigs/processed/rig_contracting_activity.json` | 516 | 100.00% |  |
| `data/offshore-rigs/processed/rig_supply_monthly.json` | 1253 | 100.00% |  |
| `data/oil/oil-system.json` | 7 | 100.00% |  |
| `data/pharma/care/health-insurance.json` | 10 | 100.00% |  |
| `data/pharma/care/hospital-market.json` | 3 | 100.00% |  |
| `data/pharma/care/hospital-operating.json` | 64 | 100.00% |  |
| `data/pharma/care/pharmacy-network.json` | 22 | 100.00% |  |
| `data/pharma/care/pharmacy-revenue.json` | 19 | 100.00% |  |
| `data/pharma/care/vaccination-network.json` | 9 | 100.00% |  |
| `data/pharma/market/bhyt.json` | 2 | 100.00% |  |
| `data/pharma/market/capita-spend.json` | 1 | 100.00% |  |
| `data/pharma/market/market-size.json` | 5 | 100.00% |  |
| `data/port-authority.json` | 518 | 100.00% |  |
| `data/realestate/map/chi-tieu-theo-du-an.csv` | 21 | 100.00% |  |
| `data/realestate/map/du-lieu-ban-do-bds-dan-dung.json` | 21 | 100.00% |  |
| `data/retail/ict/metrics.json` | 29 | 100.00% |  |
| `data/steel/hrc/sources/capacity.json` | 25 | 100.00% |  |
| `data/steel/hrc/sources/fhs_hrc.json` | 8 | 100.00% |  |
| `data/steel/hrc/sources/hpg_hrc.json` | 125 | 100.00% |  |
| `data/steel/hrc/sources/vsa_hrc.json` | 45 | 100.00% |  |
| `data/steel/rebar/sources/thu_thap_2026-12-05.csv` | 288 | 100.00% |  |
| `data/steel/rebar/sources/thu_thap_2026-12-05_v2.csv` | 436 | 100.00% |  |

## Conflicting duplicates (first 30)

- `lng_terminal_throughput_planned` 2026-08-01..2026-08-01 rev=r1 type=Guidance: ['3.0', '3.6']
- `pvgas_gas_supplied_to_power.2024` 2024-01-01..2024-12-31 rev=r1 type=Actual: ['1210.0', '3018.0']
- `pvgas_gas_supplied_to_power.5m2025` 2025-01-01..2025-05-31 rev=r1 type=Actual: ['1199.0', '501.0']
- `area_ha|coverage=NEW_PROJECT|geo=Ninh Binh|quality=PUBLISHED|region=North|segment=PROJECT_AREA|table=08_PROJECT_PIPELINE` 2025-10-01..2025-12-31 rev=None type=None: ['125.0', '237.0']
- `visits_ytd` 2026M8..None rev=None type=Actual: ['117.1', '13.6', '130.7']
- `cost_ytd` 2026M8..None rev=None type=Actual: ['117993.0', '44829.0', '73164.0']
- `bed_occupancy` 2026-07-01..2026-09-30 rev=None type=Actual: ['104.0', '79.0', '92.0']
- `outpatient_visits` 2025-07-01..2025-09-30 rev=None type=Actual: ['19086.0', '24943.0', '58147.0']
- `outpatient_visits` 2026-07-01..2026-09-30 rev=None type=Actual: ['22294.0', '24146.0', '51182.0']
- `inpatient_cases` 2025-07-01..2025-09-30 rev=None type=Actual: ['2391.0', '3362.0', '6238.0']
- `inpatient_cases` 2026-07-01..2026-09-30 rev=None type=Actual: ['2987.0', '3388.0', '6012.0']
- `revenue_by_unit` 2025-07-01..2025-09-30 rev=None type=Actual: ['19.0', '31.0', '7.0', '88.0']
- `revenue_by_unit` 2026-07-01..2026-09-30 rev=None type=Actual: ['14.0', '18.0', '27.0', '32.0']
- `revenue_by_unit` 2025M9..None rev=None type=Actual: ['233.0', '40.0', '7.0', '82.0']
- `revenue_by_unit` 2026M9..None rev=None type=Actual: ['14.0', '248.0', '44.0', '67.0']
- `stores` 2022-01-01..2022-12-31 rev=None type=Actual: ['500.0', '936.0', '937.0']
- `stores` 2024-01-01..2024-12-31 rev=None type=Actual: ['1943.0', '326.0', '898.0']
- `stores` 2025-07-01..2025-09-30 rev=None type=Actual: ['2317.0', '347.0']
- `stores` 2025-01-01..2025-12-31 rev=None type=Actual: ['2417.0', '382.0']
- `stores` 2026-01-01..2026-03-31 rev=None type=Actual: ['2517.0', '409.0']
- `stores` 2026-04-01..2026-06-30 rev=None type=Actual: ['1118.0', '2639.0', '415.0']
- `stores` 2026-07-01..2026-09-30 rev=None type=Actual: ['2741.0', '438.0']
- `rev_per_store_month` 2026-01-01..2026-03-31 rev=None type=Actual: ['0.498', '1.26']
- `domestic_sales` 2023-01-01..2023-12-31 rev=None type=None: ['9168.0', '9168.165']
- `domestic_sales` 2024-01-01..2024-12-31 rev=None type=None: ['9974.0', '9974.099']
- `exports` 2023-01-01..2023-12-31 rev=None type=None: ['1737.0', '1737.655']
- `exports` 2024-01-01..2024-12-31 rev=None type=None: ['1942.0', '1942.682']
- `production` 2023-01-01..2023-12-31 rev=None type=None: ['10655.0', '10655.711']
- `production` 2024-01-01..2024-12-31 rev=None type=None: ['11735.0', '11735.188']
- `sales` 2023-01-01..2023-12-31 rev=None type=None: ['10905.0', '10905.82']
