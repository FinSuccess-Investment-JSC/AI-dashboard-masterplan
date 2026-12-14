# PROGRESS: refactor trình bày 16 ngành theo chuẩn Điện

Cập nhật 14/12/2026, sau Phase D. Nhánh `sector-presentation-16` trong worktree `wt-sector-present`, commit gốc `0f69b37ce`. **Chưa commit/push.**

## Trạng thái các phase

| Phase | Trạng thái | Kết quả |
|---|---|---|
| A: Reference audit + baseline | Xong | `POWER_REFERENCE_SPEC.md`, `baseline/before/*.json` (16 + Dien), `FILE_HASHES_BEFORE.json`, `shots/before/` |
| B: Lớp trình bày dùng chung | Xong | `assets/sector-present.{js,css}` + bản chép ở 16 ngành (trùng md5), `SHARED_LAYER.md` |
| C: Refactor từng ngành | Xong 16/16: 12 PASS, 4 PARTIAL (Cao-su, Ca-tra, Xut-clo, Chan-nuoi) | `sectors/<Folder>.md`, `sectors/<Folder>.manifest.json` |
| D: Hồi quy, tích hợp, tài liệu | Xong | `SECTOR_REFACTOR_REPORT.md`, `DATA_PRESERVATION_REPORT.md`, `SECTOR_PRESENTATION_MANIFEST.json` (1.489 phần tử), `baseline/FILE_HASHES_AFTER.json`, `baseline/after/*` (capture, compare, numeric), `baseline/integration/` |

## Kết luận Phase D

- 0 file dữ liệu hay vùng cấm đổi (`file_hashes --check` PASS). Điện giống hệt baseline.
- 2.097/2.097 chart instance cũ còn, missing = 0, 0 thay đổi dữ liệu. Riêng Ca-tra có 1 hash trôi theo `Date.now()`, đã xác minh dữ liệu giống hệt. Bảng 486/486; route, id, href và sub cũ còn 100%; 0 lỗi console mới.
- Kiểm tích hợp: 839 link `.sp-*`, 0 đích chết, 0 link sai ngành, `report()=[]` 16/16.
- Phase D sửa 3 lỗi tích hợp:
  - khối lưu trữ của Chăn nuôi bọc nhầm đoạn và nhân đôi;
  - bản chép CSS của Sữa lệch `assets/`;
  - cache-buster cũ ở Nông nghiệp và Tôm.

## Việc còn lại

Lead:
1. **B2:** cô lập trạng thái "Số kỳ"/chu kỳ của bản vẽ lại khỏi `compact-layout.js`, rồi gộp 3 bản vá CSS ẩn Số kỳ (Van-tai-bien, Hang-khong, Sua) về lớp chung.
2. **B4:** đưa `fixHeads()` (Cang-bien), `nn-present.js` và `textile-present-nav.js` (phần xếp đầu pane) vào `orderHeads` của `assets/sector-present.js`, rồi đồng bộ 16 bản chép.
3. **B7:** đua `FsCompact.refresh()` khiến deep-link `?ov=outlook` của Phân bón thỉnh thoảng rơi về 00.
4. **B8:** ô số dính đơn vị khi node gốc thiếu khoảng trắng.
5. Thống nhất nhãn vai trò đầu pane 00/01: "Toàn cảnh ngành" / "Triển vọng" (Tom, Ca-tra, Sugar, Nong-nghiep, Bia, Chan-nuoi đang lệch).
6. **B1:** quyết định cách dựng pane "01 Toàn ngành" cho Cao-su, Xut-clo, Chan-nuoi (sửa cấu hình engine hay lớp chung; hệ quả đổi số `?sub=`).

Analyst:
- Duyệt câu hỏi trung tính, nhãn phân khúc/chặng, ngày gốc "Nhận định lưu trữ".
- Duyệt việc chuyển các "Hàm ý" còn tại chỗ.
- Duyệt thứ tự Kết quả → Nguyên nhân (B3). Xem `SECTOR_REFACTOR_REPORT.md` §6.

Tooling:
- **B5:** khóa `Date.now()` trong `capture.py` (hash IUU của Ca-tra).

Kiểm thử còn NOT_VERIFIED:
- Back/Forward.
- Export/Phóng to/Ghép/Chia sẻ trên bản vẽ lại.
- Guest/Analyst.
- Soi mắt ảnh tối/390px.
- Tổ hợp nhiều bộ lọc.
- Tile Leaflet.
- Trình duyệt thật.

Trước khi commit:
- Không đưa `scratchpad/` ở gốc worktree vào commit.
- Cân nhắc có commit `sector-presentation-audit/shots/` và `baseline/` hay không (dung lượng lớn).
- Commit message theo quy ước repo.
- Theo quy trình GitLab: nhánh riêng + MR.
