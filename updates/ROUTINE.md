# Claude routine: xử lý hàng chờ cập nhật

**Một quy trình chung cho mọi routine** (từ 14/12/2026). Routine trên claude.ai chỉ khác nhau ở hai tham số ghi trong prompt: `TIERS` (nhóm việc) và `TAKE` (số đơn vị mỗi lượt). Sửa cách làm thì sửa file này (có lịch sử, có review), **không sửa prompt routine**. Hàng chờ dài ra thì **thêm giờ chạy** cho routine (hoặc thêm một routine cùng prompt), không đổi quy trình.

| Routine | Giờ | TIERS | TAKE |
|---|---|---|---|
| Wi hằng ngày | 09:00 T2–T6 | `B` | 4 ngành |
| Tài liệu + insight | 13:00 T2–T6 | `C,D` | 10 mục |

Đơn vị: các mục Wi của một ngành (`<ngành>.wi.*`) là **một** đơn vị; mục khác mỗi mục một đơn vị. Widata chỉ giữ một kết nối mỗi tài khoản: routine dùng Wi không chạy trùng giờ nhau.

Việc không cần Claude không nằm ở đây: nhóm A (nguồn công khai) chạy bằng GitLab CI 07:30 và 15:30 (`.gitlab-ci.yml`, lịch theo `updates/registry.json`); nguồn chỉ mở từ IP Việt Nam chạy trên máy chạy CI ở Hà Nội và launchd `com.finsuccess.sector.vn-runner` (`scripts/hydro_capture_run.sh`).

Người dùng cho phép tự publish (06/10/2026); mọi thay đổi phải qua kiểm tra dưới đây.

## 1. Chuẩn bị

1. Làm ngay trong thư mục repo của phiên (`$CLAUDE_PROJECT_DIR`), **không clone thêm bản khác**: hook `.claude/settings.json` lưu kết quả Wi vào thư mục này. Đổi nó sang GitLab (không in token):
   `git remote set-url origin "https://oauth2:${GITLAB_TOKEN}@gitlab.fisc.vn/finsuccess/AI-dashboard-masterplan.git" && git fetch -q origin main && git checkout -q -B main origin/main`
   Lỗi xác thực/mạng GitLab → dừng và báo, không quay về GitHub (GitHub chỉ là bản sao, `main` khóa).
2. Đọc `AGENTS.md`, `DASHBOARD_WORKFLOW.md` §2, §5, §12, §16 và mục "Quy tắc của người dùng" cuối file này.
3. `python3 scripts/update_scheduler.py --queue --tiers <TIERS> --take <TAKE>` → phần việc của lượt này (dòng cuối stderr cho biết hàng chờ còn bao nhiêu). Rỗng thì **dừng, không commit**.

## Vòng làm việc

Làm **hết** phần việc của lượt theo đúng thứ tự in ra; không dừng sớm vì "còn nhiều" — phần còn lại là việc của lượt sau, đã nằm trong hàng chờ. Xong **mỗi đơn vị** thì lưu ngay (§3 bước 5, không cần chạy cả bộ test nếu chỉ đổi `updates/`), để phiên đứt giữa chừng không mất việc đã làm. Đơn vị lỗi → `--fail` kèm lý do rồi làm đơn vị tiếp theo.

## 2. Xử lý từng mục

Mỗi mục có `where` (trang + card), `source`, `how`, `gates`, `signals` (tài liệu mới watcher thấy), `reasons`.

Thứ tự đã sắp sẵn: B → C → D, mục chưa thử trước mục đã lỗi, mục tới hạn (lịch, tín hiệu) trước mục "lần đầu rà soát", mục cũ trước. Mục có `"claude": false` trong registry do GitLab CI tự làm, không vào hàng chờ. Mục ngoài phần việc của lượt cứ để trong hàng chờ, không `--fail`.

