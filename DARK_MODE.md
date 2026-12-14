# Giao diện tối — chuẩn chung cho trang ngành (theo Stock Dashboard)

Chốt 14/12/2026: mọi dashboard ngành (trừ 3 trang nhúng iframe Bank, Bảo hiểm, Chứng khoán) dùng **đúng bảng màu tối của trang cổ phiếu** dưới đây. Giá trị lấy từ code Stock đang chạy (`_template/brand.css`, `market-ui.js`, `theme-fx.js`, `chart-explore.js`, `period-all.js`, `kqkd-flow.js`).

Bật/tắt: nút ◐ trên header hoặc phím **T**; trạng thái ở `<html data-theme="dark">`, khóa `fs_theme_v1` (chung với Stock). Khi in, trang về giao diện sáng. Ảnh chia sẻ (`.fs-share-modal`, `.shotcard`) luôn giữ bản sáng.

**Lớp chung:** `scripts/sector_package/dark-theme.css` + `dark-theme.js`, chép vào `<Ngành>/app/` (Trang tổng: `assets/`) bằng `python -X utf8 scripts/sync_dark_theme.py`, nạp **cuối `<head>`** để thắng các luật tối cũ. CSS riêng của từng ngành chỉ giữ luật tối cho thành phần riêng, dùng token dưới đây (không tự đặt màu tối mới).

**Ánh xạ lớp ngành ↔ Stock:** `.fs-brandbar` = brand bar · `.majortabs .majortabbtn` = `nav.tabs` · `.pane-subtabs/.subtabs/.supply-tabs/.world-subtabs/.ov-nav/.pp-nav .tabbtn` = sub-tab · `.research-header h1` = `#coName` · `.sectionhead h2`, `h2.sec` = tiêu đề khu vực · `.card h3`, `.chart-title` = tiêu đề card · `.kpi .value` = `.kpi .v` · `.kpi .label` = `.kpi .l` · `.chart-sub`, `.source-note`, `.kpi .sub` = chữ phụ · `.ct-switch`, `.ct-axis`, `.cl-period` = khay điều khiển.

---

## 1. Token gốc

| Token | Giá trị | Dùng cho |
|---|---|---|
| `--bg` | `#0A0A0A` | Nền trang |
| `--card` | `#161616` | Nền card |
| `--line` | `#2A2A2A` | Viền card, đường kẻ |
| `--ink` | `#F3F5FF` | Chữ nội dung |
| `--muted` | `#A3A3A3` | Chữ phụ (biến CSS) |
| `--navy` | `#F3F5FF` | Navy đảo sang trắng ngà |
| `--blue` | `#8FB0FF` | Xanh sáng thay ILO Blue cho chữ/nhấn |
| `--fs-up` / `--fs-down` | `#4FD69C` / `#FF7A8A` | Tăng / giảm |
| `color-scheme` | `dark` | Thanh cuộn, control gốc |

**Màu nhấn**
- Turquoise `#59C5C8`: mọi tiêu đề, tab đang chọn, focus, cột kỳ mới nhất trong mini chart.
- Vàng ấm `#FFD45D`: **chỉ** cho key insight (phần sau " — " trong tiêu đề khu vực) và nhãn cảnh báo.
- ILO Blue `#2938A8`: nút/segment đang chọn (chữ trắng).

## 2. Khung trang

| Thành phần | Nền | Viền / khác |
|---|---|---|
| Body | `#0A0A0A` + lưới chấm `radial-gradient(rgba(255,255,255,.04) 1px, transparent 1px)` | chữ `#F3F5FF` |
| Thanh giá chạy | `#000000` | viền dưới `#1F1F1F` |
| Brand bar · ô tìm kiếm · title band | `#0A0A0A` | viền `#1F1F1F`; logo `invert(1)`, độ mờ .92 |
| Ô tìm kiếm (input/khung) | `#161616` | viền `#2A2A2A`; dropdown kết quả `#131A3D`, hover/đang chọn `#232D5E`, chữ `#F3F5FF` |
| Thanh tab lớn | `#0A0A0A` | viền `#1F1F1F` |
| Khay tab nổi (≥701px) | `#161616` | bóng `0 4px 16px rgba(0,0,0,.5)` |
| Breadcrumb dính dưới tab | `rgba(10,10,10,.9)` | |
| Watermark góc | trắng, độ mờ .34 | chữ `#E8EAED` |

