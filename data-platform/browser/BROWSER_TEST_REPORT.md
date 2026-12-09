# Browser smoke test report

Generated 2026-12-09 12:36:56 - release `20261209T053144Z-ui-subnav` - viewport 1440x900, reduced motion, Chromium headless.

- Pages loaded OK: **30/30**; failed to load: 0
- Top-level tabs tested: **113**; sub-tab states: 602
- Cards/charts inspected: **4048** - chart_ok=3165, svg_ok=416, table=244, non_chart=213, canvas_custom_ok=6, map=4
- Pages with JS exceptions/unhandled rejections: **0** []
- Pages with console errors: **1** ['livestock']
- Chart cards blank: 0, empty: 0, svg empty: 0
- Cards with NaN/undefined/Infinity/null text: 1
- Same-origin HTTP>=400 / failed: 0; external failures: 3

## Per page

| route | status | load ms | tabs | cards | ok | blank/empty | tokens | js err | console err | req | MB | DOM |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| oil | 200 | 1240 | 5 | 186 | 179 | 0 | 1 | 0 | 0 | 151 | 17.3 | 53962 |
| sugar | 200 | 1079 | 4 | 155 | 139 | 0 | 0 | 0 | 0 | 92 | 7.7 | 9147 |
| bank | 200 | 6748 | 5 | 0 | 0 | 0 | 0 | 0 | 0 | 98 | 6.2 | 5577 |
| securities | 200 | 3621 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 63 | 2.4 | 459 |
| power | 200 | 1862 | 4 | 231 | 199 | 0 | 0 | 0 | 0 | 149 | 18.1 | 24635 |
| realestate | 200 | 1417 | 4 | 124 | 109 | 0 | 0 | 0 | 0 | 101 | 8.8 | 20758 |
| industrial | 200 | 1584 | 4 | 145 | 125 | 0 | 0 | 0 | 0 | 113 | 9.3 | 12830 |
| textile | 200 | 1622 | 4 | 127 | 114 | 0 | 0 | 0 | 0 | 108 | 8.4 | 19642 |
| port | 200 | 1721 | 4 | 153 | 122 | 0 | 0 | 0 | 0 | 104 | 9.5 | 19158 |
| agri | 200 | 2040 | 4 | 151 | 129 | 0 | 0 | 0 | 0 | 69 | 5.5 | 14742 |
| seafood | 200 | 21 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0.0 | 18 |
| shipping | 200 | 2095 | 4 | 132 | 119 | 0 | 0 | 0 | 0 | 100 | 8.4 | 18540 |
| aviation | 200 | 1122 | 4 | 135 | 115 | 0 | 0 | 0 | 0 | 106 | 8.8 | 12973 |
| steel | 200 | 1253 | 4 | 151 | 140 | 0 | 0 | 0 | 0 | 113 | 9.6 | 12575 |
| construction | 200 | 1352 | 4 | 195 | 164 | 0 | 0 | 0 | 0 | 122 | 10.8 | 13315 |
| materials | 200 | 1119 | 4 | 202 | 188 | 0 | 0 | 0 | 0 | 113 | 9.7 | 14283 |
| plastic | 200 | 1255 | 4 | 153 | 124 | 0 | 0 | 0 | 0 | 94 | 8.1 | 9479 |
| insurance | 200 | 1801 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 60 | 2.3 | 460 |
| retail | 200 | 1450 | 4 | 167 | 144 | 0 | 0 | 0 | 0 | 109 | 8.9 | 13569 |
| livestock | 200 | 24830 | 4 | 143 | 126 | 0 | 0 | 0 | 3 | 101 | 8.4 | 14333 |
| dairy | 200 | 905 | 4 | 173 | 157 | 0 | 0 | 0 | 0 | 105 | 8.1 | 11704 |
| beer | 200 | 852 | 4 | 162 | 144 | 0 | 0 | 0 | 0 | 105 | 8.5 | 14580 |
| auto | 200 | 988 | 4 | 148 | 131 | 0 | 0 | 0 | 0 | 103 | 8.2 | 6931 |
| pharma | 200 | 1350 | 4 | 214 | 189 | 0 | 0 | 0 | 0 | 106 | 10.0 | 15838 |
| fertilizer | 200 | 821 | 4 | 128 | 110 | 0 | 0 | 0 | 0 | 76 | 3.0 | 9829 |
| chloralkali | 200 | 1129 | 4 | 111 | 106 | 0 | 0 | 0 | 0 | 67 | 2.2 | 6289 |
| telecom | 200 | 1073 | 4 | 101 | 89 | 0 | 0 | 0 | 0 | 67 | 4.6 | 7193 |
| rubber | 200 | 1427 | 4 | 124 | 119 | 0 | 0 | 0 | 0 | 73 | 4.6 | 8624 |
| pangasius | 200 | 1273 | 4 | 188 | 172 | 0 | 0 | 0 | 0 | 117 | 8.5 | 11511 |
| shrimp | 200 | 937 | 4 | 149 | 134 | 0 | 0 | 0 | 0 | 100 | 8.3 | 9248 |

## Top error groups

- 3x `console_error` Failed to load resource: net::ERR_CONNECTION_TIMED_OUT

## Failed charts / token findings (first 40)

- oil | Tổng quan ngành |  | pane_text_token | 02Hệ thống dầuMỏ → FPSO/FSO → lọc dầu → kho cảng → phân phối: lấy lại từ bản đồ hệ thống khí hoặc ghi null; công trình t
- oil | Tổng quan ngành > 02Hệ thống dầuMỏ → FPSO/FSO → lọc dầu → kho cảng → phân phối | dau-khi-oil-map | text_token_null | lấy lại từ bản đồ hệ thống khí hoặc ghi null; công trình trên bờ

## Slowest loads

- livestock: 24830 ms (total route run 96.4 s)
- bank: 6748 ms (total route run 23.3 s)
- securities: 3621 ms (total route run 13.2 s)
- shipping: 2095 ms (total route run 46.7 s)
- agri: 2040 ms (total route run 82.6 s)