**B · Wi (Bank).** Không chép tay số Wi. Từ 26/10/2026 mọi ngành được dùng WiMCP (bỏ lệnh cấm ngoài Bank 16/10/2026); các mục `*.public.*` vẫn là nhóm A.
1. `python3 scripts/wi_ingest.py plan <id mục>` in danh sách lệnh WiMCP cần gọi.
2. Gọi **đúng từng lệnh**: cùng tool, `action`, `indicator_id`/`endpoint_name`/`filters`/`indicator_code`, `from_time` không muộn hơn plan. Hook `scripts/wi_capture.py` tự lưu nguyên văn kết quả vào `data/raw/wi/.inbox/`.
3. `python3 scripts/wi_ingest.py ingest <id mục>`: ghép kết quả vào từng file, đối chiếu kỳ chồng lấn, ghi Wi sửa số vào `revisions`. File báo "lỗi" hoặc "thiếu kết quả" giữ nguyên số cũ; gọi lại lệnh đó một lần, vẫn lỗi thì ghi vào `--fail`.
4. File tin tức (`news_bank_*.json`, "bỏ qua" trong plan): thay bằng 25 CBTT + 11 ai_news mới nhất theo đúng cấu trúc cũ.
5. `python3 scripts/build_bank_wi.py --checked-at <ISO hiện tại>` và `python3 -m unittest tests/test_bank_wi.py tests/test_wi_ingest.py`.

**B · Wi các ngành khác (`<ngành>.wi.*`), lấy phần mới.** Không dùng `wi_ingest.py`. Mỗi ngành:
1. `python3 scripts/wi_delta.py plan <ngành>` → danh sách lệnh. `mode: delta` chỉ lấy từ kỳ cuối đã lưu lùi lại vài kỳ (để bắt số Wi sửa); `mode: full` là lần đầu hoặc lệnh dạng bảng.
2. Gọi **đúng từng lệnh** như plan in ra (cùng tool, mọi tham số). Hook tự lưu kết quả.
3. `python3 scripts/wi_delta.py merge <ngành>` → ghép vào kho `data/raw/wi/_archive/<ngành>/` (commit kho này), ghi số Wi sửa vào `revisions`.
4. `python3 scripts/build_<ngành>_wi.py`. Đóng từng mục `<ngành>.wi.*` bằng `--done` kèm kỳ mới nhất; Wi sửa số đáng kể thì nêu trong ghi chú.
5. Sau ngành cuối của lượt: `python3 scripts/build_sector_public.py` **một lần** (chạy ~8 phút, chạy nền rồi chờ), vì nó dựng lại mọi ngành.
Nguồn gốc luôn ưu tiên; Wi chỉ lấp chuỗi nguồn gốc không có (`wi_filled` trong bundle). Mục Wi không có contract (vd `port.wi.portwatch`) làm theo trường `how`.

**C · Tài liệu.** Mở tài liệu trong `signals` (hoặc `source`), xác nhận kỳ dữ liệu và đơn vị, rồi sửa số trong `where.page`, đúng card `where.blocks`: mảng dữ liệu của chart trong script cuối trang, bảng dữ liệu, link nguồn bấm được kèm ngày công bố, và ngày "Kiểm tra" ở dòng cadence. Watcher báo nhầm hoặc tài liệu không có số mới → `--done --nochange` kèm ghi chú, không sửa trang (lịch mục đó tự giãn: tuần → 2 tuần → 4 tuần, tối đa x8; tín hiệu mới đưa về lịch gốc). Link `news.google.com` là link chuyển hướng: tìm bài gốc bằng WebSearch theo đúng tiêu đề rồi đọc bài gốc. `sbv.gov.vn` chặn máy chủ cloud: tìm văn bản NHNN trên `vanban.chinhphu.vn` hoặc `thuvienphapluat.vn`. Vẫn không truy cập được nguồn (403, chặn mạng) → `--fail` ghi rõ tên miền.

**D · Lời bình AI (insight).** Mục D chỉ vào hàng chờ khi số nền đổi vượt ngưỡng (`material` trong registry, vd Brent ±5%, cán cân STEO ±0,5 triệu thùng/ngày); `reasons` ghi số cũ → số mới. Khi `--done`, scheduler tự lưu mốc số để lần sau so. Đọc lại số liệu nền đã đổi. Cập nhật con số và nhận định bị thay đổi, đổi dấu "AI viết dd/mm/yyyy". Không bao giờ sửa phần analyst (`.analyst-input`, `data-update-kind="analyst"`). Kết luận không đổi → chỉ cập nhật số; không có gì đổi → `--done --nochange` kèm ghi chú.

