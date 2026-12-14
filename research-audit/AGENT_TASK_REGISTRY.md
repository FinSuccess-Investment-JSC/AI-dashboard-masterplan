# AGENT TASK REGISTRY

Môi trường: Claude Code Workflow (subagent thật, tối đa 14 chạy đồng thời/workflow), model Sonnet cho agent (memory người dùng: ưu tiên giá/hiệu năng). Điều phối viên: main session (Opus).

## Đợt 1 — Baseline (chỉ đọc) · run `wf_eb3aeeb4-c86`

| Agent | Vai trò (theo §3.3) | Ghi được |
|---|---|---|
| manifest | Chart Preservation Agent | `scripts/research_audit/`, `research-audit/CHART_MANIFEST_BEFORE.json` |
| quant | Quantitative Research + Financial Methodology | `QUANT_METHODOLOGY_AUDIT.draft.md`, `quant.findings.json` |
| terms | Cross-sector Integration + Industry Cycle | `CROSS_SECTOR_TERMS.draft.md`, `terms.findings.json` |
| ssot | Data Consistency | `DATA_CONSISTENCY_AUDIT.draft.md`, `ssot.findings.json` |
| linkdesign | Technical lead liên kết Chu kỳ↔Bức tranh | `LINK_DESIGN.md` |
| audit:<Trang> ×31 | Sector Research Agent (Economic Logic, Investment Insight, Content, Visualization trong phạm vi ngành) — Điện chia 2 (Bức tranh/Tài chính và Chu kỳ/backtest) | `sectors/<Trang>.audit.json`, `sectors/<Trang>.md` |

Trang: Dien (×2), Dau-khi, Sugar, Bank, Chung-khoan, Bat-dong-san, Bat-dong-san-KCN, Det-may, Cang-bien, Nong-nghiep, Thuy-san, Ca-tra, Tom, Van-tai-bien, Thep, Xay-dung (+Dau-tu-cong), Vat-lieu-xay-dung, Nhua, Bao-hiem, Ban-le, Chan-nuoi, Hang-khong, Sua, Bia, O-to-xe-may, Duoc, Phan-bon, Xut-clo, Vien-thong, Cao-su.

## Đợt 2 — Triển khai · run `wf_8b3346ec-420` (ngắt do hạn mức 5 giờ, 28/55 xong) + `wf_e03f608e-fba` (tiếp nối, 35/35)

| Agent | Vai trò | Sở hữu |
|---|---|---|
| shared:cyclelink | Technical lead liên kết + Visualization (nhãn chu kỳ) | assets/cycle-link.js, sector-cycle*, power-cycle.js/css, builder (source_chart), sync/merge scripts |
| shared:quant | Quantitative Research + Financial Methodology | scripts/valuation_*, sector_cycle_research.py, data/valuation-backtest, valuation-backtest.js |
| shared:si | Cross-sector Integration | Sector-Intelligence/**, build_sector_intel.py, GLOSSARY |
| fix:<Trang> ×30 | Sector implementation (Data consistency, Economic logic, Content optimization trong phạm vi ngành) | <Trang>/ (trừ file dùng chung), cycle_configs/<key>.py, data riêng ngành |
| redteam:<Trang> ×30 | Red Team độc lập (Equity / Quant / PM) | chỉ đọc, ghi redteam/<Trang>.md |
| rework:<Trang> | Sửa theo Red Team | 0 lần (30/30 pass) |

Điều phối viên: gộp seafood, build lại 25 cấu hình, research, regression manifest, sửa verdict sign_only, commit, tài liệu.
