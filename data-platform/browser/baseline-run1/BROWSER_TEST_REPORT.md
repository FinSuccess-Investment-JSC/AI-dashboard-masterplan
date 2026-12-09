# Browser smoke test report

Generated 2026-12-09 00:40:15 - release `20261208T135649Z-nhua-title` - viewport 1440x900, reduced motion, Chromium headless.

- Pages loaded OK: **31/31**; failed to load: 0
- Top-level tabs tested: **113**; sub-tab states: 639
- Cards/charts inspected: **4245** - chart_ok=3268, svg_ok=459, table=269, non_chart=235, canvas_custom_ok=6, map=4, svg_empty=3, chart_blank=1
- Pages with JS exceptions/unhandled rejections: **0** []
- Pages with console errors: **1** ['shipping']
- Chart cards blank: 1, empty: 0, svg empty: 3
- Cards with NaN/undefined/Infinity/null text: 1
- Same-origin HTTP>=400 / failed: 1; external failures: 0

## Per page

| route | status | load ms | tabs | cards | ok | blank/empty | tokens | js err | console err | req | MB | DOM |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| home | 200 | 1165 | 4 | 242 | 202 | 0 | 0 | 0 | 0 | 146 | 18.0 | 23973 |
| oil | 200 | 1364 | 5 | 186 | 179 | 0 | 1 | 0 | 0 | 151 | 17.3 | 53958 |
| sugar | 200 | 881 | 4 | 155 | 137 | 2 | 0 | 0 | 0 | 92 | 7.6 | 9147 |
| bank | 200 | 2708 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 98 | 6.1 | 5577 |
| securities | 200 | 1441 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 63 | 2.5 | 459 |
| power | 200 | 1203 | 4 | 242 | 202 | 0 | 0 | 0 | 0 | 136 | 17.8 | 23973 |
| realestate | 200 | 1523 | 4 | 124 | 109 | 1 | 0 | 0 | 0 | 101 | 8.8 | 20758 |
| industrial | 200 | 1012 | 4 | 145 | 125 | 0 | 0 | 0 | 0 | 113 | 9.2 | 12828 |
| textile | 200 | 1100 | 4 | 127 | 114 | 0 | 0 | 0 | 0 | 108 | 8.4 | 19647 |
| port | 200 | 1454 | 4 | 153 | 122 | 0 | 0 | 0 | 0 | 104 | 9.4 | 19112 |
| agri | 200 | 1164 | 4 | 151 | 129 | 0 | 0 | 0 | 0 | 69 | 5.5 | 14742 |
| seafood | 200 | 15 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0.0 | 18 |
| shipping | 200 | 1091 | 4 | 132 | 119 | 0 | 0 | 0 | 5 | 100 | 8.3 | 18515 |
| aviation | 200 | 784 | 4 | 135 | 115 | 0 | 0 | 0 | 0 | 106 | 8.7 | 12973 |
| steel | 200 | 733 | 4 | 151 | 140 | 0 | 0 | 0 | 0 | 113 | 9.5 | 12580 |
| construction | 200 | 960 | 4 | 193 | 162 | 0 | 0 | 0 | 0 | 109 | 10.6 | 12703 |
| materials | 200 | 920 | 4 | 148 | 134 | 0 | 0 | 0 | 0 | 109 | 9.4 | 10482 |
| plastic | 200 | 725 | 4 | 153 | 123 | 1 | 0 | 0 | 0 | 94 | 8.1 | 9479 |
| insurance | 200 | 988 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 59 | 2.1 | 460 |
| retail | 200 | 849 | 4 | 167 | 144 | 0 | 0 | 0 | 0 | 109 | 8.8 | 13569 |
| livestock | 200 | 623 | 4 | 143 | 126 | 0 | 0 | 0 | 0 | 101 | 8.5 | 14338 |
| dairy | 200 | 1013 | 4 | 173 | 157 | 0 | 0 | 0 | 0 | 105 | 8.1 | 11704 |
| beer | 200 | 698 | 4 | 162 | 144 | 0 | 0 | 0 | 0 | 105 | 8.5 | 14580 |
| auto | 200 | 829 | 4 | 148 | 131 | 0 | 0 | 0 | 0 | 103 | 8.1 | 6931 |
| pharma | 200 | 805 | 4 | 214 | 189 | 0 | 0 | 0 | 0 | 106 | 9.9 | 15838 |
| fertilizer | 200 | 661 | 4 | 128 | 110 | 0 | 0 | 0 | 0 | 76 | 3.0 | 9829 |
| chloralkali | 200 | 632 | 4 | 111 | 106 | 0 | 0 | 0 | 0 | 67 | 2.2 | 6289 |
| telecom | 200 | 720 | 4 | 101 | 89 | 0 | 0 | 0 | 0 | 67 | 4.5 | 7193 |
| rubber | 200 | 797 | 4 | 124 | 119 | 0 | 0 | 0 | 0 | 73 | 4.6 | 8628 |
| pangasius | 200 | 883 | 4 | 188 | 172 | 0 | 0 | 0 | 0 | 117 | 8.5 | 11507 |
| shrimp | 200 | 741 | 4 | 149 | 134 | 0 | 0 | 0 | 0 | 100 | 8.2 | 9220 |

