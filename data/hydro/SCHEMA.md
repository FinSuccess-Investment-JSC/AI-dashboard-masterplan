# Hydropower Generation Monitor — quy ước dữ liệu (03/12/2026)

Mỗi nguồn ghi một file `data/hydro/<nguon>.json` (đã chuẩn hóa) + bản gốc `data/raw/hydro/<nguon>/...` (HTML/JSON/CSV/PDF/XLSX nguyên văn, đặt tên theo ngày/kỳ) + script `scripts/hydro/fetch_<nguon>.py` (chạy lại được, có resume/incremental, timeout, retry backoff, rate limit, không ghi đè lịch sử, dedupe).

```json
{
 "schema": 1, "source": "sbh", "tickers": ["SBH"], "retrieved_at": "ISO8601", "last_data_date": "YYYY-MM-DD",
 "plants": [{"plant_id": "sbh-ba-ha", "name": "Sông Ba Hạ", "aliases": [], "owner_ticker": "SBH", "economic_ownership_pct": null,
             "installed_capacity_mw": 220, "capacity_source": "source_id", "province": "", "river_basin": "", "cod": "YYYY-MM-DD|null", "status": "operating"}],
 "generation": [{"plant_id": "", "frequency": "day|month|quarter|year", "period_start": "YYYY-MM-DD", "period_end": "YYYY-MM-DD",
                 "generation_gwh": 0.0, "kind": "generated|commercial", "status": "actual|plan|provisional|calculated_from_cumulative|partial_mtd|partial_qtd|partial_ytd",
                 "mtd_gwh": null, "qtd_gwh": null, "ytd_gwh": null, "plan_gwh": null, "qc_gwh": null,
                 "orig_value": 0, "orig_unit": "kWh|MWh|triệu kWh|GWh", "source_id": "s1"}],
 "hydrology": [{"plant_id": "", "observation_date": "YYYY-MM-DD", "upstream_level_m": null, "downstream_level_m": null, "inflow_m3s": null,
                "turbine_flow_m3s": null, "spill_flow_m3s": null, "total_discharge_m3s": null, "rainfall_mm": null, "operating_capacity_mw": null, "source_id": ""}],
 "revenue": [{"plant_id": "", "period_start": "", "period_end": "", "frequency": "month|quarter|year", "revenue_vnd": 0, "definition": "doanh thu phát điện|doanh thu tạm tính thị trường điện|...", "vat_basis": "chưa VAT|gồm VAT|không rõ", "status": "actual|provisional", "orig_value": 0, "orig_unit": "", "source_id": ""}],
 "plan": [{"plant_id": "", "year": 2026, "plan_gwh": 0, "plan_revenue_vnd": null, "version": "đầu năm|điều chỉnh|không rõ", "source_id": ""}],
 "sources": [{"source_id": "s1", "url": "", "document": "", "page": null, "extraction_method": "api_json|html_parser|form_post|pdf_table|google_sheet_csv|ocr|manual_chart_read", "publication_date": null, "retrieved_at": "", "raw_file": "data/raw/hydro/..."}],
 "coverage": [{"plant_id": "", "frequency": "", "first": "", "last": "", "n_obs": 0, "missing_periods": []}],
 "issues": [{"level": "info|warn|error", "text": ""}]
}
```

Quy tắc bắt buộc: đơn vị chuẩn GWh (1 GWh = 1.000 MWh = 1 triệu kWh), MW, m³/s, m; luôn giữ `orig_value/orig_unit`; không coi dữ liệu chưa công bố là 0 (để null / bỏ dòng); không nội suy, không chia đều quý ra tháng; tháng/quý chưa kết thúc gắn partial_*; chỉ tính tháng từ lũy kế khi hai mốc liên tiếp cùng năm, gắn calculated_from_cumulative, ưu tiên số công bố trực tiếp; không trộn sản lượng phát và thương phẩm (kind); không tự nhân/chia 1.000 khi chưa xác định đơn vị gốc (ghi issues nếu nghi ngờ); không đoán, không vượt xác thực.
