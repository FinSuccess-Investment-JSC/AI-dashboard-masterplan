# Red team Nông nghiệp: PASS

- Diff khớp changes.md. node --check 4 file agri*.js OK. Tập id trong index.html không đổi.
- Chart: chỉ thêm (nn-48, nn-55, nn-56); nn-31 chỉ bỏ chuỗi null chết (không mất dữ liệu). Không rút lịch sử, không null thành 0 (nn-48 chỉ tháng đủ 6 nhóm).
- Số kiểm: WB gạo T11/2026 = 437,1 (khớp data/cycle/agri.json); nn-48 T11 = 2305,0454 khớp.
- CONFLICT (ONI, WB vs FAO, MAE vs Hải quan) giữ cả hai, không chọn.
- Chữ bị bỏ: câu hỏi/kỳ xác nhận trong HYP chuyển thành động hoặc chung, không mất bảng/nguồn.

Non-blocking
- Tiêu đề cà phê hardcode "lượng/kim ngạch" thay đổi theo dữ liệu: ổn.
- nn-56 dùng ONI với ghi chú chưa xác minh quy ước nhãn: đã nêu hạn chế.
- Cờ spike P/E dùng ngưỡng 2x trung vị là heuristic, chưa có kiểm định.
- ?v= chưa đổi, source_chart chưa có trong JSON tới khi builder chép (handoff).
