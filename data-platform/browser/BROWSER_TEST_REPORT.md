# Browser smoke test report

Generated 2026-12-09 08:33:28 - release `20261209T003946Z-platform-sync` - viewport 1440x900, reduced motion, Chromium headless.

- Pages loaded OK: **30/30**; failed to load: 0
- Top-level tabs tested: **113**; sub-tab states: 600
- Cards/charts inspected: **4057** - chart_ok=3144, svg_ok=438, table=252, non_chart=213, canvas_custom_ok=6, map=4
- Pages with JS exceptions/unhandled rejections: **0** []
- Pages with console errors: **0** []
- Chart cards blank: 0, empty: 0, svg empty: 0
- Cards with NaN/undefined/Infinity/null text: 1
- Same-origin HTTP>=400 / failed: 0; external failures: 0

## Per page

| route | status | load ms | tabs | cards | ok | blank/empty | tokens | js err | console err | req | MB | DOM |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| oil | 200 | 2609 | 5 | 186 | 179 | 0 | 1 | 0 | 0 | 151 | 17.4 | 53962 |
| sugar | 200 | 1747 | 4 | 155 | 139 | 0 | 0 | 0 | 0 | 92 | 7.7 | 9147 |
| bank | 200 | 4238 | 5 | 0 | 0 | 0 | 0 | 0 | 0 | 98 | 6.1 | 5577 |
| securities | 200 | 3907 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 63 | 2.4 | 459 |
| power | 200 | 1947 | 4 | 242 | 202 | 0 | 0 | 0 | 0 | 136 | 17.9 | 23975 |
| realestate | 200 | 1495 | 4 | 124 | 109 | 0 | 0 | 0 | 0 | 101 | 8.8 | 20758 |
| industrial | 200 | 1749 | 4 | 145 | 125 | 0 | 0 | 0 | 0 | 113 | 9.3 | 12830 |
| textile | 200 | 1738 | 4 | 127 | 114 | 0 | 0 | 0 | 0 | 108 | 8.4 | 19642 |
| port | 200 | 981 | 4 | 153 | 122 | 0 | 0 | 0 | 0 | 104 | 9.5 | 19131 |
| agri | 200 | 1302 | 4 | 151 | 129 | 0 | 0 | 0 | 0 | 69 | 5.5 | 14742 |
| seafood | 200 | 28 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0.0 | 18 |
| shipping | 200 | 1325 | 4 | 132 | 119 | 0 | 0 | 0 | 0 | 100 | 8.4 | 18515 |
| aviation | 200 | 839 | 4 | 135 | 115 | 0 | 0 | 0 | 0 | 106 | 8.8 | 12973 |
| steel | 200 | 1006 | 4 | 151 | 140 | 0 | 0 | 0 | 0 | 113 | 9.6 | 12580 |
| construction | 200 | 1009 | 4 | 193 | 162 | 0 | 0 | 0 | 0 | 109 | 10.7 | 12703 |
| materials | 200 | 1251 | 4 | 202 | 188 | 0 | 0 | 0 | 0 | 113 | 9.7 | 14293 |
| plastic | 200 | 687 | 4 | 153 | 124 | 0 | 0 | 0 | 0 | 94 | 8.1 | 9479 |
| insurance | 200 | 1887 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 60 | 2.3 | 460 |
| retail | 200 | 844 | 4 | 167 | 144 | 0 | 0 | 0 | 0 | 109 | 8.9 | 13569 |
| livestock | 200 | 891 | 4 | 143 | 126 | 0 | 0 | 0 | 0 | 101 | 8.6 | 14333 |
| dairy | 200 | 1040 | 4 | 173 | 157 | 0 | 0 | 0 | 0 | 105 | 8.1 | 11704 |
| beer | 200 | 1243 | 4 | 162 | 144 | 0 | 0 | 0 | 0 | 105 | 8.5 | 14580 |
| auto | 200 | 804 | 4 | 148 | 131 | 0 | 0 | 0 | 0 | 103 | 8.2 | 6931 |
| pharma | 200 | 922 | 4 | 214 | 189 | 0 | 0 | 0 | 0 | 106 | 10.0 | 15838 |
| fertilizer | 200 | 748 | 4 | 128 | 110 | 0 | 0 | 0 | 0 | 76 | 3.0 | 9829 |
| chloralkali | 200 | 884 | 4 | 111 | 106 | 0 | 0 | 0 | 0 | 67 | 2.2 | 6289 |
| telecom | 200 | 989 | 4 | 101 | 89 | 0 | 0 | 0 | 0 | 67 | 4.6 | 7193 |
| rubber | 200 | 1013 | 4 | 124 | 119 | 0 | 0 | 0 | 0 | 73 | 4.6 | 8628 |
| pangasius | 200 | 944 | 4 | 188 | 172 | 0 | 0 | 0 | 0 | 117 | 8.5 | 11502 |
| shrimp | 200 | 1151 | 4 | 149 | 134 | 0 | 0 | 0 | 0 | 100 | 8.2 | 9220 |

## Top error groups


## Failed charts / token findings (first 40)

- oil | Tổng quan ngành |  | pane_text_token | 02Hệ thống dầuMỏ → FPSO/FSO → lọc dầu → kho cảng → phân phối: lấy lại từ bản đồ hệ thống khí hoặc ghi null; công trình t
- oil | Tổng quan ngành > 02Hệ thống dầuMỏ → FPSO/FSO → lọc dầu → kho cảng → phân phối | dau-khi-oil-map | text_token_null | lấy lại từ bản đồ hệ thống khí hoặc ghi null; công trình trên bờ

## Slowest loads

- bank: 4238 ms (total route run 15.4 s)
- securities: 3907 ms (total route run 7.5 s)
- oil: 2609 ms (total route run 69.4 s)
- power: 1947 ms (total route run 158.6 s)
- insurance: 1887 ms (total route run 5.1 s)
