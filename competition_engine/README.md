# Cuộc thi chọn cổ phiếu — engine, dữ liệu mẫu, tài liệu

Hệ thống ghi nhận các cổ phiếu Việt Nam do thành viên chọn ở những ngày khác nhau và đánh giá hiệu suất đến ngày kết thúc cuộc thi, có quy tắc rõ, kiểm toán được, tái lập được. **Không phải công cụ khuyến nghị mua bán.** Mặc định ở trạng thái **DRAFT**; chỉ có dữ liệu **DEMO tổng hợp** (năm 2030, mã AAA..III), **không có kết quả thật, không có bảng xếp hạng OFFICIAL**.

Tài liệu: [RULEBOOK](docs/RULEBOOK.md) (tham số + giá trị đề xuất) · [DATA_DICTIONARY](docs/DATA_DICTIONARY.md) · [DATA_SOURCES](docs/DATA_SOURCES.md) (kết quả thử API thật) · [ARCHITECTURE](docs/ARCHITECTURE.md) · [RUNBOOK](docs/RUNBOOK.md) · [RUNBOOK_REAL](docs/RUNBOOK_REAL.md) (chạy cuộc thi thật bằng script, cho người không rành kỹ thuật) · [DESIGN](DESIGN.md) (hợp đồng kỹ thuật) · [STATUS](STATUS.md).

## 1. Cài đặt (Windows, PowerShell, VS Code)

Yêu cầu: Python 3.12 trở lên (đã dùng 3.14), Git. Không cần cài server. Mở terminal PowerShell trong VS Code (Ctrl + phím backtick) tại thư mục repo:

```powershell
cd D:\Github\Repo-phan-tich-nganh\AI-dashboard-masterplan
python --version
python -m pip install pytest openpyxl     # pytest để chạy test; openpyxl chỉ cần cho import/export .xlsx (CSV không cần)
```

Mọi lệnh bên dưới chạy từ thư mục gốc repo. Xem danh sách lệnh: `python -m competition_engine --help`.

## 2. Chạy thử toàn bộ bằng dữ liệu demo (không cần dữ liệu thật)

```powershell
python -m competition_engine demo
python -m http.server 8000
```
Mở `http://localhost:8000/Cuoc-thi-chon-co-phieu/index.html` trong trình duyệt. Trang phải hiện nhãn **DEMO** nổi bật và trạng thái DRAFT/PROVISIONAL. `demo` tạo hai cuộc thi: `data/competition/demo/view.json` (tạm tính) và `data/competition/demo-final/view.json` (đã chốt, để xem giao diện snapshot khóa; chọn bằng `?c=demo-final`) (tổng hợp, xác định: chạy lại cho cùng kết quả). Tắt server bằng `Ctrl+C`. Kết quả kỳ vọng của từng ca xem [`sample/README.md`](sample/README.md).

## 3. Quy trình cho cuộc thi thật (từng bước)

DB nằm ở `competition_engine\var\competition.db` (gitignored; đổi bằng `--db` hoặc biến môi trường `COMPETITION_DB`). **Không commit dữ liệu thật.**

