# Canonical observation schema v1.0.0

Status: **registry + read-only adapters + validation** (Phase 2, batch 1, 2026-12-09). Frontend files are not
migrated yet; every dashboard keeps reading its legacy file. Code: `scripts/platform/schema_registry.py`.

## Why not one table for everything
The repo already holds several observation dialects that each fit their domain (gas/LNG `observations[]`,
aviation `observations.json`, agri `fact_observation` CSV, VLXD price `observations.csv`, fuel/auto press CSVs).
The canonical record is their union. Domain-specific fields (crop year, VAT basis, brand, plant, segment…) are
kept as **dimensions** of the series, never dropped.

## Canonical observation

| field | rule |
|---|---|
| `observation_id` | sha1(series_id, period_start or period_label, period_end, revision_id)[:16] — stable, not display-name based |
| `series_id` | legacy `series_id`; else `metric_id` + every non-measure field (`k=v`, sorted) |
| `metric_id`, `entity_id`, `geography_id`, `segment`, `sector_id` | dimensions; sector inferred from dataset path |
| `period_label` | original label kept verbatim (`2026Q3`, `T11/2026`, `2024/25`) |
| `period_start`, `period_end` | ISO dates of the **original** period. Derived from the label when absent (origin recorded as `inferred:period_label`). A single date = point-in-time reading (start = end) |
| `observation_date`, `effective_from`, `effective_to` | kept separate from the period (price effective dates are not period bounds) |
| `frequency` | D, W, M, Q, H, A, S (season), E (event), P (point). Never resampled; annual data stays annual |
| `value` | float or null. Strings are parsed strictly ('.' decimal). Locale strings are **not guessed** → `value_parse=NONNUMERIC` |
| `missing_reason` | required when value is null. Missing is never 0 |
| `unit` (+ `original_value`, `original_unit`) | unit code must resolve in `UNIT_REGISTRY.json`; original kept for audit |
| `value_type` | Actual, Preliminary, Revised, Estimate, Guidance, Forecast, Derived (mapped from legacy status text) |
| `aggregation_type` | Flow, Stock, Point-in-time, Period average, Weighted average, Cumulative, Ratio, Index |
| `scope` | geographic / consolidation / measurement basis text |
| `source_id`, `source_url`, `source_document`, `source_page`, `published_at`, `retrieved_at` | at least one of source_id/url/document required |
| `revision_id`, `methodology_id`, `notes`, `record_ref` | `record_ref` = `<file>#<json path or csv row>` for lineage |

## Validation rules (`SCHEMA_VALIDATION.csv`)
ERROR: missing `period_end`/`unit`; non-numeric value; period start > end; frequency inconsistent with the period span
(except point readings). WARN: missing series/metric/period_start/frequency, null value without reason, no source,
unregistered unit. INFO: status text that maps to no value_type.
Duplicates: same series/period/revision/value_type/unit with different values are listed in the parity report.

## Layers
- **Bronze** `data/raw/**` (+ sha256 manifests where scripts keep them) — untouched source snapshots.
- **Silver** legacy normalised files + canonical records produced by the adapters (in memory / future export).
- **Gold** files the dashboards load (`data/*.js|json`), classified in `data-platform/inventory/DATA_CATALOG.json`.

## Migration path (no big bang)
1. Registries + adapters + parity (this batch): mapping is lossless for `value` against an independent reference
   (`Number()` semantics), see `MIGRATION_PARITY_REPORT.md`.
2. Pilot Điện → Dầu khí → VLXD: builders also emit canonical JSONL next to the legacy file; parity test per point;
   browser smoke must show identical charts. Rollback = stop emitting, legacy file unchanged.
3. Sector batches; a sector is migrated only when parity is 100 % and browser tests pass.

## Registries
- `UNIT_REGISTRY.json` — canonical unit codes with dimension, scale to base, currency and exact aliases;
  `unmapped_observed_units` lists every unit string seen that is not mapped yet (reviewed, never guessed).
- `METRIC_REGISTRY.json` — auto-discovered from records (units, frequencies, value types, datasets, sectors);
  names/definitions/aggregation and growth rules are filled during review (`status: auto-discovered` until then).
- `METHODOLOGY_REGISTRY.json` — shared calculation rules (YoY, growth on negative base, TTM, ratio denominators…).
