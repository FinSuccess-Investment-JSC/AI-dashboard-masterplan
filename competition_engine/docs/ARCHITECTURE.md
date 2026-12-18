# Kiến trúc (ARCHITECTURE)

Theo các quyết định đã chốt trong `DESIGN.md` (18/12/2026). Trạng thái: bản nháp MVP, chưa có người dùng thật.

## Quyết định chính
1. **Hợp repo hiện tại**: site tĩnh HTML/JS + script Python. Không FastAPI/React/Alembic. Engine Python thuần + SQLite + CLI; giao diện là trang tĩnh vanilla JS đọc snapshot JSON. Backend là nguồn chân lý của mọi số liệu; giao diện không tự tính lại.
2. **Mặc định DRAFT**; không công bố OFFICIAL khi chưa có rule_version được duyệt và dữ liệu đủ. Dữ liệu demo gắn nhãn DEMO.
3. **Nguồn giá**: API VND (nhãn Widata) + CSV provider song song. Ghi rõ giới hạn thật (xem `DATA_SOURCES.md`).
4. **Dữ liệu thật của thành viên không commit** (site công khai): DB/raw ở `competition_engine/var/` (gitignored). Chỉ `data/competition/demo/` và `demo-final/` được commit.
5. Không sửa module/ngành cũ. Trang cuộc thi độc lập `Cuoc-thi-chon-co-phieu/index.html`; việc gắn vào trang tổng để sau.

## Các lớp và ranh giới

```
 CSV / API VND ──> market_data (provider, validation, sync)   [không ghi DB]
                         │ MarketBundle + QualityReport
                         v
 import picks ──> store (SQLite, append-only, audit) ──> engine.compute (hàm thuần)
                         │                                      │ EngineOutput
                         v                                      v
                   snapshots / finalize / export  ──────>  publish (view.json, index.json)
                                                                │
                                                                v
                                            Cuoc-thi-chon-co-phieu/ (trang tĩnh, chỉ đọc JSON)
```

| Lớp | Mã | Trách nhiệm | Không được làm |
|---|---|---|---|
| Hợp đồng | `domain.py` | Kiểu dữ liệu, enum, `Rules` | Mạng/DB |
| Dữ liệu thị trường | `market_data/` | Tải, chuẩn hóa đơn vị (VND/cp), kiểm tra chất lượng, dựng lịch, `data_revision` | Ghi DB, tính hiệu suất, dùng giá sau cutoff |
| Engine | `engine/` | Phiên vào, wealth series, corporate action, benchmark cùng cửa sổ, xếp hạng dense, thành viên | Mạng, DB, đọc file, `date.today()` |
| Lưu trữ + CLI | `db.py`, `imports.py`, `snapshots.py`, `export.py`, `publish.py`... | SQLite, import idempotent, run, snapshot bất biến, audit, export, publish | Sửa lịch sử âm thầm, xóa cứng bản ghi chính thức |
| Giao diện | `Cuoc-thi-chon-co-phieu/` | Hiển thị, sắp xếp/lọc/định dạng | Tính lại metric, dựng số giả |

## Quy ước dữ liệu
- Tiền: `Decimal` VND/cổ phiếu (API VND trả nghìn đồng -> đổi ở provider một lần duy nhất). Lợi suất: phân số (0,15 = +15%); excess là điểm %. Không làm tròn giữa chừng; chỉ `metric_value` làm tròn theo `official_precision` (ROUND_HALF_EVEN).
- Không forward-fill; thiếu = `None` kèm cờ/lý do, không bao giờ 0.
- Lịch: phân biệt ngày nghỉ thị trường (không phải phiên) / mã tạm ngừng / thiếu dữ liệu nguồn / hủy niêm yết (`market_data/calendar.py::DayKind`).
- Cutoff: giá và benchmark chỉ tới `min(as_of, end_date)`. Lịch được kéo dài thêm ~10 ngày chỉ để xác định phiên vào của pick nộp sát/sau hạn. `sync_market` cắt lại một lần nữa nếu provider lỡ trả dòng sau cutoff.
- Tái lập: `data_revision` = SHA-256 nội dung gói dữ liệu (không phụ thuộc thời điểm tải); mỗi run lưu `rule_version`, `data_revision`, `engine_version`. Snapshot FINALIZED có `manifest_hash`; `correct` tạo snapshot mới `supersedes_id`.

## Provider (market_data)
- `MarketDataProvider` (Protocol): `get_calendar`, `get_securities`, `get_benchmark`, `metadata`. Provider tùy chọn có thuộc tính `issues` (danh sách `QualityIssue`) mà `sync_market` gom vào báo cáo.
- `sync_market(provider, picks, rules, as_of=)`: cửa sổ tối thiểu từ ngày nộp sớm nhất của TỪNG mã tới cutoff -> `(MarketBundle, QualityReport)`. Báo cáo khớp khối `data_quality` của `view.json`.
- Mở rộng nguồn: viết provider mới trả `SecurityData` (close RAW, `actions_coverage` trung thực) và đăng ký trong `pipeline.make_provider`.

## Triển khai
Site tĩnh: `data/competition/<id>/view.json` do CLI `publish` sinh (ghi nguyên tử). Chạy cục bộ bằng `python -m http.server`. DB chạy trên một máy (SQLite, một admin); cần nhiều người ghi đồng thời thì chuyển PostgreSQL (ngoài MVP). Sao lưu `competition_engine/var/` (xem `RUNBOOK.md`).

## Việc chưa làm / ngoài MVP
Xác thực/phân quyền (hiện là CLI cục bộ), lập lịch tự động, portfolio NAV thật (cần vốn/tỷ trọng/chi phí), NEXT_SESSION_OPEN, định danh chứng khoán bền vững khi đổi mã, tích hợp vào trang tổng fisc.vn.