## 3. Tab

| Trạng thái | Nền | Chữ |
|---|---|---|
| Tab thường | trong suốt | `#A9B1D6` |
| Hover | `#2A2A2A` | `#FFFFFF` |
| **Đang chọn** | **`#59C5C8`** (bo 10px) | **`#0F1624`** |
| Sub-tab – khay | `#18204A`, viền `#2A3360` | nút thường `#B4BBDD` |
| Sub-tab đang chọn | `#2938A8` | `#FFFFFF` |

## 4. Card & box

| Thành phần | Giá trị |
|---|---|
| Card / ô KPI – nền | `#161616` + quầng ấm `radial-gradient(120% 70% at 85% 0%, rgba(255,140,90,.08), transparent 60%)` |
| Card – viền | 1px `#2A2A2A` |
| Card – bóng | `inset 0 1px 0 rgba(255,255,255,.04)`, `0 18px 40px -14px rgba(0,0,0,.6)` |
| Card – hover | viền `rgba(89,197,200,.4)` + vòng `0 0 0 1px rgba(255,212,93,.25)` + quầng `0 0 32px -8px rgba(255,140,90,.18)` |
| `details`, callout | `#161616`, viền `#2A2A2A` |
| Card lồng trong card | `#1F1F1F` |
| Panel phụ (popover ⓘ, panel phải) | `#161616`, viền `#2A2A2A`, tiêu đề `#59C5C8` |
| Ô trống / chưa có dữ liệu | sọc chéo `rgba(255,255,255,.03)` |
| Nút "Mở tất cả / Thu gọn" | `#161616`, viền `#2A2A2A`, chữ `#59C5C8` |

## 5. Chữ

| Cấp | Màu |
|---|---|
| Tên trang (`.research-header h1`) | `#59C5C8` |
| Tiêu đề khu vực (`.sectionhead h2`, `h2.sec`) | chữ `#59C5C8`, nền highlight `rgba(89,197,200,.12)`, bo 4px |
| Key insight (`.fs-key`, phần sau " — ") | `#FFD45D`, nền ánh vàng `rgba(255,212,93,.16 → .42)` |
| Tiêu đề card `h3`, `.chart-title`, tiêu đề drawer | `#59C5C8` |
| `h4`, số lớn khung KPI, tiến độ kế hoạch | `#59C5C8` |
| Số KPI (`.kpi .value`) | `#FFFFFF` |
| Nhãn KPI | `#A2AACD` |
| Chữ nội dung | `#F3F5FF` (một số khối `#F5F5F5`) |
| Chữ phụ: ghi chú, kỳ, mô tả KPI, breadcrumb | `#A9B1D6` |
| Chữ phụ theo `--muted` (header bảng, mục lục) | `#A3A3A3` |
| Icon ⓘ | `#A2AACD` |
| Link | `#8FB6FF` |
| Câu dẫn | `#DCE0F5` |

## 6. Tăng/giảm & badge

| Loại | Nền | Chữ |
|---|---|---|
| Số KPI tăng / giảm | — | `#4FD69C` / `#FF7A8A` |
| Biến động trong KPI (`.pos`/`.neg`) | — | `#5FE0B0` / `#FF8F9C` |
| Chip %Δ tăng / giảm | `#123B33` / `#43172A` | `#4FD69C` / `#FF7A8A` |
| Pill tích cực / tiêu cực | `#123B33` / `#43172A` | `#4FD69C` / `#FF7A8A` |
| Pill cảnh báo | `#3A3410` | `#FFD45D` |
| Pill trung tính / xanh | `#232D5E` | `#C9CFEA` |
| Badge Quan điểm | Tích cực `#59C5C8` chữ navy · Theo dõi vàng · Tiêu cực đỏ | |

## 7. Bảng

| Thành phần | Giá trị |
|---|---|
| Header `th` | nền `#1C2553`, chữ `#A3A3A3`, viền `#2A2A2A` |
| Ô `td` | chữ `#F3F5FF`, viền dưới `#1F2750` |
| Hàng chẵn | `rgba(255,255,255,.02)` |
| Hover hàng | `rgba(89,197,200,.06)` |
| Dòng tổng | nền `#1C2553`, chữ `#59C5C8` |
| Bảng chụp ảnh `.shotcard` | **luôn bản sáng**: `#FFFFFF`, chữ `#303540`, phụ `#596272`, navy `#1D2678` |

