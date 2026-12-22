#!/usr/bin/env bash
# Danh sách nguồn công khai của dashboard ngành, dùng cho .gitlab-ci.yml.
# Bản chép từ bước "Refresh public sector commodities…" trong .github/workflows/refresh-data.yml:
# sửa một bên thì sửa cả bên kia (đến khi tắt GitHub Actions).
# SLOT=am (07:30) | pm (15:30). Lỗi từng nguồn không chặn lượt chạy.
python scripts/fetch_nso.py --recent 70 || true
python scripts/fetch_customs.py --recent 45 || true
python scripts/fetch_customs_country.py --recent 70 || true   # Dầu khí (08/12/2026): biểu 2N/2X/5N/5X theo nước cho dầu thô, xăng dầu, khí hóa lỏng → data/raw/public/customs-country-oil.json
python scripts/fetch_shfe.py || true
python scripts/fetch_hnx_yield.py || true
python scripts/fetch_cbonds.py || true
python scripts/fetch_markets.py || true
python scripts/fetch_shipping_daily.py || true
python scripts/fetch_sbv.py || true
python scripts/fetch_fia.py || true
python scripts/fetch_sxd_hanoi.py || true
python scripts/fetch_vfa_rice.py || true
python scripts/fetch_vasep_prices.py || true
python scripts/fetch_drewry_wci.py || true
python scripts/fetch_portwatch_ports.py || true
python scripts/fetch_fbx.py || true
python scripts/fetch_fao_fpma.py || true
python scripts/fetch_usda_psd_coffee.py || true
python scripts/fetch_usda_psd_feed.py || true   # 08/12/2026: Chăn nuôi, cân đối cung cầu ngô, lúa mì, đậu tương, khô đậu (USDA PSD)
python scripts/fetch_federal_register.py || true
python scripts/fetch_fred_pop65.py || true
python scripts/fetch_eurostat_apparel.py || true   # 08/12/2026: Dệt may, EU nhập khẩu may mặc HS 61/62 theo nước (Eurostat Comext), trước build_sector_public
python scripts/fetch_comtrade_apparel.py || true   # 22/12/2026: Dệt may, Nhật và Hàn nhập khẩu may mặc HS 61/62 theo nước (UN Comtrade, tối đa 40 kỳ mỗi lượt), trước build_sector_public
python scripts/fetch_realestate_backlog.py --sector realestate || true
python scripts/fetch_realestate_backlog.py --sector construction || true
# Pharmaceutical Tender Monitor (03/12/2026): kho dòng trúng thầu Cục QLD, tăng dần theo id mỗi slot sáng; lỗi nguồn thì giữ kho cũ + ghi state.json (không nuốt im lặng)
if [ "${SLOT:-am}" = am ]; then python scripts/fetch_dav_tenders.py || echo "::warning::fetch_dav_tenders lỗi, giữ dữ liệu cũ (xem data/raw/public/dav-tenders/state.json)"; fi
python scripts/build_dav_tender_data.py || echo "::warning::build_dav_tender_data lỗi"
python scripts/build_pharma_extra.py || true
python scripts/fetch_cmd_prices.py || true   # 03/12/2026: giá hàng hóa trang Vĩ mô (stock-dashboard, Vercel) → build_sector_public.py thay chuỗi cùng loại
python scripts/cmd_daily_tail.py || true   # nối đuôi Brent/WTI giao ngay (EIA qua bảng Vĩ mô) vào daily-data.js, trước build_rubber
python scripts/build_sector_public.py
# Pharmaceutical Market Monitor (03/12/2026): World Bank + UN Comtrade (tải thêm theo năm, đã có thì bỏ qua) rồi dựng data/pharma-market.js từ NSO, Hải quan đã tải ở trên
python scripts/fetch_pharma_market.py || true
python scripts/build_pharma_market.py || true
# Nhà thuốc & dịch vụ y tế (03/12/2026): World Bank giường, bác sĩ rồi dựng data/pharma-care.js từ số chép tay trong data/pharma/care/
python scripts/fetch_pharma_care.py || true
python scripts/fetch_vaccine_prices.py || true
python scripts/build_pharma_care.py || true
# An sinh xã hội (09/12/2026): dựng data/pharma-social.js từ số chép tay có trích nguyên văn trong data/pharma/social/
python scripts/build_pharma_social.py || true
# Xe máy (03/12/2026): VAMM quý (vamm.vn), Honda Việt Nam tháng; lỗi nguồn nào giữ dữ liệu cũ nguồn đó
python scripts/fetch_motorcycle.py || true
python scripts/build_motorcycle.py || true
python scripts/fetch_bizmap.py || true
python scripts/build_oil_public.py || true
# Dầu khí › Bức tranh ngành (08/12/2026, nâng cấp 7 sub-tab): mỗi script lỗi nguồn thì giữ file cũ
if [ "$(date -u +%u)" = 1 ]; then python scripts/fetch_oil_comtrade.py || true; fi   # Comtrade (LNG mirror, HS 2711 6 số): thứ Hai, preview API giới hạn tần suất
python scripts/build_oil_trade.py || true          # Thương mại dầu khí Việt Nam theo nước/sản phẩm → data/oil-trade.js
python scripts/build_oil_crude_export.py || true   # 01 Thượng nguồn: xuất khẩu dầu thô (Hải quan + bản WiData lưu trong repo) → data/oil-crude-export.js
python scripts/build_oil_crude.py || true          # 03 Dầu thô: EIA STEO (+ bản lưu trữ), WPSR, CFTC, ảnh chụp đường cong WTI → data/oil-crude.js (sau update_daily của refresh_release)
python scripts/fetch_fuel_nso.py --recent 70 || true   # 05 Phân phối: sản lượng xăng dầu, chỉ báo nhu cầu từ biểu NSO tháng → data/fuel/nso-fuel.json
python scripts/build_fuel_tracker.py || true       # 05 Phân phối → data/fuel-tracker.js
python -X utf8 scripts/build_oil_refinery.py || true   # 04 Lọc dầu: NSO sản lượng xăng dầu, EIA tồn kho sản phẩm, Pink Sheet → data/oil-refinery.js
# 06 Vận tải: JODI Oil/Gas (~75 MB mỗi lần, JODI cập nhật quanh ngày 20) chạy lượt sáng thứ Hai; UNCTAD đội tàu (năm) chạy ngày 1–3 hằng tháng
if [ "${SLOT:-am}" = am ] && [ "$(date -u +%u)" = 1 ]; then timeout 600 python scripts/build_oil_jodi.py || echo "::warning::build_oil_jodi lỗi, giữ data/oil-jodi.js cũ (lỗi hoặc quá 10 phút: 14/12/2026 jodidata.org treo 38 phút làm job refresh quá 2h)"; fi
if [ "$(date -u +%d)" -le 3 ]; then python scripts/fetch_unctad_fleet.py || true; fi
# Thị trường giàn khoan ngoài khơi quốc tế (08/12/2026): Westwood RigLogix tháng/tuần tự động; S&P Petrodata, Baker Hughes chỉ probe (403) + nhập tay.
# update.py tự xếp lịch từng nguồn (Westwood tháng: hằng ngày; tuần: T2–T3; S&P: T6–T7; Baker Hughes: ngày 1–12), nguồn lỗi giữ dữ liệu cũ, kiểm tra lỗi thì không ghi processed
python scripts/offshore_rigs/update.py || echo "::warning::offshore_rigs/update.py lỗi hoặc kiểm tra không đạt, giữ dữ liệu cũ (xem data/offshore-rigs/metadata/update_status.json)"
python scripts/build_plastic_prices.py || true
python scripts/fetch_hog_prices.py || true
python scripts/fetch_pinksheet.py || true
python scripts/build_steel_rebar.py || true   # 05/12/2026: Thép xây dựng Monitor (quặng sắt World Bank từ Pink Sheet; số báo cáo nhập tay ở data/steel/rebar/sources); ghi data/steel/rebar/inputs-status.json, cảnh báo ::warning:: khi chuỗi nguyên liệu quá hạn
python scripts/fetch_shfe_daily.py || echo "::warning::fetch_shfe_daily lỗi hoặc không có phiên mới, giữ dữ liệu cũ"   # 05/12/2026: SHFE RB mọi hợp đồng theo ngày (EOD), tăng dần
python scripts/build_steel_inputs_daily.py || echo "::warning::build_steel_inputs_daily lỗi"   # giá ngày nguyên liệu thép: WiData (routine) + SHFE; không ghi file nếu không có quan sát mới; cảnh báo khi chuỗi quá hạn
# 05/12/2026: mưa lưu vực hồ thủy điện (Điện › Thủy điện › 2.3), MỘT lần/ngày ở lượt chiều 15:30 (người dùng chốt; lượt sáng bỏ qua, chạy tay không đặt SLOT thì vẫn chạy).
# IMERG cần biến CI EARTHDATA_TOKEN (hết hạn ~60 ngày); thiếu token thì bỏ qua, giữ dữ liệu cũ.
if [ "${SLOT:-pm}" = pm ]; then
  if [ -n "$EARTHDATA_TOKEN" ]; then python scripts/fetch_imerg_daily.py --since 2016-01-01 || echo "::warning::fetch_imerg_daily lỗi, giữ dữ liệu cũ"; else echo "::warning::thiếu EARTHDATA_TOKEN, bỏ qua IMERG"; fi
  python scripts/fetch_gfs_forecast.py || echo "::warning::fetch_gfs_forecast lỗi, giữ dự báo cũ"
  python scripts/build_hydro_rain_metrics.py || echo "::warning::build_hydro_rain_metrics lỗi"
