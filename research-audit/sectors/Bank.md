# Audit nghiên cứu · Ngân hàng (Bank) · 10/12/2026

File đầy đủ: `research-audit/sectors/Bank.audit.json`. Chỉ đọc, không sửa app/dữ liệu. Không chạy trình duyệt (chỉ đọc mã nguồn và dữ liệu).

## Cấu trúc trang
- Tab: mt1 Tổng quan · mt2 Bức tranh ngành (sub-tab Việt Nam / Thế giới-vốn offshore) · mt4 Policy · mt7 Chủ đề nóng · mt8 Sources · mt9 Methodology. mt3/mt6 gộp vào mt2, mt5 đã bỏ 25/11/2026.
- **Không có tab Chu kỳ** (`INDUSTRY_CYCLE_PROGRESS.json`: dữ liệu xong, UI chưa gắn vì Bank nhúng iframe bank-dashboard).
- Chart (suy ra từ mã): 32 mục, trong đó 27 render, 5 KHÔNG render (omo, bonds-macro, macro, forecast, news). 6 bảng, 8 khối chữ.
- Nguồn chính: `data/bank-wi-data.js` (Wi, built 02/12/2026), `data/bank-public-data.js` (Eximbank), `data/company-comparison.json`, `data/cycle/bank*.json`.

## Scorecard trước: 47/100
| Mục | Điểm | Lý do |
|---|---|---|
| Nhất quán dữ liệu | 11/20 | Số cycle-Wi khớp tuyệt đối; nhưng nhãn kỳ sai, 2 định nghĩa NPL, định giá lệch ngày |
| Logic kinh tế | 12/20 | Cơ chế NIM/COF/NPL rõ; vài kết luận ngược số hiện tại |
| Insight đầu tư | 10/20 | Thiếu định giá lịch sử, CAR/room; chu kỳ không tới người dùng |
| Tích hợp Bức tranh x Chu kỳ | 3/20 | Chưa có tab Chu kỳ; 5 block Wi không render |
| Quant | 6/10 | Pipeline chặt, kết luận trung thực weak/insufficient; mẫu NIM/NPL 10 quý |
| Viz | 3/5 | Nhãn kỳ lệch, lịch sử chart ngắn, chưa xác nhận DOM |
| Cross-tab | 2/5 | Hai kỳ ROE, hai NPL trên cùng trang |

## Driver map (tóm tắt)
GDP/FDI/đầu tư công/hạn mức → tiền gửi, tín dụng (funding#1/2, credit#1/2) → giá huy động, liên ngân hàng, YEA (deposit-rates, money-market) → NII/TOI → COF, NIM, CIR, dự phòng (bank-ratios, yield-funding, asset-quality) → ROE → P/B, P/E (valuation) → cổ phiếu.
Thiếu chart: CAR/LCR/LDR pháp lý, room, chi phí tín dụng chuỗi dài, tăng trưởng LNST ngành, forward P/E, định giá nhiều năm.

## Truy vết 7 chỉ báo chu kỳ
| Chỉ báo | Chart gốc | Kết quả đối chiếu |
|---|---|---|
| credit_total | bank-credit#1/#2, funding#1 | KHỚP cấp độ (08/2026 = 20.489.434 tỷ). Lệch biến đổi: page YoY 17,38% vs cycle g3 17,50%; cycle có T9, page dừng T8; lịch sử 2023+ vs 2014+ |
| deposits_total | funding#1/#2 | KHỚP (17.771.452). Page 13,65% vs cycle 13,21% |
| deposit_rate_large | deposit-rates#1 "Lớn 12T" | KHỚP 30/30 tháng; page chỉ từ 06/2024, cycle từ 05/2015 |
| interbank_on | money-market#1 | KHỚP; cycle tháng 12 = None |
| sector_nim | KHÔNG có chart cùng chuỗi | Cycle NIM quý chưa annualize 0,77% vs page NIM TTM 3,01% |
| sector_casa | bank-ratios#2 | KHỚP (20,43%) |
| sector_npl | KPI hero | Lệch định nghĩa: 2,0197% (Wi) vs 2,037% (asset-quality) |
Validation: 32 cặp, 2 supported (deposits_total→priv_large, lag 6 = biên), còn lại weak/insufficient. Backtest pha: không pha nào có bằng chứng dự báo cổ phiếu ("stable" 6T supported, expansion/slowdown weak).

## Findings P0
- **BANK-01** Chu kỳ không hiển thị trên trang (UI chưa gắn).
- **BANK-02** `bank-wi.js:298,300` "GDP thực Q2/2026 tăng 9,95%" nhưng 9,948 là Q3 (Q2 = 8,81); "FDI 8T", "thu NS 6T" thực là 10T/9T.
- **BANK-03** `bank-wi.js:399` "tín dụng 17,4% (T7/2026), tiền gửi 13,6% (T6/2026)" cả hai là T8; `:206` "tăng lên 5,40% (T7/2026)": 5,40% là T11, SOBs đỉnh 5,9% rồi hạ.

## Findings P1 (chọn lọc)
- BANK-04 Hằng số lỗi thời: ON min 0,48 (không phải 0,75), 1T = 6,8% > trần 5%, OMO max 255k (không phải ~300k), DXY 104,7 (nói "quay lại vùng 101"), limitation trái phiếu tháng 9 đã cũ.
- BANK-05 5 block Wi (omo, bonds-macro, macro, forecast, news) mất host sau khi bỏ tab 5, trong khi hero ghi "20/20 đã nối".
- BANK-06 Hai NPL cùng trang (2,037% vs 2,0197%). BANK-07 sector_daily dừng 08/10, bảng bank 01/12, caption "10/09"; P/E âm −146x.
- BANK-08 ROE VCB 15,31% (FY2025, stockanalysis) vs 18,03% (TTM Q2/2026, Wi) cùng tab.
- BANK-10 Pha "Giảm tốc" khi tín dụng tăng 17,3% (percentile 100%); 4 view dùng chung một chuỗi nên pha giống hệt.
- BANK-11/12 Backtest yếu; ghi chú "dẫn trước NPL 4-8 quý" không có bằng chứng (NPL chỉ 10 quý).
- BANK-14 VCB Q2/2026 LNST 14.542 tỷ (Q1 9.457, Q3 9.033) = 33,7% mức tăng LNST ngành; cờ chỉ nằm trong cycle, không có trên trang.
- BANK-15 AI_DATE 11/09/2026 gắn lên insight đã tính lại từ dữ liệu 02/12; trang chậm cycle một quý (Q2 vs Q3).

## Auto-fixable (không cần dữ liệu mới, không đụng chart)
BANK-02, 03, 04, 06, 07, 08, 12, 14, 15 (sửa nhãn/chuỗi chữ trong `bank-wi.js`, `financial-comparison.js`, `bank.py`).

## Ứng viên tinh gọn (chỉ chữ/bảng)
Insight lặp số đã có ở KPI/chart; 3 bảng so sánh bank trùng chỉ tiêu; ba khối chữ giới hạn dữ liệu cùng ý; 5 thẻ trống gập thành danh sách.

## Danh sách review (giữ nguyên)
bank-income#1 (chỉ 1 kỳ), P/E VNINDEX trong block "nhu cầu dịch vụ", Eximbank (1 bank), company-trend, bank-repricing#1 (thiếu 3 bank), mt4 Policy (mô tả).

## Hạn chế audit
Không chạy DOM; số dòng một số đoạn gần đúng; không audit repo bank-dashboard (Vercel); chưa kiểm chart-types.js.