**Luật chung:** không bịa, không nội suy, thiếu thì để trống và ghi hạn chế; phân biệt kỳ quan sát, ngày công bố, ngày kiểm; nguồn phải là link bấm được; ít chữ, số nổi bật. Không chắc số đúng → `--fail` với lý do, để người dùng xem.

**Bằng chứng tài liệu (mọi lượt thứ Hai).** Số tài liệu mới hoặc sửa phải thêm/cập nhật dòng trong `data/<ngành>/evidence.json` với đoạn văn gốc đã mở (không dùng đoạn trích tìm kiếm). Chạy `python3 scripts/check_evidence.py --fetch`; mục nào `unreachable` hoặc `quote_changed` thì mở lại nguồn, sửa số hoặc ghi hạn chế, và nêu trong `routine-notify.txt`.

## 3. Kết thúc

1. `python3 -m unittest discover -s tests && node tests/data-math.test.cjs && node tests/financial-comparison.test.cjs`. Test lỗi → hoàn tác thay đổi của mục gây lỗi, `--fail` mục đó.
2. Cuối lượt, có sửa trang hoặc dữ liệu → `python3 scripts/prepare_release.py --version $(date -u +%Y%m%dT%H%M%SZ)`.
3. Đóng từng mục: `python3 scripts/update_scheduler.py --done ID --note "<số mới + kỳ>"` (thêm `--nochange` nếu kiểm xong mà không có gì mới) hoặc `--fail ID --note "<lý do>"`.
4. `python3 scripts/update_scheduler.py --health` → dòng "Hàng chờ: …" và các dòng 📈 (nếu vượt ngưỡng). Ghi đè `updates/routine-notify.txt` (tối đa 10 dòng), dòng đầu: `Lượt <TIERS> dd/mm: xong X/Y, hàng chờ còn Z`, tiếp theo chép nguyên các dòng 📈 (nếu có), sau đó: mục nào cập nhật số gì cho kỳ nào, Wi sửa số đáng chú ý, mục nào lỗi, và câu "Chưa kiểm giao diện bằng trình duyệt" nếu không có trình duyệt. Không dùng Zalo/Telegram. Gửi thông báo đẩy (PushNotification) khi: có dòng 📈 (người dùng cần thêm giờ chạy), có mục lỗi, hoặc `updates/last-run.md` có mục "Cảnh báo"/"Thông báo CI" mới từ lượt CI gần nhất (nguồn chuyển sang lỗi, phục hồi) — chép nguyên các dòng đó, tối đa 6 dòng.
5. `git add` dữ liệu, trang, `updates/`, `data/raw/wi/_archive/` (không add `data/raw/wi/.inbox/`); commit `Routine: cập nhật <ids>` (kèm dòng Co-Authored-By của Claude); `git pull --rebase --autostash origin main`; `git push origin HEAD:main`. GitLab tự dựng Pages và đẩy bản sao sang GitHub.

## Quy tắc của người dùng (bản rút gọn từ memory)

- Dashboard ngành ưu tiên dữ liệu thị trường mới nhất; số BCTC/doanh nghiệp chỉ cập nhật khi người dùng nhắn — routine không tự đi tìm BCTC.

- Màu và font theo FinSuccess (`DESIGN_RULES.md`, `assets/fin-success-theme.css`, style fisc.vn); không thêm màu ngoài token.
- Nguồn dưới mỗi chart/bảng/số là link bấm được tới đúng trang hoặc file gốc; không có URL thì ghi tên file nội bộ, tuyệt đối không bịa link.
- Ít chữ, dễ nắm key: không viết điều đã thấy trên chart; con số và cụm ý chính in đậm/đổi màu (`ResearchLayout.emphasize()`, `<mark class="key-phrase">`); so với kỳ trước thì kẻ bảng Trước/Sau (`.compare-table`). Nhãn lời bình ghi đúng "Phân tích AI ngày dd/mm/yyyy".
- Giữ thứ tự tab chuẩn (Tổng quan → Cung–Cầu → Giá–Chi phí–Margin → Policy/Trade/Tax → Key players → tab riêng); nội dung một chủ đề nằm trong dropdown của chủ đề đó; không đổi bố cục khi chỉ cập nhật số.
