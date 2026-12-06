# DATA-5 — Thương mại LNG (HS 271111)

Chạy ngày 06/12/2026. Script: `scripts/gas_supply/lng_trade.py`, `scripts/gas_supply/lng_mirror.py` (incremental, cache theo kỳ trong `data/raw/gas-supply/{comtrade,eia,abs}/`).

## Dataset
| Dataset | Obs | Kỳ đầu → cuối | Ghi chú |
|---|---|---|---|
| lng_imports_monthly (vn_total) | 39 (gồm cả dòng monthly và annual) | tháng 2016-11 → 2023-07 | Comtrade VN import HS 271111: volume (kt), value (musd), unit value (usd/t, Derived) |
| lng_imports_by_origin | 48 | 2016-11 → 2023-07 | theo nước (AUS, CHN, HKG, IDN, IND, JPN, USA) — động từ dữ liệu |
| lng_mirror_exports | 23 | 2023-07 → 2026-09 | Comtrade (IDN, MYS), EIA (USA), ABS (AUS, SITC 343) |

## Coverage / khoảng trống
- Tháng có LNG trong Comtrade (VN báo cáo): 2016-11, 2017-08, 2019-07..10, 2022-11, 2023-07 (8 tháng). Phần lớn là lô vi lượng (0,003–0,12 kt); 2023-07 = 61,9 kt (Indonesia) là lô thực đầu tiên.
- VN có trong Comtrade (tổng thương mại tháng) tới 2023-12; **từ 2024 trở đi VN không có số tháng/năm trong Comtrade** → LNG 2024+ thiếu do nguồn, không phải bằng 0. Hải quan VN (`fetch_customs.py`) chỉ có nhóm "khí đốt hóa lỏng" (LPG), không tách HS 271111; WiData chỉ có LPG (không có LNG theo HS) → không dùng.
- Mirror Comtrade: quét năm 2015–2018 và 2023–2025 (2019–2022 chưa quét do hết quota API; VN gần như không có LNG các năm này). Reporter phát hiện: SGP 2015 (10 kg), QAT 2016–17, BRN/IDN/QAT 2024, IDN 2023, BRN/MYS 2025. Dữ liệu tháng của reporter thưa (Comtrade preview chỉ có một số tháng): IDN 2023-07, 2024-05, 2026-09; MYS 2025-04, 07, 10, 2026-03, 06, 08, 09. BRN/QAT 2024 có số năm nhưng không có tháng.
- Lệch giữa số năm mirror 2024 (BRN 130 kt, IDN 131 kt, QAT 333 kt) và việc VN không báo cáo là bình thường: mirror là nguồn duy nhất cho 2024.
- EIA: chỉ 1 điểm (2026-09: 1.558 MMcf, 6,47 $/Mcf), giữ MMcf, không quy đổi. ABS: 1 điểm (2026-02, A$20 nghìn, SITC 343 — không phải HS 271111). DOSM: không dùng được (chỉ SITC 1 chữ số).

## Publication lag
Comtrade preview không trả ngày công bố → không đo được; EIA ghi Release 30/11/2026 cho 2026-09 (~2 tháng, 1 mẫu). Cột `publication_date` = null kèm `publication_date_basis`.

## Tự động / bán tự động
- Tự động: Comtrade (API preview công khai không khóa), EIA xls, ABS SDMX.
- Bán tự động / chưa dùng: Hải quan VN (không có HS 271111), DOSM.
- Lưu ý vận hành: Comtrade preview bị giới hạn quota (403 "Out of call volume quota", hồi ~30 phút). Lần chạy đầu cần ≥ ~300 lệnh gọi; chạy lại là incremental (chỉ kỳ thiếu + 3 kỳ mới nhất + 12 tháng cuối). Không chạy song song hai script.

## File
Scripts: `scripts/gas_supply/lng_trade.py`, `lng_mirror.py`. Data: `data/gas-supply/{lng_imports_monthly,lng_imports_by_origin,lng_mirror_exports}.json`, `registry/{comtrade,customs,eia,abs,dosm}.json`, raw trong `data/raw/gas-supply/{comtrade,eia,abs}/`.