```powershell
# 1) Tạo DB
python -m competition_engine init-db

# 2) Tạo cuộc thi: năm phải ghi rõ, không mặc định
python -m competition_engine create-competition --name "Ten cuoc thi" --year <NAM> --start-date <YYYY-MM-DD> --end-date <YYYY-MM-DD> --deadline <YYYY-MM-DD> --benchmark VNINDEX --id cuoc-thi-<NAM>

# 3) Luật: tạo bản nháp, xem lại RULEBOOK, ghi đè tham số cần, rồi DUYỆT (chỉ sau khi admin xác nhận thể lệ gốc)
python -m competition_engine rules-draft -c cuoc-thi-<NAM> --set entry_policy=PRIOR_FRIDAY_CLOSE --set ranking_metric=RAW_RETURN
python -m competition_engine rules-approve -c cuoc-thi-<NAM> --version 1 --by "Ten admin" --reason "Theo the le ngay ..."

# 4) Import danh sách pick (CSV hoặc XLSX): xem trước, xử lý dòng cần review, rồi commit
python -m competition_engine import-preview -c cuoc-thi-<NAM> duong\dan\picks.csv --create-members-by-name --rows
python -m competition_engine import-commit <import_id>
#    File kết quả form khảo sát (SN / Submitted on / Respondents / "Bạn muốn chọn cổ phiếu…") nhập thẳng: 1 dòng -> N pick, xem docs\RUNBOOK.md mục 2b

# 5) Đồng bộ giá: CSV (luôn dùng được) hoặc API VND (Widata)
python -m competition_engine sync -c cuoc-thi-<NAM> --provider csv --data-dir duong\dan\thu_muc_csv
python -m competition_engine sync -c cuoc-thi-<NAM> --provider vnd --cache-dir competition_engine\var\market_cache\vnd --cache-mode write

# 6) Tính, xem, xuất bản
python -m competition_engine calculate -c cuoc-thi-<NAM>
python -m competition_engine inspect -c cuoc-thi-<NAM>
python -m competition_engine publish -c cuoc-thi-<NAM> --include-real    # chỉ khi chủ ý đưa dữ liệu thật lên site

# 7) Kết thúc kỳ: kiểm điều kiện, khóa snapshot official, xuất file, kiểm manifest
python -m competition_engine finalize -c cuoc-thi-<NAM> --check
python -m competition_engine finalize -c cuoc-thi-<NAM> --reason "Chot ket qua"
python -m competition_engine export -c cuoc-thi-<NAM> --format zip --out competition_engine\var\exports
python -m competition_engine verify -c cuoc-thi-<NAM>
```
Tên cờ chính xác có thể đổi: dùng `python -m competition_engine <lệnh> --help`. File CSV của provider `csv` gồm `market.csv`, `benchmark.csv`, `corporate_actions.csv` (tùy chọn), `calendar.csv` (tùy chọn): định dạng trong [DATA_DICTIONARY](docs/DATA_DICTIONARY.md). Giá phải là **VND/cổ phiếu**.

**Sao lưu** (làm trước mỗi lần finalize/correct và định kỳ):
```powershell
Copy-Item -Recurse competition_engine\var "D:\Backup\competition_var_$(Get-Date -Format yyyyMMdd_HHmm)"
```

**Test:**
```powershell
python -m pytest competition_engine/tests -q                        # toàn bộ
python -m pytest competition_engine/tests/test_market_data*.py -q   # riêng lớp dữ liệu thị trường
```

### 3b. Cách nhanh cho cuộc thi THẬT: script PowerShell (`scripts\`)

