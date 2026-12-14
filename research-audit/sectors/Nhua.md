# Audit nghiên cứu: Nhựa (Nhua, khóa chu kỳ `plastic`)

Phạm vi: audit chỉ đọc, worktree `wt-research-audit`, ngày 11/12/2026. Chi tiết đầy đủ: `Nhua.audit.json`.
Audit tĩnh: không chạy trình duyệt, không tải dữ liệu mới; mọi số lấy từ file trong repo.

## 1. Cấu trúc trang

| Tab | Nội dung | Chart (ước) |
|---|---|---|
| mt1 Tổng quan | 00 Bản đồ ngành (chuỗi giá trị, chi phí, sản lượng, mô hình KD), 01 Triển vọng (3 biến) | 4 + 3 thẻ |
| mt2 Bức tranh ngành | world (nh-20..29), vn (nh-30..39), policy (6 module) | 19 + 6 + 8 KPI |
| mt14 Tài chính ngành | sector (21 chart nh-fin-*), listed (so sánh, nh-40..42), valuation (đồng thuận, peer 4 chart, lịch sử, backtest) | ~35 |
| mt15 Chu kỳ ngành | s1 vị trí, s2 động lực, s3 8 chỉ báo, s4 kiểm định 75 cặp, s5 cổ phiếu/backtest; 4 view | ~20 |
| mt7 Chủ đề nóng | Long Sơn, sàn nhựa sang Mỹ, Anh tự vệ PET | 3 thẻ chữ |

## 2. Chuỗi driver

Dầu/naphtha/khí (PVC: điện-than) -> cung-cầu hạt (nhập khẩu, Long Sơn từ T8/2025) -> volume/ASP (nhập 10T/2026 +0,5% yoy; giá nhập 1.442 USD/tấn +11%) -> doanh thu -> biên gộp (spread proxy duy nhất, không có giá bán công khai) -> LNST (Q3/2026 mẹ +2,3% yoy) -> định giá (P/E 8,31x, P/B 1,42x, "Insufficient Evidence") -> rổ 11 mã.
Khoảng trống: không chart tồn kho/độ trễ chuyển giá; không chart tháng cho giá nhập VN và giá hạt TQ; không catalyst có ngày (Đánh giá ngành rỗng).

## 3. Truy xuất 8 chỉ báo chu kỳ về Bức tranh ngành

| Chỉ báo | Chart gốc | Khớp? |
|---|---|---|
| brent | `chNhPrice` (mt2/world) | Khớp tuyệt đối 142/142 tháng; LỆCH tab Dầu khí 15-17 USD (04/2026: 102,8 vs 120,4) |
| us_resin_ppi | `chNhPrice` (mt2/world) | Khớp tuyệt đối 142/142 tháng (2026-10 = 283,875) |
| resin_import_vol | `chNhImport` (mt2/vn) | Gần khớp nhưng khác tần suất/bản: chart năm + 10T gõ cứng; suy ra 10T/2026 8.001 vs 7.996,5 |
| resin_import_price | chỉ trong chữ method của `chNhImport` | Giá trị năm khớp (1.442 vs 1.445) nhưng không có chart tháng |
| iip_rubber_plastic | không có | Không chart gốc |
| pvc_china, pp_china, hdpe_china | không có | Không chart gốc; `chNhFcst` là USD/tấn dự báo, khác định nghĩa |

Kiểm định (75 cặp, 13 supported): revenue_yoy 9/25, gm_chg 4/25, npat_yoy 0/25. resin_import_vol (chuỗi gán pha) 0/12. Mạnh nhất: giá nhập VN -> biên gộp lag3 r=-0,81; PPI Mỹ -> biên lag1 r=-0,79.

## 4. Phát hiện chính (19 mục trong JSON)

P0
- NH-01 Pha gán bằng khối lượng nhập hạt (0/12 cặp có ý nghĩa với doanh thu/biên/LNST) đang "Mở rộng" 11/2026 (+6,8%, upturn@2026-11) trong khi LNST Q3/2026 +2,3% yoy (loại top -2%) và biên gộp 17,0% vs 18,2%. Pha đảo 4 lần trong 7 tháng 2026.
- NH-02 Khối lượng nhập không còn proxy sạch: Long Sơn 1,4 triệu tấn/năm từ T8/2025 và tích trữ 03/2026 (1.015 vs 624 nghìn tấn tháng 02); cấu hình không ghi chú (auto_fixable).

