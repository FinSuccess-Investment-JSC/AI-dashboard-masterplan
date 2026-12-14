# Vận tải biển (Van-tai-bien) — báo cáo trình bày Tổng quan + Bức tranh ngành (14/12/2026)

Phạm vi sửa: `Van-tai-bien/index.html`, `Van-tai-bien/app/ship-frame.js` (chỉ phần số mục), `Van-tai-bien/app/sector-present-config.js` (mới). Không sửa data, `sector-present.*`, thư mục khác.
Manifest: `sectors/Van-tai-bien.manifest.json` (140 phần tử: 58 chart instance + 11 bảng của hai tab + module/KPI/đầu pane/link).

## 1. Đã chuyển gì
Trang đã có sẵn khung kiểu Điện từ đợt 01/12 (sub-tab số thứ tự + phụ đề, mục `pp-q` đánh số, 0.1–0.4, 1.1–1.3). Đợt này chỉ thêm lớp trình bày dùng chung:

| Vị trí | Thay đổi |
|---|---|
| Đầu 10 pane (00, 01 Tổng quan; 01–08 Bức tranh) | `.sp-head`: "NN · vai trò" + câu hỏi trung tính; pane Bức tranh có link ngược "← Bản đồ ngành". Header cũ vẫn ẩn như quyết định 01/12 |
| 0.1 | 4 link "Xem ở Bức tranh ngành › 02/03/04/05" (route `?sub=…#mt2` cũ) |
| 0.2 (mới) | Selector Dầu thô / Sản phẩm & hóa chất / Hàng rời / Container, mỗi phân khúc 3 chặng (giá giao ngay – cung/cầu hoặc giá tàu – giá thuê). Chip mã đúng các mã đang ở sơ đồ 0.1. Chart là bản vẽ lại (twin) 13 chart sẵn có + ô số chép chữ từ ô số Bức tranh + link. Thẻ "Mô hình khai thác tàu" (TC/VC/Liner + ma trận bên chịu chi phí) dời vào mục này, giữ nguyên |
| 0.3 | 5 link tới chart cung – cầu, orderbook, chi phí |
| 0.4 | link sang Tài chính ngành › Doanh nghiệp niêm yết |
| 1.1 (mới) | "Các biến cần theo dõi": 8 ô số tham chiếu (BDTI, BCTI, BDI, FBX, Hormuz, Bab el-Mandeb, Brent, giá tàu VLCC 5 tuổi), nhãn/giá trị/kỳ-nguồn chép từ ô số Bức tranh, bấm mở đúng chart |
| 1.2 | Giữ (orderbook + cung 2027) |
| 1.3 (mới) | "Lịch văn bản": 6 link tới 6 mô-đun chính sách (tiêu đề đúng tiêu đề gốc) |
| Cuối Triển vọng | `Nhận định lưu trữ · 10/10/2026`: thẻ "Cước đang ở đâu trong chu kỳ?" (3 thẻ + Diễn giải) nguyên văn, mở sẵn |
| Đầu 01 Toàn ngành | link "Xem ở Chu kỳ ngành ›" (`?cy=all#mt15`) |
| `ship-frame.js` | `num` tùy chọn: thẻ Mô hình khai thác tàu và thẻ chu kỳ bỏ số mục để nhường số 0.2 / 1.1; 0.3, 0.4, 1.2 giữ số cũ. Id cũ không đổi |
| `index.html` | thẻ nạp lớp chung + `#pane-mt1 .cl-period{display:none}` (twin làm compact-layout hiện thanh "Số kỳ" chung ở Tổng quan; ẩn để Tổng quan không có thêm điều khiển đổi kỳ toàn trang, đúng hiện trạng cũ) |

## 2. Chart cũ nằm đâu
Mọi chart/bảng/KPI cũ **giữ nguyên tại chỗ** trong Bức tranh ngành / Tổng quan (không dời, không clone). Tổng quan 0.2 chỉ thêm 11 bản vẽ lại tham chiếu (chart_added=11, dùng lại model, cùng nguồn). Chi tiết từng phần tử: manifest.

## 3. Ngoại lệ / không làm
- Không làm bộ bật/tắt lớp luồng cho 0.1 (sơ đồ không có thuộc tính lớp; gán lớp là tạo quan hệ mới). Sơ đồ 0.1 không click-làm-nổi-luồng như Điện.
- Không tạo pane "Vận hành doanh nghiệp" riêng: ngành chưa có module vận hành đủ; ma trận đội tàu ở 0.4 + Tài chính ngành là đường dẫn.
- Container chặng "Cước FBX": chart FBX không có model ChartTypes → chỉ link (không twin).
- Nhãn công đoạn cũ của Bức tranh (Đầu vào / Sản xuất / Đầu ra) vẫn gán cước giao ngay vào "Sản xuất" — trái master §5.2; giữ nguyên, chờ analyst quyết (không sửa nhãn flow).
- Modul ẩn có chủ đích giữ ẩn: `#vt-ov-legal`, `#vt-ov-charter`, `#vt-q-chem`, `#vt-q-gauge`/`#vt-st-cost-out`, `#vt-q-cape`, `.pp-kpis`/`.pp-flow` của mt2.
- Ô số 1.1 lấy "kỳ/nguồn" từ `.sub`; so sánh cùng kỳ (`.delta`) không chép (chỉ một dòng phụ được hỗ trợ).

