# Smoke test sống với API VND (Widata) — 18/12/2026

Agent E, chạy ngày **18/12/2026 (thứ Sáu) ~10:41–10:50 giờ VN, tức GIỮA phiên**, từ máy phát triển. Chỉ đọc, không đăng nhập, không bypass. **Dữ liệu và danh sách pick là GIẢ LẬP** (6 mã công khai lớn, 17 pick, 6 "thành viên" tên Smoke A..F) để thử máy, **không phải pick của ai, không phải kết quả cuộc thi**. DB scratch `competition_engine/var/scratch_live.db` và cache thô `competition_engine/var/market_cache/scratch_vnd/` nằm trong `var/` (gitignored); tài liệu này chỉ chứa số tổng hợp. Không sửa code engine/imports/market_data.

Quy tắc giá vào dùng để tính tay (đã cập nhật theo lệnh điều phối): **F = thứ Sáu gần nhất KHÔNG MUỘN HƠN ngày nộp** (T6 → chính T6; T7/CN → T6 vừa qua; T2–T5 → T6 tuần trước), rồi lùi về phiên cuối ≤ F nếu nghỉ. Luật thử: `entry_policy=PRIOR_FRIDAY_CLOSE`, `ranking_metric=RAW_RETURN`, `return_basis=PRICE_RETURN`, benchmark VNINDEX (PRICE), `end_date=2026-12-31`, `max_stale_sessions=0`, `allow_manual_entry_price=false`.

## 1. Kết luận ngắn

| Hạng mục | Kết quả |
|---|---|
| Chạy đầu–cuối `init-db → create-competition → rules-draft/approve → import → sync --provider vnd → calculate → inspect` | **Chạy được** (không lỗi) |
| Đối chiếu độc lập (script riêng, không import engine) trên pick không dính lỗi dữ liệu nguồn/logic | **Khớp**: phiên vào, giá vào, giá định giá, return (sai số < 1e-12), return VNINDEX, số phiên/ngày giữ, volatility, max drawdown (< 1e-9), dense rank |
| Phát hiện **lỗi logic** nghiêm trọng (B1): T6 chưa chốt bị coi như ngày nghỉ lễ, pick vẫn `VALID` với giá T5 | **Cần sửa trước khi dùng thật** |
| Phát hiện **lỗi dữ liệu nguồn không được xử lý** (B2): SSI bị coi là "hủy niêm yết 2007" | **Cần sửa** |
| Corporate action | Có sự kiện thật trong cửa sổ cho 5/6 mã; engine giữ pick ở `REVIEW_REQUIRED` (đúng thiết kế) nhưng **không có đường xác minh sự kiện** (B3) |
| Rate-limit | Không gặp (47 request đều HTTP 200, 0 retry) |

## 2. Cách chạy và số đo (mục 7)

Lệnh (từ gốc worktree; DB scratch):
```
python -m competition_engine --db competition_engine/var/scratch_live.db --actor agentE init-db
python -m competition_engine ... create-competition --name "SMOKE live (GIA LAP)" --year 2026 --end-date 2026-12-31 --benchmark VNINDEX --id smoke-live
python -m competition_engine ... rules-draft -c smoke-live --set entry_policy=PRIOR_FRIDAY_CLOSE --set ranking_metric=RAW_RETURN ...   # rồi rules-approve
python -m competition_engine ... import-preview / import-review (1 dòng nộp sau end_date) / import-commit
python -m competition_engine ... sync -c smoke-live --provider vnd --cache-dir competition_engine/var/market_cache/scratch_vnd --cache-mode write
python -m competition_engine ... calculate -c smoke-live ;  inspect -c smoke-live [--pick <id>]
```
(Để đếm request chính xác, `sync` được chạy qua một wrapper trong thư mục scratchpad chỉ bọc hàm HTTP để ghi log; code của provider không đổi.)

