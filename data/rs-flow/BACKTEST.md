# Backtest RS & Flow, ngành Điện (nghiên cứu nội bộ, không hiển thị trên UI)

Dữ liệu đến tuần đủ cuối 2026-W49 (as_of 2026-12-10). Sinh tự động bởi `scripts/backtest_rs_flow.py`, số liệu đầy đủ ở `power-backtest.json`.

## Thiết kế
- Tín hiệu đo cuối tuần t (tuần đủ), vào lệnh cuối tuần t+1 (trễ 1 tuần), thoát cuối t+1+h với h = 1, 4, 13, 26 tuần. Lợi suất vượt trội so với (a) VN100 và (b) chỉ số ngành leave-one-out (bỏ chính mã đó). Chỉ mã đủ điều kiện thanh khoản tại t (ADTV60 trung vị >= 100 triệu).
- Mẫu chung cho cả 4 mô hình (mã có đủ RS, phần dư, RTS, CMF20): trung vị 18 mã/tuần (min 11, max 19), 345 tuần có tín hiệu.
- M1 = RS thô so VN100; M2 = động lượng phần dư (VN100); M3 = z(M2) + z(RTS EMA3); M4 = z(M2) + z(RTS) + z(CMF20), trung bình z-score trọng số bằng nhau, cố định trước, không tối ưu.
- In-sample 2019-2022, out-of-sample 2023-nay (chia cố định, chốt trước khi xem kết quả). Chỉ OOS được dùng để kết luận.
- IC = Spearman cắt ngang mỗi tuần. t-stat Newey-West (lag = max(4,h)) vì lợi suất h tuần chồng lấn; p dùng phân phối t với bậc tự do bảo thủ ~ n/h - 1. CI 95% bootstrap khối (độ dài khối = max(4,h), seed cố định).
- Danh mục tercile (N chỉ khoảng 11-19 nên chia 3 nhóm), tái cân bằng không chồng lấn mỗi h tuần, chi phí 25 bps phí + 15 bps trượt giá mỗi chiều trên phần giao dịch. Long-short chỉ là chẩn đoán: nhà đầu tư cá nhân VN không bán khống được, dùng cột top-vs-benchmark (chỉ mua) để đọc khả năng thực thi.

## 1. IC out-of-sample (2023-nay) so với VN100
| Mô hình | h | IC TB | t NW | p thô | q (BH) | IC>0 | CI95 bootstrap |
|---|---|---|---|---|---|---|---|
| M1 | 1 | 0.005 | 0.23 | 0.817 | 0.892 | 51.2% | [-0.039, 0.047] |
| M1 | 4 | 0.008 | 0.23 | 0.819 | 0.892 | 50.0% | [-0.059, 0.075] |
| M1 | 13 | -0.051 | -1.12 | 0.283 | 0.892 | 39.7% | [-0.137, 0.038] |
| M1 | 26 | -0.040 | -1.17 | 0.295 | 0.892 | 45.5% | [-0.106, 0.027] |
| M2 | 1 | -0.003 | -0.12 | 0.906 | 0.935 | 50.7% | [-0.044, 0.038] |
| M2 | 4 | 0.031 | 0.82 | 0.418 | 0.892 | 52.0% | [-0.038, 0.104] |
| M2 | 13 | 0.020 | 0.45 | 0.660 | 0.892 | 58.7% | [-0.066, 0.099] |
| M2 | 26 | 0.016 | 0.40 | 0.706 | 0.892 | 54.0% | [-0.070, 0.094] |
| M3 | 1 | -0.009 | -0.47 | 0.636 | 0.892 | 49.8% | [-0.050, 0.028] |
| M3 | 4 | 0.015 | 0.45 | 0.656 | 0.892 | 55.0% | [-0.050, 0.076] |
| M3 | 13 | -0.014 | -0.37 | 0.715 | 0.892 | 51.8% | [-0.092, 0.058] |
| M3 | 26 | -0.038 | -1.30 | 0.252 | 0.892 | 44.3% | [-0.110, 0.021] |
| M4 | 1 | -0.011 | -0.54 | 0.592 | 0.892 | 48.8% | [-0.049, 0.026] |
| M4 | 4 | 0.026 | 0.80 | 0.428 | 0.892 | 53.0% | [-0.034, 0.083] |
| M4 | 13 | 0.022 | 0.56 | 0.586 | 0.892 | 54.5% | [-0.055, 0.096] |
| M4 | 26 | 0.012 | 0.31 | 0.767 | 0.892 | 51.7% | [-0.068, 0.095] |

