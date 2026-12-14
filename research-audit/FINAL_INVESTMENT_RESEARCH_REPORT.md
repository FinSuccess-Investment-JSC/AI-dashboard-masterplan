# FINAL INVESTMENT RESEARCH REPORT — Research Audit 12/2026

Nhánh `research-audit-2026-12` (worktree `wt-research-audit`, từ origin/main 8de77263a). 3 workflow, 126 lượt agent (Sonnet), điều phối: main session. Chi tiết: `sectors/<Trang>.audit.json|.md` (đợt 1), `sectors/<Trang>.changes.md` (đợt 2), `redteam/`, `content/`, `mapping/`.

## 1. Kết quả chính

1. **Không mất chart**: 2.993 → 3.005 chart, 7.916 → 7.960 dataset; mọi khác biệt đã đối chiếu (`REGRESSION_TEST_REPORT.md`).
2. **Chu kỳ ngành ↔ Bức tranh ngành liên kết hai chiều**: 141/176 chỉ báo của 25 ngành + 8/14 của Điện trỏ về chart gốc cùng chuỗi; deep link, Back/Forward giữ nguyên (`INDUSTRY_CYCLE_INTEGRATION.md`).
3. **Phương pháp định lượng trung thực hơn (vbt-3.1)**: p-value cũ cho quan sát chồng lấn có sai số loại I 17–44% (mô phỏng H0). Sau sửa: ô "supported" của backtest pha 30 → 0, walk-forward 50 → 4. Mô hình có pha chu kỳ trước đây không bao giờ được fit (lỗi thứ tự pipeline) nay được fit. Excess return đổi sang giá cả hai phía (trước: tổng lợi suất ngành trừ VN-Index giá, lệch 0,1–3,4 đ.p./6 tháng về phía ngành). 0/28 nguồn định giá đạt mức bằng chứng validated — **không có vùng định giá nào được chứng minh dự báo lợi suất**; màu vùng chuyển trung tính (`QUANT_METHODOLOGY_AUDIT.md`).
4. **Thuật ngữ thống nhất**: `GLOSSARY.md` (11 thuật ngữ); nhãn UI khớp công thức thật ở tab Chu kỳ và Sector Intelligence.
5. **Sửa số liệu sai có căn cứ (P0)**, ví dụ: Bán lẻ khách quốc tế gãy thang 1000× (làm g3 +132.000%, kiểm định giả corr 0,36 → 0,05); tiền gửi dân cư YoY +46,6% do NHNN đổi phương pháp → +13,0% cùng cơ sở; PNJ Q2/2026 −283 (sơ bộ) → −739 (soát xét); Bia không thuộc diện giảm 2% VAT; Xút-clo đảo mã LNST mẹ/hợp nhất; Ô tô LNST đại lý TTM 333,7 → 192,5 tỷ (cổ đông mẹ); BĐS giao dịch Q3 trùng số 2023/2024; Xây dựng vốn NSNN địa phương vẽ 0 → 63,1/72,6 nghìn tỷ; Vận tải biển "gấp 5 lần" → 3,9 lần tính động; Chăn nuôi khô đậu 488 → 450 USD/t (khớp Pink Sheet).
6. **Số cứng → số động**: nhiều câu insight/catalyst/KPI chuyển sang đọc từ data (Cảng, Vận tải biển, Dệt may, Đường, Nông nghiệp, Hàng không, Sữa, Bảo hiểm, Dược…), tránh lỗi thời khi dữ liệu cập nhật.

## 2. Scorecard (thang 100; agent ngành tự chấm theo 7 tiêu chí kèm bằng chứng trong `changes.md`, đã qua Red Team, chưa chấm lại độc lập)

| Trang | Trước | Sau | | Trang | Trước | Sau |
|---|---:|---:|---|---|---:|---:|
| Hàng không | 51 | 67 | | Dầu khí | 57 | 66 |
| Vận tải biển | 56 | 67 | | Bán lẻ | 55 | 66 |
| Chăn nuôi | 57 | 68 | | Sữa | 57 | 65 |
| Dược | 48 | 63 | | Bia | 54 | 64 |
| Cảng biển | 45 | 57 | | Điện | 59 | 63 |
| Đường | 53 | 62 | | Phân bón | 58 | 63 |
| Ô tô – Xe máy | 52 | 62 | | BĐS | 56 | 62 |
| VLXD | 52 | 62 | | BĐS KCN | 55 | 62 |
| Xây dựng | 53 | 61 | | Dệt may | 54 | 61 |
| Thép | 51 | 60 | | Cao su | 58 | 60 |
| Cá tra | 55 | 59 | | Nhựa | 52 | 58 |
| Tôm | 53 | 58 | | Thủy sản (trang chọn) | 57 | 57 |
| Nông nghiệp | 50 | 55 | | Viễn thông | 50 | 55 |
| Ngân hàng | 47 | 55 | | Xút-clo | 51 | 53 |
| Bảo hiểm | 38 | 47 | | Chứng khoán (iframe) | 26 | 26 |
| **Trung bình** | **52,7** | **60,5** | | | | |

