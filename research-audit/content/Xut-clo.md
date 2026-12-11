# Content log Xut-clo (11/12/2026)

Không xóa bảng/chart/chữ lớn. Chỉ thay chữ gõ cứng lỗi thời bằng chữ có kỳ hoặc sinh từ dữ liệu.

| Vị trí | Nguyên văn cũ | Mới | Lý do | Khôi phục |
|---|---|---|---|---|
| Xut-clo/app/chloralkali.js, lead Tổng quan | "Dự án xút – clo Nghi Sơn của DGC (50 nghìn tấn NaOH/năm) dự kiến chạy dây chuyền xút Q4/2026." | "...: mốc vận hành theo công bố gần nhất <planned_date> (<ngày công bố>)" lấy từ plants.json nghison_timeline | Mốc gõ cứng lỗi thời (nguồn mới nhất ghi Q4/2026 / Q1/2027) | git show HEAD:Xut-clo/app/chloralkali.js |
| chloralkali.js, KPI Nghi Sơn | '151' | đọc nghison_products.latest "Tổng công suất thiết kế" (fallback 151000) | Số gõ cứng | như trên |
| chloralkali-chain.js (node P4 thương phẩm + thẻ DGC) | "~80% doanh thu DGC từ xuất khẩu" / "Xuất khẩu ~80% doanh thu (FPTS)" | "72-82% giai đoạn 2019-2023 (FPTS), 68,4% năm 2024 (BCTN DGC)" | dgc-export-share.json = 68,4% (2024) | như trên |
| chloralkali.js xc-15, xc-51 (sub + info) | "giá ngày cuối quý" | "ngày ghi nhận cuối quý của nguồn" + thêm ghi chú 17/25 điểm mùng 1, Q1/2024 hai giá, xc-15 chưa rõ nồng độ | XC-04, XC-24 (thêm chữ, không bớt) | như trên |
| chloralkali-finance.js foot() | (không có) | thêm "Lưu ý: tổng 4 quý không khớp LCTT cả năm ở HVT (2019..2023); DGC (2023)" cho xc-fin-conversion/fcf/capex, đọc từ D.checks.cf_year_mismatch | XC-21 | như trên |
| scripts/chloralkali_fin_items.py nhóm project | "Dự án Nghi Sơn (DGC hợp nhất)" | "DGC (P4, hóa chất phốt pho; xút Nghi Sơn đang xây)" | XC-08: Nghi Sơn chưa có doanh thu | như trên (rebuild data/chloralkali-data.*) |

Chưa tinh gọn chữ lặp (insight Chính sách lặp số chart, lead xc-00, notes Chu kỳ): không đủ thời gian xác minh chữ nào không mang dữ liệu độc nhất; giữ nguyên.
