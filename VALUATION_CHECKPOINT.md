# VALUATION_CHECKPOINT (10/12/2026)
- Đã xong: Điện (power + power_wi) vbt-2.0 — dữ liệu yếu tố, trigger T1-T4, M0-M5, chiến lược, attribution, ma trận 5×4 (chỉ `power`), UI 6 mục, test (tests/test_valuation_*.py).
- Kết quả Điện: Insufficient Evidence. Không có ngưỡng validated.
- Còn lại (ngành khác): chạy `python scripts/run_valuation_backtest.py <khóa>` cho từng ngành sau khi duyệt Điện; cấu hình cycle_key nếu khác tên; ngành mô hình ngân hàng/chứng khoán/bảo hiểm cần ROE-adjusted P/B riêng; ngành chu kỳ mạnh (thép, phân bón, dầu khí, vận tải biển) cần P/E chuẩn hóa theo chu kỳ.
- Blocker: không có P/E, P/B VN-Index PIT; lịch sử rổ dashboard chỉ từ 12/2017; ngày công bố BCTC ước lượng; free-float lịch sử không có.
- Next: người dùng duyệt MR Điện → rollout 21 ngành còn lại (agent theo nhóm).
