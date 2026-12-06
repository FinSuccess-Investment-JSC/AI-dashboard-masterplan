/* Geopolitical Energy Monitor · sub-tab 1 «Tổng quan toàn cầu» (Dầu khí › Bức tranh ngành › 07 Dòng chảy thương mại).
   Dữ liệu: GEO_CHOKE (IMF PortWatch, lượt tàu tanker/ngày từ AIS), GEO_FLOWS (WTO/AXSMarine, EIA), GEO_MARKET (Brent). Không bảng dữ liệu, không bình luận, không nội suy.
   Index = MA(Actual) / MA(Baseline) × 100 (100 = baseline); baseline do bộ lọc chung chọn (util.baseline của lõi). Ngày thiếu = null, hiện màu xám riêng.
   Đường bờ biển: Natural Earth 1:110m (public domain), mã hóa delta ở LAND; đặt window.GEO_LAND nếu chưa có để các sub-tab khác dùng chung. */
(() => {
'use strict';
const G = window.GeoFlows; if (!G) return;
const LAND = '1122 1388 13 7 14 2 -4 5 -10 0 -5 -3 -3 4 -8 3 -11 -1 -8 -3 -10 -1 -13 -6 -10 -5 -14 -12 9 2 14 7 13 4 5 -5 3 -7 10 -4 7 1 3 5 5 7|1215 1361 8 4 -3 4 -14 3 -4 -4 -9 5 -5 -5 12 -5 8 2 7 -4|2503 1347 -16 1 0 -6 2 -4 0 -2 7 3 9 2 1 2 -3 4|3254 1258 10 3 5 -1 8 -2 6 1 1 12 -4 3 -1 8 -3 -3 -7 7 -2 0 -7 -1 -6 -8 -1 -7 -6 -8 0 -5 7 1|3530 1259 2 4 8 -4 2 4 0 5 -3 4 -7 8 -5 4 4 5 -8 0 -8 3 -3 7 -6 10 -8 5 -5 2 -9 0 -6 -3 -11 -1 -2 -3 5 -8 13 -10 6 -2 8 -3 8 -6 6 -5 5 -7 4 -3 1 -5 7 -5 2 4|3546 1212 7 10 1 -7 4 3 2 8 8 3 6 1 6 -4 5 1 -2 9 -3 6 -8 -1 -3 3 1 5 -1 2 -4 5 -5 7 -8 4 -1 -3 -4 -1 5 -8 -3 -6 -11 -4 1 -4 7 -3 1 -8 0 -6 -4 -7 0 -2 -5 -4 -7 -9 -5 -7 4 0 6 5 7 3 3 9|3471 1072 -4 2 -5 -3 -7 -4 -7 -6 -6 -7 -2 -3 5 0 5 4 5 3 3 3 8 6 5 5|3584 1023 3 3 -1 6 -7 1 -5 -1 -1 -5 4 -3 4 1 3 -2|0 1016 3594 2 -7 2 -1 -4 5 -2 3 0 -3594 -3 2 -1 -1 5 -1 1|3478 1015 -3 1 -3 -4 0 -3 6 6|3471 999 2 8 -3 -1 -2 1 -1 -3 -1 -8 5 3|2301 986 1 12 3 4 -1 5 -2 3 -3 -6 -2 3 2 8 -1 4 -3 2 -1 9 -4 11 -5 14 -6 19 -4 14 -4 11 -8 3 -9 4 -6 -3 -8 -3 -2 -5 -1 -9 -4 -8 0 -7 1 -8 5 -1 0 -4 5 -7 1 -7 -3 -4 -2 -7 0 -9 3 -5 1 -7 5 0 6 -2 4 -2 4 0 6 -6 8 -6 3 -5 -1 -4 4 1 5 -7 1 -6 3 -5 3 5 3 4 3 7|3236 988 3 7 7 -3 3 4 5 4 -1 4 2 9 1 5 3 1 3 9 -1 5 3 7 11 5 7 5 6 4 -1 2 6 7 4 10 4 -2 4 5 2 -2 2 11 7 6 5 4 8 8 2 8 1 5 -1 7 5 8 -1 9 -2 5 -2 9 0 5 -2 7 -5 10 -7 4 -4 8 -3 5 -3 9 -4 5 -2 7 -2 7 1 3 -6 4 -11 0 -9 4 -5 4 -6 4 -8 -4 -6 -2 1 -5 -5 2 -9 7 -9 -3 -5 -1 -6 -1 -10 -3 -6 -6 -2 -8 -2 -5 -5 -4 -10 -1 3 -5 -2 -7 -5 7 -9 2 6 -6 1 -6 4 -5 -1 -7 -8 9 -6 3 -4 8 -8 -4 0 -6 -6 -7 -5 -4 2 -2 -13 -6 -7 0 -10 -5 -18 1 -13 3 -11 4 -10 -1 -10 5 -9 3 -2 5 -3 4 -9 0 -6 1 -9 -2 -7 1 -7 1 -6 5 -3 0 -5 2 -5 4 -7 -1 -7 0 -10 -6 -6 -2 0 -6 5 -1 2 -2 0 -4 1 -7 -1 -6 -5 -10 -2 -6 0 -5 -4 -7 0 -3 -4 -4 -2 -8 -5 -8 -2 -4 5 4 -4 -9 5 3 3 4 0 -5 -5 -8 -1 -3 -2 -3 1 -6 2 -2 1 -5 -1 -6 4 -7 1 7 4 -7 9 -3 4 -4 8 -4 5 -1 2 1 8 -3 6 -1 2 -3 3 0 5 0 11 -3 5 -5 3 -5 5 -5 1 -4 0 -5 7 -9 4 9 5 -2 -4 -5 3 -5 5 2 1 -7 5 -5 3 -4 5 -2 0 -3 4 1 0 -2 5 -1 5 -2 7 5 6 6 6 0 6 1 -2 -6 5 -8 4 -2 -1 -3 4 -6 6 -3 5 1 9 -2 0 -5 -8 -3 6 -2 6 3 6 4 8 2 3 -1 6 3 6 -2 4 0 2 -1 5 5 -3 5 -4 4 -3 0 1 4 -3 5 -4 5 1 3 8 6 8 3 5 3 7 6 3 0 5 3 2 3 9 3 7 -3 2 -6 2 -4 1 -6 3 -8 -1 -4 0 -3 -1 -6 2 -8 1 -2 -1 -3 2 -5 2 -6 0 -3 4 -3 3 5 1 6 2 1 1 4 3 5 1 6 0 4|3421 955 3 3 -7 0 -4 -6 6 2 2 1|3007 952 -4 1 -13 -7 9 -2 5 3 4 3 -1 2|3409 949 -4 0 -6 -1 -3 -2 1 -4 7 2 3 2 2 3|3417 946 -2 2 -7 -9 -2 -6 3 0 4 8 4 5|3044 951 -8 3 -1 -2 1 -3 4 -6 10 -4 1 -2 8 -3 7 0 4 -1 3 1 -3 3 -11 4 -8 3 -7 7|2979 931 4 3 6 -1 2 4 -11 2 -7 1 -6 0 4 -5 5 -1 3 -3|3029 931 -1 6 -15 2 -14 -1 0 -4 8 -2 6 3 7 0 9 -4|3399 933 0 2 -8 -4 -5 -3 -4 -4 2 -1 4 3 8 4 3 3|3375 923 -2 1 -4 -2 -4 -4 0 -2 6 4 4 3|2886 918 19 1 3 -4 18 4 4 7 15 2 12 6 -11 4 -11 -5 -9 1 -11 -1 -9 -2 -12 -4 -7 -1 -4 2 -18 -4 -2 -5 -9 0 7 -10 12 1 8 3 4 1 1 4|3147 912 -5 7 -1 -8 2 -3 2 -4 2 3 0 5|3359 918 -3 1 -4 -4 -5 -6 -2 -8 2 -1 1 3 3 3 4 6 5 3 -1 3|3320 905 -5 1 -2 2 -5 3 -6 2 -5 0 -8 -3 -6 -3 1 -3 9 2 5 -1 2 -5 1 0 1 5 6 0 3 -4 5 -3 -1 -6 6 -1 2 2 0 6 -3 6|3072 885 -3 3 -7 -2 -2 -4 10 -1 2 4|3105 881 3 8 -8 -5 -8 0 -6 0 -7 0 2 -6 13 0 11 3|3331 895 -3 3 -2 -6 -2 -4 -4 -3 -6 -5 -7 -3 2 -2 6 3 3 2 4 2 4 5 4 3 1 5|3141 862 3 16 11 6 8 -11 11 -6 9 0 9 4 7 3 11 2 17 7 19 6 7 5 5 5 2 6 16 6 3 5 -9 1 2 7 9 6 6 11 6 0 0 4 7 2 -3 2 11 4 -1 3 -7 1 -2 -3 -9 -1 -10 -2 -8 -6 -5 -6 -6 -8 -13 -5 -8 3 -6 3 1 8 -8 3 -5 -1 -11 -1 -9 -8 -10 -2 -2 3 -13 0 4 -8 7 -3 -3 -11 -5 -8 -19 -9 -8 0 -15 -10 -3 5 -4 1 -2 -4 0 -4 -8 -5 11 -3 7 0 -1 -3 -15 0 -4 -6 -9 -2 -4 -5 14 -2 5 -3 16 4 1 4|3052 836 -8 10 -7 2 -10 -2 -16 0 -9 2 -2 7 9 9 6 -4 18 -4 0 5 -5 -2 -4 6 -9 4 10 13 -2 3 9 12 0 6 -6 3 -4 -3 5 -8 -10 4 -2 -3 1 -4 -7 -6 1 -10 -7 3 1 12 0 14 -6 2 -4 -3 3 -9 -2 -10 -4 0 -3 -7 4 -7 1 -7 5 -16 2 -4 9 -7 8 3 12 1 12 0 10 -7 1 2|3087 839 -1 8 -5 -1 -1 7 4 5 -3 1 -4 -6 -3 -13 2 -8 3 -4 1 6 6 1 1 4|2858 909 -11 0 -8 -9 -13 -8 -4 -6 -8 -8 -5 -7 -8 -14 -8 -9 -3 -8 -4 -8 -9 -7 -5 -8 -8 -6 -10 -11 -1 -5 6 1 16 2 9 9 7 7 6 4 9 11 11 0 8 7 6 8 7 5 -4 8 6 4 4 0 1 7 4 5 7 1 5 7 -2 12 -1 16|2979 832 11 9 -12 1 -3 7 0 9 -9 7 -1 10 -4 15 -1 -3 -11 4 -4 -6 -7 -1 -5 -3 -12 4 -4 -5 -7 0 -8 -1 -1 -13 -5 -3 -5 -8 -1 -9 1 -9 6 -7 7 3 8 -2 2 -8 4 -2 12 -2 7 -8 5 -6 4 -4 9 -5 7 -7 5 -8 4 0 5 5 1 4 6 3 9 3 -1 4 -7 0 2 5 -7 4 -6 9 7 9 -1 5|3064 766 1 6 0 6 -3 9 -4 -10 -4 5 3 8 -3 4 -12 -6 -3 -7 3 -5 -6 -4 -3 4 -5 -1 -7 6 -2 -3 4 -8 6 -3 6 -4 3 5 8 -3 2 -5 7 0 -1 -8 8 5 1 5 1 4|2612 788 -9 2 -4 -8 -2 -14 4 -16 7 5 5 7 5 11 -2 10 -4 3|1191 749 -9 1 -2 -1 3 -3 0 -4 6 -1 2 0 0 8|3040 747 -4 4 -3 6 -3 3 -6 -7 2 -3 2 -3 1 -6 6 0 -2 6 8 -9 -1 9|2985 757 -13 9 5 -7 7 -6 6 -7 5 -10 2 8 -7 6 -5 7|3019 731 6 3 6 0 0 4 -5 5 -6 3 0 -5 0 -5 -1 -5|3055 728 3 12 -8 -3 0 3 3 6 -5 3 0 -7 -3 -1 -2 -6 6 1 0 -4 -6 -8 9 1 3 3|3015 719 -2 9 -5 -5 -5 -8 9 1 3 3|3013 665 6 3 3 -3 1 3 -1 4 3 7 -2 8 -6 4 -2 8 2 8 6 1 4 -1 13 5 -1 6 3 2 -1 5 -8 -5 -4 -6 -2 4 -7 -6 -9 2 -5 -3 1 -4 3 -2 -3 -3 -1 4 -5 -6 -2 -4 0 -10 4 4 1 -16 3 -9 6 0|1144 668 -2 2 -8 0 -6 1 0 -5 1 -1 8 0 5 1 2 2|1031 671 -3 2 -6 -2 -5 -3 1 -3 4 0 2 0 7 1 5 2 2 3 -7 0|1074 651 9 2 1 -2 8 0 6 3 2 0 2 3 6 0 -1 3 5 0 5 4 -4 4 -5 -2 -4 0 -4 0 -1 2 -4 0 -2 -2 -3 1 -4 7 -3 -2 0 -2 -7 -2 -4 1 -7 -1 -4 2 -6 -3 1 -4 10 2 7 1 4 -3 -5 -4 0 -4 -6 -1 2 -3 6 0|2903 663 -8 5 -8 -3 -1 -9 5 -4 11 -3 6 0 2 4 -4 4 -3 6|245 659 -2 2 -2 -2 0 -2 -2 -4 1 -1 1 -2 0 -2 0 -1 1 1 4 1 2 1 1 1 3 4 -4 3 -3 1|239 644 -3 0 -2 -2 -1 -1 1 -1 3 1 3 1 -1 2|232 638 0 1 -5 0 0 -1 5 0|223 637 -1 0 -3 0 -2 -2 0 -1 3 -1 1 0 2 4|207 630 -2 1 -3 -2 1 0 1 -1 2 0 1 2|1003 622 4 4 10 -1 3 2 9 6 6 5 3 0 6 2 -1 3 8 0 7 4 -1 2 -7 2 -6 0 -7 -1 -15 1 7 -5 -4 -3 -6 0 -4 -3 -2 -6 -6 0 -9 -2 -3 -2 -13 -2 -4 -2 4 -2 -10 -1 -7 5 -4 0 -2 3 -4 1 -5 -1 6 -3 2 -4 4 -2 5 -2 8 -1 2 -1 9 1 8 0 9 3|1025 612 -3 1 -2 -6 -4 -3 2 -6 3 0 4 9 0 5|3012 622 -5 8 -5 -8 -1 -8 6 -9 8 -8 5 3 -2 6 -6 16|1022 584 -11 2 -1 -4 5 -1 7 1 0 2|1030 584 -2 7 -2 -1 1 -5 -5 -4 0 -1 8 4|3146 509 2 3 -6 6 -4 -3 -5 2 -3 6 -6 -3 0 -5 5 -6 6 2 4 -5 7 3|2146 493 -7 5 1 1 0 1 -10 4 -5 -1 -2 -4 4 0 1 0 1 -3 8 0 9 -3|2037 493 5 3 8 0 8 0 -1 2 6 -1 -1 3 -15 1 0 -2 -12 -2 2 -4|1955 468 -3 8 1 3 -2 5 -8 -4 -5 -1 -14 -5 2 -5 11 1 11 -1 7 -1|1892 438 6 7 -1 13 -5 0 -4 3 -4 -3 0 -12 -2 -6 5 1 5 -3|3210 479 -4 8 2 5 -5 7 -13 4 -18 1 -14 11 -7 -3 0 -8 -18 2 -11 5 -12 0 10 8 -7 16 -6 5 -5 -4 2 -9 -6 -3 -4 -7 10 -3 5 -6 10 -6 7 -6 20 -3 11 2 10 -18 7 5 15 -10 5 -4 7 -12 -2 -12 4 -6 11 -2 5 14 0 8 -9 10 0 11|1896 428 -4 8 -4 -2 -3 -7 2 -3 7 -4 2 8|3239 408 7 2 7 -4 2 11 -14 3 -9 10 -16 -7 -5 11 -11 0 -2 -10 5 -7 11 -1 3 -14 3 -8 11 11 8 3|1163 385 8 1 9 0 -5 4 -4 0 -12 -4 -3 -3 4 -3 3 5|1182 359 -5 0 -13 -3 -9 -5 3 -1 13 3 11 4 0 2|565 365 -5 1 -17 -4 -3 -4 -8 -3 -2 -3 -11 -2 -3 -5 0 -3 11 2 6 2 9 1 4 4 5 4 10 4 4 6|1239 343 -7 9 7 -3 6 2 -3 3 9 3 4 -3 10 4 -3 7 7 -2 1 5 4 7 -5 8 -4 1 -7 -2 2 -8 -2 -2 -12 9 -6 0 7 -5 -10 -2 -10 0 -20 0 -1 -3 6 -4 -4 -2 8 -6 10 -16 7 -6 8 -3 5 0 -2 3 -5 6|473 310 10 -1 -4 11 9 8 -4 0 -6 -4 -4 -5 -5 -3 -1 -5 0 -3 5 2|3236 343 11 17 -15 -3 -6 14 9 11 0 7 -8 -6 -6 7 -2 -8 1 -10 -1 -11 2 -7 1 -14 -6 -9 1 -14 9 -5 -4 -4 5 -2 2 7 4 10 -1 9 4 11|1732 327 -18 6 -14 -1 8 -11 -5 -10 14 -8 7 -4 9 -1 10 6 -5 7 2 7 -8 9|1927 294 -6 8 -11 -6 -1 -4 15 -3 3 5|270 279 -10 4 -5 -3 -2 -5 9 -3 6 -2 6 1 5 3 -9 5|1770 264 -11 10 10 -1 11 0 -2 8 -9 9 10 1 10 13 7 1 6 12 3 4 12 2 -1 6 -6 3 4 5 -9 5 -13 0 -17 3 -5 -2 -6 5 -9 -1 -7 3 -6 -2 15 -10 9 -2 -16 -2 -3 -4 11 -3 -6 -5 2 -7 15 1 2 -6 -7 -6 -12 -2 -3 -3 4 -4 -3 -3 -6 5 0 -10 -6 -5 4 -10 8 -8 8 0 12 0|144 251 -6 1 -6 -1 -7 -3 10 -2 8 1 1 4|1007 228 -4 6 -4 -1 -3 -3 1 -1 4 -3 4 0 2 2|981 223 -12 5 -7 0 -2 -3 8 -4 13 0 0 2|83 212 6 2 6 -1 8 3 10 1 -1 1 -7 2 -8 -2 -4 -2 -9 1 -2 -1 1 -4|948 193 2 5 5 -2 6 3 11 3 12 3 0 5 8 -1 7 4 -9 3 -15 -3 -6 -4 -10 5 -14 5 -4 -5 -13 1 8 -5 2 -8 3 -9 7 0|1655 185 -2 7 11 7 -13 7 -29 7 -9 2 -13 -1 -28 -4 10 -4 -22 -5 18 -2 0 -3 -21 -2 6 -7 16 -1 15 7 15 -6 13 3 16 -5 17 0|1041 179 -11 0 -2 -5 4 -5 9 -2 8 3 0 4 -1 2 -7 3|0 160 25 8 26 10 -1 6 7 3 -3 -8 27 2 20 9 -10 5 -16 1 -1 9 -4 2 -9 0 -8 -3 -13 -3 -2 -5 -10 -1 -12 1 -5 -3 2 -4 -12 2 5 5 -6 4 3600 0 -13 5 -13 -1 9 5 6 8 5 3 1 4 -3 3 -18 -2 -28 7 -9 1 -16 8 -14 6 -4 4 -14 -7 -26 8 -5 -4 -9 5 -14 -2 -3 7 -12 10 1 4 11 2 -1 14 -10 1 -4 8 4 4 -17 6 -4 11 -15 2 -3 11 -14 9 -4 -7 -4 -15 -6 -22 5 -14 9 -6 0 -4 16 -3 17 -12 18 -10 18 -8 8 -15 -12 1 -6 9 -26 11 -8 -13 -26 4 -25 16 8 7 -22 2 -15 1 0 -7 -15 -2 -13 5 -30 -1 -33 3 -32 19 -39 24 16 1 5 6 10 2 6 -5 11 1 14 11 1 9 -8 10 -1 12 -4 16 -15 14 -4 7 -13 12 -14 11 -6 6 -14 6 -6 0 -6 -5 -14 7 -1 4 -4 -1 -4 4 -3 3 0 7 -5 2 -2 2 -4 3 -6 2 -5 2 0 5 -1 1 4 1 6 5 8 12 3 6 0 12 -4 5 -9 2 -8 4 -9 1 -1 -5 2 -8 -5 -10 8 -2 -7 -8 -5 -2 -1 1 -3 1 -1 -2 -2 0 -3 -2 3 -4 2 -2 -1 -1 3 -6 -1 -2 -6 -1 -4 -2 -14 3 -8 4 -10 3 5 -5 -2 -4 8 -6 -6 -5 -8 3 -12 7 -6 6 -10 1 -5 5 6 6 8 2 0 5 8 2 11 -7 9 4 7 0 1 6 -14 2 -5 6 -9 5 -5 7 10 5 4 10 6 9 7 8 0 8 -6 2 2 6 6 3 -2 8 -2 8 -6 1 -7 10 -8 14 -9 12 -14 9 -14 8 -11 1 -6 5 -4 -3 -6 4 -14 5 -10 2 -4 11 -5 0 -3 -7 3 -4 -14 -3 -5 1 -13 9 -8 9 -2 7 7 11 10 13 9 6 6 8 4 19 -1 17 -8 7 -12 6 -8 9 -12 9 -4 -6 3 -7 -8 -6 -8 -1 -4 -6 -5 -10 -9 -4 -9 0 2 -8 -9 0 -1 11 -5 15 -3 8 0 8 7 0 4 9 2 9 5 5 6 2 5 5 3 1 6 6 4 6 0 7 -1 5 1 3 1 6 4 3 3 9 0 3 -7 1 -9 -8 -12 -8 -1 -5 -6 -6 -1 -9 -4 -5 1 -7 -2 -5 -4 -3 -2 -5 -5 -6 -5 -5 -2 6 -2 -5 2 -7 3 -9 -1 -8 3 -7 -4 -6 1 -11 -4 -5 -3 -12 -2 -13 -4 -8 -7 5 -11 7 -6 -1 -6 -2 3 -13 -2 -9 -8 -12 2 -3 -6 -2 -7 -8 -3 -5 -1 -5 -2 -5 -4 -6 -9 0 1 4 -3 6 -5 -2 -1 1 -3 -1 -4 -1 -1 4 -7 0 -12 2 0 8 -5 5 -14 7 -12 12 -7 6 -10 7 0 4 -5 3 -9 3 -5 1 -3 8 2 13 1 8 -4 9 0 17 -6 1 -4 8 3 3 -9 3 -4 6 -4 3 -9 -9 -5 -14 -4 -10 -3 -5 -5 -9 -3 -13 -2 -6 -9 -14 -4 -19 -3 -13 0 -12 -2 -10 -14 6 -7 -1 -13 -12 4 -4 -3 -3 -11 -9 -8 -2 -3 -8 -7 -7 -19 2 -16 0 -14 1 -19 -3 -11 -2 -11 -1 -4 -13 -5 -1 -8 1 -10 5 -12 -3 -10 -8 -10 -3 -6 -9 -8 -13 -5 1 -7 -3 -3 4 -6 -1 2 5 -1 2 3 7 4 9 5 2 2 4 7 4 0 4 -1 4 1 3 3 3 2 3 1 2 -1 -7 3 -5 3 -1 3 3 0 6 -2 6 2 4 2 -1 0 3 8 -2 8 0 6 1 7 -7 7 -6 7 -7 3 -3 1 1 -1 4 -1 2 1 8 4 7 6 3 7 2 6 1 5 6 2 3 4 2 0 2 -4 6 -1 3 -4 3 -4 7 -5 -1 -2 3 -1 5 1 6 -1 2 -5 0 -6 3 -1 5 -2 2 -6 0 -4 3 0 4 -5 3 -6 -1 -6 3 -5 0 -7 3 -2 5 0 3 -10 4 -16 5 -9 7 -5 1 -3 -1 -5 4 -7 2 -8 1 -3 0 -2 3 -3 0 -1 3 -5 0 -3 1 -7 0 -3 -6 1 -6 -2 -3 -2 -7 -3 -4 2 -1 -1 -4 1 -2 0 -4 -1 -5 -4 -3 0 -4 -5 -3 -6 -9 -3 -8 -7 -7 -4 -1 -7 -10 -1 -7 1 -6 -6 -11 -5 -4 -5 -2 -3 -6 0 -2 -3 -5 -3 -2 -3 -8 -7 -8 -5 -7 -5 0 2 -5 0 -4 2 -4 -1 -1 -3 4 -2 8 -2 5 -3 2 -3 -4 -5 -4 -7 -15 -1 1 4 11 6 10 8 16 4 5 3 6 9 11 -2 1 0 7 12 9 2 2 3 10 -2 2 1 10 4 12 4 2 5 4 6 12 3 9 5 5 14 9 5 6 6 6 3 3 5 3 2 3 0 4 -6 3 4 2 4 2 2 4 4 5 5 0 10 -3 10 -1 9 -3 5 -1 4 -2 5 0 4 0 4 -2 6 -1 4 -3 4 0 0 3 -1 5 0 6 -2 3 -2 11 -5 11 -6 13 -9 15 -9 11 -11 13 -10 9 -15 9 -10 8 -11 12 -2 5 -2 3 -7 4 -3 4 -3 1 -2 7 -3 4 -2 6 -4 4 -5 12 1 6 6 3 1 3 -3 6 1 3 -1 5 3 6 5 10 3 2 2 5 -1 10 2 8 0 16 2 5 -3 7 -4 7 -6 6 -10 4 -11 5 -11 11 -4 1 -7 8 -4 2 -1 7 5 8 2 5 0 3 2 0 -1 10 -1 4 2 2 -1 4 -5 4 -8 3 -12 6 -4 3 1 4 2 1 -1 5 -2 8 -1 8 -3 5 -7 5 -2 1 -4 5 -3 5 -5 7 -12 11 -7 6 -7 4 -11 4 -5 1 -1 2 -6 -1 -5 2 -11 -2 -6 1 -4 0 -11 4 -8 1 -6 4 -5 0 -4 -3 -3 -1 -5 -4 0 1 -2 -2 1 -6 -4 -7 3 -2 0 -7 -6 -10 -5 -8 -8 -13 -7 -8 -4 -7 -2 -10 -3 -7 -3 -15 0 -12 -1 -6 -4 -4 -5 -8 -6 -12 -2 -7 -8 -9 -1 -8 -1 -6 2 -9 3 -9 1 -5 3 -9 2 -4 6 -6 3 -5 1 -7 0 -6 -3 -3 -3 -6 -2 -6 0 -2 3 -4 -3 -10 -2 -7 -5 -6 1 -2 -1 -3 -3 -8 -8 -10 -10 -10 -7 -9 -6 -10 0 -3 2 -3 3 -8 2 -7 -2 -2 3 -11 2 -8 -4 -6 -5 -2 -2 -5 -2 -1 0 -3 -10 4 -4 -1 -4 3 -8 -1 -5 -6 -4 -7 -7 -7 -7 0 -9 0 -8 2 -8 2 -16 6 -6 3 -9 3 -9 -3 -4 0 -7 -2 -6 0 -12 2 -7 3 -10 4 -2 -1 -3 0 -10 -4 -9 -8 -9 -5 -6 -7 -3 -1 -7 -4 -5 -5 -2 -4 -1 -7 -5 -6 -4 -4 -2 -1 -3 -2 -1 -5 -1 -2 -3 -1 -6 -5 -4 0 -2 -3 0 -2 -3 -2 -1 -2 -1 -8 1 -4 -4 -8 -5 -3 4 -2 5 -7 2 -5 -1 -6 3 -5 2 -9 -2 -10 -1 -5 1 -5 -2 -5 -6 -4 1 -4 0 -5 4 -3 3 -5 0 -3 3 -7 6 -7 3 -1 3 -6 0 -5 4 -7 6 -3 7 -10 5 -4 9 -1 8 -7 5 -3 8 -8 -2 -13 4 -8 1 -6 6 -6 10 -5 8 -4 7 -10 3 -7 7 0 6 5 10 -1 10 2 4 0 10 -5 11 -2 6 -4 10 -3 17 -2 16 -1 5 2 10 -4 10 0 4 2 7 0 11 -5 7 2 0 5 8 -4 1 2 -5 5 0 5 3 2 -1 9 -6 5 1 5 6 0 2 5 4 2 12 3 4 -1 8 2 13 4 5 9 9 2 14 4 11 5 5 -2 5 -5 -3 -8 3 -4 8 -5 6 -1 14 2 3 4 4 0 3 2 10 1 3 3 13 0 10 3 9 3 5 1 8 -3 4 -3 9 -1 7 2 3 5 2 -4 8 3 8 0 5 -2 3 -3 -1 -1 3 -5 2 -7 1 -3 4 -8 5 -7 -1 -8 2 -4 -3 -5 4 -4 -6 1 -9 -2 -7 6 -15 1 -8 -5 -11 -1 -2 4 -7 2 -10 -6 -11 0 -6 -10 -7 -5 5 -8 -6 -5 11 -9 15 -1 4 -7 19 1 12 -6 12 -3 17 0 17 7 14 4 12 -2 9 1 12 -5 1 -5 -2 -6 -6 -4 -6 -1 -3 -3 -13 -9 -12 -4 -8 -5 7 -2 8 -8 -5 -4 14 -4 0 -3 -9 2 -8 1 -6 3 -10 1 -8 3 0 6 5 3 10 -1 -2 4 -11 2 -13 5 -6 -2 2 -4 -10 -3 1 -2 10 -4 -3 -2 -16 -2 0 -4 -10 1 -3 6 -8 7 0 3 -5 2 -3 -1 -2 12 -6 4 -3 7 3 6 1 4 9 3 -2 2 -12 1 -4 3 -8 5 -4 -4 1 -2 -7 -1 -5 0 -12 2 7 6 -5 1 -6 0 -5 -5 -2 2 3 6 5 5 -4 2 5 5 5 3 0 5 -9 -2 3 5 -6 1 4 9 -7 0 -8 -4 -4 -8 -2 -7 -4 -5 -5 -5 0 -3 -2 -1 0 -2 -6 -4 -1 -4 1 -7 1 -3 -1 -2 -2 -1 -3 -3 -5 -2 -9 -3 -6 -4 -9 -3 -8 -7 2 -1 -5 -4 0 -4 -6 -1 -3 4 -3 -3 0 -4 2 -1 -8 -1 -8 3 1 5 -1 3 3 5 9 5 5 8 11 8 8 0 3 3 -3 2 9 3 7 3 9 5 1 2 -2 4 -6 -5 -8 -1 -4 6 7 4 -1 5 -5 1 -5 8 -4 1 0 -3 2 -6 2 -2 -4 -5 -3 -5 -4 -2 -3 -4 -6 -2 -5 -4 -7 -1 -8 -4 -9 -7 -7 -5 -3 -10 -5 -1 -8 -4 -5 2 -6 4 -4 1 -9 6 -19 -3 -15 3 -1 6 0 6 -9 7 -13 2 -1 3 -6 6 -4 8 4 6 -6 4 -2 7 -7 2 -7 7 -13 0 -10 0 -6 4 -4 4 -5 -1 -3 -4 -3 -5 -10 -2 -4 3 -5 -2 -5 1 2 -8 -1 -6 -5 -1 -2 -3 1 -7 4 -4 0 -4 2 -6 0 -4 -2 -3 0 -4 0 -7 -4 -4 14 -7 12 1 14 0 11 2 8 -1 16 1 5 -6 2 -20 -10 -11 -8 -5 -15 -4 -1 -7 13 -2 17 3 -3 -12 9 5 23 -8 3 -8 9 -2 8 -2 5 -3 9 -15 14 -4 8 0 2 -2 8 0 2 2 7 -5 -2 -4 -1 -6 -4 -5 0 -10 2 -3 2 -3 9 -1 4 -2 8 -3 -1 5 -2 3 1 3 5 1 -2 4 -3 -1 -8 7 3 5 0 4 10 2 0 4 11 -2 5 -3 11 4 5 3 7 -3 16 -4 12 -4 10 2 1 3 10 0 2 -5 14 -3 -2 -8 0 -8 5 -6 9 -4 8 8 8 0 2 -8 1 -6 -3 1 -7 -3 -1 -6 13 -3 13 -1 10 2 11 -1 11 -5 -10 -5 -18 1 -18 3 -16 3 -6 -6 -10 -3 2 -10 -4 -9 4 -6 9 -6 23 -11 7 -2 -1 -4 -14 -5 -17 3 -10 7 2 6 -16 8 -20 9 -7 14 7 7 10 5 -9 11 -11 3 -4 17 -5 9 -12 -1 -6 8 -12 0 -3 -9 -8 -11 -8 -15 -6 -6 -20 12 -13 2 -14 -5 -4 -11 -3 -23 9 -6 27 -9 19 -10 19 -14 24 -19 16 -8 28 -12 22 -5 16 1 15 -8 19 0 18 -2 31 7 -13 3 11 6 10 -3 17 6 27 2 38 12 8 4 0 7 -11 5 -16 3 -45 -8 -7 2 16 7 1 15 13 3 8 2 1 -4 -6 -5 7 -3 24 6 8 -3 -6 -7 23 -10 9 1 10 3 5 -7 -8 -6 5 -6 -7 -6 28 4 5 5 -12 1 0 6 7 3 16 -2 2 -6 21 -5 35 -9 8 1 -10 6 12 1 7 -3 19 -1 15 -4 11 6 12 -6 -11 -6 6 -4 29 4 14 3 36 11 7 -5 -10 -5 -1 -3 -12 -1 4 -4 -6 -8 0 -3 18 -9 7 -9 7 -2 27 2 2 6 -10 8 7 3 3 7 -2 14 11 6 -5 7 -19 14 11 1 4 -3 11 -3 3 -5 9 -5 -6 -5 4 -7 -11 -1 -2 -5 8 -10 -13 -8 18 -7 -2 -7 5 -1 5 6 -4 10 11 1 -5 -7 17 -4 21 0 18 6 -9 -9 -1 -10 18 -3 24 1 21 -1 -8 -6 12 -6 11 0 20 -5 26 -2 3 -2 27 -1 8 2 22 -5 19 0 2 -5 10 -4 24 -4 17 3 -14 3 23 1 2 5 10 -2 29 0 22 5 8 4 -2 5 -11 3 -26 5 -8 3 12 2 15 2 9 -2 5 7 5 -3 16 -2 32 2 2 5 42 1 1 -7 21 1 16 0 16 6 5 6 -6 4 12 8 16 4 10 -10 16 4 17 -3 19 4 7 -3 17 1 -8 -9 14 -4 90 6 9 6 26 8 40 -2 20 1 8 4 -1 8 12 3 14 -2 18 -1 18 2 19 -1 18 9 12 -3 -8 -7 5 -4 31 3 21 -1 29 5 -3586 4|844 159 -7 3 -13 -3 -8 1 -14 -4 9 -3 7 -4 10 2 6 2 3 2 7 4|0 135 3600 7 -11 0 -2 -3 -3587 -4|0 135 1 -1 9 0 14 3 -1 2 -10 2 -13 1 0 -7|895 155 0 10 13 -8 12 7 -3 7 10 7 10 -7 7 -9 1 -11 14 1 15 1 13 5 1 5 -8 6 7 5 -1 5 -19 7 -14 1 -11 -3 -3 5 -9 9 -3 4 -12 7 -14 1 -8 4 -1 6 -11 2 -13 8 -10 11 -4 8 -1 12 15 1 4 10 5 7 14 -2 19 4 10 4 7 5 12 3 11 4 16 1 11 1 -1 8 3 10 7 11 15 10 8 -3 5 -11 -5 -15 -7 -6 16 -4 11 -7 6 -7 -1 -7 -7 -9 -12 -7 12 -11 -5 -9 -3 -15 7 -3 17 3 10 1 9 -2 9 3 12 6 3 4 18 0 0 9 3 12 9 2 7 6 15 -6 10 -11 6 -4 8 9 13 12 11 12 -4 7 13 5 9 6 16 3 7 3 4 8 7 2 4 3 1 12 -7 3 -7 4 -17 3 -12 9 -17 1 -22 -2 -15 0 -10 1 -8 7 -13 4 -15 14 -11 9 8 -2 16 -13 21 -8 15 -1 9 5 -9 6 3 11 3 8 13 5 17 -2 10 -11 0 7 7 4 -12 6 -23 6 -9 4 -12 8 -7 -1 -1 -9 18 -8 -16 0 -11 2 1 3 -10 5 -11 3 -10 3 -6 7 -1 1 0 6 3 5 4 0 -1 -3 3 2 -1 3 -6 1 -5 0 -8 2 -4 0 -6 1 -8 3 15 -2 3 2 -14 3 -7 0 0 -2 -3 3 3 1 -2 7 -7 8 -1 -3 -2 0 -3 -3 2 5 2 2 0 4 -3 4 -5 8 -1 -1 3 -6 -5 -4 -2 -8 -1 4 2 6 -7 -1 7 3 0 9 3 1 1 3 2 10 -7 8 -10 3 -7 6 -5 0 -5 4 -1 3 -11 7 -6 5 -4 6 -2 7 2 7 3 8 5 7 0 5 4 11 0 7 0 4 -3 6 -3 1 -5 -1 -1 -4 -4 -3 -5 -8 -5 -8 -2 -4 2 -7 -2 -5 -8 -8 -4 -2 -10 5 -2 -1 -5 -5 -6 -2 -11 1 -9 -1 -8 1 -4 1 2 3 0 4 2 2 -2 1 -4 -1 -4 2 -7 0 -7 -6 -9 1 -7 -2 -6 1 -9 2 -9 8 -10 4 -5 5 -3 4 0 7 1 5 2 3 -4 9 -2 7 -1 14 -1 5 2 5 3 5 2 8 7 7 2 6 4 5 11 2 4 5 9 -3 7 -1 8 -2 6 -2 6 -4 3 -6 0 -8 2 -3 7 -3 11 -2 8 0 6 0 3 2 0 5 -6 5 -2 7 2 1 -2 5 -2 7 -3 -2 -2 0 0 1 2 1 0 2 -2 5 1 1 -1 4 1 1 -2 5 -2 2 -1 1 -2 3 3 2 1 -2 3 2 1 0 2 -2 3 0 1 1 1 0 5 0 5 0 3 -1 1 -1 3 0 3 1 2 0 2 -1 5 1 1 1 3 2 3 2 4 1 3 3 -1 1 -1 2 1 4 -2 3 -1 4 -1 5 1 2 0 5 -1 1 -1 4 0 3 -2 2 1 3 1 2 3 5 4 4 5 4 3 4 0 2 4 0 1 0 3 2 5 -1 4 -2 6 -2 3 -3 6 0 -1 1 6 1 4 2 4 3 3 2 6 1 7 -7 4 -1 0 -4 2 -8 6 -5 6 0 1 -2 8 1 8 -5 4 -3 4 -4 4 0 3 3 -2 3 -1 3 -5 1 3 4 0 6 -5 5 4 8 4 0 3 -8 -4 -3 0 -8 12 -4 -1 -4 4 -4 3 7 7 1 7 5 0 3 9 1 11 -1 5 4 8 1 6 -3 0 -2 12 -1 12 0 -8 3 3 5 8 0 8 5 1 8 5 0 4 2 7 4 6 7 0 5 4 0 6 5 4 3 12 2 1 -2 8 0 10 2 4 2 7 2 11 8 1 4 4 0 2 6 6 17 5 2 1 7 -8 8 3 3 18 1 0 10 8 -6 12 3 17 7 5 5 -2 6 12 -3 19 5 15 0 15 8 13 11 7 3 9 0 4 4 3 12 2 6 -4 17 -5 6 -14 14 -7 12 -7 8 -3 1 -3 7 1 19 -3 15 -1 7 -3 4 -2 13 -10 13 -1 10 -9 5 -2 6 -11 0 -15 4 -8 4 -11 3 -11 8 -9 10 -1 7 1 6 -2 10 -2 5 -7 5 -11 18 -9 8 -7 4 -4 10 -7 6 -4 6 -11 6 -8 -2 -5 1 -9 -5 -7 1 -6 -6 -1 5 13 9 -2 7 7 4 -1 5 -9 13 -15 5 -20 2 -11 -1 2 6 -2 8 2 5 -6 3 -11 2 -9 -4 -4 3 1 10 7 3 5 -4 3 6 -9 3 -8 6 -1 10 -3 5 -9 0 -8 6 -3 7 10 7 10 2 -4 9 -12 6 -6 12 -9 4 -4 4 3 11 6 6 -4 -1 -9 0 -4 2 -9 4 -2 9 -4 1 -12 -4 -11 -7 -12 -5 -4 -7 3 -6 -5 -6 -1 -17 4 -10 11 -8 -15 -3 9 -8 3 -17 12 4 5 -21 -7 -3 -3 13 -6 -2 3 -14 3 -19 5 -6 -3 -10 -1 -11 4 -1 6 -16 7 -16 5 -15 -3 -15 3 -8 -1 -12 6 -13 2 -19 3 -21 3 -22 -1 -16 -2 -15 -10 -5 -1 -4 -19 -10 -18 -11 -8 -7 -4 -8 1 -3 -8 -13 -10 -18 -9 -20 -4 -5 -4 -7 -7 -7 -8 -4 4 -4 -5 -10 3 -7 8 -6 5 -7 -2 -5 -4 5 -6 -5 2 -2 -1 -9 3 -2 2 -6 4 -7 -1 -4 6 -2 6 -4 -1 -3 4 -1 -1 -5 3 -3 5 -1 4 -6 4 -5 -4 -3 2 -6 -2 -9 2 -2 -2 -9 -4 -5 -3 -3 -2 -6 2 -2 -2 -1 -2 -3 -5 -3 -5 1 -2 3 -4 3 -2 0 -1 2 5 6 -3 1 -1 1 -5 1 -2 -6 -1 2 -3 -1 -2 -4 -4 -1 -3 -1 -4 0 0 2 -2 -1 -5 -2 -2 -3 1 -1 0 -3 -3 -2 -4 -2 -3 -1 -1 -3 -3 -2 1 3 -2 2 -2 -2 -4 -1 -1 -2 0 -3 1 -4 -2 -1 2 -2 -4 -3 -4 -4 -2 -3 -5 -4 -5 -4 1 -2 2 2 1 -1 -2 -3 -3 -1 -1 3 -6 -1 -3 -1 -5 -2 -5 0 -3 -2 -5 -2 -6 0 -5 -2 -5 -4 -12 -11 -5 -3 -8 -3 -6 1 -8 3 -5 1 -7 -2 -7 -2 -9 -5 -8 -1 -11 -5 -9 -4 -2 -3 -6 -1 -10 -3 -4 -4 -11 -6 -5 -6 -2 -5 3 -1 -1 -3 2 -3 0 -3 -3 -5 -1 -4 -3 -5 -9 -10 -10 -7 -5 -7 -9 -4 -1 -2 1 -6 -5 -3 -6 -5 -2 -7 -6 0 -6 -6 -4 -5 -1 -3 -5 -7 -4 -8 1 -4 -8 -4 -3 1 -6 -3 -1 4 1 5 1 7 4 4 7 7 2 3 1 0 2 4 1 0 2 6 3 3 3 3 6 5 3 10 3 4 3 5 0 5 5 0 4 5 4 4 0 2 -5 4 -1 0 -3 -6 -7 -6 -7 -5 -5 -2 0 -8 -1 -5 -5 -3 -7 -5 -1 2 -2 -3 -7 -2 -6 -6 1 -1 4 1 4 -4 0 -5 -7 -7 -6 -3 -4 -6 -4 -6 -4 -8 -4 -9 -2 -5 -6 -6 -5 -1 -1 -3 -6 -1 -3 -2 -10 -1 -2 -2 -1 -6 -10 -10 -8 -14 0 -2 -5 -3 -7 -9 -2 -8 -5 -5 2 -8 0 -9 -3 -8 4 -9 2 -18 -2 -14 -3 -8 -3 -5 1 -2 15 4 5 9 3 -3 -2 -8 -3 -8 -2 0 -19 -10 -7 -4 -18 -4 -6 -9 2 -6 -13 -5 -2 -8 -12 -7 0 -5 -6 -4 -9 -3 -2 -9 -13 -8 -6 -9 -9 -1 -16 0 -12 -3 -21 -10 -9 -2 -18 -4 -14 1 -19 -5 -12 -4 -11 2 2 7 -6 1 -11 2 -9 3 -11 2 -2 -5 5 -10 11 -3 -3 -3 -13 6 -7 6 -14 7 7 5 -9 8 -11 4 -10 3 -3 4 -15 5 -3 5 -12 4 -7 0 -9 2 -10 4 -9 3 -17 3 -1 -2 11 -4 9 -3 11 -6 12 -1 5 -4 14 -6 2 -2 8 -4 1 -7 6 -6 -12 3 -3 -2 -6 4 -6 -5 -3 3 -4 -5 -10 4 -6 0 -1 -6 2 -3 -6 -4 -13 2 -9 -5 -6 -2 -1 -6 -7 -4 4 -6 8 -5 3 -5 8 -1 7 1 8 -4 8 0 7 -3 -2 -4 -5 -2 7 -4 -6 0 -11 2 -3 3 -7 -3 -15 2 -14 -3 -4 -4 -13 -6 14 -4 22 -5 8 0 -1 5 21 0 -8 -6 -12 -4 -7 -5 -10 -4 -14 -4 6 -5 18 0 12 -5 3 -5 10 -4 10 -1 19 -5 9 1 15 -6 15 3 8 4 4 -2 17 1 -1 2 16 2 10 -1 21 3 19 1 8 1 13 -2 15 3 11 2 19 2 16 5 10 1 9 -4 12 -3 15 1 15 -4 16 -3 7 4 7 -2 3 -5 7 1 16 9 14 -7 1 8 12 -2 4 -3 12 1 16 4 23 4 14 2 10 -1 13 5 -14 5 18 2 27 -1 9 -2 10 6 11 -5 -10 -4 6 -4 12 0 9 -1 8 2 10 6 11 -1 17 5 16 -2 15 0 -2 -6 9 -2 16 4 0 9 6 -8 8 0 5 -10 -11 -6 -12 -4 1 -11 12 -7 13 1 10 5 14 11 -9 5 19 2|658 119 -5 4 23 -3 13 5 12 -5 9 4 8 9 5 -4 -7 -10 9 -1 10 1 11 4 6 10 3 7 17 5 18 5 -1 4 -16 1 6 4 -3 3 -18 -1 -18 -3 -11 1 -19 3 -30 2 -13 1 -6 -5 -13 -3 -9 1 -12 -8 6 -1 16 -1 14 0 13 -2 -19 -2 -22 1 -14 0 -5 -4 23 -4 -16 0 -17 -3 8 -7 7 -4 27 -6 10 2|755 116 -9 6 -15 -7 3 -1 13 0 8 2|1037 119 0 3 -10 -1 -11 0 -11 2 -3 -1 -11 -5 1 -4 4 -1 23 1 18 6|934 118 8 7 9 -8 26 -5 17 11 -2 6 20 -3 10 -4 22 6 14 4 1 5 19 -3 10 7 24 4 9 4 9 9 -18 5 23 6 16 3 15 9 15 0 -3 7 -17 12 -12 -4 -16 -10 -13 1 -1 6 10 6 14 5 4 2 6 10 -3 7 -13 -2 -25 -8 14 8 11 6 1 4 -27 -4 -21 -6 -12 -5 3 -3 -15 -5 -14 -5 0 3 -29 2 -9 -4 7 -7 19 0 20 -2 -3 -3 4 -5 12 -10 -2 -4 -4 -4 -15 -5 -21 -3 7 -2 -11 -7 -9 0 -8 -4 -5 3 -18 2 -36 -3 -22 -3 -16 -1 -8 -4 10 -4 -14 0 -3 -10 8 -9 10 -4 26 -3 -8 6|796 112 12 2 18 -2 3 3 -10 5 16 4 -2 9 -17 4 -9 -1 -7 -3 -25 -8 0 -3 21 1 -11 -7 11 -4|3236 118 -15 0 -21 -1 -1 -1 9 -4 13 -1 14 4 1 3|868 122 -11 8 -11 -1 -6 -8 0 -5 5 -5 10 -2 21 0 19 2 -15 9 -12 2|595 136 -26 5 -5 -4 -23 -6 3 -3 8 -8 9 -7 -10 -6 34 -1 14 2 25 0 10 3 11 4 -13 3 -24 7 -13 7 0 4|3307 99 -11 4 -16 -1 -19 -4 3 -3 18 2 25 2|864 100 -6 4 -14 -1 -12 -2 5 -5 14 -2 9 3 4 3|3251 94 -8 8 -37 0 -16 2 -20 -7 5 -6 13 -2 27 0 36 5|815 83 8 4 0 6 -5 7 -16 1 -11 -2 0 -5 -16 0 -1 -7 11 0 15 -3 14 0 1 -1|718 88 4 4 9 -2 10 0 2 5 -6 5 -34 1 -25 5 -15 0 -2 -3 21 -5 -45 2 -14 -2 14 -10 9 -3 28 4 18 6 17 0 -14 -9 9 -4 10 1 4 5|2375 143 -6 1 -32 -2 -3 -4 -18 -3 -1 -5 10 -2 -1 -6 20 -8 -9 -2 24 -8 -3 -5 23 -5 33 -7 33 -1 17 -4 20 -1 7 4 -7 3 -36 5 -30 4 -31 10 -15 10 -16 9 2 9 19 8|853 79 11 3 20 0 9 3 -3 4 12 3 6 2 14 0 14 1 16 -2 20 -1 17 1 10 4 3 4 -7 2 -14 3 -13 -2 -29 2 -20 0 -17 -1 -26 -3 -4 -6 -1 -5 -10 -4 -21 -1 -11 -4 4 -4 20 1|638 74 -1 7 -8 4 -9 0 -19 4 -16 2 -14 -2 17 -8 21 -6 15 0 14 -1|862 75 -5 0 -19 -1 -2 -2 20 0 7 2 -1 1|698 73 -19 3 -14 -3 8 -4 14 -1 14 2 -3 3|2047 71 -22 5 -18 -3 7 -2 -6 -4 21 -2 4 4 14 2|703 64 -12 2 -16 0 0 -2 10 -3 5 1 13 2|842 69 -15 3 -8 -3 -5 -4 0 -4 13 1 5 0 12 4 -2 3|799 67 4 4 -16 -1 -16 -3 -23 -1 10 -3 -12 -2 -1 -4 20 1 27 4 7 5|2851 67 -57 4 19 -13 8 -1 7 0 26 6 -3 4|1983 53 32 7 -25 4 -5 8 -9 2 -5 8 -12 0 -21 -6 9 -3 -15 -3 -20 -9 -8 -8 28 -3 5 3 14 0 4 -3 15 -1 13 4|2054 46 20 3 -15 6 -29 1 -29 -2 -2 -2 -14 -1 -11 -4 31 -3 14 2 10 -3 25 3|2311 45 -13 1 -9 1 -1 1 -12 2 -11 -2 6 -4 -23 0 20 -2 15 0 2 3 6 -3 9 -1 15 2 -4 2|2799 61 -21 1 -28 -2 -17 -4 -8 -7 -13 -2 26 -7 21 -3 20 6 23 9 -3 9|930 53 12 4 -14 3 -18 7 -18 1 -21 -1 -11 -5 1 -3 8 -3 -19 0 -11 -3 -6 -5 7 -4 7 -3 10 -1 -4 -2 23 -1 13 6 17 2 16 2 8 6|1115 19 27 1 21 1 18 3 0 2 -24 5 -25 2 -9 2 22 0 -23 6 -17 3 -17 8 -20 2 -7 2 -30 1 14 1 -7 2 8 5 -9 3 -16 3 -5 4 -14 3 2 2 17 0 0 2 -27 6 -26 -3 -29 2 -15 -1 -19 -1 -1 -5 18 -2 -5 -7 7 -1 26 5 -13 -7 -17 -2 8 -4 18 -2 3 -3 -14 -4 -4 -6 27 1 8 1 16 -4 -23 -1 -35 1 -18 -4 -8 -4 -12 -3 -2 -3 15 -2 12 0 19 -2 15 -4 12 1 11 3 8 -6 13 -1 18 -1 30 -1 6 1 29 -1 21 0 22 1|1529 15 63 8 -19 4 -38 0 -54 1 5 2 35 -1 31 3 19 -3 8 4 -11 5 26 -3 48 -4 30 2 6 4 -41 7 -5 3 -32 1 23 1 -12 7 -8 6 0 12 12 6 -15 1 -17 3 19 5 2 9 -11 0 13 9 -22 1 12 4 -4 3 -14 2 -14 0 13 7 0 4 -20 -4 -5 3 14 2 13 6 3 8 -17 2 -8 -4 -12 -5 3 6 -12 6 27 0 14 1 -27 8 -27 8 -30 4 -11 0 -10 4 -14 10 -22 7 -6 1 -14 2 -14 2 -9 7 0 7 -5 6 -16 8 4 8 -5 8 -5 10 -14 1 -15 -9 -20 0 -9 -5 -7 -10 -17 -12 -5 -7 -2 -9 -14 -9 4 -7 -7 -4 10 -12 15 -3 4 -4 2 -8 -11 3 -6 2 -9 1 -12 -3 -1 -7 4 -5 10 0 20 2 -17 -6 -9 -3 -10 1 -8 -3 11 -9 -6 -4 -8 -7 -12 -10 -13 -4 0 -4 -27 -6 -21 -1 -27 1 -24 0 -12 -3 -17 -6 26 -3 20 -1 -42 -2 -23 -4 1 -4 38 -5 37 -5 4 -4 -27 -3 9 -4 34 -7 15 -1 -4 -5 23 -2 31 -2 31 0 11 3 26 -5 24 3 14 1 21 3 -24 -5 1 -4 34 -6 35 0 13 -3 35 -1 80 1';
if (!Array.isArray(window.GEO_LAND)) {
  window.GEO_LAND = LAND.split('|').map(s => { const a = s.split(' ').map(Number), r = []; let x = a[0], y = a[1]; r.push([x / 10 - 180, 85 - y / 10]);
    for (let i = 2; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; r.push([x / 10 - 180, 85 - y / 10]); } return r; });
}

const MAJOR = ['hormuz', 'bab_el_mandeb', 'suez', 'malacca', 'cape_good_hope', 'bosporus', 'oresund', 'panama', 'taiwan', 'sunda', 'lombok'];
const LINE_COLORS = ['#2938A8', '#59C5C8', '#861C52', '#C29100', '#6171C5', '#2B8E91', '#8997D6', '#1D2678', '#B45309', '#0F766E', '#9333EA'];
const NGAY = {raw: 1, ma7: 7, ma14: 14, ma30: 30};
const isNum = v => v != null && typeof v === 'number' && isFinite(v);
const isDark = () => document.documentElement.dataset.theme === 'dark';

/* ---------- tiện ích cục bộ ---------- */
const mixc = (a, b, f) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), x = p(a), y = p(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * f).toString(16).padStart(2, '0')).join(''); };

