# Dữ liệu mẫu DEMO (tổng hợp)

**Toàn bộ là dữ liệu GIẢ gắn nhãn DEMO.** Mã AAA..III, giá, chỉ số `DEMOINDEX`, thành viên "Thành viên A..E (DEMO)" không liên quan thị trường hay người thật. Năm demo là **2030** (ghi trong tên cuộc thi) để không nhầm với năm thi thật. Không dùng giá thật / VN-Index thật.

| File | Nội dung |
|---|---|
| `picks_demo.csv` | 13 pick, 5 thành viên (cột theo master prompt §2) |
| `market_demo.csv` | giá ngày 9 mã, 01/07 - 02/10/2030: `security, exchange, session, open, close, adjusted_close, volume, status` (VND/cp, `close` là giá RAW) |
| `benchmark_demo.csv` | `DEMOINDEX` (PRICE): `benchmark_id, session, close, basis` |
| `corporate_actions_demo.csv` | 3 sự kiện: split 2:1, cổ tức tiền, rights |
| `calendar_demo.csv` | mọi ngày 01/07 - 04/10/2030, `is_trading` 0/1 (cuối tuần, nghỉ lễ 02/09 là 0) |
| `rules_demo.json` | tham số đề xuất cho demo (ánh xạ `domain.Rules`) |
| `_generate_demo.py` | script sinh lại (seed cố định); các CSV đã commit là bản chuẩn, test không chạy script này |

Kỳ thi demo: 01/07/2030 - 30/09/2030, **65 phiên** (nghỉ lễ 02/09). Bẫy "dữ liệu sau cutoff": `market_demo.csv` và `benchmark_demo.csv` có thêm phiên 01-02/10/2030 với giá cao hơn ~30% (benchmark +10%) - engine/sync tuyệt đối không được dùng; `sync_market` cắt bỏ chúng.

## Các ca và kết quả kỳ vọng

(Thể lệ thật của cuộc thi là `PRIOR_FRIDAY_CLOSE`, xem docs/RULEBOOK.md; sample demo giữ `NEXT_SESSION_CLOSE` để các số kỳ vọng bên dưới không đổi.) Giả định thể lệ mặc định của `rules_demo.json`: `NEXT_SESSION_CLOSE`, `PRICE_RETURN`, benchmark `DEMOINDEX` PRICE, xếp hạng `RAW_RETURN`, dense rank, `official_precision=4`, `max_stale_sessions=0`. Số dưới đây tính độc lập từ CSV (đã đối chiếu bằng script ngoài engine); nguồn xác nhận cuối cùng là test của engine/CLI.