Điểm thấp còn lại chủ yếu do: (a) CONFLICT dữ liệu chờ chọn nguồn, (b) bằng chứng định lượng yếu (thật, không phải lỗi), (c) trang iframe ngoài repo.

## 3. Trả lời 7 câu hỏi nhà đầu tư — hiện trạng

| Câu hỏi | Đáp ứng | Ghi chú |
|---|---|---|
| 1–2. Điều gì đang diễn ra, biến số nào thay đổi | Tốt | Bức tranh ngành + chỉ báo chu kỳ có kỳ cuối, cờ "cũ" |
| 3. Ngành ở đâu trong chu kỳ | Khá | Pha vận hành theo deadband; Điện khác chuẩn (T03) |
| 4. Tác động lợi nhuận | Khá | validation chỉ báo → doanh thu/LNST/biên; nhiều ô "yếu"/"chưa đủ" |
| 5. Thị trường đã phản ánh chưa | Trung bình | Rổ giá vs VN-Index giá đã cùng cơ sở; RS ở Sector Intelligence (tuần) tách khỏi pha vận hành |
| 6. Lịch sử ủng hộ hay phủ định | Trung thực | Kết quả âm/chưa đủ được giữ nguyên và hiển thị |
| 7. Rủi ro làm luận điểm sai | Trung bình | Cảnh báo phương pháp, CONFLICT ghi trên chart; luận điểm sector-assessment chờ người dùng duyệt |

## 4. Đã ghi nhận, chưa làm (196 mục, `HANDOFF_BACKLOG.md`)

Ưu tiên vòng sau: chart chỉ dựng khi mở tab (Thép, VLXD) cần `dynamic: true`; nhãn T05/T08/T12/T13 cho `power-cycle.js` của Điện; vài khối bị `research-layout.js` gỡ khỏi DOM nên sửa số không hiển thị (Dược duoc-60, VLXD hero); `build_sector_smoothing_backtest.py` còn nhãn "price-return"; survivorship rổ mã chỉ rà hệ thống cho Điện (Q-07).

## 5. Cần người dùng quyết

1. **CONFLICT nguồn** (giữ số gốc tới khi chọn): Brent (5 phiên bản, lệch tới 16,6 USD), BDTI/BCTI 2025-01, khô đậu IMF 488 vs CBOT 384, GSO vs EVN sản lượng điện, JKM ICE vs Yahoo, crack gasoil 0,001%S vs 0,05%S và Dubai KNOC vs Pink Sheet, NSNN public vs Wi, CBRE Q3/2026 và FDI 2023 (KCN), TPCP 10N HNX vs Wi, LNST VTO/PVT, SGP/DVP kế hoạch, MPC doanh thu quý.
2. **Điện T03**: giữ ngưỡng pha cố định 1% hay chuyển sang deadband MAD như 25 ngành.
3. **Sector Intelligence**: đổi excess từ tỷ số sang hiệu điểm % (cần dựng lại toàn bộ backtest SI).
4. **Luận điểm sector-assessment / catalyst** (Dệt may, KCN, Cảng): cần người duyệt nội dung.
5. **Ngân hàng, Bảo hiểm, Chứng khoán**: nguồn chân lý là iframe Vercel hay trang trong repo; tab Chu kỳ cho các trang này.
6. Tiêu chí khóa bằng chứng (δ, d, π_max của SPEC v2) vẫn `criteria_locked: false`.

## 6. Hạn chế

- Không thu thập dữ liệu mới; mọi CONFLICT giữ nguyên. Free-float/rổ mã không point-in-time; benchmark chỉ có VN-Index giá.
- QA trình duyệt: Playwright tự động mọi trang (manifest) + kiểm tương tác ở 3 trang (Thép, Cảng, Điện); chưa duyệt bằng mắt toàn bộ 30 trang sau release. Trang iframe Vercel không đo được.
- Scorecard do agent tự chấm.