/* ---------- Daily Vessel Crossings (cột chồng theo loại tàu + đường tổng) · dùng chung s1/s2 ---------- */
/* PortWatch không có chiều đi/về nên chồng theo loại tàu có thật; "Khác" = max(n_total − Σ5 loại, 0); null để trống. Dựng lười khi thẻ gần vào màn hình. */
const XT = [['n_tanker', 'Tàu dầu', '#D98E04'], ['n_container', 'Tàu container', '#2F6FDE'], ['n_dry_bulk', 'Tàu hàng rời khô', '#8C7B6B'], ['n_general_cargo', 'Tàu hàng tổng hợp', '#59C5C8'], ['n_roro', 'Tàu Ro-Ro', '#861C52']];
const xCache = new WeakMap();
function xData(p) {
  let r = xCache.get(p); if (r) return r;
  const f = p.f, n = Array.isArray(f.n_total) ? f.n_total.length : 0, comps = XT.filter(([k]) => Array.isArray(f[k]) && f[k].filter(isNum).length >= 60);
  const dates = Array.from({length: n}, (_, i) => new Date(Date.parse(p.start + 'T00:00:00Z') + i * 86400000).toISOString().slice(0, 10));
  const other = f.n_total.map((t, i) => { if (!isNum(t)) return null; let s = 0; comps.forEach(([k]) => { if (isNum(f[k][i])) s += f[k][i]; }); return Math.max(t - s, 0); });
  r = {dates, comps, other, hasOther: other.some(v => v > 0)}; xCache.set(p, r); return r;
}
G.crossings = function (ctx, host, live, key, o = {}) {
  const {data, util, ui, charts, state} = ctx, p = data.choke && data.choke.points && data.choke.points[key]; if (!p || !p.f || !Array.isArray(p.f.n_total)) return null;
  const X = xData(p); if (!X.comps.length) return null;
  const meta = data.choke.meta || {}, num = util.num, dark = isDark();
  const lastI = (() => { for (let i = p.f.n_total.length - 1; i >= 0; i--) if (isNum(p.f.n_total[i])) return i; return -1; })(); if (lastI < 0) return null;
  const asOf = X.dates[lastI], unit = state.freq === 'D' ? 'lượt/ngày' : 'lượt/kỳ';
  const card = ui.card(o.title || 'Hormuz — Lượt tàu qua eo biển theo ngày (theo loại tàu)', `${unit} · cột chồng theo loại tàu (không có chiều đi/về trong PortWatch), đường đen = tổng tất cả loại · bấm chú giải để ẩn/hiện`,
    {source: 'IMF PortWatch (AIS)', url: meta.url, asOf, status: meta.stale ? 'stale' : 'estimate'}, {span: o.span || 12});
  host.append(card.el);
  const build = () => {
    const names = [...X.comps.map(c => c[1]), ...(X.hasOther ? ['Khác'] : []), 'Tổng'];
    const v = util.view(X.dates, [...X.comps.map(([k]) => p.f[k]), ...(X.hasOther ? [X.other] : []), p.f.n_total], {range: state.range, freq: state.freq, ma: state.ma}, 'sum', {daily: true});
    const f = x => num(x, 0) + (state.freq === 'D' ? ' lượt/ngày' : ' lượt'), vals = v.values, nS = names.length;
    const series = [...X.comps.map((c, i) => ({key: c[0], label: c[1], data: vals[i], type: 'bar', color: c[2], format: f})),
      ...(X.hasOther ? [{key: 'other', label: 'Khác', data: vals[X.comps.length], type: 'bar', color: '#B8BECC', format: f}] : []),
      {key: 'total', label: 'Tổng', data: vals[nS - 1], type: 'line', color: dark ? '#F3F4F8' : '#0B0B0F', width: 1.8, format: f}];
    return charts.stacked(card.body, {id: o.id || ('geo-cross-' + key), labels: v.labels, freq: state.freq, height: o.height || 300, group: 'geo-cross-' + key, sync: false, format: x => num(x, 0), yTitle: 'Số lượt tàu', series});
  };
  let ch = null, io = null; const go = () => { if (io) { io.disconnect(); io = null; } if (!ch) { try { ch = build(); } catch (e) { console.error('[geo-cross]', e); } } };
  if ('IntersectionObserver' in window) { io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) go(); }, {rootMargin: '400px'}); io.observe(card.el); (window.requestIdleCallback || setTimeout)(() => setTimeout(go, 600)); } else go();
  live.push({destroy() { if (io) io.disconnect(); io = null; if (ch) ch.destroy(); ch = null; }});
  return card;
};