fi
python scripts/build_livestock_public.py || true
python scripts/fetch_agri_pinksheet.py || true
python scripts/fetch_agri_customs.py --recent 60 || true
python scripts/fetch_agri_financials.py || true
python scripts/build_agri.py || true
python scripts/build_agri_news.py || true
python scripts/fetch_public_fs.py && python scripts/build_company_quarterly.py
python scripts/fetch_power_financials.py && python scripts/build_power_financials.py || true
python scripts/fetch_power_cycle_market.py || true
python scripts/build_power_cycle.py || echo "::warning::build_power_cycle lỗi; giữ data/power-cycle cũ"
python scripts/run_power_cycle_research.py || echo "::warning::run_power_cycle_research lỗi; giữ data/power-cycle-research cũ"
python scripts/power_backtest_bench.py || echo "::warning::power_backtest_bench lỗi; giữ data/power-backtest-bench cũ"
python scripts/power_backtest_nav.py || echo "::warning::power_backtest_nav lỗi; giữ data/power-backtest-nav cũ"
python scripts/power_backtest_evt.py || echo "::warning::power_backtest_evt lỗi; giữ data/power-backtest-evt cũ"
python scripts/fetch_kcn_financials.py && python scripts/build_kcn_financials.py || true
# BĐS KCN › 05 Doanh nghiệp & Quỹ đất (Company Explorer): BCTC quý + P/E, P/B, cổ tức 21 mã, rồi ghép với bảng dự án nhập tay
python scripts/fetch_kcn_explorer_fin.py && python scripts/build_kcn_explorer_fin.py && python scripts/build_kcn_explorer.py || true
python scripts/fetch_xd_financials.py && python scripts/build_xd_financials.py || true
python scripts/fetch_telecom_financials.py && python scripts/build_telecom_financials.py || true
python scripts/fetch_oil_financials.py && python scripts/build_oil_financials.py || true
python scripts/fetch_textile_financials.py && python scripts/build_textile_financials.py || true
python scripts/fetch_sugar_financials.py && python scripts/build_sugar_financials.py || true
python scripts/fetch_steel_financials.py && python scripts/build_steel_financials.py || true
python scripts/fetch_pharma_financials.py && python scripts/build_pharma_financials.py || true
python scripts/fetch_livestock_financials.py && python scripts/build_livestock_financials.py || true
python scripts/fetch_re_financials.py && python scripts/build_re_financials.py || true
python scripts/fetch_retail_financials.py && python scripts/build_retail_financials.py || true
python scripts/fetch_seafood_financials.py && python scripts/build_seafood_financials.py || true
# FMC (08/12/2026): bản tin tháng Tin Sao Ta (fimexvn.com) → data/fmc/verified.json + raw/ + data/fmc-monthly.js (Tôm › Sản lượng doanh nghiệp).
# Chỉ tải ngày 1–15 giờ VN (FMC đăng đầu tháng), các ngày khác chỉ dựng lại; số mâu thuẫn vào data/fmc/review.json, không ghi đè; lỗi nguồn giữ dữ liệu cũ.
python scripts/update_fmc_monthly.py --scheduled || echo "::warning::update_fmc_monthly lỗi, giữ data/fmc-monthly.js cũ"
python scripts/fetch_beer_financials.py && python scripts/build_beer_financials.py || true
python scripts/fetch_dairy_financials.py && python scripts/build_dairy_financials.py || true
# Sữa › dairy-trend (22/12/2026): giá WMP/SMP và chỉ số GDT từ S3 công khai của Global Dairy Trade (phiên nửa tháng), rồi dựng data/dairy-trend.js
# từ data/dairy/trend/*.json (số nhập tay: NIQ, thị phần, TMĐT, đàn bò, sữa bò tươi NSO). Lỗi nguồn giữ gdt.json cũ; build lỗi giữ file cũ.
python scripts/fetch_gdt.py || echo "::warning::fetch_gdt lỗi, giữ data/dairy/trend/gdt.json cũ"
python scripts/build_dairy_trend.py || echo "::warning::build_dairy_trend lỗi, giữ data/dairy-trend.js cũ"
python scripts/fetch_plastic_financials.py && python scripts/build_plastic_financials.py || true
python scripts/fetch_auto_financials.py && python scripts/build_auto_model.py && python scripts/build_auto_financials.py || true
python scripts/build_aviation_data.py || true
python scripts/fetch_aviation_financials.py && python scripts/build_aviation_financials.py || true
python scripts/build_aviation_valuation.py || true
python scripts/fetch_telecom_benchmarks.py && python scripts/build_telecom_industry.py || true
# Cao su (01/12/2026): giá ngày ARBC (2 tháng gần nhất), SHFE/INE, World Bank, tỷ giá; BCTC 13 mã; Brent ngày lấy từ data/daily-data.js
python scripts/fetch_rubber_markets.py --arbc-recent 2 || true
python scripts/fetch_rubber_financials.py || true
python scripts/build_rubber.py || true
python scripts/build_rubber_policy.py || true   # dựng lại sau số cao su mới, nếu không test_rubber_policy lệch (lỗi 02/12/2026)
# Thép Trung Quốc (03/12/2026): CISA 10 ngày (trang công khai MacroDataHub, tích lũy dần — không gọi /api/ vì robots.txt chặn);
# hải quan TQ bảng (13)(14) theo lượng năm hiện tại (tháng 1–2 lấy thêm năm trước để đủ tháng 12); dựng lại data/steel/china/china-steel.js
python scripts/fetch_mdh_page_table.py china-steel-output-inventory-cisa-2648 data/raw/public/cisa_tenday_long.csv || true
python scripts/fetch_gacc_commodity.py data/raw/public/gacc_trade_$(date +%Y).csv || true
[ "$(date +%m)" -le 02 ] && python scripts/fetch_gacc_commodity.py data/raw/public/gacc_trade_$(( $(date +%Y) - 1 )).csv $(( $(date +%Y) - 1 )) || true
python scripts/build_china_steel.py || true
# Khuyến nghị CTCK (VNDirect) cho tab Định giá · Consensus của các ngành (03/12/2026); build_sector_consensus.py chạy trong refresh_release.py
python scripts/fetch_vnd_recommendations.py || true
# Hydropower Generation Monitor (03/12/2026): mỗi nguồn chạy incremental, gộp vào data/hydro/<nguồn>.json; lỗi nguồn nào giữ dữ liệu cũ nguồn đó
for src in sbh sba vsh shp sjd pow_hydro others_a others_b; do
  if [ -f "scripts/hydro/fetch_${src}.py" ]; then HYDRO_NO_RAW=1 timeout 900 python "scripts/hydro/fetch_${src}.py" || true; fi
