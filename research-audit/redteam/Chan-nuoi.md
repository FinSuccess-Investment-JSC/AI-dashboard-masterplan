# Red team Chan-nuoi (11/12/2026): PASS
- node --check 3 JS OK; số id cn-* 33 trước và sau; không xóa chart/series/legend; cn-90 chỉ gập vào details (nội dung còn).
- Tự kiểm số: giá cuối T11/26 54,333 (+4,2% so 52,167), đáy 44,5 (+22,1%), khô đậu Pink Sheet 450 vs 411 (+9,5%): khớp data.
- Nhãn "giá phiên cuối tháng": điểm cuối tháng trong agri-public-data trùng điểm cuối cmd-prices (44,5; 54,333). Đúng.
- Non-blocking: (1) hàm ý hotTopic có logic điều kiện cứng, chấp nhận vì động theo dữ liệu; (2) hai định nghĩa giá heo vẫn CONFLICT, ghi handoff; (3) ticker IMF 488 vs Pink Sheet 450 còn lệch (handoff); (4) hog_feed_ratio, feed_cost_vnd chưa có source_chart.