Cùng bảng so với chỉ số ngành LOO (OOS):

| Mô hình | h | IC TB | t NW | q (BH) |
|---|---|---|---|---|
| M1 | 1 | 0.006 | 0.27 | 0.892 |
| M1 | 4 | 0.007 | 0.21 | 0.892 |
| M1 | 13 | -0.048 | -1.05 | 0.892 |
| M1 | 26 | -0.038 | -1.16 | 0.892 |
| M2 | 1 | -0.001 | -0.05 | 0.963 |
| M2 | 4 | 0.029 | 0.77 | 0.892 |
| M2 | 13 | 0.022 | 0.49 | 0.892 |
| M2 | 26 | 0.020 | 0.52 | 0.892 |
| M3 | 1 | -0.008 | -0.42 | 0.892 |
| M3 | 4 | 0.015 | 0.44 | 0.892 |
| M3 | 13 | -0.013 | -0.35 | 0.892 |
| M3 | 26 | -0.036 | -1.30 | 0.892 |
| M4 | 1 | -0.008 | -0.41 | 0.892 |
| M4 | 4 | 0.025 | 0.77 | 0.892 |
| M4 | 13 | 0.023 | 0.59 | 0.892 |
| M4 | 26 | 0.013 | 0.33 | 0.892 |

In-sample (2019-2022), VN100, để đối chiếu IS và OOS:

| Mô hình | h | IC IS | t NW IS | IC OOS |
|---|---|---|---|---|
| M1 | 1 | 0.019 | 0.69 | 0.005 |
| M1 | 4 | -0.007 | -0.16 | 0.008 |
| M1 | 13 | 0.006 | 0.13 | -0.051 |
| M1 | 26 | 0.023 | 0.32 | -0.040 |
| M2 | 1 | 0.015 | 0.58 | -0.003 |
| M2 | 4 | -0.018 | -0.46 | 0.031 |
| M2 | 13 | -0.048 | -0.94 | 0.020 |
| M2 | 26 | 0.020 | 0.36 | 0.016 |
| M3 | 1 | -0.001 | -0.06 | -0.009 |
| M3 | 4 | -0.045 | -1.16 | 0.015 |
| M3 | 13 | -0.052 | -1.07 | -0.014 |
| M3 | 26 | -0.014 | -0.22 | -0.038 |
| M4 | 1 | -0.025 | -0.95 | -0.011 |
| M4 | 4 | -0.064 | -1.71 | 0.026 |
| M4 | 13 | -0.059 | -1.01 | 0.022 |
| M4 | 26 | -0.027 | -0.36 | 0.012 |

## 2. IC theo năm (VN100, h = 4 và 13 tuần)
| Mô hình | h | 2020 | 2021 | 2022 | 2023 | 2024 | 2025 | 2026 |
|---|---|---|---|---|---|---|---|---|
| M1 | 4 | 0.01 | -0.01 | -0.01 | 0.05 | 0.02 | 0.05 | -0.10 |
| M1 | 13 | -0.03 | 0.00 | 0.04 | -0.01 | -0.06 | -0.02 | -0.16 |
| M2 | 4 | 0.10 | -0.12 | -0.01 | 0.07 | 0.07 | 0.11 | -0.17 |
| M2 | 13 | 0.05 | -0.16 | -0.01 | 0.09 | 0.09 | 0.09 | -0.31 |
| M3 | 4 | 0.05 | -0.11 | -0.04 | 0.07 | 0.02 | 0.08 | -0.14 |
| M3 | 13 | -0.01 | -0.13 | -0.00 | 0.08 | 0.03 | 0.00 | -0.25 |
| M4 | 4 | -0.04 | -0.10 | -0.04 | 0.06 | 0.03 | 0.07 | -0.08 |
| M4 | 13 | -0.06 | -0.12 | 0.00 | 0.11 | 0.03 | 0.01 | -0.11 |

