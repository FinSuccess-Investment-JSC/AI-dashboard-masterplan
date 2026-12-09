# Báo cáo hiệu năng trang

Sinh bởi `scripts/platform/final_report.py` từ `PERFORMANCE_BASELINE.json` (before: `data-platform/browser/baseline-run1`, after: `data-platform/browser`) và `DATA_CATALOG.json`. Viewport: 1440x900.

## Theo route (trước → sau)

| Route | Load ms | Requests | MB | DOM nodes | URL trùng | Tab switch max ms |
|---|---|---|---|---|---|---|
| oil | 1364 → 2609 | 151 → 151 | 17.3 → 17.4 | 53,958 → 53,962 | 1 → 1 | 1308 → 1676 |
| sugar | 881 → 1747 | 92 → 92 | 7.6 → 7.7 | 9,147 → 9,147 | 0 → 0 | 3055 → 3060 |
| bank | 2708 → 4238 | 98 → 98 | 6.1 → 6.1 | 5,577 → 5,577 | 4 → 4 | - → 216 |
| securities | 1441 → 3907 | 63 → 63 | 2.5 → 2.4 | 459 → 459 | 0 → 3 | - → - |
| power | 1203 → 1947 | 136 → 136 | 17.8 → 17.9 | 23,973 → 23,975 | 0 → 0 | 3252 → 3108 |
| realestate | 1523 → 1495 | 101 → 101 | 8.8 → 8.8 | 20,758 → 20,758 | 0 → 0 | 473 → 509 |
| industrial | 1012 → 1749 | 113 → 113 | 9.2 → 9.3 | 12,828 → 12,830 | 0 → 0 | 3048 → 3078 |
| textile | 1100 → 1738 | 108 → 108 | 8.4 → 8.4 | 19,647 → 19,642 | 0 → 0 | 668 → 895 |
| port | 1454 → 981 | 104 → 104 | 9.4 → 9.5 | 19,112 → 19,131 | 0 → 0 | 3076 → 3072 |
| agri | 1164 → 1302 | 69 → 69 | 5.5 → 5.5 | 14,742 → 14,742 | 0 → 0 | 3045 → 3041 |
| seafood | 15 → 28 | 1 → 1 | 0.0 → 0.0 | 18 → 18 | 0 → 0 | - → - |
| shipping | 1091 → 1325 | 100 → 100 | 8.3 → 8.4 | 18,515 → 18,515 | 0 → 0 | 564 → 635 |
| aviation | 784 → 839 | 106 → 106 | 8.7 → 8.8 | 12,973 → 12,973 | 0 → 0 | 3057 → 3052 |
| steel | 733 → 1006 | 113 → 113 | 9.5 → 9.6 | 12,580 → 12,580 | 0 → 0 | 292 → 313 |
| construction | 960 → 1009 | 109 → 109 | 10.6 → 10.7 | 12,703 → 12,703 | 0 → 0 | 3151 → 3182 |
| materials | 920 → 1251 | 109 → 113 | 9.4 → 9.7 | 10,482 → 14,293 | 0 → 0 | 3049 → 3056 |
| plastic | 725 → 687 | 94 → 94 | 8.1 → 8.1 | 9,479 → 9,479 | 0 → 0 | 3052 → 3052 |
| insurance | 988 → 1887 | 59 → 60 | 2.1 → 2.3 | 460 → 460 | 3 → 3 | - → - |
| retail | 849 → 844 | 109 → 109 | 8.8 → 8.9 | 13,569 → 13,569 | 0 → 0 | 3058 → 3051 |
| livestock | 623 → 891 | 101 → 101 | 8.5 → 8.6 | 14,338 → 14,333 | 0 → 0 | 3051 → 3058 |
| dairy | 1013 → 1040 | 105 → 105 | 8.1 → 8.1 | 11,704 → 11,704 | 0 → 0 | 3059 → 3049 |
| beer | 698 → 1243 | 105 → 105 | 8.5 → 8.5 | 14,580 → 14,580 | 0 → 0 | 3052 → 3048 |
| auto | 829 → 804 | 103 → 103 | 8.1 → 8.2 | 6,931 → 6,931 | 0 → 0 | 3050 → 3049 |
| pharma | 805 → 922 | 106 → 106 | 9.9 → 10.0 | 15,838 → 15,838 | 1 → 1 | 3050 → 3044 |
| fertilizer | 661 → 748 | 76 → 76 | 3.0 → 3.0 | 9,829 → 9,829 | 0 → 0 | 286 → 414 |
| chloralkali | 632 → 884 | 67 → 67 | 2.2 → 2.2 | 6,289 → 6,289 | 0 → 0 | 235 → 629 |
| telecom | 720 → 989 | 67 → 67 | 4.5 → 4.6 | 7,193 → 7,193 | 0 → 0 | 150 → 246 |
| rubber | 797 → 1013 | 73 → 73 | 4.6 → 4.6 | 8,628 → 8,628 | 0 → 0 | 1458 → 1535 |
| pangasius | 883 → 944 | 117 → 117 | 8.5 → 8.5 | 11,507 → 11,502 | 0 → 0 | 3055 → 3080 |
| shrimp | 741 → 1151 | 100 → 100 | 8.2 → 8.2 | 9,220 → 9,220 | 0 → 0 | 3050 → 3052 |