P1
- NH-03 LNST có 3 định nghĩa (hợp nhất ở Tài chính ngành, cổ đông mẹ ở Chu kỳ/P/E, "hợp nhất" ghi trên nh-42 nhưng dữ liệu là mẹ). DNP Q3/2026 102,9 vs 50,9; TTM 400 vs 241.
- NH-04 Brent Nhựa (FRED) lệch Dầu khí (Pink Sheet) 15-17 USD; Nhựa thiếu 11/2026 (95,3).
- NH-05 Cờ "giá hạt tăng ~50%, Brent trên 100" không khớp: Brent 06-08/2026 = 84-88; PP TQ +40% (T3), PPI Mỹ +20%, PVC TQ +12%.
- NH-06 Tiêu đề "báo trước lợi nhuận" nhưng 0/25 cặp npat; supported là doanh thu danh nghĩa theo giá.
- NH-07 Cột 10T/2026 cạnh cột năm: XK nhìn như giảm (6.937 vs 7.473) trong khi +12,7% yoy.
- NH-08 Dự báo Bloomberg "2025F, 2026F" (HDPE/PP 940 USD) không ghi ngày lập, trước cú sốc: PP TQ 2026 TB +25%.
- NH-09 Triển vọng "Nhập khẩu hạt nhựa" trỏ KPI `spk-im` không tồn tại.
- NH-10 Đánh giá ngành rỗng (illustration, 0 luận điểm, 0 catalyst) dù repo có sự kiện có ngày.
- NH-11 Kế hoạch LNST 2026 lỗi thời (HII 72 vs 9T 281; AAA 347 vs 503; NTP 720 vs 1.022); dự phóng CTCK và P/E forward null cả 11 mã.
- NH-12 P/E 8,31x ở percentile 0 nhưng bằng chứng Insufficient (49 tháng, 0 OOS); P/E thấp ở đỉnh LNST (TTM mẹ +30%).
- NH-13 "NVL 76%" gõ cứng, tổng 101%, không truy được.
- NH-14 KPI tái chế cite NĐ 05/2025 trong khi module 1.2 là NĐ 110/2026; footer 26/11; số 10T khi cycle đã có 11/2026.

P2: NH-15 (tổng cơ cấu 95-101%), NH-16 (3 phân ngành trùng pha vì cùng chuỗi), NH-17 (backtest pha insufficient, survivorship chưa đo), NH-18 (peer valuation không có profile Nhựa, thiếu HII/PLP), NH-19 (tab mt15 không qua ROUTES).

## 5. Ứng viên tinh gọn (chỉ chữ)

- `index.html:296-306` nh-t1, nh-t2 lặp số có trong `chNhImport`, KPI `spk-ex`, `chNhSPC`.
- Insight policy 1.1 và 3.2 lặp số đã có trong viz.

## 6. Scorecard trước: 52/100

| Hạng mục | Điểm | Lý do ngắn |
|---|---|---|
| Nhất quán dữ liệu | 12/20 | Brent/PPI khớp tuyệt đối; trừ 3 định nghĩa LNST, Brent lệch Dầu khí, cờ sai, hardcode cũ |
| Logic kinh tế | 12/20 | Khung người nhận giá đúng; pha khối lượng không kiểm chứng, Long Sơn chưa tách |
| Insight đầu tư | 10/20 | Mô tả tốt, chưa nối sang LNST; assessment rỗng; không chart tồn kho |
| Tích hợp Bức tranh x Chu kỳ | 8/20 | Chỉ 2/8 chỉ báo có chart gốc cùng chuỗi |
| Quant | 5/10 | Phương pháp chặt nhưng 0/25 npat, n=27 quý/2 cú sốc, backtest insufficient |
| Viz | 3/5 | Đồng nhất; cột lũy kế lẫn cột năm, tổng không 100% |
| Cross-tab | 2/5 | Brent khác Dầu khí; Long Sơn không nối sang chỉ báo |

## 7. Giới hạn

Không mở trình duyệt (sub-tab Định giá do script thêm lúc chạy chưa xác minh); số tĩnh gõ cứng (Hải quan, OECD, Bloomberg) chưa đối chiếu nguồn ngoài repo; chưa đọc hết `plastic-vc.js`, `plastic-news.js`. Review: các donut/hbar cơ cấu tĩnh, `checks.cf_year_mismatch`, p_adj = 0.