## 3. Danh mục tercile, OOS (vượt VN100, không chồng lấn)
Top-vs-benchmark = nhóm tercile cao nhất chỉ mua; TMB = top trừ bottom (chẩn đoán). Số liệu mỗi kỳ h tuần, sau chi phí.

| Mô hình | h | n kỳ | Top gộp | Bottom | TMB gộp | TMB ròng | t | Top ròng | Top thắng bench | Vòng quay 1 chiều/kỳ | MDD TMB ròng |
|---|---|---|---|---|---|---|---|---|---|---|---|
| M1 | 1 | 201 | -0.1% | -0.1% | 0.0% | -0.2% | -1.46 | -0.2% | 49.2% | 15.0% | -46.4% |
| M1 | 4 | 50 | -0.4% | -0.5% | 0.1% | -0.4% | -0.52 | -0.7% | 52.0% | 30.9% | -34.4% |
| M1 | 13 | 15 | -2.0% | -1.9% | -0.1% | -0.9% | -0.39 | -2.4% | 40.0% | 46.7% | -30.9% |
| M1 | 26 | 7 | -7.5% | 2.4% | -9.8% | -10.9% | -1.77 | -8.0% | 14.3% | 75.0% | -54.9% |
| M2 | 1 | 201 | -0.1% | -0.2% | 0.1% | -0.2% | -1.15 | -0.2% | 48.3% | 18.4% | -39.6% |
| M2 | 4 | 50 | 0.1% | -0.7% | 0.7% | 0.1% | 0.20 | -0.2% | 50.0% | 34.2% | -30.6% |
| M2 | 13 | 15 | -0.4% | -4.0% | 3.6% | 2.7% | 1.37 | -0.8% | 46.7% | 54.0% | -15.4% |
| M2 | 26 | 7 | 0.9% | -5.6% | 6.5% | 5.4% | 0.87 | 0.3% | 57.1% | 66.7% | -9.0% |
| M3 | 1 | 201 | -0.2% | -0.2% | -0.1% | -0.4% | -2.60 | -0.4% | 49.2% | 20.4% | -58.7% |
| M3 | 4 | 50 | -0.2% | -0.5% | 0.4% | -0.3% | -0.50 | -0.5% | 46.0% | 42.6% | -34.7% |
| M3 | 13 | 15 | -1.5% | -2.9% | 1.4% | 0.3% | 0.19 | -2.0% | 40.0% | 61.4% | -15.5% |
| M3 | 26 | 7 | -6.7% | -4.7% | -2.0% | -3.1% | -0.96 | -7.4% | 42.9% | 77.8% | -13.9% |
| M4 | 1 | 201 | -0.2% | -0.1% | -0.1% | -0.5% | -3.41 | -0.4% | 48.3% | 22.6% | -63.5% |
| M4 | 4 | 50 | -0.1% | -0.5% | 0.4% | -0.4% | -0.65 | -0.5% | 50.0% | 48.9% | -31.0% |
| M4 | 13 | 15 | -1.5% | -2.6% | 1.1% | 0.1% | 0.10 | -2.0% | 33.3% | 64.0% | -17.2% |
| M4 | 26 | 7 | -3.3% | -5.9% | 2.6% | 1.4% | 0.41 | -3.8% | 57.1% | 63.9% | -2.0% |

Vòng quay tercile top theo tháng (tái cân bằng 4 tuần, 1 chiều, OOS): M1 30.9%, M2 34.2%, M3 42.6%, M4 48.9%.

## 4. Giá trị tăng thêm của biến dòng tiền (Fama-MacBeth, OOS, VN100)
Hồi quy cắt ngang tuần: lợi suất vượt trội ~ z(M2) + z(RTS) + z(CMF20). Hệ số TB (đơn vị: lợi suất mỗi 1 độ lệch chuẩn z).

| h | Biến | Hệ số | t NW | q (BH) |
|---|---|---|---|---|
| 1 | M2 | 0.0015 | 1.56 | 0.320 |
| 1 | RTS | -0.0008 | -1.19 | 0.375 |
| 1 | CMF20 | -0.0009 | -1.34 | 0.320 |
| 4 | M2 | 0.0050 | 1.44 | 0.320 |
| 4 | RTS | -0.0014 | -0.62 | 0.740 |
| 4 | CMF20 | -0.0011 | -0.50 | 0.741 |
| 13 | M2 | 0.0171 | 1.53 | 0.320 |
| 13 | RTS | -0.0102 | -1.59 | 0.320 |
| 13 | CMF20 | 0.0001 | 0.01 | 0.992 |
| 26 | M2 | 0.0212 | 1.55 | 0.320 |
| 26 | RTS | -0.0218 | -2.07 | 0.320 |
| 26 | CMF20 | -0.0009 | -0.09 | 0.992 |