## Chuyển tab chậm nhất

Lưu ý: nhiều route cùng đạt ~3050 ms, gần như chắc chắn là thời gian chờ cố định của bộ test (không phải độ trễ thật); số tab thực chậm là cột 'tab top chậm nhất'.

| Route | Tab switch max ms | Tab top chậm nhất (ms) |
|---|---|---|
| construction | 3182 | Tài chính ngành (611) |
| power | 3108 | Tài chính ngành (596) |
| pangasius | 3080 | Tài chính ngành (394) |
| industrial | 3078 | Tài chính ngành (366) |
| port | 3072 | Tài chính ngành (490) |

## 5 trang nặng nhất (theo MB truyền tải) và nguyên nhân nhìn thấy trong dữ liệu

| Route | MB | Load ms | Nguyên nhân khả dĩ |
|---|---|---|---|
| power | 17.9 | 1947 | 136 request; data tham chiếu tĩnh 14.9 MB (33 file; lớn nhất `data/hydro-rainfall.js` 2.8 MB, `data/daily-data.js` 2.1 MB, `data/valuation-history.js` 2.1 MB); JS heap 72 MB |
| oil | 17.4 | 2609 | 1 URL tải trùng; 151 request; DOM 53,962 node; data tham chiếu tĩnh 9.4 MB (35 file; lớn nhất `data/daily-data.js` 2.1 MB, `data/valuation-history.js` 2.1 MB, `data/geo-ports.js` 0.9 MB); JS heap 139 MB |
| construction | 10.7 | 1009 | data tham chiếu tĩnh 8.1 MB (17 file; lớn nhất `data/daily-data.js` 2.1 MB, `data/valuation-history.js` 2.1 MB, `data/bot-data.js` 1.3 MB); JS heap 40 MB |
| pharma | 10.0 | 922 | 1 URL tải trùng; data tham chiếu tĩnh 7.5 MB (19 file; lớn nhất `data/daily-data.js` 2.1 MB, `data/valuation-history.js` 2.1 MB, `data/pharma-tender.js` 0.9 MB); JS heap 45 MB |
| materials | 9.7 | 1251 | data tham chiếu tĩnh 7.1 MB (20 file; lớn nhất `data/daily-data.js` 2.1 MB, `data/valuation-history.js` 2.1 MB, `data/company-comparison.js` 0.8 MB); JS heap 54 MB |

Trung bình 7.8 MB/route trên 30 route; 17 route có hơn 100 request.

File data tĩnh lớn nhất được trang nạp trực tiếp: `data/hydro-rainfall.js` 2.8 MB, `data/daily-data.js` 2.1 MB, `data/valuation-history.js` 2.1 MB, `data/gas-tracker.js` 1.4 MB, `data/bot-data.js` 1.3 MB.