| Số đo | Giá trị |
|---|---|
| Request mỗi lần `sync` (6 mã) | **20** = 1 lịch dchart + 6 × (stock_prices + events + stocks) + 1 benchmark dchart; mỗi trang đủ 1 lượt (`size=3000`, `totalPages=1`) |
| Tổng request cả phiên thử | **48** (probe lịch 1, sync #1 20, sync #2 20, probe sàn HNX/UPCOM/mã sai 7) |
| Mã HTTP | 100% **200**; không 403/429; không retry/backoff nào được kích hoạt |
| Thời gian `sync` | **7,9 s** (lần 1), **6,4 s** (lần 2, ngay sau lần 1); trung bình 0,21–0,29 s/request, lớn nhất 1,2 s (request đầu tiên, dchart) |
| Dữ liệu tải mỗi `sync` | ~328 KB |
| `calculate` (17 pick) | ~0,4 s; `sync --cache-mode offline` ~0,02 s (không gọi mạng) |
| Song song | Không tận dụng: provider nhóm mã theo ngày bắt đầu cửa sổ; mỗi mã có ngày bắt đầu khác nhau nên 6 nhóm chạy tuần tự (+ `pause` 0,1 s). Với ~vài trăm mã sẽ chậm tuyến tính (~1 s/mã) |
| Tái lập | Sync #2 tạo **cùng `REV-93905f1544b8`** ("không đổi"); sync `offline` từ cache cũng ra cùng revision. Hai lần tải khác nhau chỉ ở các dòng của **hôm nay** (đã bị loại) |

## 3. Bộ pick giả và đối chiếu (mục 1–3)

Thứ trong tuần phủ đủ T7, CN, T2, T3, T5, T6 (tháng 10–12/2026), cùng mã nhiều người khác ngày (HPG: P01/P08/P14; FPT: P02/P07/P09; VCB: P03/P10; MWG: P04/P11; SSI; VNM), pick nộp sau `end_date` (P15), và hai pick tháng 5/2026 (P16, P17) vì **trong 17/08–18/12/2026 không có thứ Sáu nào nghỉ** (kiểm trên VNINDEX; thứ Sáu 01/05/2026 là lễ, 30/04 cũng nghỉ nên phải lùi hai ngày về 29/04).

Giá "độc lập" = `close × 1000` từ JSON thô trong cache (nghìn đồng → VND); VNINDEX là điểm. Cột "engine" lấy từ `view.json` dựng bằng `publish.build_view` (cùng nguồn với `inspect`). Run: as-of yêu cầu 18/12/2026, hiệu lực **17/12/2026**.

| # | Mã (TV) | Nộp | F | Phiên vào độc lập / engine | Giá vào (VND) độc lập / engine | Return CP độc lập / engine | VNINDEX độc lập / engine | Status engine | Đối chiếu |
|---|---|---|---|---|---|---|---|---|---|
| P01 | HPG (S01) | 03/10 T7 | 02/10 | 02/10 / 02/10 | 20.050 / 20.050 | -0,7481% / -0,7481% | -5,1263% / -5,1263% | VALID | KHỚP |
| P02 | FPT (S02) | 11/10 CN | 09/10 | 09/10 / 09/10 | 57.900 / 57.900 | -17,5302% / (giữ) | -4,9830% / (giữ) | REVIEW | KHỚP phần entry; return bị giữ do cổ tức chưa xác minh |
| P03 | VCB (S03) | 19/10 T2 | 16/10 | 16/10 / 16/10 | 56.900 / 56.900 | -17,6626% / -17,6626% | -3,3577% / -3,3577% | VALID | KHỚP |
| P04 | MWG (S04) | 27/10 T3 | 23/10 | 23/10 / 23/10 | 75.500 / 75.500 | -7,8146% / -7,8146% | -7,0749% / -7,0749% | VALID | KHỚP |
| P05 | SSI (S05) | 05/11 T5 | 30/10 | 30/10 / 30/10 | 19.300 / 19.300 | -4,9223% / (giữ) | -5,3393% / (giữ) | REVIEW | entry khớp; **LỆCH status** (B2) |
| P06 | VNM (S06) | 13/11 **T6** | 13/11 (chính T6) | 13/11 / 13/11 | 53.600 / 53.600 | -3,3582% / (giữ) | -4,9743% / (giữ) | REVIEW | KHỚP phần entry (quy tắc mới T6 → chính T6 đúng) |
| P07 | FPT (S01) | 28/11 T7 | 27/11 | 27/11 / 27/11 | 44.600 / 44.600 | +7,0628% / +7,0628% | -0,3186% / -0,3186% | VALID | KHỚP |
| P08 | HPG (S02) | 30/11 T2 | 27/11 | 27/11 / 27/11 | 19.900 / 19.900 | 0,0000% / 0,0000% | -0,3186% / -0,3186% | VALID | KHỚP |
| P09 | FPT (S03) | 30/11 T2 | 27/11 | 27/11 / 27/11 | 44.600 / 44.600 | +7,0628% / +7,0628% | -0,3186% / -0,3186% | VALID | KHỚP (cùng mã P07 khác người, cùng entry) |
| P10 | VCB (S04) | 08/12 T3 | 04/12 | 04/12 / 04/12 | 49.800 / 49.800 | -5,9237% / -5,9237% | -0,6580% / -0,6580% | VALID | KHỚP |
| P11 | MWG (S05) | 14/12 T2 | 11/12 | 11/12 / 11/12 | 69.300 / 69.300 | +0,4329% / +0,4329% | -0,6909% / -0,6909% | VALID | KHỚP |
| P12 | SSI (S06) | 18/12 **T6 hôm nay** | 18/12 | chưa chốt / **17/12** | - / 18.350 | - | - | REVIEW | **LỆCH** (B1; thêm B2) |
| P13 | VNM (S01) | 19/12 T7 | 18/12 | chưa chốt / **17/12** | - / 51.800 | - / 0,0000% | - / 0,0000% | **VALID** | **LỆCH** (B1) |
| P14 | HPG (S02) | 20/12 CN | 18/12 | chưa chốt / **17/12** | - / 19.900 | - / 0,0000% | - / 0,0000% | **VALID** | **LỆCH** (B1) |
| P15 | MWG (S03) | 04/01/2027 T2 | 01/01/2027 | - | - | - | - | INELIGIBLE | KHỚP (`ENTRY_AFTER_END`) |
| P16 | HPG (S04) | 05/05 T3 | 01/05 lễ | 29/04 / 29/04 | 27.750 / 27.750 | -28,2883% / (giữ) | -11,0819% / (giữ) | REVIEW | KHỚP phần entry (T6 lễ + T5 lễ → lùi T4 29/04) |
| P17 | VCB (S05) | 02/05 T7 | 01/05 lễ | 29/04 / 29/04 | 59.800 / 59.800 | -21,6555% / (giữ) | -11,0819% / (giữ) | REVIEW | KHỚP phần entry |

Tổng: **13/17 khớp, 4 lệch** (P05 do B2; P12–P14 do B1). Xếp hạng dense (RAW_RETURN) của 10 pick VALID khớp tính tay khi bỏ P05 và P13/P14 ra khỏi tập VALID độc lập (engine: FPT 7,06% ×2 hạng 1, MWG +0,43% hạng 2, 3 pick 0,00% đồng hạng 3 — trong đó 2 pick là P13/P14 sai —, HPG -0,75% hạng 4, VCB -5,92% hạng 5, MWG -7,81% hạng 6, VCB -17,66% hạng 7). Trường hợp cùng mã hai người khác ngày (HPG P01 02/10 vs P08 27/11; FPT P07/P09 vs P02; VCB P03 vs P10) ra đúng từng entry riêng.

**as-of quá khứ:** `calculate --as-of 2026-12-11` cho hiệu lực 11/12, HPG P01/P08 có end_price = close 11/12 (19.800), return và benchmark khớp tính tay đến 1e-16; không dùng dữ liệu sau as-of; các pick có F sau 11/12 chuyển `PENDING`.

## 4. as-of hôm nay (mục 4)

- Dòng hôm nay của **cả 6 mã và VNINDEX là ảnh chụp giữa phiên** (`time` = 10:40–10:43, giá đổi giữa hai lần tải: HPG 20,05 → 20,0; VNINDEX 1656,42 → 1655,81). Provider đã loại đúng (ghi `INCOMPLETE_SESSION_EXCLUDED` ×7), as-of hiệu lực lùi về **17/12** (`AS_OF_ADJUSTED`), revision không đổi giữa hai lần sync.
- Phiên 24/11/2026 (T3) **không có** trong VNINDEX lẫn cả 6 mã (nhất quán, nên lịch suy ra từ VNINDEX bỏ phiên đó; không ảnh hưởng entry vì không rơi vào T6). Nên đối chiếu nguồn ngoài (HOSE) xem đây có đúng là ngày nghỉ không.
- Lỗi B1 (dưới đây) xuất hiện đúng ở tình huống này.
- **Chưa chạy được:** hành vi sau 15:30 hôm nay (phiên 18/12 chốt thật) vì chạy lúc 10:4x; chỉ mô phỏng bằng đồng hồ giả (B4).

## 5. Corporate action (mục 5)

Sự kiện thật trong cửa sổ của từng pick (events VND, `effectiveDate` trong (phiên vào, phiên định giá]):

| Mã | Sự kiện | Pick bị ảnh hưởng |
|---|---|---|
| HPG | cổ tức tiền 500đ ex 11/05; cổ phiếu 100:10 ex 25/05 | P16 |
| FPT | cổ tức tiền 1.000đ ex 27/11 | P02 (P07/P09 vào chính 27/11 = ngày ex nên **không** tính, đúng) |
| VCB | cổ tức tiền 450đ ex 23/07 | P17 |
| VNM | tiền 2.500đ ex 11/11 (trước entry P06 nên không tính); 1.500đ ex 17/12 | P06 |
| MWG | (không có trong các cửa sổ pick) | - |
| SSI | (không có trong cửa sổ; ex 17/08 trước cửa sổ) | - |

Cách engine xử lý (đúng thiết kế): provider đặt `actions_coverage=UNKNOWN`, `verified=False` → pick có sự kiện trong cửa sổ = `REVIEW_REQUIRED` (cờ `ACTION_UNVERIFIED`), mọi số return/excess bị giữ ("Cần xem xét corporate action…"). **6/17 pick (35%) rơi vào REVIEW**, trong đó 5 do cổ tức/cổ phiếu đã có sự kiện. Pick còn lại có cờ info `ACTIONS_COVERAGE_UNKNOWN`; `sync` ghi 6 cảnh báo cùng mã.

Kiểm chứng toán học bằng thử nghiệm **trong bộ nhớ** (không ghi DB, không mạng): đánh dấu sự kiện là đã xác minh rồi chạy engine.
- `PRICE_RETURN`: P16 HPG = 19.900×1,1/27.750 − 1 = **−21,1171%** (engine khớp; cổ tức tiền không điều chỉnh); các pick còn lại ra bằng return raw.
- `TOTAL_RETURN` + `CASH_HELD`: P16 (19.900×1,1+500)/27.750−1 = −19,3153%; P17 VCB (46.850+450)/59.800−1 = −20,9030%; P02 FPT (47.750+1.000)/57.900−1 = −15,8031%; P06 VNM (51.800+1.500)/53.600−1 = −0,5597% — **cả 4 khớp engine đến 6 chữ số**; cờ `BASIS_MISMATCH` xuất hiện đúng vì benchmark VNINDEX là chỉ số giá.
- Đối chiếu `adClose` của nguồn: tỷ lệ adClose/close nhảy đúng ngày ex của mọi sự kiện trên (HPG 11/05 và 25/05, FPT 27/11, VCB 23/07, VNM 11/11 và 17/12) → events khớp giá, nhưng không có sự kiện nào bị thiếu trong số 6 mã này (độ phủ tổng thể vẫn không cam kết).
- Lưu ý: return tham chiếu theo adClose (tái đầu tư) khác return CASH_HELD (VD FPT P02: −15,63% vs −15,80%), và cổ tức lớn đổi thứ hạng (VNM P06: raw −3,36% vs tổng −0,56%) → quyết định `return_basis` ảnh hưởng xếp hạng.
- Events không có `effectiveDate` (loại `schedDiv`, `schedIssue`, `updateListed`, một dòng `DIVIDEND` mới công bố): provider bỏ qua. Trong 6 mã này không ảnh hưởng, nhưng cổ tức đã công bố chưa có ngày ex sẽ không hiện.

## 6. Sàn (mục 6)

Provider **có** điền sàn: pick import để trống `exchange`; sau sync `securities.exchange` = HOSE cho cả 6 mã và `view.json` hiển thị HOSE (bảng `picks.exchange` giữ rỗng, engine lấy từ revision). Probe riêng provider: PVS → **HNX**, ACV → **UPCOM** (nhãn trả về đã đúng, qua `_floor` mới của B2). Mã sai (ZZZZ) → không có dữ liệu (sync báo `SECURITY_NO_DATA`). Chưa chạy HNX/UPCOM qua cả pipeline engine (chỉ probe provider).

## 7. Lỗi / bất thường (kèm cách tái hiện)

**B1 — CAO (engine/entry.py, đồng thời lỗi thiết kế lịch của provider): T6 chưa chốt bị coi như ngày nghỉ.** Lịch phiên suy ra từ VNINDEX chỉ gồm phiên đã chốt, nên khi hôm nay là T6 (hoặc nộp T7/CN khi T6 chưa chốt), `calendar.on_or_before(F)` lùi về T5 → entry = **close T5**, status `RESOLVED`, pick VALID hạng 3 với return 0%, lý do ghi "T6 không có phiên → lùi về 17/12". Engine không phân biệt "ngày nghỉ" với "chưa có dữ liệu". Với as-of 11/12 cùng lỗi làm câu lý do báo sai ngày ("Phiên vào 17/12 chưa tới"). Tái hiện nhanh, không mạng: `python <scratchpad>/e/repro_bug1.py` (lịch tới T5 17/12, pick nộp T7 19/12 → in `RESOLVED 2026-12-17 19900`). Tái hiện thật: chạy `sync` + `calculate` trước 15:30 vào một ngày T6 có pick nộp T6/T7/CN. Đề xuất: trong nhánh `PRIOR_FRIDAY_CLOSE`, nếu `F > limit` (limit = min(as_of, last_available)) → `PENDING` `ENTRY_NOT_REACHED` **trước** khi lùi phiên (chỉ coi F là ngày nghỉ khi F ≤ phiên cuối đã chốt); thêm test "T6 chưa chốt, nộp T7/CN/T6". Tác động thực tế: hằng tuần, mọi pick nộp T6–CN sẽ được tính bằng giá T5 cho tới khi T6 chốt và sync lại; mức độ nguy hiểm cao vì nó VALID, được xếp hạng. Cho tới khi sửa: chạy sync/calculate cho cuộc thi thật **sau 15:30 các ngày T6**.

**B2 — CAO (market_data/vnd_provider.py `_one_security`): `delistedDate` rác bị coi là hủy niêm yết.** `v4/stocks?q=code:SSI` trả `status: "listed"`, `listedDate: 2007-10-29`, **`delistedDate: 2007-10-15`** (trước cả ngày niêm yết). Provider đặt `delisted_on=2007-10-15` → engine gắn `DELISTING_UNVERIFIED` và `REVIEW_REQUIRED` cho **mọi pick SSI** (P05, P12) dù mã đang giao dịch bình thường. Tái hiện: `VndProvider(cache_mode="off").get_securities(["SSI"], date(2026,10,22), date(2026,12,17))["SSI"].delisted_on` → `2007-10-15`; hoặc `inspect --pick <SSI pick>` trong DB scratch. Đề xuất: bỏ qua `delistedDate` khi `status == "listed"`, hoặc khi `delistedDate <= listedDate`, hoặc khi vẫn còn dòng giá sau `delistedDate`.

**B3 — TRUNG BÌNH (thiết kế): không có đường xác minh corporate action.** Provider luôn `verified=False` và không có lệnh CLI nào đặt `verified`/`actions_coverage`, nên mọi pick có cổ tức/cổ phiếu trong cửa sổ không bao giờ ra số chính thức (chỉ `pick-resolve` có lý do, mà finalize loại khỏi bảng). Với dữ liệu thật mỗi mã thường có 1–3 sự kiện/năm → tỉ lệ REVIEW cao (35% ở bộ thử, VNM/FPT/HPG gần như luôn dính). Đề xuất: (a) tự xác minh khi adClose/close nhảy đúng ngày ex theo đúng tỉ lệ của sự kiện (kiểm chứng ở mục 5 cho 6/6 sự kiện), ghi nguồn "events + adClose cross-check"; hoặc (b) lệnh admin `actions-verify` có lý do + audit; (c) quyết định `return_basis` sớm vì quyết định này đổi thứ hạng (mục 5).

**B4 — TRUNG BÌNH (vnd_provider `_session_final`): phiên "hôm nay" chỉ được kiểm bằng đồng hồ, không kiểm `time` của dòng giá.** Với cache cũ (`prefer`/`offline`) tải lúc 10:43 rồi chạy lại sau 15:30, dòng giữa phiên (`time` 10:43, HPG 20.000 thay vì close cuối) được nhận là phiên đã chốt, cả cổ phiếu lẫn VNINDEX. Tái hiện: `python <scratchpad>/e/probe_clock.py` (offline, đồng hồ giả 16:00 → "HPG co bar 18/12: True 20000"). Đề xuất: chỉ nhận dòng của ngày hiện tại nếu `time` ≥ ~15:00 (dòng đã chốt có `time` ≈ 15:12) và với cache thì kiểm `retrieved_at` ≥ 15:30 VN; luôn dùng `cache_mode=write` cho lần tính chính thức.

**B5 — THẤP: `content_hash` nguồn không ổn định.** Hai lần tải liên tiếp trả `events` của MWG, SSI, VCB, VNM cùng tập dòng nhưng **khác thứ tự** (các dòng không có `effectiveDate`/cùng ngày) → `metadata()["content_hash"]` (băm theo thứ tự) khác dù dữ liệu như nhau; `data_revision` (băm ngữ nghĩa) thì ổn định. Đề xuất: chuẩn hóa thứ tự (sắp theo `id`) trước khi băm.

**B6 — THẤP: thông điệp lý do cho pick INELIGIBLE (P15)** ghi "T6 01/01/2027 không có phiên → lùi về phiên 17/12/2026" và `entry_session=17/12`: vô nghĩa vì lịch chỉ tới dữ liệu mới nhất (cùng gốc B1). Chỉ là hiển thị.

**Quan sát không phải lỗi:** (i) lịch từ VNINDEX không biết ngày nghỉ tương lai (đã ghi trong DATA_SOURCES); (ii) dòng cuối dchart của hôm nay cũng dở dang (đã loại đúng); (iii) sync dùng cửa sổ lùi 14 ngày theo từng mã (đã thấy `date:gte` sớm hơn ngày nộp sớm nhất 14 ngày); (iv) `PRICE_RETURN` không điều chỉnh cổ tức tiền (đúng định nghĩa, cần người dùng hiểu khi so với giá điều chỉnh của nguồn).

## 8. Không chạy được / chưa kiểm

- Phiên 18/12 sau 15:30 và phiên cuối thật 31/12 (as-of = end_date), nên chưa kiểm snapshot/finalize/export/publish trên dữ liệu thật.
- Tuần có thứ Sáu nghỉ trong 10–12/2026: **không tồn tại**; chỉ kiểm T6 nghỉ bằng dữ liệu 01/05/2026.
- IP ngoài Việt Nam, giới hạn tần suất khi gọi nhiều (chỉ 48 request tuần tự, trung bình ~4 request/giây tối đa), điều khoản sử dụng endpoint, độ phủ corporate action trên mã nhỏ/UPCOM/mã đổi tên/hủy niêm yết thật, `TOTAL_RETURN` với benchmark total return.
- HNX/UPCOM chỉ thử ở mức provider (không qua engine). Không chạy toàn bộ test suite (A2/B2 đang sửa code cùng lúc).

## 9. Khuyến nghị (theo thứ tự)

1. Sửa B1 (và thêm test) trước khi nhập pick thật; tạm thời chỉ sync/calculate sau 15:30 vào T6.
2. Sửa B2 (bỏ `delistedDate` rác) và thêm fixture SSI.
3. Chọn cơ chế B3 (tự xác minh bằng adClose hoặc lệnh admin) + chốt `return_basis`.
4. Sửa B4 (kiểm `time` dòng giá hôm nay), B5 (chuẩn hóa thứ tự trước khi băm).
5. Khi vận hành thật: `--cache-mode write`, giữ lại cache thô theo từng lần tính (hash đã có) để tái lập; dùng 1 lần `sync` cho tất cả mã (~1 s/mã tuần tự hiện tại; nếu quy mô hàng trăm mã nên cho gom nhóm theo ngày bắt đầu hoặc tăng `max_workers` nhẹ, vẫn giữ `pause`).

Script đã dùng (scratchpad, ngoài git): `verify_indep.py` (đối chiếu độc lập từ cache thô), `ca_experiment.py` (corporate action trong bộ nhớ), `probe_clock.py`, `probe_exch.py`, `repro_bug1.py`, `run_cli_logged.py` — thư mục `C:\Users\bomap\AppData\Local\Temp\claude\s\306260526176\scratchpad\e\`.