## 5. Theo chế độ thị trường (xu hướng VN100 26 tuần trước thời điểm tín hiệu), IC toàn kỳ 2019-nay, h = 4 và 13
| Mô hình | h | VN100 tăng: n / IC | VN100 giảm: n / IC |
|---|---|---|---|
| M1 | 4 | 237 / 0.014 | 103 / -0.025 |
| M1 | 13 | 232 / -0.018 | 99 / -0.046 |
| M2 | 4 | 237 / 0.002 | 103 / 0.029 |
| M2 | 13 | 232 / -0.000 | 99 / -0.029 |
| M3 | 4 | 237 / -0.010 | 103 / -0.011 |
| M3 | 13 | 232 / -0.024 | 99 / -0.046 |
| M4 | 4 | 237 / 0.009 | 103 / -0.059 |
| M4 | 13 | 232 / 0.009 | 99 / -0.064 |

## 6. Độ nhạy (chỉ để xem độ ổn định, không chọn bản tốt nhất): IC OOS vs VN100, h = 4 / 13
| Biến thể | n mã TB | M1 h4 / h13 | M2 h4 / h13 | M3 h4 / h13 | M4 h4 / h13 |
|---|---|---|---|---|---|
| cơ sở (trọng số 20/35/30/15, ADTV>=100m) | 18 | 0.008 / -0.051 | 0.031 / 0.020 | 0.015 / -0.014 | 0.026 / 0.022 |
| trọng số 25/25/25/25 | 18 | 0.008 / -0.047 | 0.045 / 0.033 | 0.024 / -0.009 | 0.030 / 0.020 |
| trọng số 4w-nặng 50/25/15/10 | 18 | 0.011 / -0.037 | 0.029 / 0.027 | 0.015 / -0.015 | 0.022 / 0.026 |
| trọng số 52w-nặng 10/15/25/50 | 18 | 0.021 / -0.040 | 0.060 / 0.026 | 0.034 / -0.017 | 0.041 / 0.024 |
| ADTV>=200m | 15 | 0.005 / -0.070 | 0.050 / 0.010 | 0.033 / -0.030 | 0.038 / 0.016 |
| ADTV>=500m | 12 | -0.020 / -0.136 | 0.054 / -0.027 | 0.032 / -0.061 | 0.030 / -0.013 |

## 7. Trạng thái quan sát A-D (sự kiện = tuần đầu của chuỗi trạng thái), vượt chỉ số ngành LOO
Phần bù = lợi suất vượt LOO của mã trừ trung bình các mã đủ điều kiện cùng tuần (loại ảnh hưởng thị trường chung). CI95 bootstrap theo khối tuần. Vào lệnh sau 1 tuần.

| Trạng thái | h | Kỳ | n sự kiện | Phần bù TB | CI95 | Thắng TB |
|---|---|---|---|---|---|---|
| A | 4 | IS | 44 | -0.4% | [-3.0%, 2.1%] | 40.9% |
| A | 4 | OOS | 56 | -0.8% | [-2.6%, 1.3%] | 46.4% |
| A | 13 | IS | 44 | -4.1% | [-8.6%, -0.1%] | 29.5% |
| A | 13 | OOS | 53 | -2.0% | [-5.0%, 1.6%] | 35.9% |
| B | 4 | IS | 3 | 1.8% | [1.5%, 2.4%] | 66.7% |
| B | 4 | OOS | 21 | -0.7% | [-3.2%, 1.8%] | 52.4% |
| B | 13 | IS | 3 | 3.1% | [2.9%, 3.4%] | 100.0% |
| B | 13 | OOS | 20 | -0.7% | [-5.8%, 4.0%] | 50.0% |
| C | 4 | IS | 51 | -0.3% | [-2.1%, 1.5%] | 49.0% |
| C | 4 | OOS | 101 | 0.1% | [-1.0%, 1.1%] | 47.5% |
| C | 13 | IS | 51 | -0.9% | [-3.8%, 2.2%] | 43.1% |
| C | 13 | OOS | 99 | -0.6% | [-2.8%, 1.5%] | 41.4% |
| D | 4 | IS | 53 | -1.4% | [-4.5%, 1.4%] | 41.5% |
| D | 4 | OOS | 108 | -0.6% | [-1.7%, 0.6%] | 43.5% |
| D | 13 | IS | 53 | -3.6% | [-8.5%, 0.9%] | 39.6% |
| D | 13 | OOS | 103 | -1.0% | [-2.8%, 0.8%] | 41.8% |

