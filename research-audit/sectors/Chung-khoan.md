# Audit Chứng khoán (chỉ đọc)

**Kết luận:** `Chung-khoan/` là stub. Không có chart, bảng, dataset, cấu hình chu kỳ nào trong repo. Nội dung nhúng iframe từ bank-dashboard (Vercel, `ck.html?embed=1`, `dn.html?s=<MÃ>`; `assets/site-navigation.js:161-181`). Không thể inventory/truy xuất chỉ báo.

## Hiện trạng
- Chu kỳ: không có `data/cycle/securities*`, không có `scripts/cycle_configs`; `INDUSTRY_CYCLE_PROGRESS.json:8` xếp ngoài phạm vi.
- Định giá: `assets/valuation-backtest.js:26` nói P/B so ROE nhưng không có `data/valuation-backtest/securities.*`; ROE sector-intel = null (n_tickers=0).
- Dữ liệu duy nhất trong repo: `data/sector-intel/sector-intel.json` (43 mã, 463 tuần 2018-W01..2026-W50): P/E 16.49, P/B 0.87 (W49).

## Findings
| ID | Mức | Vấn đề |
|---|---|---|
| CK-01 | P1 | Stub, không audit được; cần audit ở repo bank-dashboard |
| CK-02 | P1 | Không có tab Chu kỳ cho ngành beta cao nhất theo thanh khoản |
| CK-03 | P1 | Phạm vi lệch: 10 CTCK (CK_CODES) vs 43 mã (sector-intel) |
| CK-04 | P1 | P/E 16.49 với P/B 0.87 => ROE ngầm ~5.3% (đầu chuỗi 8.49/0.77 => 9.1%); cần kiểm cách gộp |
| CK-05 | P1 | Khung P/B-ROE không có số ROE/backtest đi kèm |
| CK-06 | P1 | Fundamental score rỗng (coverage 0.0), không tách cycle cơ bản vs thị trường |
| CK-07 | P2 | URL Vercel + 10 mã hardcode trong JS |
| CK-08 | P2 | Thiếu doanh thu/LN toàn ngành CTCK (research-layout.js:175 tự nhận) |

Không finding nào auto_fixable. Không đề xuất xóa/ẩn chart.

## Scorecard trước: 26/100
Data 8/20, Logic 6/20, Insight 4/20, Tích hợp 0/20, Quant 4/10, Viz 2/5, Cross-tab 2/5.

## Review list
- Toàn bộ chart ck.html/dn.html (ngoài repo).
- Cách gộp P/E vs P/B CTCK trong sector-intel.
