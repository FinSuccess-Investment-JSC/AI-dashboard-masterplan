# Red team: Vat-lieu-xay-dung (11/12/2026)
Verdict: pass.
- Canvas index.html trước/sau: 0/0 (chart vẽ động); node --check 4 JS OK; bản chép app/sector-cycle.js, valuation-backtest.js, sector-cycle.css giống assets/ (chỉ là đồng bộ, không do agent sửa tay).
- Diff thực (bỏ khác biệt EOL) nhỏ: ghi chú gãy chuỗi xi măng, KPI PCB40, nhãn quý, hero động từ validation (weak, lag 0, n 27, p_adj 1.0 khớp JSON), 4 catalyst có ngày/nguồn, source_chart 7/8 chỉ báo. Không xóa chart/series/filter.
- CONFLICT 2025-11 (17,111 vs 10,223) giữ nguyên, không tự chọn. null thay 0 ở chPubInv.
Non-blocking:
- cemBreakNote có ví dụ cứng "T3/2026 16,6 rồi T4 10,5" sẽ lỗi thời khi dữ liệu cập nhật; không kiểm được số này trong data.
- Hero script chờ window.SECTOR_CYCLE (load + 1,5s), nếu chậm sẽ hiện câu mặc định "Độ trễ chưa được kiểm chứng" (vẫn đúng).
- 4 catalyst: CBAM lấy mốc 30/09/2027 (policy), không phải 01/02/2027 như audit; giữ ghi chú.
- Handoff F05/F06/F09/F12 còn mở (file chung).