## Top error groups

- 3x `console_error` Error: <text> attribute x: Expected length, "NaN".
- 1x `console_error` Error: <rect> attribute width: Expected length, "NaN".
- 1x `console_error` Error: <path> attribute d: Expected number, "MNaN 88l-8 -6v12z".
- 1x `same_origin_request_failed` net::ERR_ABORTED /AI-dashboard-masterplan/data/pharma/tender/price-index.json

## Failed charts / token findings (first 40)

- oil | Tổng quan ngành |  | pane_text_token | 02Hệ thống dầuMỏ → FPSO/FSO → lọc dầu → kho cảng → phân phối: lấy lại từ bản đồ hệ thống khí hoặc ghi null; công trình t
- oil | Tổng quan ngành > 02Hệ thống dầuMỏ → FPSO/FSO → lọc dầu → kho cảng → phân phối | dau-khi-oil-map | text_token_null | lấy lại từ bản đồ hệ thống khí hoặc ghi null; công trình trên bờ
- sugar | Tổng quan ngành | sugar-vc | svg_empty | canvases(instance,points,blank)=[]
- sugar | Tổng quan ngành > 00Bản đồ ngànhĐầu vào → sản xuất → đầu ra | sugar-vc | svg_empty | canvases(instance,points,blank)=[]
- realestate | Tài chính ngành > 02Doanh nghiệp niêm yết | bds-03 | chart_blank | canvases(instance,points,blank)=[(True, 72, True)]
- plastic | Bức tranh ngành > 02Nhựa Việt Nam | nh-30 | svg_empty | canvases(instance,points,blank)=[]

## Slowest loads

- bank: 2708 ms (total route run 7.0 s)
- realestate: 1523 ms (total route run 45.5 s)
- port: 1454 ms (total route run 73.5 s)
- securities: 1441 ms (total route run 5.4 s)
- oil: 1364 ms (total route run 63.3 s)

## Triage of flagged cards (2026-12-09, verified in browser)

- realestate `bds-03`: the reader sees a table; the blank canvas is hidden (0 px wide) leftover inside the card → false positive. P3 note: the title still ends with "(lần)" from the removed chart.
- sugar `sugar-vc`, plastic `nh-30`: HTML/CSS value-chain and a donut SVG with 2–4 marks render correctly → false positive.
- shipping SVG NaN console errors: real bug, fixed (DATA_CORRECTIONS COR-0005).
- oil `dau-khi-oil-map` "null" token: prose in the location-method note ("… hoặc ghi null") → false positive.
- Classifier updated: hidden canvases ignored, SVGs with ≥ 1 mark count as rendered.
