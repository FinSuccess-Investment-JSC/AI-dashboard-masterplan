# data-7 — Nguồn LNG nhập khẩu Việt Nam 2024→nay

Kết luận: không có nguồn công khai do Việt Nam báo (hải quan/NSO/Comtrade) cho LNG (HS 271111) từ 2024. Chỉ tìm được 1 điểm nguồn thứ ba.

## Đã nạp
- `lng_imports_thirdparty.json` (script `scripts/gas_supply/lng_thirdparty.py`, registry `giignl.json`): GIIGNL Annual Report 2025, trang 13: "Vietnam imported 0.3 MT (+0.2 MT vs 2023)" → 2024 = 300 kt, năm, làm tròn 0,1 Mt, Reported actual. Series riêng (metric `lng_import_volume_giignl`), không gộp vào hải quan/mirror. PDF gốc: `data/raw/gas-supply/giignl/` (gitignored).
- Chart mới `l-b9` trong `Dien/app/gas-lng.js` (nhãn rõ "nguồn thứ ba, không phải số hải quan"); `?v=gas12`.

## Đã kiểm tra, không dùng được
- Comtrade VN: annual 2024 trả 0 bản ghi (xác nhận lại); tháng từ 2023-08 không có.
- Hải quan VN / NSO / WiData: chỉ có LPG hoặc nhóm gộp, không tách HS 271111.
- GIIGNL báo cáo 2024 (số 2023): không tải được từ giignl.org; bảng nước xuất xứ trong PDF 2025 bị vỡ khi trích văn bản nên không dùng.
- Chỉ thấy trong tóm tắt tìm kiếm, chưa mở trang gốc, nên không nạp: Kpler ước ~0,5 Mt cho 2025 (vendor, Vendor estimated); Enerdata ~0,5 bcm 2024; VCCI ước 3,13 Mt 2024 (mâu thuẫn mạnh với GIIGNL, không dùng); PV GAS ~400 triệu m³ tái hóa 2024 (thuộc nhóm regasification).
- Mirror 2024+: đã có trong `lng_mirror_exports` (Comtrade Indonesia/Malaysia, EIA, ABS); quét lại đủ đối tác bị giới hạn quota Comtrade (429), chưa làm thêm.
- Lô LNG mới có khối lượng và ngày xác nhận: không có bổ sung so với DATA-6.

## Còn thiếu và vì sao
Số liệu tháng/quý và theo nước xuất xứ cho 2024→nay: nguồn Việt Nam không công bố; số 2025 chưa có số công bố chính thức, chỉ có ước của nhà cung cấp thương mại.
