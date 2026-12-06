# DATA-4 — asset master, dự án khí, adapter Phase 4
- assets.json: 23 tài sản (supply region, basin, field, pipeline, processing, LNG terminal). Seed thủ công có source_url; goget_id=null vì GOGET tải qua form (không có link trực tiếp) — chạy `goget_assets.py --goget <csv>` sau khi tải file. Operator/ownership/first_production để null nếu chưa xác minh.
- gas_project_milestones.json: 8 mốc (Lô B–Ô Môn 5, Sư Tử Trắng 2B 3). Nguồn là báo chí dẫn công bố -> cần đối chiếu PVN/PVEP/MOIT. Mâu thuẫn chưa giải quyết: first gas Lô B (Q4/2026 vs Q3/2027); ST 2B (đã first gas vs mục tiêu cuối 2027).
- gas_project_capacity.json: 3 chuỗi Planned capacity (đường ống 18,3 triệu m³/ngày; GSA 5,06 tỷ m³/năm; ST 2B 1,2 tỷ m³/năm từ 2027).
- Cá Voi Xanh, Kình Ngư Trắng–Nam: không tạo mốc (không xác minh được; KNT chỉ có dầu). Chưa có sản lượng thực hiện mỏ mới -> chart G4 phải ẩn.
- adapters Phase 4 (Rystad/EDIN/WoodMac/Kpler/LSEG/ICIS): tắt mặc định, cần biến môi trường credential, không dữ liệu giả.
- source_registry.json: gộp registry/*.json của agent khác; chạy `python scripts/gas_supply/build_registry.py` lại sau khi các agent ghi registry.
