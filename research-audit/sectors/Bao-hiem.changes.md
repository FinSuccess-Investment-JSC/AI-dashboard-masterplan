# Bao-hiem: thay đổi đợt 2

Phạm vi sửa: `Bao-hiem/app/insurance-dashboard.js`, `Bao-hiem/cu.html`, `research-audit/mapping/Bao-hiem.json`, `research-audit/content/Bao-hiem.md`. Không sửa data/, không sửa file dùng chung, không chạy builder (không có tab/cấu hình Chu kỳ).

Lưu ý nền: `Bao-hiem/index.html` chỉ là iframe tới bank-dashboard (Vercel, ngoài repo); toàn bộ test chạy trên `Bao-hiem/cu.html` (cổng 8938).

## Bảng finding

| ID | Trạng thái | Thay đổi |
|---|---|---|
| BH-01 P0 | partial | Dữ liệu Wi ratio_ins chỉ có 10 chỉ tiêu (thiếu claim_ratio_life/motor/health/property/fire, pct_investment_*): sửa nguồn cần gọi lại Wi (cấm thu thập mới) nên chưa vá được. Đã thêm ghi chú "Chưa có dữ liệu" nêu đúng cột thiếu cho chClaimQ (đường BVH), chClaimLines, chInvMix (class `data-gap`); ẩn insight có số tĩnh ở chart rỗng. Chart giữ nguyên. |
| BH-02 P0 | fixed | Insight bảng độ nhạy thành động: chỉ nêu mã có số (BVH +1.667 tỷ / +46,9%; PVI +143 / +9,8%; PTI +38 / +10,1% LNTT 2025), ghi "cận trên, trước thuế, chưa trừ phần chia khách", nêu mã chưa tính được (BMI, MIG, BIC, VNR). Bỏ "cổ phiếu lãi suất thuần" và "PVI, BIC, VNR nhạy 10–15%". |
| BH-03 P0 | fixed | Headline catalyst, hàng catalyst, đoạn bh-02 viết lại theo số: phí +15% vs chi bồi thường +16% (cùng nhịp), chi/phí thuần 36% (cùng kỳ 36%); TPCP tách khỏi tiền gửi; ghi "ngưỡng quy ước, chưa kiểm định" ở tiêu đề cột và headline. |
| BH-04 P0 | fixed | "~1,15x" thay bằng P/B tính từ sector_ratio: VNR 0,83x (1 năm trước 1,00x). Tiêu đề thành "P/B rổ theo dõi (so 1 năm trước)": PNT 1,24x (2,01x), BVH 1,64x (1,72x). Mốc "BCTC quý III" đổi "quý IV (20–30/01)". |
| BH-05 P1 | partial | Ghi rõ ngày điểm cuối (16/10/2026, không cuối tháng) và rằng chuỗi Wi 234526 khác định nghĩa trong source-note chYield. CONFLICT HNX vs Wi giữ nguyên, không chọn nguồn (handoff). |
| BH-06 P1 | fixed | KPI "Lãi huy động 12 tháng" dùng một chuỗi NHTM lớn Wi: 5,64% (T11/26), +0,82 điểm % YoY; VCB 5,40% chỉ là ghi chú. Hero bh-02 dùng cùng 5,64% (động). |
| BH-07 P1 | fixed | Nhãn KPI/chart/bảng: "chi bồi thường gộp / phí thuần PNT"; BVH thành "BVH hợp nhất (nhân thọ + PNT)" ở KPI, chFin, chSectorVal, chLifePrem. Đường "BVH (nhân thọ)" ở chClaimQ giữ (đúng chỉ tiêu nhân thọ Wi). |
| BH-08 P1 | not-fixed | Quyết định nguồn chân lý (iframe vs cu.html) và tab Chu kỳ: ngoài phạm vi, cần dữ liệu ROE. Handoff. |
| BH-09 P1 | partial | Không chọn mẫu số: bảng chNlLines ghi cả tỷ trọng theo nguồn (35,7 / 27,7 / 23,1%) và tính trên 75.057 (37,0 / 27,9 / 21,7%), nhãn CONFLICT. |
| BH-10 P1 | fixed | chYieldLag: ghi "lag 2 quý là giả thuyết, chưa kiểm định, n ≤ 12 quý, tương quan mức dễ giả"; câu đáy động (2,1% T2/24 → 4,5% T10/26) thay "2,2–2,5% giữa 2024–2025". Chưa dịch lag/đổi sang YoY (giữ chart). |
| BH-11 P1 | partial | Insight chProfitMix bỏ kết luận BVH từ 1 quý, ghi ngưỡng 300% là quy ước. TTM chưa làm (cần LNTT từng quý). |
| BH-12 P1 | partial | Thêm bảng "P/B, P/E từng mã so median 5 năm" (tbl-pb-median5, từ company-valuation, trailing) trong details của chSectorVal. Chưa thêm đường median5 vào chart (tránh đổi chart). Ví dụ BMI 0,63x vs 1,02x; MIG 1,10x vs 1,49x. |
| BH-13 P1 | partial | Nhãn cột "9T/2025 (suy ra, không phải số công bố)"; note nêu CONFLICT 74,1 (CTK) vs 75,057 (Hiệp hội). Chưa tô hatched (helper SVG không hỗ trợ, tránh sửa). |
| BH-14 P1 | fixed | Bỏ "chỉ báo dẫn"; ghi NSO khác chỉ tiêu Wi, chưa kiểm tương quan. Không so chuỗi Wi (không đổi nguồn). |
| BH-15 P2 | not-fixed | Bảng bh-60 6T/2026: cần số Q3/2026 từ company-quarterly, chưa đối chiếu được từng số BIC. |
| BH-16 P2 | fixed | Số tĩnh thành động (đỉnh 16 quý 48% Q3/24; VNR cao nhất; mã dưới 35% / trên 55%); ROL APAC ghi nguồn (Guy Carpenter qua Artemis, 30/06/2026, evidence.json bh-51); bỏ "30–40% phí". |
| BH-17 P2 | not-fixed | Dual axis/tách màu cần đổi helper chart; giữ nhãn trục hiện có. |
| BH-18 P2 | partial | Chuyển câu lặp số tĩnh thành câu động ngắn; chi tiết trong content log. |