| Pick | Ca kiểm | Phiên vào | Kỳ vọng |
|---|---|---|---|
| DEMO-001 M001 AAA 01/07 | Cơ bản | 02/07, 50.000 | +15,00%; benchmark +10,00%; excess +5,00 pp; 63 phiên giữ |
| DEMO-002 M002 AAA 15/07 | **Cùng mã DEMO-001, khác người/ngày** - pick độc lập, cửa sổ riêng | 16/07, 54.000 | +6,4815%; benchmark +7,3171%; excess -0,836 pp |
| DEMO-003 M002 BBB 03/07 | Cơ bản, HNX | 04/07, 10.000 | +8,00%; benchmark +8,9109%; excess -0,911 pp |
| DEMO-004 M003 CCC **Sat** 20/07 | **Ngày chọn cuối tuần** | 22/07 (thứ Hai; giải thích "ngày nghỉ") | -10,00%; benchmark +6,7961%; excess -16,796 pp |
| DEMO-005 M003 DDD 05/08 | **Split 2:1, ex 20/08**: giá RAW 42.000 -> 21.000 | 06/08, 40.000 | Đúng: **+15,50%** (23.100 x 2 / 40.000 - 1). Sai nếu dùng raw: -42,25% |
| DEMO-006 M004 EEE 10/07 | **Cổ tức tiền 500đ, ex 14/08** | 11/07, 30.000 | PRICE_RETURN +10,00%; TOTAL_RETURN CASH_HELD +11,6667% ((33.000+500)/30.000-1); không đếm cổ tức hai lần |
| DEMO-007 M004 FFF 25/07 | **Rights ex 28/08** chưa có quy tắc | 26/07, 15.000 | `REVIEW_REQUIRED` (không đoán). Raw 17.000 sẽ cho +13,33% nhưng KHÔNG được công bố official |
| DEMO-008 M005 GGG 05/07 | **Tạm ngừng giao dịch từ 10/09** (status=SUSPENDED 15 phiên đến cutoff) | 08/07, 12.000 | Giá cuối 09/09 (13.000) cũ 15 phiên > `max_stale_sessions=0` => `REVIEW_REQUIRED`, không coi 0%, không lấy giá sau cutoff. Nếu admin đặt `max_stale_sessions>=15`: `STALE_PROVISIONAL` |
| DEMO-009 M005 HHH 09/08 | **Thiếu giá vào** (nguồn thiếu 09-14/08, không phải tạm ngừng) | 12/08 | `MISSING_ENTRY`/`PENDING`, return = null (khác 0%); không backfill. `ENTRY_PRICE_MISSING` trong báo cáo chất lượng |
| DEMO-010 M001 CCC 02/10 | **Pick sau hạn** (sau 30/09) | 03/10 | `INELIGIBLE` (vào sau end_date) |
| DEMO-011 M002 BBB 30/09 | **Ngày cuối kỳ** | NEXT: 01/10 | `NEXT_SESSION_CLOSE`: `INELIGIBLE` (vào sau kỳ). Nếu `SAME_DAY_CLOSE`: vào 30/09 giá 10.800, 0 phiên giữ, +0,00% |
| DEMO-012 M003 III 02/09 | **Ngày nghỉ lễ** | 03/09, 22.000 | +4,5455%; benchmark +3,7736%; excess +0,772 pp; 19 phiên |
| DEMO-013 M005 III 01/07 | **Đồng hạng** với DEMO-001 | 02/07, 20.000 | +15,00% (đúng bằng DEMO-001), cùng excess +5,00 pp |

**Xếp hạng pick official (RAW_RETURN, dense rank):** 1 DEMO-005 (+15,50%); 2 DEMO-001 và DEMO-013 (**đồng hạng**, +15,00%); 3 DEMO-006 (+10,00%); 4 DEMO-003 (+8,00%); 5 DEMO-002 (+6,4815%); 6 DEMO-012 (+4,5455%); 7 DEMO-004 (-10,00%). Không xếp: DEMO-007 (review), DEMO-008 (review/stale), DEMO-009 (thiếu giá vào), DEMO-010 và DEMO-011 (không đủ điều kiện).
Nếu xếp theo `EXCESS_RETURN_PPT`: DEMO-005 (+9,22) > DEMO-001 = DEMO-013 (+5,00, đồng hạng) > DEMO-006 (+2,16) > DEMO-012 (+0,77) > DEMO-002 (-0,84) > DEMO-003 (-0,91) > DEMO-004 (-16,80): DEMO-002 và DEMO-003 đổi chỗ so với raw, minh họa raw khác excess.

**Thành viên (trung bình pick, trọng số bằng nhau, chỉ pick hợp lệ):** M001 +15,00% (1/2 pick hợp lệ, pick còn lại INELIGIBLE), M002 +7,2407% ((6,4815+8)/2; 2/3 hợp lệ), M003 +3,3485% ((-10+15,5+4,5455)/3; 3/3) - cả ba OFFICIAL vì pick bị loại theo luật (INELIGIBLE) không chặn thành viên (giả định của engine, cần admin xác nhận, xem `docs/RULEBOOK.md`). M004 (có pick REVIEW) và M005 (REVIEW + thiếu giá vào) chỉ **PROVISIONAL**, không được làm đẹp bằng cách bỏ pick lỗi, không có hạng.
Với `SAME_DAY_CLOSE` các con số khác (vào đúng ngày chọn, giá phiên đó; DEMO-011 hợp lệ 0 phiên) nhưng DEMO-001 và DEMO-013 vẫn đồng hạng.

**Báo cáo chất lượng dữ liệu kỳ vọng (`sync_market`):** GGG stale 15 phiên (`SUSPENDED`), HHH `NO_DATA_BEFORE_FIRST_BAR` + `ENTRY_PRICE_MISSING`, FFF `ACTION_NEEDS_REVIEW`, 0 lỗi mức `error`. Chạy `python -m pytest competition_engine/tests/test_market_data_sample.py -q` để kiểm.