const MAP4 = ['hormuz', 'bab_el_mandeb', 'suez', 'malacca'], MAPBOX = [20, -8, 118, 40];
G.register('s1', (root, ctx) => {
  const {data, util, ui, charts, colors, state} = ctx;
  const D = util.date, fmt = util.fmt, num = util.num, signed = util.signed, dmy = util.fmtDate;
  const CH = () => data.choke, meta = () => (CH() && CH().meta) || {};
  const live = []; let HOST = root;
  const thisYear = new Date().getFullYear(), years = []; for (let y = 2019; y < thisYear; y++) years.push(y);

  /* ---------- dữ liệu eo biển ---------- */
  const dateCache = new Map();
  const datesOf = p => { const k = p.start + '|' + p.n; if (!dateCache.has(k)) dateCache.set(k, Array.from({length: p.f.n_tanker.length}, (_, i) => D.addDays(p.start, i))); return dateCache.get(k); };
  const hasData = key => { const p = CH() && CH().points && CH().points[key]; return !!(p && p.f && Array.isArray(p.f.n_tanker) && p.f.n_tanker.filter(isNum).length >= 120); };
  const keys = () => (CH() && CH().points) ? Object.keys(CH().points).filter(hasData) : [];
  const majors = () => MAJOR.filter(hasData);
  const calcCache = new Map();
  // {dates, A (thực tế/ngày), B (baseline/ngày)} theo cấu hình baseline hiện tại
  function calc(key) {
    const ck = [key, state.baselineMode, (state.excludedYears || []).join(','), meta().asof].join('|');
    if (calcCache.has(ck)) return calcCache.get(ck);
    const p = CH().points[key], dates = datesOf(p), A = p.f.n_tanker.slice();
    const B = util.baseline(A, dates, state.baselineMode || 'avg', {excludedYears: state.excludedYears || [], window: 3});
    const r = {key, p, dates, A, B}; calcCache.set(ck, r); if (calcCache.size > 80) calcCache.delete(calcCache.keys().next().value); return r;
  }
  const sm = (arr, n) => n > 1 ? util.ma(arr, n, 0.6) : arr;
  function idx(key, n) {
    const c = calc(key); c.ix = c.ix || {};
    if (!c.ix[n]) { const a = sm(c.A, n), b = sm(c.B, n); c.ix[n] = {...c, An: a, Bn: b, I: util.index(a, b)}; }
    return c.ix[n];
  }
  const lastIdx = arr => { for (let i = arr.length - 1; i >= 0; i--) if (isNum(arr[i])) return i; return -1; };
  const pctChg = (a, b) => isNum(a) && isNum(b) && b > 0 ? (a / b - 1) * 100 : null;
  const sparkSvg = (vals, color) => {
    const v = vals.filter(isNum); if (v.length < 3) return '';
    const mn = Math.min(...v), mx = Math.max(...v), W = 120, H = 28, sp = mx - mn || 1, n = vals.length;
    let d = '', pen = false, lx = 0, ly = 0;
    vals.forEach((x, i) => { if (!isNum(x)) { pen = false; return; } lx = i / (n - 1) * W; ly = H - 3 - (x - mn) / sp * (H - 6); d += (pen ? 'L' : 'M') + lx.toFixed(1) + ' ' + ly.toFixed(1); pen = true; });
    return `<svg class="gfs-spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path d="${d}" fill="none" stroke="${color}" stroke-width="1.6" vector-effect="non-scaling-stroke"/><circle cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="2.2" fill="${color}"/></svg>`;
  };
  const devColor = d => !isNum(d) ? colors.gap : d < -2 ? colors.neg : d > 2 ? colors.pos : colors.baseline;
  const portSrc = asOf => ({source: 'IMF PortWatch (AIS)', url: meta().url, asOf: asOf || meta().asof, status: meta().stale ? 'stale' : 'estimate'});
  const globalAsof = () => { let m = ''; keys().forEach(k => { const c = calc(k), i = lastIdx(c.A); if (i >= 0 && c.dates[i] > m) m = c.dates[i]; }); return m || meta().asof; };

  /* ---------- 1.1 KPI ---------- */
  function kpiChoke(key, label) {
    if (!hasData(key)) return null;
    const c = idx(key, 7), i = lastIdx(c.An); if (i < 0) return null;
    const a = c.An[i], chg = pctChg(a, c.An[i - 7]), dev = isNum(c.Bn[i]) && c.Bn[i] > 0 ? (a / c.Bn[i] - 1) * 100 : null;
    const k = ui.kpi(label, isNum(a) ? num(a, 1) : '—', {unit: 'lượt/ngày', delta: chg, deltaLabel: 'so với 7 ngày trước', deltaText: isNum(chg) ? undefined : '—',
      note: `Lệch so với cơ sở: ${isNum(dev) ? signed(dev, 1) + '%' : '—'} · ${dmy(c.dates[i])}`, spark: c.An.slice(Math.max(0, i - 89), i + 1)});
    return k;
  }
  function kpiWto(kind, label) {
    const w = data.flows && data.flows.wto && data.flows.wto[kind]; if (!w || !Array.isArray(w.values) || !w.values.some(isNum)) return null;
    const dates = w.dates, m7 = util.ma(w.values, 7, 0.6).map(x => isNum(x) ? Math.max(0, Math.round(x * 1e6) / 1e6) : x), i = lastIdx(m7); if (i < 0) return null;
    const a = m7[i], chg = pctChg(a, m7[i - 7]), dev = isNum(a) ? (a / 100 - 1) * 100 : null;
    const k = ui.kpi(label, num(a, 1), {unit: 'chỉ số (TB 2025 = 100)', delta: chg, deltaLabel: 'so với 7 ngày trước', deltaText: isNum(chg) ? undefined : '—',
      note: `Lệch so với 100: ${isNum(dev) ? signed(dev, 1) + '%' : '—'} · ${dmy(dates[i])} · MA7`, spark: m7.slice(Math.max(0, i - 89), i + 1)});
    return k;
  }
  function brentSeries() { const p = data.market && data.market.prices; return p && (p.brent || p.brent_spot); }
  function kpiBrent() {
    const s = brentSeries(); if (!s || !Array.isArray(s.values) || !s.values.some(isNum)) return null;
    const d = util.dense(s.dates, s.values), base = util.baseline(d.values, d.dates, state.baselineMode || 'avg', {excludedYears: state.excludedYears || [], window: 3});
    const i = lastIdx(d.values), a = d.values[i], prev = (() => { for (let j = i - 7; j >= Math.max(0, i - 12); j--) if (isNum(d.values[j])) return d.values[j]; return null; })();
    const chg = pctChg(a, prev), b = base[i], dev = isNum(b) && b > 0 ? (a / b - 1) * 100 : null;
    const k = ui.kpi('Brent giao ngay', num(a, 2), {unit: 'USD/thùng', delta: chg, deltaLabel: 'so với 7 ngày trước', deltaText: isNum(chg) ? undefined : '—',
      note: `Lệch so với cơ sở: ${isNum(dev) ? signed(dev, 1) + '%' : '—'} · ${dmy(d.dates[i])}`, spark: d.values.slice(Math.max(0, i - 125), i + 1).filter(isNum)});
    return k;
  }
  function kpis() {
    const r1 = [['hormuz', 'Hormuz · tàu dầu MA7'], ['bab_el_mandeb', 'Bab el-Mandeb · tàu dầu MA7'], ['suez', 'Suez · tàu dầu MA7'], ['malacca', 'Malacca · tàu dầu MA7']].map(x => kpiChoke(...x)).filter(Boolean);
    const r2 = [kpiWto('crude', 'Hormuz · chỉ số dòng dầu thô'), kpiWto('lng', 'Hormuz · chỉ số dòng LNG'), kpiChoke('cape_good_hope', 'Mũi Hảo Vọng · tàu dầu MA7'), kpiBrent()].filter(Boolean);
    [r1, r2].forEach(r => { if (!r.length) return; const g = ui.kpiRow(r); g.classList.add('gf-c12'); root.append(g); });
  }
  function recapRow() {
    const tiles = [], ks = majors(), devOf = k => { const c = idx(k, 7), i = lastIdx(c.An), a = c.An[i], b = c.Bn[i]; return {k, a, i, dev: isNum(a) && isNum(b) && b > 0 ? (a / b - 1) * 100 : null, date: c.dates[i]}; };
    if (hasData('hormuz')) { const r = devOf('hormuz'); if (r.i >= 0) tiles.push({k: 'Hormuz · tàu dầu MA7', v: isNum(r.a) ? num(r.a, 1) : '—', unit: 'lượt/ngày', s: `Lệch so với cơ sở ${isNum(r.dev) ? signed(r.dev, 1) + '%' : '—'} · ${dmy(r.date)}`, target: '#geo-s1-q2'}); }
    const rows = ks.map(devOf).filter(r => isNum(r.dev)).sort((x, y) => x.dev - y.dev);
    if (rows.length) { const w = rows[0]; tiles.push({k: 'Điểm nghẽn lệch thấp nhất', v: signed(w.dev, 1), unit: '%', s: `${CH().points[w.k].vi} · so với cơ sở · ${dmy(w.date)}`, target: '#geo-s1-q1'}); }
    const eia = data.flows && data.flows.eia, ps = eia && Array.isArray(eia.periods) ? eia.periods.filter(p => p && p.chokepoints && p.chokepoints.hormuz) : [];
    if (ps.length) { const p = ps[ps.length - 1], h = p.chokepoints.hormuz; if (isNum(h.total)) tiles.push({k: 'Hormuz · dầu đi qua (EIA)', v: num(h.total, 1), unit: 'mb/d', s: `${p.label || p.period} · dầu thô + sản phẩm`, target: '#geo-s1-q4'}); }
    const bs = brentSeries(); if (bs && Array.isArray(bs.values)) { const d = util.dense(bs.dates, bs.values), i = lastIdx(d.values); if (i >= 0) tiles.push({k: 'Brent giao ngay', v: num(d.values[i], 2), unit: 'USD/thùng', s: dmy(d.dates[i])}); }
    if (!tiles.length) return;
    const r = ui.recap(tiles); r.classList.add('gf-c12'); root.append(r);
  }

  /* ---------- 1.2 Bản đồ ---------- */
  function mapCard() {
    const ks = keys().filter(k => MAP4.includes(k)); if (!ks.length) return;   // bản đồ gọn: 4 eo biển chính (Hormuz, Bab el-Mandeb, Suez, Malacca)
    const rows = ks.map(k => { const c = idx(k, 7), i = lastIdx(c.An); if (i < 0) return null; const a = c.An[i], b = c.Bn[i];
      return {key: k, name: c.p.vi, lon: c.p.lon, lat: c.p.lat, a, idx: isNum(b) && b > 0 ? a / b * 100 : null, date: c.dates[i]}; }).filter(Boolean);
    const maxA = Math.max(...rows.map(r => r.a), 1);
    const markers = rows.map(r => { const dev = isNum(r.idx) ? r.idx - 100 : null, f = isNum(dev) ? Math.min(Math.abs(dev) / 50, 1) : 0;
      const col = !isNum(dev) ? colors.gap : mixc('#9AA3B5', dev < 0 ? colors.neg : colors.pos, f);
      return {key: r.key, label: r.name, lon: r.lon, lat: r.lat, value: r.a, size: 4 + Math.sqrt(r.a / maxA) * 15, color: col, row: r,
        tip: `<div>Tàu dầu MA7: <b>${num(r.a, 1)}</b> lượt/ngày</div><div>Chỉ số lượt tàu: <b>${isNum(r.idx) ? num(r.idx, 0) : '—'}</b> (cơ sở = 100)</div><div>% lệch so với cơ sở: <b>${isNum(dev) ? signed(dev, 1) + '%' : '—'}</b></div><div>Ngày quan sát: ${dmy(r.date)}</div>`}; });
    const asOf = rows.reduce((m, r) => r.date > m ? r.date : m, '');
    const card = ui.card('Bản đồ điểm nghẽn hàng hải', 'Kích thước = lượt tàu dầu MA7 (lượt/ngày) · màu = % lệch so với cơ sở (đỏ thấp hơn, xanh cao hơn, xám = chưa có cơ sở)', portSrc(asOf), {span: 6});
    card.el.classList.add('gfs-mapcard'); HOST.append(card.el);
    const m = charts.map(card.body, {id: 'geo-s1-map', bbox: MAPBOX, markers, labels: false, onClick: key => G.goto('s2', {route: key}),
      legend: [{label: '≤ −50%', color: colors.neg}, {label: '0%', color: '#9AA3B5'}, {label: '≥ +50%', color: colors.pos}, {label: 'chưa có cơ sở', color: colors.gap}]});
    live.push(m);
    const sv = card.body.querySelector('svg.gf-svg'); if (!sv) return;
    // nhãn cho các eo biển chính (bản đồ tuyệt đối lon/lat → toạ độ SVG)
    const W = 1000, H = Math.round(W * (MAPBOX[3] - MAPBOX[1]) / (MAPBOX[2] - MAPBOX[0])), px = lon => (lon - MAPBOX[0]) / (MAPBOX[2] - MAPBOX[0]) * W, py = lat => (MAPBOX[3] - lat) / (MAPBOX[3] - MAPBOX[1]) * H;
    sv.querySelectorAll('.gf-land').forEach(p => { p.setAttribute('fill', '#D5DBE8'); p.setAttribute('stroke', '#AEB7CB'); p.setAttribute('stroke-width', '.6'); });
    const ns = 'http://www.w3.org/2000/svg', LBL = ['hormuz', 'bab_el_mandeb', 'suez', 'malacca', 'cape_good_hope', 'bosporus', 'panama', 'taiwan', 'gibraltar'];
    markers.filter(mk => LBL.includes(mk.key)).forEach(mk => { const t = document.createElementNS(ns, 'text'); t.setAttribute('x', (px(mk.lon) + mk.size + 3).toFixed(1)); t.setAttribute('y', (py(mk.lat) + 3.5).toFixed(1));
      t.setAttribute('font-size', '10.5'); t.setAttribute('font-weight', '600'); t.setAttribute('pointer-events', 'none'); t.textContent = mk.label.replace(/^(Eo|Kênh đào) /, '').replace(/ \(.*\)/, ''); sv.append(t); });
    const sc = document.createElement('div'); sc.className = 'gf-scale'; card.body.append(sc);
    [1, 5, 20, 80].filter(v => v <= maxA * 1.2).forEach(v => { const r = 4 + Math.sqrt(v / maxA) * 15; sc.insertAdjacentHTML('beforeend', `<i class="gfs-dot" style="width:${(2 * r).toFixed(0)}px;height:${(2 * r).toFixed(0)}px"></i><span>${v}</span>`); });
    sc.insertAdjacentHTML('beforeend', '<span>lượt tàu dầu/ngày (MA7)</span>');
  }

  /* ---------- 1.3 Daily vessel crossings (small multiples 2×2) ---------- */
  function crossCards() {
    [['hormuz', 'Hormuz'], ['bab_el_mandeb', 'Bab el-Mandeb'], ['suez', 'Suez'], ['malacca', 'Malacca']].forEach(([k, n]) => { if (hasData(k)) G.crossings(ctx, HOST, live, k, {span: 6, height: 280, title: n + ' — Lượt tàu qua eo biển theo ngày (theo loại tàu)', id: 'geo-s1-cross-' + k}); });
  }

  /* ---------- 1.4 Multi-line index ---------- */
  function linesCard() {
    const ks = majors(); if (!ks.length) return;
    const n = NGAY[state.ma] > 1 ? NGAY[state.ma] : 7, st = {range: state.range, freq: state.freq, ma: 'raw'};
    const card = ui.card('Chỉ số lượt tàu dầu qua các eo biển toàn cầu', `Chỉ số = tàu dầu MA${n} / cơ sở × 100 (cơ sở = 100) · bấm chú giải để ẩn/hiện`, portSrc(globalAsof()), {span: 12});
    HOST.append(card.el);
    const vs = ks.map(k => util.view(...(c => [c.dates, c.I])(idx(k, n)), st, 'mean'));
    const labels = vs[0].labels;
    live.push(charts.line(card.body, {id: 'geo-s1-index-lines', labels, freq: state.freq, tall: true, group: 'geo-s1-lines', format: v => num(v, 0), yTitle: 'Chỉ số lượt tàu',
      series: [...ks.map((k, i) => ({key: k, label: CH().points[k].vi, data: vs[i].values, color: LINE_COLORS[i % LINE_COLORS.length], width: k === 'hormuz' ? 2.4 : 1.6})),
        {key: 'base100', label: 'Cơ sở = 100', data: labels.map(() => 100), baseline: true}]}));
  }

  /* ---------- 1.5 Deviation ranking ---------- */
  function devCard() {
    const ks = majors(); if (!ks.length) return;
    const rows = ks.map(k => { const c = idx(k, 7), i = lastIdx(c.An), a = c.An[i], b = c.Bn[i]; return {name: CH().points[k].vi, dev: isNum(a) && isNum(b) && b > 0 ? (a / b - 1) * 100 : null, date: c.dates[i]}; })
      .sort((x, y) => (isNum(x.dev) ? x.dev : 1e9) - (isNum(y.dev) ? y.dev : 1e9));
    const card = ui.card('Độ lệch lượt tàu qua điểm nghẽn so với cơ sở', '% lệch tàu dầu MA7 so với cơ sở, quan sát mới nhất', portSrc(rows.reduce((m, r) => r.date > m ? r.date : m, '')), {span: 4});
    HOST.append(card.el);
    const ch = charts.diverging(card.body, {id: 'geo-s1-deviation', labels: rows.map(r => r.name), values: rows.map(r => r.dev), format: v => signed(v, 0) + '%', unit: '', height: Math.max(260, 30 * rows.length + 60)});
    if (ch) { const v = rows.map(r => r.dev).filter(isNum), lo = Math.min(...v, 0), hi = Math.max(...v, 0), pad = Math.max(hi - lo, 20) * 0.28; const x = ch.chart.options.scales.x; x.min = lo < 0 ? lo - pad : 0; x.max = hi > 0 ? hi + pad : pad * 0.5; ch.chart.update('none'); live.push(ch); }
  }

  /* ---------- 1.6 Shortfall small multiples ---------- */
  function shortfallCards() {
    const ks = ['hormuz', 'bab_el_mandeb', 'suez', 'malacca'].filter(hasData); if (!ks.length) return;
    const n = NGAY[state.ma] > 1 ? NGAY[state.ma] : 7, st = {range: state.range, freq: state.freq, ma: 'raw'};
    ks.forEach(k => {
      const c = idx(k, n), v = util.view(c.dates, [c.An, c.Bn], st, ['mean', 'mean']), name = c.p.vi;
      const card = ui.card('Thiếu hụt lưu lượng hàng hải · ' + name, `Tàu dầu/ngày (MA${n}): thực tế so với cơ sở; tô vùng giữa khi thực tế < cơ sở`, portSrc(c.dates[lastIdx(c.A)]), {span: 6});
      HOST.append(card.el);
      const ch = charts.line(card.body, {id: 'geo-s1-shortfall-' + k, labels: v.labels, freq: state.freq, height: 230, group: 'geo-s1-short', sync: true, format: x => num(x, 0), yTitle: 'lượt/ngày',
        series: [{key: 'base', label: 'Cơ sở (baseline)', data: v.values[1], baseline: true}, {key: 'act', label: 'Thực tế', data: v.values[0], color: '#2938A8', width: 2}]});
      if (ch) { ch.chart.data.datasets[1].fill = {target: 0, above: 'rgba(0,0,0,0)', below: 'rgba(214,69,75,.30)'}; ch.chart.update('none'); live.push(ch); }
    });
  }

  /* ---------- 1.7 EIA exposure ---------- */
  function eiaCard() {
    const eia = data.flows && data.flows.eia; if (!eia || !Array.isArray(eia.periods) || !eia.periods.length || !window.Chart) return;
    const NAMES = {malacca: 'Malacca', hormuz: 'Hormuz', suez_sumed: 'Suez + SUMED', bab_el_mandeb: 'Bab el-Mandeb', danish_straits: 'Eo Đan Mạch', turkish_straits: 'Eo Thổ Nhĩ Kỳ', cape_of_good_hope: 'Mũi Hảo Vọng', panama: 'Panama'};
    const periods = eia.periods.filter(p => p && p.chokepoints); if (!periods.length) return;
    let pIdx = periods.length - 1;
    const ts = Date.parse(eia.page_last_updated), asOf = isNaN(ts) ? null : new Date(ts - new Date(ts).getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    const card = ui.card('Lưu lượng dầu qua các điểm nghẽn hàng hải', 'triệu thùng/ngày (mb/d) · dầu thô + condensate, sản phẩm dầu, tổng · số liệu theo kỳ EIA, không nội suy theo ngày', {source: 'EIA World Oil Transit Chokepoints', url: eia.source_url, asOf, status: 'estimate'}, {span: 12});
    HOST.append(card.el);
    const bar = document.createElement('div'); bar.className = 'gf-bar'; bar.style.paddingTop = '0';
    const sel = document.createElement('select'); periods.forEach((p, i) => { const o = document.createElement('option'); o.value = i; o.textContent = p.label || p.period; sel.append(o); }); sel.value = pIdx;
    const lab = document.createElement('label'); lab.className = 'gf-grp'; lab.append('Kỳ EIA ', sel); bar.append(lab); card.body.append(bar);
    const wrap = document.createElement('div'); wrap.className = 'gf-chart'; wrap.style.height = '420px'; const cv = document.createElement('canvas'); wrap.append(cv); card.body.append(wrap);
    let chart = null, shown = [];
    const rowsOf = () => { const cp = periods[pIdx].chokepoints; return Object.keys(NAMES).filter(k => cp[k]).map(k => ({k, name: NAMES[k] + (cp[k].basis === 'fiscal_year' ? ' (năm tài khóa)' : ''), crude: cp[k].crude, products: cp[k].products, total: cp[k].total})).sort((a, b) => (b.total || 0) - (a.total || 0)); };
    const draw = () => {
      shown = rowsOf(); if (chart) chart.destroy();
      const dk = isDark(), tx = dk ? '#9AA1BC' : '#596272', gr = dk ? '#2A2D3E' : '#E8EBF3', tip = ui.tooltip;
      chart = new Chart(cv, {type: 'bar', data: {labels: shown.map(r => r.name), datasets: [
        {label: 'Dầu thô + condensate', data: shown.map(r => r.crude), backgroundColor: colors.crude},
        {label: 'Sản phẩm dầu', data: shown.map(r => r.products), backgroundColor: colors.product},
        {label: 'Tổng', data: shown.map(r => r.total), backgroundColor: colors.series[0]}]},
        options: {indexAxis: 'y', responsive: true, maintainAspectRatio: false, animation: false, interaction: {mode: 'index', intersect: false},
          plugins: {legend: {display: true, position: 'top', align: 'start', labels: {color: tx, boxWidth: 12, boxHeight: 12, font: {size: 12}}},
            tooltip: {enabled: false, external: c => { const t = c.tooltip; if (!t || t.opacity === 0) return tip.hide(); const i = t.dataPoints[0].dataIndex, r = shown[i], b = c.chart.canvas.getBoundingClientRect();
              tip.show(`<b>${ui.esc(r.name)} · ${ui.esc(periods[pIdx].label || periods[pIdx].period)}</b>` + t.dataPoints.map(p => `<div><i style="--c:${p.dataset.backgroundColor}"></i>${ui.esc(p.dataset.label)}<span>${isNum(p.raw) ? num(p.raw, 1) + ' mb/d' : 'thiếu dữ liệu'}</span></div>`).join('') + `<div>Nguồn: EIA${asOf ? ' · cập nhật ' + dmy(asOf) : ''}</div>`, b.left + t.caretX, b.top + t.caretY); }}},
          scales: {x: {beginAtZero: true, grid: {color: gr}, border: {display: false}, title: {display: true, text: 'mb/d', color: tx}, ticks: {color: tx, font: {size: 11}}}, y: {grid: {display: false}, ticks: {color: tx, font: {size: 12}}}}}});
      cv.onmouseleave = () => tip.hide();
    };
    sel.addEventListener('change', () => { pIdx = +sel.value; draw(); });
    draw();
    live.push({destroy() { if (chart) chart.destroy(); tipHide(); }});
  }
  const tipHide = () => { try { ui.tooltip.hide(); } catch (e) { /* bo qua */ } };

  /* ---------- dựng ---------- */
  function build() {
    if (!CH() || !CH().points || !keys().length) { const w = ui.el('div', 'gf-c12'); w.append(ui.note('chưa nạp được GEO_CHOKE (IMF PortWatch).')); root.append(w); return; }
    const Q = (n, title, id) => { HOST = ui.question(n, title, {id}); return HOST; };
    HOST = root; recapRow(); kpis();
    Q('1.1', 'Điểm nghẽn hàng hải nào đang lệch khỏi mức bình thường?', 'geo-s1-q1'); mapCard(); devCard();
    Q('1.2', 'Lượt tàu qua từng eo biển đang diễn biến ra sao?', 'geo-s1-q2'); linesCard(); crossCards();
    Q('1.3', 'Lưu lượng đang thiếu hụt bao nhiêu so với cơ sở?', 'geo-s1-q3'); shortfallCards();
    Q('1.4', 'Dầu đi qua các điểm nghẽn bao nhiêu?', 'geo-s1-q4'); eiaCard();
  }
  function render() {
    while (live.length) { const x = live.pop(); try { x.destroy && x.destroy(); } catch (e) { /* bo qua */ } }
    root.replaceChildren(); try { build(); } catch (e) { console.error('[geo-s1]', e); root.replaceChildren(); const w = ui.el('div', 'gf-c12'); w.append(ui.note('không dựng được mục này (' + (e && e.message || e) + ').')); root.append(w); }
  }
  ui.filterBar({baseline: true, excludeYears: years});
  ctx.on('change', render);
  new MutationObserver(() => { if (root.isConnected) render(); }).observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']});
  render();
});
})();
