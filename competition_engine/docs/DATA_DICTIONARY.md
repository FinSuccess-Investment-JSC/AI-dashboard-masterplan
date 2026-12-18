# Từ điển dữ liệu (DATA_DICTIONARY)

Quy ước chung: ngày ISO `YYYY-MM-DD` (file nhập chấp nhận thêm `dd/mm/yyyy` đủ 4 chữ số năm; `01/07/26` mơ hồ bị từ chối). Mã viết hoa, bỏ khoảng trắng. **Giá = VND/cổ phiếu** (không phải nghìn đồng). Mã cổ phiếu dùng làm `security_id` (MVP). UTF-8 (có/không BOM). Dòng lỗi **không bị mất âm thầm**: được loại kèm một `QualityIssue`.

## 1. File CSV đầu vào

### 1.1 `picks` (master prompt §2)
`member_id, member_name, ticker, exchange, submission_date, submission_timestamp, official_entry_price, entry_price_source, thesis, external_pick_id`
- Bắt buộc tối thiểu: `member_name` (hoặc `member_id`), `ticker`, `submission_date`. Tiêu đề tiếng Việt được ánh xạ: Thành viên, Mã CP, Ngày chọn, Giá chọn, Ghi chú.
- `official_entry_price` (VND/cp) chỉ dùng khi `allow_manual_entry_price` bật. `external_pick_id` dùng chống trùng; không có thì dòng được nhận diện bằng vân tay chuẩn hóa. Không tự gộp hai người trùng tên.
- Phần xem trước/duyệt/idempotent do lớp import (`imports.py`); `market_data.csv_provider.load_picks` chỉ là bộ đọc nhẹ cho demo/test.

### 1.2 `market` (`market_demo.csv` hoặc `market.csv`)
| Cột | Bắt buộc | Mô tả |
|---|---|---|
| `security` | có | Mã (cũng nhận `ticker`, `symbol`, `code`) |
| `session` | có | Phiên giao dịch (cũng nhận `date`) |
| `open` | không | Giá mở cửa RAW |
| `close` | có (trừ SUSPENDED) | Giá đóng cửa **RAW**, > 0 |
| `adjusted_close` | không | Giá điều chỉnh của nguồn, **chỉ để đối chiếu** |
| `volume` | không | Khối lượng |
| `exchange` | khuyến nghị | HOSE / HNX / UPCOM |
| `status` | không | `TRADED` (mặc định) hoặc `SUSPENDED` (phiên thị trường nhưng mã tạm ngừng, bỏ trống giá) |

Dòng không có = nguồn **thiếu** (khác với SUSPENDED và khác với ngày nghỉ). Nếu file ghi nghìn đồng, tạo `CsvProvider(..., price_multiplier=1000)`.

### 1.3 `benchmark`
`benchmark_id, session, close, basis` (`PRICE` mặc định hoặc `TOTAL_RETURN`). Điểm chỉ số, không nhân.

### 1.4 `corporate_actions`
`action_id, ticker, action_type, ex_date, record_date, cash_per_share, share_multiplier, terms_json, verified, source_id`
- `action_type`: `CASH_DIVIDEND` (cần `cash_per_share`, VND/cp), `STOCK_SPLIT` / `BONUS_SHARES` / `STOCK_DIVIDEND` (cần `share_multiplier` > 0 = số cp sau / số cp trước; chia 2:1 = 2; thưởng 20% = 1,2), `RIGHTS`, `SPINOFF`, `DELISTING`, `MERGER` (terms tự do, engine đặt REVIEW_REQUIRED).
- `ex_date` = ngày giao dịch không hưởng quyền (hiệu lực lên giá). `verified`: `true/false`. Có file này thì provider đặt `actions_coverage = COMPLETE` (**người cấp file cam kết đã đủ**); không có file thì `UNKNOWN`.

### 1.5 `calendar`
`session_date, is_trading (1/0), note`. Có file lịch thì dùng; không thì lịch suy ra từ ngày có giá benchmark/đa số mã (ghi `CALENDAR_INFERRED`).