Quy tắc gọi là "tín hiệu" (đặt trước): tín hiệu chỉ khi OOS (2023+) có n>=30 ở h=4 và 13 và CI95 bootstrap khối loại trừ 0 đúng chiều kỳ vọng (A,B dương; C,D âm).

- Trạng thái A: giữ là "trạng thái quan sát" (h=4: CI [-0.0264,0.0129] không loại trừ 0 đúng chiều; h=13: CI [-0.0502,0.016] không loại trừ 0 đúng chiều).
- Trạng thái B: giữ là "trạng thái quan sát" (h=4: n=21<30; h=13: n=20<30).
- Trạng thái C: giữ là "trạng thái quan sát" (h=4: CI [-0.0101,0.0107] không loại trừ 0 đúng chiều; h=13: CI [-0.0282,0.0147] không loại trừ 0 đúng chiều).
- Trạng thái D: giữ là "trạng thái quan sát" (h=4: CI [-0.0173,0.0063] không loại trừ 0 đúng chiều; h=13: CI [-0.0284,0.0078] không loại trừ 0 đúng chiều).

## 8. Kiểm soát thiên lệch và giới hạn
- Nhìn trước (look-ahead): tín hiệu cuối tuần t, vào lệnh cuối tuần t+1 (trễ 1 tuần); engine xếp hạng/phần dư/dòng tiền đã kiểm tra PIT (tests/rs-flow*.test.py). Chia IS/OOS cố định, không chọn tham số theo kết quả.
- Thiên lệch sống sót: rổ là 20 mã Điện hiện tại, mã hủy niêm yết/tạm ngừng trước đây không có mặt; đây là thiên lệch dương cho mọi mô hình. Không có lịch sử thành phần ngành theo thời điểm.
- Lợi suất chồng lấn (h > 1): dùng t-stat Newey-West lag max(4,h), bootstrap khối, và danh mục không chồng lấn. Mã không có giá cuối kỳ thoát bị loại (không giả định thanh lý).
- Kiểm định nhiều lần: báo cáo 32 IC OOS (4 mô hình x 4 h x 2 benchmark), 24 hệ số Fama-MacBeth và 8 kiểm định trạng thái; q = hiệu chỉnh Benjamini-Hochberg trong từng họ. Bảng độ nhạy và chế độ thị trường chỉ mô tả, không dùng để chọn.
- N nhỏ (trung vị 18 mã/tuần) nghĩa là IC từng tuần rất nhiễu, tercile chỉ khoảng 4-6 mã/nhóm; 4 năm OOS chứa rất ít kỳ độc lập ở h=13 và 26 (khoảng 15 và 8). Kết quả có công suất kiểm định thấp: không có ý nghĩa thống kê không đồng nghĩa với không có tác dụng, nhưng cũng không đủ để khẳng định có.
- Chi phí: 40 bps mỗi chiều; chưa tính tác động giá với mã kém thanh khoản (ngưỡng 100 triệu/phiên là thấp), thuế, ngày không giao dịch. Chỉ chạy ngành Điện.

## Kết luận (tự động theo số liệu OOS)
- Không có ô IC OOS nào so với VN100 dương và có q(BH) < 0,10: dữ liệu OOS KHÔNG ủng hộ khả năng dự báo có ý nghĩa thống kê của các mô hình. Các biểu đồ RS & Flow nên giữ vai trò mô tả hiện trạng, không gắn nhãn dự báo.
- Trạng thái A-D: không trạng thái nào đạt quy tắc OOS, tất cả vẫn là "trạng thái quan sát".