## Logic kinh tế đã hiệu chỉnh
- Phí tăng không đồng nghĩa biên tốt: so YoY phí gốc (+15%) với chi bồi thường (+16%) và tỷ lệ cùng kỳ (36% vs 36%).
- Lãi suất: tách TPCP (HNX, lãi cố định chỉ đổi khi mua mới) và lãi tiền gửi (tái tục); độ trễ 2–4 quý là giả thuyết.
- Độ nhạy lãi suất là cận trên; nhân thọ có phần chia cho khách.
- Định giá: P/B so cùng kỳ năm trước và median 5 năm; không gọi "đắt lên" khi P/B BVH 1,64x vs 1,72x.

## Kiểm thử
- node --check Bao-hiem/app/insurance-dashboard.js: OK. Không có pytest riêng cho Bảo hiểm (không có tests/test_insurance*); tests/test_update_scheduler.py có 44 fail không liên quan file Bảo hiểm (không đụng).
- Playwright 1440x900, `Bao-hiem/cu.html` cổng 8938: lỗi console/pageerror trước 0, sau 0. Số chart: canvas 27 trước/sau; svg theo pane trước và sau giống nhau (pane-mt1 27, pane-mt2 45); chart sửa vẫn render. Chart rỗng trước sau như nhau (3), nay có ghi chú giải thích.
- Ảnh: research-audit/shots/Bao-hiem-before-overview.png, Bao-hiem-after-overview.png, Bao-hiem-after-full.png (chỉ có ảnh trước ở tab Tổng quan; không có tab Chu kỳ).

## Handoff
- Dữ liệu Wi ratio_ins thiếu cột: chạy lại lời gọi tách <=11 cột trong `data/insurance-wi-contract.json` rồi `scripts/build_insurance_wi.py` (cần thu thập Wi, đợt này cấm). Sau đó chart chClaimLines, chInvMix, đường BVH và độ nhạy BMI/MIG/BIC/VNR tự hiện.
- CONFLICT TPCP HNX (public) vs Wi 234526: 31/03/2026 4,028 vs 4,362; điều phối viên chọn nguồn.
- CONFLICT car_output NSO vs Wi 82112; household_deposits public vs Wi lệch 23% (DATA_CONSISTENCY).
- BH-08: iframe `Bao-hiem/index.html` / tab Chu kỳ / ROE.
- data/insurance-public-data.json sinh bởi scripts/build_sector_public.py (dùng chung nhiều ngành), không sửa.

## Limitation
- Trang sống là iframe ngoài repo; chỉ kiểm cu.html. Chưa tô hatched, chưa median5 trên chart, chưa TTM cơ cấu lợi nhuận.

## Scorecard sau (không nâng khi chưa sửa)
- data_consistency 12 (+2: nhãn định nghĩa thống nhất, KPI lãi suất một chuỗi, CONFLICT ghi rõ; -: 3 chart vẫn rỗng, TPCP lệch)
- economic_logic 14 (+4: bỏ "pha tốt", tách TPCP/tiền gửi, độ nhạy cận trên)
- investment_insight 11 (+2: P/B so median5 từng mã, catalyst theo số; bảng độ nhạy vẫn thiếu 4 mã)
- integration 0 (không có tab Chu kỳ; mapping Bao-hiem.json chỉ có driver map)
- quant 5 (+1: ghi chưa kiểm định/ngưỡng quy ước; chưa kiểm định lại)
- viz 3 (không đổi: chart rỗng vẫn rỗng, trục trộn)
- crosstab 2 (không đổi)
- total 47 (trước 38)

## Vòng 3

Rà toàn bộ mục `fix:` trong HANDOFF_BACKLOG: mọi mục còn lại đều thuộc file dùng chung (site-navigation.js, valuation-backtest.js, research-layout.js, sector-cycle*, power-cycle*, power-backtest*, cycle_engine.py), cần dữ liệu mới (Wi ratio_ins, bank-ratios Q3/2026, tín dụng T9), hoặc cần người dùng quyết (CONFLICT nguồn, logic pha Điện T03, nguồn chân lý iframe, luận điểm F-16). Skip: cần người dùng/dữ liệu/file chung. Không sửa file, không đổi chart; không cần đo lại.
