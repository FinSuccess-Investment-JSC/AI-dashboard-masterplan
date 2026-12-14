# Research Audit 12/2026 — Master plan

Nhiệm vụ: tổng kiểm toán chất lượng nghiên cứu đầu tư toàn FISC Terminal (nhất quán dữ liệu, logic kinh tế, liên kết Bức tranh ngành × Chu kỳ ngành, phương pháp backtest/định giá, tinh gọn chữ). Không xóa chart, không đổi design language, không thu thập dữ liệu mới.

- Worktree: `D:/Github/Repo-phan-tich-nganh/wt-research-audit`, nhánh `research-audit-2026-12` từ `origin/main` 8de77263a (10/12/2026).
- Thư mục làm việc chính có ~177 file sửa dở của phiên khác (nhánh `kinh-gach-tab05`, chậm 916 commit) → không đụng.
- Điều phối: main session. Agent (Sonnet) không chạy git; điều phối viên commit theo nhóm nhỏ, rebase origin/main, MR trên GitLab, không merge main khi chưa duyệt.

## Các đợt

| Đợt | Nội dung | Đầu ra |
|---|---|---|
| 1 Baseline (chỉ đọc) | Manifest runtime (Playwright) mọi trang/tab/sub-tab; audit từng ngành (31 agent); 4 agent chuyên môn: quant, thuật ngữ liên ngành, single-source-of-truth, thiết kế liên kết Chu kỳ↔Bức tranh | `CHART_MANIFEST_BEFORE.json`, `sectors/*.audit.json/.md`, `*.draft.md`, `LINK_DESIGN.md` |
| 2 Hạ tầng dùng chung | Cơ chế traceability (`indicators[].source_chart`), điều hướng 2 chiều, sửa engine (bug có căn cứ) | assets/sector-cycle*, builder, tests |
| 3 Triển khai theo ngành | Mỗi ngành: mapping chỉ báo→chart gốc, sửa P0/P1 auto_fixable, tinh gọn chữ có log | `scripts/cycle_configs/<key>.py`, `data/cycle/<key>.*`, trang ngành |
| 4 Red team | Equity / Quant / PM review độc lập mỗi ngành | `RED_TEAM_FINDINGS.md` |
| 5 Regression | Manifest sau, so trước/sau, pytest + node tests, Playwright 1440/390 | `CHART_MANIFEST_AFTER.json`, `REGRESSION_TEST_REPORT.md` |
| 6 Tổng hợp | Scorecard trước/sau, báo cáo cuối | `FINAL_INVESTMENT_RESEARCH_REPORT.md` |

## Quy tắc cứng (tóm tắt)
- Không xóa/ẩn/gộp chart, không bỏ series, không rút lịch sử, không bỏ filter/legend/tooltip.
- Không dữ liệu mới, không mock; derived metric phải có công thức minh bạch.
- Thiếu = null (không 0, không nội suy). Mâu thuẫn không có căn cứ → ghi CONFLICT, giữ bản gốc.
- Không sửa cấu trúc tab của ngành (memory "mỗi ngành gói riêng"). Mọi chữ/bảng bị tinh gọn ghi vào `CONTENT_REMOVAL_LOG.md`.