Hướng dẫn từng bước: [docs/RUNBOOK_REAL.md](docs/RUNBOOK_REAL.md). Dữ liệu thật **không bao giờ** commit: DB/file import/log/export nằm ở `competition_engine\var\` và dữ liệu cho trang xem nằm ở `data\competition\_real\` (cả hai gitignored); xem bằng `Cuoc-thi-chon-co-phieu/index.html?base=_real` qua `serve_local.ps1`.

```powershell
competition_engine\scripts\setup_real.ps1                       # DB + cuộc thi từ sample\rules_2026_draft.json + luật NHÁP (không tự duyệt)
competition_engine\scripts\import_survey.ps1 -File competition_engine\var\input\form.xlsx -DateFormat dmy -CreateMembersByName   # chỉ xem trước, in lệnh import-commit
competition_engine\scripts\daily_update.ps1 -Force              # sync Widata/VND -> calculate -> publish ra data\competition\_real
competition_engine\scripts\serve_local.ps1                      # http://localhost:8000/Cuoc-thi-chon-co-phieu/index.html?base=_real
competition_engine\scripts\backup.ps1                           # sao lưu var\ có dấu thời gian
competition_engine\scripts\finalize_real.ps1                    # CHỈ kiểm điều kiện chốt; finalize thật phải gõ tay
```
`setup_real`, `daily_update`, `backup` có `-WhatIf` (chỉ in việc sẽ làm); `setup_real`, `import_survey`, `daily_update`, `finalize_real` có `-DbPath <file>` (DB khác để thử). `daily_update.ps1` bỏ qua cuối tuần/trước 15:45 giờ VN/sau ngày kết thúc (hẹn bằng Task Scheduler lúc 16:00, mẫu lệnh trong RUNBOOK_REAL).

## 4. Trạng thái: đã làm / chỉ demo / chưa xác nhận

**Đã làm và có test:**
- Engine tính hiệu suất thuần (`engine/`): phiên vào, split/thưởng/cổ tức, benchmark cùng cửa sổ, dense rank, thành viên.
- Lớp dữ liệu thị trường (`market_data/`): CSV provider, provider API VND (Widata), lịch phiên, kiểm tra chất lượng, đồng bộ theo cửa sổ tối thiểu, `data_revision`.
- Lưu trữ SQLite, import preview/commit idempotent, snapshot bất biến, export, publish, CLI (xem `STATUS.md` của Agent B).
- Trang `Cuoc-thi-chon-co-phieu/` (xem `STATUS.md` của Agent C).

**Chỉ là demo (không phải dữ liệu thật):** toàn bộ `sample/`, `data/competition/demo/` và `data/competition/demo-final/`: mã AAA..III, giá giả, chỉ số `DEMOINDEX`, năm 2030, thành viên "A..E (DEMO)".

**Chưa xác nhận / chưa làm:**
- Thể lệ gốc của cuộc thi, **năm thi thật**, `entry_policy`, chỉ số xếp hạng, ngưỡng stale... (mọi tham số trong RULEBOOK đều là đề xuất, "cần admin xác nhận").
- API VND đã **thử thật ngày 18/12/2026 và truy cập được**, nhưng là endpoint không có tài liệu/SLA, **điều khoản sử dụng chưa xác minh**, độ phủ corporate action không cam kết, không có cờ tạm ngừng giao dịch, chưa thử từ máy chủ khác. Không khẳng định "live" hay "official".
- Xác thực/phân quyền (hiện là CLI cục bộ một admin), lập lịch tự động, portfolio NAV thật, NEXT_SESSION_OPEN, gắn vào trang tổng fisc.vn.
- Kiểm thử trình duyệt thật của trang giao diện (nếu chưa ghi trong STATUS của Agent C thì coi là chưa làm).

## 5. Việc người dùng cần làm tiếp
1. **Xác nhận thể lệ gốc** (ghi quyết định vào rule version): tên, năm thi, ngày bắt đầu/hạn nộp/kết thúc, sàn được phép, chỉ số xếp hạng, cách tính thành viên.
2. **Chốt năm thi thật** (không mặc định năm hiện tại; demo dùng 2030 để không nhầm).
3. **Chốt `entry_policy`**: thể lệ thật là `PRIOR_FRIDAY_CLOSE` (giá đóng cửa T6 gần nhất không muộn hơn ngày nộp (nộp T6 → chính T6; T7 trở đi → T6 vừa qua), người dùng chốt 18/12/2026; demo vẫn dùng `NEXT_SESSION_CLOSE`) và `return_basis` (đề xuất `PRICE_RETURN`).
4. **Chốt nguồn giá**: chấp nhận Widata/VND hay dùng CSV do admin cấp; nếu OFFICIAL thì ai xác nhận độ phủ corporate action. Xem `docs/DATA_SOURCES.md`.
5. Cung cấp danh sách pick thật (CSV/XLSX, cột như `docs/DATA_DICTIONARY.md`; ngày ISO hoặc dd/mm/yyyy), và ánh xạ `member_id` ổn định.
6. Chạy quy trình ở mục 3 trên bản sao dữ liệu thật, xử lý mọi pick PENDING/REVIEW (có lý do), rà `data_quality`, sao lưu, rồi mới finalize.
