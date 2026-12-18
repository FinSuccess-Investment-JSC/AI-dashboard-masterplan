# Nguồn dữ liệu (DATA_SOURCES)

Trạng thái: **MVP dùng được để thử; chưa xác nhận nguồn chính thức cho cuộc thi thật.** Nhãn hiển thị cho nguồn API VND là **"Widata"** (người dùng chốt). Mọi kết quả "thử thật" bên dưới do Agent D chạy ngày **18/12/2026 (~09:30-09:40 giờ VN)** từ máy phát triển, chỉ đọc, khoảng 25 request, không đăng nhập, không bypass gì. Không có nghĩa là hệ thống "live" hay "official".

## 1. Các nguồn và provider

| Provider | Dùng khi | Nguồn | Ghi chú |
|---|---|---|---|
| `csv` (`market_data/csv_provider.py`) | Demo, dữ liệu do admin cấp, khi API không dùng được | File CSV (xem `DATA_DICTIONARY.md`) | Luôn có sẵn. `source` = "DEMO (dữ liệu tổng hợp)" hoặc "CSV người dùng" |
| `vnd` (`market_data/vnd_provider.py`) | Giá cổ phiếu và VNINDEX thật | API VND, hiển thị là **Widata** | Endpoint công khai không cần khóa, **không có tài liệu chính thức/SLA** |

## 2. API VND: kết quả thử thật (18/12/2026)

Endpoint đã kiểm tra:

| Endpoint | Mục đích | Kết quả |
|---|---|---|
| `https://api-finfo.vndirect.com.vn/v4/stock_prices?q=code:HPG~date:gte:..~date:lte:..&size=3000&page=1&sort=date:asc` | Giá ngày | **Truy cập được (HTTP 200)**, 0,2-0,6 giây/request, qua Cloudflare, `Cache-Control: max-age=300` |
| `https://api-finfo.vndirect.com.vn/v4/events?q=code:HPG~locale:VN&size=3000&sort=effectiveDate:asc` | Sự kiện doanh nghiệp | **Truy cập được** |
| `https://api-finfo.vndirect.com.vn/v4/stocks?q=code:HPG` | Sàn, ngày niêm yết/hủy niêm yết | **Truy cập được** |
| `https://dchart-api.vndirect.com.vn/dchart/history?symbol=VNINDEX&resolution=D&from=..&to=..` | Chỉ số (benchmark, lịch phiên) | **Truy cập được**, 0,15 giây. Trả **HTTP 406 nếu gửi `Accept: application/json`**; phải gửi `Accept: */*` (provider đã xử lý) |

Chạy thử `VndProvider` thật với 3 mã (HPG, FPT, VCB) cửa sổ 02/11-18/12/2026: mỗi mã 33 phiên, khớp 100% lịch 33 phiên suy ra từ VNINDEX (không thiếu phiên); 3 mã tải trong ~1,2 giây (song song 3); mã FPT có cổ tức tiền ex 27/11/2026 trong `events`.

Kết quả từng câu hỏi:

1. **Truy cập được không?** Có, từ máy phát triển của người dùng. Chưa kiểm tra từ IP nước ngoài/máy chủ khác (các script sẵn có của repo cũng gọi các endpoint này, nhưng điều đó không chứng minh cuộc thi sẽ không bị chặn); nếu bị chặn (403/429 kéo dài), provider báo lỗi rõ và **không** cố vượt rào: dùng `csv`.
2. **Độ trễ dữ liệu.** Dòng của ngày đã đóng có `time` ~15:12 (cập nhật cuối ngày ngay trong chiều cùng ngày). Dòng của **ngày hôm nay xuất hiện giữa phiên** (thấy `time` = 09:29:57, khối lượng nhỏ) và dchart cũng có bar hôm nay dở dang. Vì vậy provider **chỉ nhận phiên hôm nay sau 15:30 giờ VN** (`eod_after`), phiên chưa chốt bị loại và ghi `INCOMPLETE_SESSION_EXCLUDED`.
3. **Đơn vị.** Giá là **nghìn đồng** (ví dụ 20.05 = 20.050 VND/cp). Provider nhân 1000 đúng một lần, dùng `Decimal` từ chuỗi (không qua float nhị phân). Chỉ số VNINDEX là điểm, không nhân.
4. **Có `adClose` không?** Có. `close` là **giá RAW** (chưa điều chỉnh), `adClose` là giá điều chỉnh của nguồn. Đã kiểm chứng trên HPG: ngày 11/05/2026 (cổ tức tiền 500đ) tỷ lệ adClose/close nhảy 0,8928 -> 0,9091; ngày 25/05/2026 (cổ tức cổ phiếu 100:10) giá RAW rơi 26,34 -> 24,10 và tỷ lệ về 1,0. `adClose` chỉ dùng để **đối chiếu** (cờ `UNVERIFIED_ADJUSTMENT`); engine tính từ close RAW + sổ sự kiện.
5. **Có corporate action không?** Có `v4/events`, nhưng chỉ là dữ liệu bán công khai: loại `DIVIDEND` (cổ tức tiền, `dividend` đồng/cp), `STOCKDIV`/`KINDDIV` (cổ phiếu, `ratio` 10 = 100:10 -> hệ số 1,10), `ISSUE` (phát hành cho cổ đông hiện hữu, có `ratio` và `price` -> ánh xạ `RIGHTS`, engine đặt REVIEW_REQUIRED), ngoài ra `LISTED`, `MEETING`... (bỏ qua). Mỗi sự kiện có hai bản locale `VN`/`EN_GB` (lấy VN). Không thấy loại `SPLIT` nào từ 2025 (thị trường VN ít khi chia tách). **Độ phủ lịch sử không được cam kết** (script sẵn có của repo ghi events chỉ phủ khoảng 2022 trở đi), nên provider luôn đặt `actions_coverage = "UNKNOWN"`, `verified = False`. Hệ quả: `TOTAL_RETURN` sẽ bị engine đặt REVIEW_REQUIRED cho tới khi admin xác nhận độ phủ; `PRICE_RETURN` vẫn tính nhưng có cờ info. Hệ thống **không bịa** sự kiện thiếu.
6. **Tạm ngừng giao dịch.** API không có cờ này: phiên thị trường thiếu dòng giá chỉ được báo `MISSING_SESSION`, không phân biệt được "tạm ngừng" với "thiếu dữ liệu". Với mã ngừng giao dịch trước cutoff, admin cần ghi chú/dùng CSV (`status=SUSPENDED`).
7. **Hủy niêm yết.** `v4/stocks` có `delistedDate`/`status`; provider đưa vào `SecurityData.delisted_on`.

Giới hạn và rủi ro cần người dùng biết:
- Đây là endpoint kỹ thuật không có tài liệu công khai/SLA; có thể đổi cấu trúc hoặc giới hạn tần suất bất kỳ lúc nào. **Điều khoản sử dụng chưa được xác minh.** Người dùng cần quyết định có dùng làm nguồn cho cuộc thi chính thức hay không.
- Tần suất: provider giới hạn song song (mặc định 3), có retry với backoff mũ (1, 2, 4 giây) cho lỗi mạng/5xx/429/408, không retry 4xx khác (chặn/sai tham số). Chưa đo giới hạn tần suất thật.
- Dữ liệu EOD có thể được nguồn hiệu chỉnh về sau: dùng cache thô + `content_hash`/`data_revision` để biết dữ liệu có đổi giữa hai lần tải.
- Không có định danh bền vững khi đổi mã: `security_id` = mã viết hoa (hạn chế MVP).

## 3. Cách dùng provider vnd

- Online: `VndProvider(cache_dir="competition_engine/var/market_cache/vnd", cache_mode="write")` (luôn tải mới và ghi cache thô, mỗi phản hồi một file kèm `url`, `retrieved_at`, sha256). `cache_mode="prefer"`: đọc cache nếu có. `cache_mode="offline"`: chỉ đọc cache, không gọi mạng, thiếu thì báo lỗi rõ: dùng để tái lập kết quả và chạy khi mất mạng.
- Cache nằm trong `competition_engine/var/` (gitignored): **không commit** vì là dữ liệu thật của thành viên/cuộc thi.
- `metadata()` ghi `retrieved_at` (lần tải gần nhất), `content_hash` (băm các phản hồi), nhãn nguồn "Widata", phương pháp luận.
- Test của provider chạy hoàn toàn offline trên fixture `tests/fixtures/market_vnd_*.json` (hình dạng ghi từ phản hồi thật, giá trị tổng hợp).

## 4. Việc cần người dùng quyết định về nguồn dữ liệu
1. Chấp nhận Widata/VND làm nguồn giá cho cuộc thi hay dùng nguồn khác/ CSV do admin cấp (kèm giấy tờ nguồn).
2. Nếu dùng cho kết quả OFFICIAL: ai xác nhận độ phủ corporate action (để chuyển `actions_coverage` thành COMPLETE) và quy trình đối chiếu với thông báo của HOSE/HNX.
3. Benchmark: VNINDEX là chỉ số giá (PRICE), không phải total return; nếu rulebook dùng TOTAL_RETURN cho cổ phiếu thì cần benchmark cùng cơ sở (hoặc chấp nhận so sánh "basis mismatch" có nhãn).