## 8. Ô nhập & nút

| Thành phần | Giá trị |
|---|---|
| Input / select / textarea | nền `#1F1F1F`, chữ `#F5F5F5`, viền `#3A3A3A`; hover viền `#525252`; focus viền `#59C5C8` + vòng `0 0 0 2px rgba(89,197,200,.25)` |
| `option` | `#1F1F1F` / `#F5F5F5` |
| Ô nhập analyst | nền `#2A2614`, chữ `#FFE9A6`, viền `#4A4220` |
| Khay điều khiển (`.ct-switch`, `.ct-axis`, `.cl-period`, tooltip, popover ⓘ) | nền `#18204A`, viền `#2A3360`, chữ `#F3F5FF` |
| Nút thường trong card/khay | trong suốt, chữ `#B4BBDD`, viền `#2A3360` |
| Nút/segment đang chọn, nút chính | `#2938A8`, chữ `#FFFFFF` |
| Nút ghost | trong suốt, chữ `#F3F5FF`, viền `#6171C5` |
| Phím tắt `kbd` | `#232D5E`, chữ `#C9CFEA` |

## 9. Mục lục, mini chart

| Thành phần | Giá trị |
|---|---|
| Mục lục | nền `rgba(22,22,22,.92)`, viền `#2A2A2A`; link `#A3A3A3`; hover nền `#222` chữ `#F5F5F5`; mục đang xem `#59C5C8` nền `rgba(89,197,200,.12)` |
| Mini chart cột | `#2A3366`, cột mới nhất `#59C5C8`; đường `#C9CFEF`; trung vị `rgba(255,255,255,.2)` |
| Thanh tiến độ | rãnh `#2A2A2A`, phần đạt `#59C5C8` |

## 10. Chart (Chart.js và SVG tự vẽ)

| Thành phần | Giá trị |
|---|---|
| Chữ trục, chú giải | `#A9B1D6`; mặc định toàn cục `#9AA0AA` |
| Lưới | `rgba(169,177,214,.12)` (đường kẻ ngang vẫn tắt theo rule 06/11/2026) |
| Nhãn số trên đỉnh cột | `#F5F5F5` |
| Nền tham chiếu tương phản nhãn (`FS_CHART_BG`) | `#131A3A` |
| Watermark "FinSuccess" | `rgba(255,255,255,.14)`; slogan `rgba(255,255,255,.13)` |
| Kỳ cũ tô nhạt | độ đậm .62 (sáng .42) |
| Đường gióng | `rgba(140,230,232,.9)` |
| Viền chấm điểm | `#16181D` |
| Đường kẻ đứt (sự kiện/trung vị) | `rgba(200,210,255,.45)` |

**Chuỗi đổi màu trên nền tối** (giữ thứ tự, chỉ sáng lên):

| Màu sáng | Màu tối |
|---|---|
| Navy `#1D2678` | `#8997D6` |
| ILO Blue `#2938A8` | `#6274F0` (chuỗi cột đơn: `#8997D6`) |
| `#4354B7` | `#7F8EEB` |
| `#6171C5` | `#9AA6EE` |
| Tím `#861C52` | `#D2559A` |
| Turquoise `#59C5C8`, vàng `#FFD45D`, thang `#8997D6 → #D9DEF4` | giữ nguyên |

## 11. Waterfall

| Kiểu | Giá trị |
|---|---|
| Cột tổng | `#4354B7` |
| Khoản cộng | `#3A4A8C` |
| Khoản trừ | `#6B2A4A` |
| Nhãn số, nhãn trục | `#E5E5E5` |
| Nhãn tăng / giảm | `#7FE0E2` / `#F0A0C8` |
| Đường nối, đường đáy | `rgba(137,151,214,.16)` |

## 12. Ghi chú

- Thay mục cũ "Giao diện tối duy nhất nền đen … tiêu đề vàng `#FFD45D`" (DESIGN_RULES.md): tiêu đề nay turquoise `#59C5C8`, vàng chỉ cho key insight/cảnh báo.
- Giữ y như Stock cả các nền navy còn sót (khay `#18204A`, header bảng `#1C2553`, pill `#232D5E`) để hai trang nhìn giống nhau; khi Stock đổi, sửa ở đây và ở `dark-theme.css` cùng lúc.
