# Hợp đồng dữ liệu · Tài nguyên bức xạ & tiềm năng phát điện mặt trời (Điện › Gió & Mặt trời)

Mọi script/giao diện của module phải theo đúng tên file và trường dưới đây. Không dữ liệu giả trong production; thiếu thì `null`, không điền. Module độc lập với module gió (`data/wind/`), dùng chung hạ tầng khí tượng (ưu tiên tái dùng script/chuẩn của `scripts/fetch_gfs_forecast.py`, `data/wind/SCHEMA.md` nếu đã có).

## 1. Master data — `data/solar/master.json` (script `scripts/build_solar_master.py`)
```
{ "meta": {"checked_at","sources":[...],"pilot":["REE","GEG","HDG","TTA"],"licence_notes":[...]},
  "plants": [ { "id":"solar-xxx","name_vi","province","region":"Bắc Bộ|Bắc Trung Bộ|Nam Trung Bộ|Tây Nguyên|Đông Nam Bộ|Đồng bằng sông Cửu Long",
     "lat","lon","coord_estimated":true|false,"coord_source",
     "mwp_dc":number|null,"mw_ac":number|null,"dc_ac":number|null,"cod":"YYYY-MM-DD|YYYY-MM|YYYY|null","status":"operating",
     "owner","ticker":"REE|GEG|HDG|TTA|GEX|...|null","stake_pct":number|null,"ownership_verified":bool,"ownership_source","ownership_note",
     "module_type":str|null,"temp_coeff_pct_per_c":number|null,"tilt_deg":number|null,"azimuth_deg":number|null,
     "mount":"fixed|tracker|null","inverter":str|null,"inverter_eff":number|null,
     "level":"A|B|C","level_reason","spec_sources":[urls],"verified":"Đã xác minh|Một phần|Chưa xác minh" } ],
  "excluded":[{"name","reason"}] }
```
Level A: đủ DC/AC + tấm pin + inverter + hệ số nhiệt; B: có công suất + một phần kỹ thuật; C: chỉ tọa độ. Không nhầm MWp (DC) với MW (AC). Không mặc định sở hữu lịch sử còn đúng.
Cấu hình tham chiếu chuẩn hóa cho thiếu thông số (ghi rõ trong `data/solar/reference-config.json`): fixed-tilt tilt≈vĩ độ, azimuth 180°, hệ số nhiệt −0,40 %/°C, hệ thống mất mát 14 %, 1 kWp.

## 2. Khí tượng thô (không commit nếu lớn) — `data/raw/solar-weather/`
- `hist/<plant_id>.csv` cột `time_utc,ghi_wm2,dni_wm2,dhi_wm2,t2m_c,ws10,sp_pa,src` ; `src` ∈ `era5` | `era5t` | `nasa_power` | `gfs_an`. Bức xạ ERA5 (ssrd/fdir) là J/m² tích lũy theo giờ → chia 3600 ra W/m² trung bình giờ (ghi trong meta). Chưa có khóa CDS thì dùng NASA POWER (hourly, không cần khóa) làm nguồn lịch sử và ghi rõ; ERA5 chỉ bật khi có `~/.cdsapirc`.
- `gfs/<YYYYMMDDHH>/<plant_id>.csv` cột `valid_utc,fhr,ghi_wm2,t2m_c,ws10,tcc`, kèm `meta.json` {run_utc,fetched_utc,horizon_h}. GFS DSWRF là trung bình từ đầu chu kỳ 0–6 h: phải khử tích lũy.
- `data/solar/bias-report.json`: sai lệch ERA5/NASA POWER/GFS và so Global Solar Atlas (PVOUT dài hạn) theo nhà máy.

## 3. Kết quả tính sẵn — `data/solar-potential.js` = `window.SOLAR_POTENTIAL = {...}` (+ `data/solar/potential.json`) (script `scripts/build_solar_potential.py`, pvlib)
```
{ "meta": {"generated_utc","asof_actual","asof_final","forecast_run_utc","benchmarks":{"5y":"2021–2025","10y":"2016–2025"},
   "model":"pvlib x.y","hist_source":"...","reference_config":{...},"sources":[...],"coverage":{"mwp_total","mwp_with_data","pct"},"notes":[...]},
  "plants": { "<plant_id>": { "name_vi","province","level","ticker","region","mwp_dc","mw_ac","stake_pct","coord_estimated","modelled_dni_dhi":bool,
     "asof","provisional_days":int,
     "metrics": { "7"|"14"|"30"|"90": { "5y"|"10y": {"ghi_kwh_m2","ghi_hist_kwh_m2","ghi_anomaly_pct","poa_kwh_m2"|null,"temp_c",
          "yield_kwh_kwp","yield_hist_kwh_kwp","anomaly_pct","index","percentile":0-100,"cf_ac_pct"|null,"gwh"|null,"temp_effect_pct"|null } } },
     "week26": {"5y"|"10y":[{"week_start","anomaly_pct","ghi_anomaly_pct","provisional":bool}]},
     "month12": {"5y"|"10y":[{"month","anomaly_pct","ghi_anomaly_pct"}]},
     "seasonal": {"daily_ghi":{"cur":[366],"prev":[..],"mean5y","min5y","max5y","mean10y","min10y","max10y"},"daily_yield":{...},"daily_cf":{...}|null},
     "daily14":[{"date","ghi","yield","kind":"actual|provisional"}],
     "temp30":[{"date","yield_ref_temp","yield_temp_adj"}]|null,
     "forecast":{"run_utc","days":[{"date","ghi","yield","yield_hist","ghi_hist"}],"h7":{"yield","yield_hist","anomaly_pct"},"h14":{...},"ensemble":null} } },
  "companies": { "<ticker>": {"mwp_total","mwp_equity","covered_pct","views":{"all":{...},"equity":{...}}} } }
```
Ngày = ngày Việt Nam (UTC+7). Suất phát điện bình quân gia quyền theo MWp DC (không trung bình đơn giản); CF theo MW AC; không trộn MWp với MW. Level C: không `gwh`, `cf_ac_pct`, `temp30` = null; chỉ tương đối. Dải/anomaly so cùng kỳ cùng thời điểm trong năm.