## 4. Lỗi cũ (phân loại §8), KHÔNG sửa
- missing/stale: HARPEX (tiêu đề không có nội dung, `.data-gap` ẩn), Suez/Cape chưa có chart (`#vt-q-cape` ẩn), SCFI không đưa; BDI hiển thị hai lần ở 4.2 (giữ cả hai).
- metadata/definition: TCE theo tuyến (2.4, 3.3) không có dòng "Nguồn:" ở chân; 01 Toàn ngành 1.1 bản đồ nhiệt không có dòng nguồn riêng; dầu nhiên liệu SHFE ÷10 để cùng trục Brent.
- scope/source: HAH liên ngành container; ngày nhận định AI lệch (thẻ ghi 10/10/2026, dòng nguồn 28/10/2026) → archive ghi cả hai.
- legacy commentary: đoạn "Đọc cho mã VN: …" trong thẻ ẩn #vt-ov-charter (AI đọc tài liệu, không có ngày gốc) giữ nguyên chỗ.
- UI/interaction (có sẵn): lỗi console `journal.json` 404 + `e.target.closest is not a function` (4 lỗi, bằng baseline).

## 5. Lỗi mới đã sửa (chỉ UI)
Twin ở 0.2 làm hiện thanh "Số kỳ" chung ở Tổng quan; capture bấm thanh này làm đổi kỳ toàn trang và mất token `+18,2%` ở recap 01 Toàn ngành (numbers_lost). Đã ẩn thanh ở `#pane-mt1`; compare về PASS.

## 6. Kết quả kiểm
- `capture.py` (port 8902) → `baseline/after/Van-tai-bien.json`; `compare.py` (cả `--strict`): **PASS**. missing=0, dataset hash sau = 395 = trước (không thay đổi), chart 145 → 156 (+11 tham chiếu), bảng 59=59, route 19=19, id/href không mất, không lỗi mới (4 = 4).
- `numeric_diff.py`: **PASS** (số bị xóa = 0 ở mọi file đã đổi; ship-frame chỉ thêm 2 số mục).
- `file_hashes.py --owned Van-tai-bien`: nhóm SECTOR chỉ gồm 5 file của ngành (config mới, 2 bản chép lớp chung, ship-frame.js, index.html); báo FAIL chung do thay đổi của agent ngành khác trong worktree dùng chung (ngoài phạm vi).
- Playwright 1440/390 x sáng/tối: `SectorPresent.report()=[]`, tràn ngang 390px = 0, console chỉ 404 journal.json.
- Deep-link cũ `?sub=bulk|cost|outlook|policy&policy=trade#mt2/#mt1`, `?sub=companies#mt14` mở đúng pane; ô số 1.1 → Bức tranh 04 + nháy `#vt-q-bdi`; "← Bản đồ ngành" về 00; selector đổi phân khúc/chặng, twin vẽ canvas.
- Ảnh: `shots/after/Van-tai-bien/` (capture + `sp_*` sáng/tối/390).
- NOT_VERIFIED: click chip mã ở 0.2 chuyển đúng tới `#vt-ov-fleet` (hash đổi nhưng chưa xác nhận cuộn/nháy); Phóng to/Ghép/Chia sẻ ảnh trên bản twin; Guest/Analyst; back/forward sâu.

## 7. Điểm analyst cần duyệt
1. Nhãn công đoạn Đầu vào/Sản xuất/Đầu ra của Bức tranh 02–07 (cước ở "Sản xuất").
2. Ngày gốc của nhận định lưu trữ (10/10 hay 28/10/2026).
3. Chọn 8 biến ở 1.1 và 13 chart ở 0.2.
4. Câu hỏi trung tính ở đầu pane và tiêu đề mục 0.2/1.1/1.3.
5. Thẻ 1.3 cũ (ẩn) và đoạn "Đọc cho mã VN" chưa có ngày gốc.

## 8. Backlog (slot không có dữ liệu, không tạo khung rỗng)
HARPEX/giá thuê container (không có chart), Suez vs Mũi Hảo Vọng, tấn-dặm theo phân khúc, orderbook theo từng phân khúc đầy đủ (hiện 3 nhóm), tàu bàn giao/phá dỡ, LPG selector riêng (đang gộp trong Sản phẩm & hóa chất), lớp luồng thương mại/điều độ cho 0.1, pane Vận hành doanh nghiệp, lịch văn bản có ngày hiệu lực dạng timeline (hiện chỉ link tới module chính sách).
