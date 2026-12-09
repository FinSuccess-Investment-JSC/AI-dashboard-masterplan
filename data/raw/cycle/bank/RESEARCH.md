# Ngân hàng - nghiên cứu chu kỳ và dữ liệu (10/12/2026)

## Chuỗi kinh tế
Tăng trưởng GDP/đầu tư -> cầu tín dụng -> dư nợ (hạn mức NHNN) -> thu nhập lãi thuần = dư nợ x NIM. NIM = lãi cho vay - chi phí vốn (lãi huy động, liên ngân hàng, CASA). Chi phí tín dụng = trích lập khi nợ xấu tăng (trễ 4-8 quý sau tăng tốc tín dụng). Lợi nhuận = TOI - chi phí hoạt động (CIR) - dự phòng. Cổ phiếu đi trước lợi nhuận: định giá P/B phản ứng với tăng trưởng tín dụng, lãi suất và kỳ vọng nợ xấu.
Chu kỳ ngân hàng: tín dụng nới -> NIM/thu nhập tăng -> nợ xấu tăng trễ -> chi phí tín dụng tăng -> siết tín dụng.
Ai trả tiền: doanh nghiệp/hộ vay (lãi), khách hàng dịch vụ (phí), nhà nước (hạn mức tín dụng, lãi tái cấp vốn).

## Chuỗi đã thu (data/raw/cycle/bank/series/*.json)
| id | vai trò | chiều | phủ | trạng thái |
|---|---|---|---|---|
| credit_total_level | coincident (op đề xuất: tăng trưởng 3 tháng so cùng kỳ) | + | M 2014-12..2026-09 | actual (Wi, known = cuối tháng + 45 ngày) |
| deposits_total_level | leading | + | M 2014-12..2026-09 | actual |
| deposit_rate_12m_sobs / large / other | leading | - | M 2024-06..2026-11 | partial (cần kéo dài từ 2015) |
| ib_on, ib_1w, ib_1m, omo_net | leading | - (omo +) | D 2026-06..2026-12 | partial (cần kéo dài) |
| policy_refinancing_rate | leading | - | Q 2022Q1..2026Q2 | partial |
| sector_nim/npl_ratio/cir/casa/ldr/roe/group2/npl_coverage/credit_growth_yoy | lagging/coincident | npl, cir, group2 là - | Q 2024Q1..2026Q2 | partial (Wi 107, chỉ 10 quý) |
| bank_{sob,priv_large,priv_small}_{nii,toi,npat,loans,deposits}_q | xác nhận lợi nhuận | + | Q 2014Q4/2016Q1..2026Q3 | actual (VNDirect finfo, tổng nhóm, known = createdDate) |

Tệp thô theo mã: fs_bank_vndirect.json (26 NH, 2014Q4-2026Q3, 12 mã khoản mục).

## Op đề xuất
Tăng trưởng tín dụng 3 tháng so cùng kỳ của credit_total_level (g), hướng (d) = thay đổi g. Pha: Phục hồi (g tăng từ thấp), Mở rộng (g cao và tăng), Giảm tốc, Suy giảm. Chỉ báo dẫn dắt: lãi suất huy động 12 tháng, LNH qua đêm, OMO. Xác nhận quý: NII/TOI/LNST tổng nhóm YoY, NIM, chi phí tín dụng.

## Phân ngành và mã (chế độ: cycle)
- Quốc doanh: VCB, BID, CTG (3 mã, đủ ngưỡng, dữ liệu từ 2014Q4).
- Tư nhân lớn: TCB, MBB, VPB, ACB, STB, VIB, HDB, TPB.
- Tư nhân nhỏ: SHB, LPB, EIB, NAB, KLB, NVB, PGB, SGB, BVB, ABB, OCB, SSB, MSB (VBB, BAB thiếu lịch sử). Cần lọc thanh khoản ở giai đoạn backtest.