done
python scripts/build_hydro_monitor.py || true
python scripts/hydro/check_tbc_new_quarter.py || true  # TBC: báo kỳ BCTC mới chưa nhập vào data/hydro/tbc_quarterly.csv
# Gas Supply Monitor (04/12/2026): bản tin PGV mới → data/gas/pgv_gas.json (incremental, lỗi giữ nguyên dữ liệu cũ), rồi dựng data/gas-supply.js
CI=1 python scripts/gas/build_pgv_gas.py || true
python scripts/build_gas_supply.py || true
python scripts/build_oil_gas.py || true   # 02 Khí & LNG (08/12/2026): JKM/HH/TTF/LNG Nhật (Pink Sheet), khí vào bờ, PM3 CAA → data/oil-gas.js
# Tài nguyên bức xạ & tiềm năng điện mặt trời (05/12/2026): lịch sử NASA POWER (+ GFS phân tích lấp khoảng trống) hằng ngày, dự báo GFS 14 ngày;
# GFS ra run mới mỗi 6 giờ (00/06/12/18Z, đủ file sau ~4,5 giờ) nên scheduler chỉ cần gọi `fetch_solar_weather.py gfs` thêm mỗi 6 giờ; ở đây chạy một lượt khi job chạy.
python scripts/fetch_solar_weather.py hist || true
python scripts/fetch_solar_weather.py gfs || true
python scripts/build_solar_potential.py || true
python scripts/fetch_portwatch_chokepoints.py || echo "::warning::fetch_portwatch_chokepoints lỗi, giữ dữ liệu cũ"   # 06/12/2026: IMF PortWatch 28 chokepoint theo ngày → data/geo-chokepoints.js (Dầu khí › Dòng chảy thương mại)
python scripts/fetch_geo_ports.py || true   # Geo Energy Monitor (06/12/2026): cảng xuất khẩu vùng Vịnh + cảng bypass → data/geo-ports.js
python scripts/fetch_geo_flows.py || echo "::warning::fetch_geo_flows lỗi, giữ dữ liệu cũ"   # 06/12/2026: Dầu khí › Dòng chảy thương mại: WTO/AXSMarine Hormuz index theo ngày + EIA chokepoints (năm/1H25); ghi data/geo-flows.js, lỗi nguồn nào giữ raw cũ nguồn đó
python scripts/build_geo_market.py || echo "::warning::build_geo_market lỗi, giữ data/geo-market.js + geo-security.js cũ"   # 06/12/2026: Dầu khí › Dòng chảy thương mại: giá năng lượng + cước (dùng lại daily-data/shipping + Pink Sheet, Yahoo BZ/TTF) và an ninh hàng hải (UKMTO/JMIC bị chặn; thử NGA ASAM mỗi lần); đặt SAU fetch_pinksheet/build_sector_public/fetch_shipping_daily
# Nhu cầu sử dụng điện (07/12/2026): adapter evn.com.vn (bài mới) + dựng lại electricity_consumption từ data/electricity-consumption/raw/ → timeseries/coverage/revisions/QC + data/electricity-consumption.js; lỗi nguồn giữ nguyên dữ liệu cũ
python scripts/electricity_consumption/build.py || true
# Giá VLXD (08/12/2026): báo cáo quý Viện Kinh tế xây dựng (bảng giá 6 vùng + HN/HCM, lưu sha256, bản đổi nội dung giữ thành vN) → trích bảng → dựng
# observations/coverage audit/data/material-prices.js; thép theo hãng lấy từ bản gốc Wi trong data/raw/material-prices/wi (routine Wi cập nhật).
# Lỗi nguồn giữ dữ liệu cũ; chuỗi không đủ kỳ thì audit loại, không vẽ.
python scripts/ivc_material_prices.py || echo "::warning::ivc_material_prices lỗi, giữ bảng cũ (xem data/raw/ivc-material/manifest.json last_run)"
python scripts/build_material_prices.py || echo "::warning::build_material_prices lỗi, giữ data/material-prices.js cũ"
# VLXD › Nhựa đường (08/12/2026): thương mại HS 271320 (Comtrade Việt Nam tới 2023, mirror nước xuất khẩu), PLC theo mảng, giá công bố Sở XD,
# rồi gói gọn cho tab (data/xd-asphalt-dash.js, đọc SHFE/Brent/CNY đã cập nhật ở trên). Lỗi nguồn nào giữ dữ liệu cũ của nguồn đó.
python scripts/fetch_vlxd_trade.py --only comtrade || echo "::warning::fetch_vlxd_trade comtrade lỗi, giữ data/raw/vlxd-trade cũ"
python scripts/fetch_vlxd_trade.py --only mirror || echo "::warning::fetch_vlxd_trade mirror lỗi, giữ data/raw/vlxd-trade cũ"
python scripts/build_vlxd_trade.py || echo "::warning::build_vlxd_trade lỗi, giữ data/vlxd-trade.js cũ"
python scripts/build_asphalt_fin.py || echo "::warning::build_asphalt_fin lỗi (tổng/checkpoint lệch?), giữ data/asphalt-fin.js cũ"
python scripts/build_oil_benchmarks.py || echo "::warning::build_oil_benchmarks lỗi, giữ data/oil-benchmarks.json cũ"   # 15/12/2026: Brent EIA, Dubai IMF (FRED) cho chart giá quốc tế
python scripts/build_vlxd_prices.py || echo "::warning::build_vlxd_prices lỗi, giữ data/vlxd-domestic-prices.js cũ"
python scripts/build_xd_asphalt_dash.py || echo "::warning::build_xd_asphalt_dash lỗi, giữ data/xd-asphalt-dash.js cũ"
# VLXD › Kính & gạch (08/12/2026): doanh thu, giá vốn theo nhóm VGC + nhóm so sánh (VNDirect) → data/glass-tile-fin.js; rồi cắt gọn các lát cho tab (data/xd-glass-dash.js) từ vlxd-trade.json, glass-tile-fin.json, oil-gas.json…
python scripts/build_glass_tile_fin.py --fetch || echo "::warning::build_glass_tile_fin lỗi, giữ data/glass-tile-fin.js cũ"
python scripts/build_xd_glass_dash.py || echo "::warning::build_xd_glass_dash lỗi, giữ data/xd-glass-dash.js cũ"
# VLXD › Đá & cát (09/12/2026, §70): gom mọi data/raw/stone-sand/obs_*.csv → data/stone-sand.js (không tải mạng; lỗi schema/trùng record_id → giữ bản cũ)
python scripts/build_stone_sand.py || echo "::warning::build_stone_sand lỗi (schema hoặc record_id trùng khác nội dung), giữ data/stone-sand.js cũ"
# Phân bón (09/12/2026): World Bank Pink Sheet + urê ZCE (Sina) rồi dựng data/fertilizer-data.js; lỗi nguồn nào giữ bản cũ của nguồn đó
python scripts/fetch_fertilizer_markets.py || echo "::warning::fetch_fertilizer_markets lỗi, giữ data/raw/public/fertilizer-markets.json cũ"
python scripts/build_fertilizer.py || echo "::warning::build_fertilizer lỗi, giữ data/fertilizer-data.js cũ"
# Valuation Backtest DATA (09/12/2026): giá + vốn hóa + LNST/VCSH VNDirect -> data/valuation-backtest/input/<ngành>.json (cache thô gitignored); lỗi giữ file cũ
timeout 1500 python scripts/build_valuation_bt_input.py || true
# Valuation Backtest (09/12/2026): chạy SAU build_valuation_bt_input.py (DATA); đọc data/valuation-backtest/input/*.json -> data/valuation-backtest/<ngành>.json/.js
timeout 1500 python scripts/run_valuation_backtest.py || true
# Relative Strength ngành (11/12/2026): đọc input/*.json -> data/valuation-backtest/rs.json/.js; lỗi giữ file cũ
python scripts/run_valuation_rs.py || echo "::warning::run_valuation_rs lỗi, giữ rs.json cũ"
python scripts/valuation_survivorship_audit.py || echo "::warning::valuation_survivorship_audit lỗi, giữ survivorship.json cũ"
# Industry Cycle Rollout (10/12/2026): tab Chu kỳ ngành mọi ngành (build -> giá -> backtest, từng ngành độc lập, lỗi ngành nào giữ dữ liệu cũ ngành đó)
timeout 2400 python scripts/run_sector_cycles.py || true
