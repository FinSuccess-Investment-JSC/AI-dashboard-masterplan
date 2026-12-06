# Thay đổi gas-core.js (agent LÕI + XUẤT FILE, 06/12/2026)

## Chuẩn Điện rút ra
- Thẻ chart là `.viz-block` có canvas/svg → `share-image.js` (FinShareImage) tự gắn thanh **Phóng to · Ghép · Chia sẻ ảnh**; ảnh PNG có logo FinSuccess, tiêu đề, khung 16:9/4:5, watermark, nguồn; caption đọc tiêu đề (h3), "Kỳ …" từ `.chart-source-line`, "Nguồn: …" từ `.pw-src`.
- Chân thẻ: `.chart-source-line` (Kỳ · Công bố · Tần suất) + `.pw-src` "Nguồn: tên nguồn" canh phải (chỉ tên nguồn, không tên file) + `.pw-src-note.chart-caveat` ghi chú ngắn.
- CSV: BOM UTF-8, dấu phẩy, ngoặc kép khi có `, ; " xuống dòng`, tên `dien-nguon-cung-khi-<mô-tả>-<yyyymmdd>.csv`.

## API (giữ tương thích)
Giữ nguyên: `D.obs`, `D.alias`, `D.card`, `D.section`, `D.kpi`, `D.heatmap/waterfall/gantt/sankey`, `D.cartesian`, `D.timeBar`, `D.range`, `D.meta`, `D.sources`.
- Bỏ khỏi thẻ: nút ⛶ Toàn màn hình, PNG riêng, class `gas-fs` (đã có "Phóng to" của FinShareImage). Nút CSV nằm trong `.fs-tools` (dự phòng `.gas-csv-fb` ở tiêu đề nếu FinShareImage chưa tải).
- Thêm: `D.csvOf(model,title)`, `D.periodLabel(end,freq)`, `D.dateVi`, `D.countryName(iso)`, `D.viAsset`, `D.assetName` (ưu tiên tên Việt), `D.scopeLabel`, `D.STATUS_LABEL/statusLabel`, `D.unitLabel` (dịch kt, mt, musd, million_m3…).
- `D.meta()` trả thêm `freq`. `D.sources()` chỉ trả tên nguồn (gộp trùng, bỏ tên file).
- Model chart có thể thêm: `csvRows` (mảng dòng, header ở dòng đầu; dùng cho heatmap/waterfall/gantt/sankey — nếu thiếu thì chart SVG không có nút CSV), `scope`, `note`, `meta.freq`.
- Nhãn kỳ: quý `Q3/26`, nửa năm `6T đầu/26`; CSV dùng `T12/2021`, `Q3/2026` để Excel không đọc thành ngày.
- Nhãn thời gian: 1 năm/3 năm/5 năm/10 năm/Tất cả (giá trị nội bộ `1Y…All` không đổi).
- DOM thẻ: `article.gas-card.viz-block#gas-<id>` > header, `.gas-ctl`, `.gas-card-b#chgas-<id>`, `footer.gas-card-f`, `.pw-src`, `.pw-src-note`.