## Lỗ hổng và blocker
1. Không có file ngân hàng đủ trong repo: Bank/ chỉ ~22 KB; dashboard đầy đủ ở repo bank-dashboard (Vercel). Dữ liệu Wi trong repo ngắn (tín dụng từ 2023-06, tỷ số ngành 10 quý, lãi suất huy động từ 2024-06, LNH vài tháng).
2. Chưa có: NIM, nợ xấu, chi phí tín dụng, CAR, CASA theo từng NH dài hạn. Repo chỉ có 8 quý (11 NH) ở data/raw/wi/ratio_bank_ttm_core11_8q.json. VNDirect không có endpoint ratios (404). Cần kéo thuyết minh nợ xấu/CASA qua WiData (document_miner / stock) hoặc tự tính NIM từ BCTC.
3. Lãi suất huy động và liên ngân hàng cần chuỗi từ 2015 (wi_data_macro, bảng 42 và bảng LNH monthly), chưa kéo vì tốn token.
4. itemCode VNDirect bank: 421900 = NII, 421701 = TOI, 412100 = cho vay gộp (khớp Wi VCB 2026Q2); 23000 (LNST) và 413300 (tiền gửi KH) suy luận, cần đối chiếu; 88888 và 422100 chưa rõ nghĩa, không dùng.
5. Số liệu Wi tín dụng tháng 09/2026 có sẵn nhưng YoY gốc bảng 17/18 gãy 10/2025; dùng level bảng 19 (liên tục).

## Câu hỏi phương pháp
Known cho tín dụng: 45 ngày có quá bảo thủ so với SBV công bố sơ bộ đầu tháng sau không? Nên chuẩn hóa LNST thế nào khi VCB 2026Q2 có khoản bất thường (14,5 nghìn tỷ)? Có dùng tăng trưởng tín dụng so GDP danh nghĩa thay vì YoY thuần không?

## Quyết định (agent cấu hình, 10/12/2026)
- Chế độ `cycle`; op = tăng trưởng 3 tháng (trung bình dư nợ 3 tháng so cùng kỳ) của credit_total_level; lag 3, confirm 3. Tín dụng không bao giờ âm YoY trong mẫu nên chỉ có Mở rộng/Giảm tốc (Phục hồi/Suy giảm không xuất hiện); 13 sự kiện chuyển chế độ, pha hiện tại Giảm tốc (g3 = 17,3% 09/2026, đang chậm lại từ 2026-01).
- Số Wi chép tay trong _wi_levels.py: đã đối chiếu lại với wi_data_macro (75931, 265969) 10/12/2026 - khớp (đầu, cuối, 5 điểm giữa). Itemcode 23000 = LNST cổ đông mẹ: khớp tuyệt đối WiData isx02 (VCB 2025Q2/Q3, 2026Q2/Q3; ACB). 413300 chỉ khớp xấp xỉ với `mobilization` của Wi (ACB lệch ~0,4% sau khi cộng GTCG), KHÔNG dùng trong fin/chỉ báo.
- fin: revenue=TOI (421701), gross=NII (421900), npat_parent=23000; VBB, BAB loại (thiếu lịch sử). Mục tiêu kiểm định: revenue_yoy, npat_yoy (bỏ gm_chg vì NII/TOI không phải biên).
- Lãi suất huy động 12 tháng kéo dài từ 05/2015 (Wi macro 242557, file deposit_rate_12m_large_wi.json), thay chuỗi repo từ 2024-06 (khác định nghĩa nhóm, không ghép). NIM, CASA, nợ xấu chỉ 10 quý -> chỉ hiển thị, kiểm định insufficient. LNH/OMO chỉ từ 06/2026, chưa kéo dài.
- Ngày công bố BCTC ngân hàng: fetch_cycle_market không lấy được report_dates (không có BCTC quý model ngân hàng); điền từ _created của VNDirect bằng _bank_report_dates.py (chạy lại sau mỗi lần fetch market).
- VCB 2026Q2 LNST 14.542 tỷ (so 9.033 tỷ quý 3): gắn cờ trong data_quality.notes, không xóa; nguyên nhân chưa xác minh.
- Kiểm định: chỉ priv_large x deposits_total (lag 6, chạm biên khoảng thử) đạt supported; còn lại weak/insufficient. Tín dụng đồng pha, không dẫn dắt. Backtest pha: rổ EW vượt VN-Index ở chế độ "down/Giảm tốc" nhưng rổ liq mất bằng chứng -> investable=false; nền ngân hàng vượt VN-Index chung (~+2,7%/3 tháng), nên không có lợi thế theo pha.