## 2. Kiểu trong `domain.py` (rút gọn)
`PriceBar(session, close RAW, open, adjusted_close, volume)`; `SecurityData(security_id, ticker, exchange, bars, actions, actions_coverage COMPLETE|UNKNOWN, suspended_sessions, delisted_on, source_id)`; `BenchmarkSeries(benchmark_id, basis, closes)`; `CorporateAction(action_id, security_id, action_type, ex_date, record_date, terms, verified, source_id)`; `TradingCalendar(sessions)`.

## 3. Kết quả lớp market_data
- `MarketBundle`: `calendar`, `securities`, `benchmark`, `metadata`, `window{start,cutoff,calendar_end}`, `last_available_session`, `data_revision` (SHA-256 nội dung, không phụ thuộc thời điểm tải).
- `QualityReport.to_dict()` = khối `data_quality` của `view.json`: `coverage{requested,available,missing[]}`, `stale[{ticker,last_session,stale_sessions,reason}]`, `sources[{id,label,methodology,retrieved_at,content_hash}]`, `issues[{severity,code,message,entity}]`, `last_sync`, `window`.

### Mã `QualityIssue.code`
| Nhóm | Mã (mức) |
|---|---|
| Dòng/trùng | `UNPARSEABLE_ROW` (error), `DUPLICATE_ROW` (warning, trùng hệt), `DUPLICATE_DATE` (error, trùng khác nội dung), `INVALID_PRICE` (error, close thiếu/<=0), `INVALID_OPEN`, `INVALID_ADJUSTED_CLOSE`, `SUSPENDED_WITH_PRICE`, `UNKNOWN_STATUS`, `EXCHANGE_CONFLICT` (warning) |
| Lịch/thiếu phiên | `MISSING_SESSION` (warning, nguồn thiếu dòng), `NO_DATA_BEFORE_FIRST_BAR` (warning), `SUSPENDED_SESSIONS` (info), `BAR_ON_NON_SESSION` (warning), `CALENDAR_INFERRED` (info), `CALENDAR_EMPTY` (error) |
| Đơn vị/giá | `UNIT_SUSPECT` (warning, giá trung vị < 200 VND: nghi nghìn đồng), `SUSPECTED_CORPORATE_ACTION` (warning, nhảy giá vượt biên độ sàn mà sổ không có), `ADJUSTMENT_CHANGE_UNEXPLAINED` (warning) |
| Sự kiện | `ACTIONS_COVERAGE_UNKNOWN` (warning), `ACTION_NEEDS_REVIEW` (info), `UNPARSEABLE_ACTION_ROW` (error) |
| Benchmark | `BENCHMARK_MISSING` (error), `INVALID_BENCHMARK_CLOSE`, `BENCHMARK_MISSING_SESSION`, `BENCHMARK_ON_NON_SESSION`, `UNPARSEABLE_BENCHMARK_ROW`, `BENCHMARK_FETCH_FAILED` |
| Pick/phủ | `SECURITY_NO_DATA` (error), `ENTRY_PRICE_MISSING` (warning, theo pick), `ENTRY_SESSION_UNKNOWN` (info), `NO_PICKS`, `UNPARSEABLE_PICK_ROW`, `DUPLICATE_PICK_ID` |
| Nguồn/cutoff | `PROVIDER_ERROR` (error), `INCOMPLETE_SESSION_EXCLUDED` (info), `POST_CUTOFF_DATA_DROPPED` (info/warning) |

## 4. Lưu trữ, `view.json`, export
Bảng SQLite, cấu trúc `view.json`/`index.json` và quy tắc export xem `DESIGN.md` và mã nguồn của lớp lưu trữ. Mã cờ của engine xem mục Agent A trong `STATUS.md` (STALE_PRICE, STALE_EXCEEDED, BENCHMARK_MISSING, BASIS_MISMATCH, UNVERIFIED_ADJUSTMENT, SUSPECT_UNRECORDED_ACTION, RIGHTS_UNVERIFIED, MISSING_ENTRY_PRICE, ...).
