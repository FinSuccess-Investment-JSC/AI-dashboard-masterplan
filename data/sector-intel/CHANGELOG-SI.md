# CHANGELOG-SI — cải tổ chart RS / Money Flow / Rotation (khung do A1 tạo, UI agent điền)

Mỗi chart một mục: id, vấn đề (số đo từ AUDIT.md), phương pháp áp dụng, kết quả kiểm tra (số đo lại sau khi sửa: bậc đổi/tuần, % đổi hạng, giao cắt top-8, đảo dấu; kèm trễ phát hiện). Nguồn dữ liệu hiển thị: Widata.

| ID | Nhóm | Vấn đề (AUDIT) | Phương pháp | Kết quả kiểm tra | Người sửa | Ngày |
|---|---|---|---|---|---|---|
| OV01 | E | 2,39 bậc/tuần; 78,8% ngành đổi hạng/tuần; 3,3 giao cắt/tuần (4W: 4,23 / 88% / 6,1) | _điền_ | _điền_ | | |
| OV02 | A+D | noise 0,107; đảo dấu 9,8%/tuần | _điền_ | _điền_ | | |
| OV03 | B | noise 0,028-0,047; giao cắt 0,7/tuần | _điền_ | _điền_ | | |
| OV04 | B | noise 0,049; lag1 dAC +0,52 (đã TB 4W) | _điền_ | _điền_ | | |
| OV05 | F | raw 12,3 đổi/ngành/năm; 21,6% đoạn 1 tuần; confirmed 9,0 và 2,0% | _điền_ | _điền_ | | |
| OV06 | C | above_ma10 0,120; ma40 0,052; out_13 0,089 | _điền_ | _điền_ | | |
| OV07 | B/A | top3 0,053; hhi 0,051; disp_std 0,083; disp_iqr 0,128 | _điền_ | _điền_ | | |
| RS01 | B | noise 0,028 | _điền_ | _điền_ | | |
| RS02 | E | như OV01 (13W 2,39/78,8%/3,3) | _điền_ | _điền_ | | |
| RS03 | A | noise 0,127; 13,7% đảo quanh 50; giao cắt 4,8/tuần (104W) | _điền_ | _điền_ | | |
| RS04 | A+D | như OV02 | _điền_ | _điền_ | | |
| RS05 | A | 4W noise 0,179, đảo dấu 20,6%; 13W 0,107 | _điền_ | _điền_ | | |
| RS06 | A | như RS04 (giá trị 1 tuần) | _điền_ | _điền_ | | |
| RS07 | E | |d4 hạng| TB 4,65 bậc; 1,6 ngành vào top-8/tuần | _điền_ | _điền_ | | |
| RS08 | A | như RS03 | _điền_ | _điền_ | | |
| RS09 | B | noise 0,023-0,075 | _điền_ | _điền_ | | |
| RS10 | B | noise 0,023 | _điền_ | _điền_ | | |
| RS11 | B/A | std 0,083; IQR 0,128 | _điền_ | _điền_ | | |
| RS12 | A | như RS03 | _điền_ | _điền_ | | |
| MF01 | B | noise 0,049 | _điền_ | _điền_ | | |
| MF02 | A+D | noise 0,121-0,137; lag1 dAC +0,47; đảo dấu 17,8% | _điền_ | _điền_ | | |
| MF03 | A | noise 0,118-0,123; đảo quanh 50 14-16%; giao cắt 4,1-4,4/tuần | _điền_ | _điền_ | | |
| MF04 | E | 3,13 bậc/tuần; 83,6% đổi; 4,2 giao cắt/tuần | _điền_ | _điền_ | | |
| MF05 | B | noise 0,089; lag1 dAC +0,52 | _điền_ | _điền_ | | |
| MF06 | B | noise 0,059 | _điền_ | _điền_ | | |
| MF07 | A | như MF02 | _điền_ | _điền_ | | |
| MF08 | B | noise 0,049 | _điền_ | _điền_ | | |
| MF09 | A+D | như MF03 | _điền_ | _điền_ | | |
| MF10 | B/A | net_value_4w noise 0,107-0,118, đảo dấu 14,7%; tuần: 0,267-0,292, 37-38% đảo, lag1 dAC -0,42 | _điền_ | _điền_ | | |
| MF11 | B/A | 0,107-0,121 | _điền_ | _điền_ | | |
| MF12 | B | value_4w 0,071; value_weekly 0,229-0,325 (không dùng) | _điền_ | _điền_ | | |
| MF13 | A | như MF03 | _điền_ | _điền_ | | |
| MF14 | A | như MF03 | _điền_ | _điền_ | | |
| ROT01 | F | như OV05 | _điền_ | _điền_ | | |
| ROT02 | F | |d%Leading| TB 7,5 điểm/tuần (confirmed), 9,4 (raw) | _điền_ | _điền_ | | |
| ROT03 | D | noise 0,179 (răng cưa tăng-reset) | _điền_ | _điền_ | | |
| ROT04 | F | TB 1,15/tuần; 49,6% tuần bằng 0; p95=5 | _điền_ | _điền_ | | |
| ROT05 | A | như RS03 | _điền_ | _điền_ | | |
| ROT06 | A+D | như RS03 | _điền_ | _điền_ | | |
| ROT07 | A | như RS03 | _điền_ | _điền_ | | |
| ROT08 | A | như RS03 | _điền_ | _điền_ | | |
| ROT09 | G | thống kê tĩnh | _điền_ | _điền_ | | |
| BR01 | A | noise 0,124-0,135; lag1 dAC -0,17; đảo quanh 50 15,7-16,7%; giao cắt 4,3/tuần | _điền_ | _điền_ | | |
| BR02 | E | 3,07-3,18 bậc/tuần; 84-85% đổi; 4,6 giao cắt/tuần | _điền_ | _điền_ | | |
| BR03 | C | noise 0,138-0,145; lag1 dAC -0,10/-0,19; giao cắt 4,6/tuần | _điền_ | _điền_ | | |
| BR04 | C | noise 0,066-0,095; lag1 dAC -0,17/-0,25 | _điền_ | _điền_ | | |
| BR05 | C | noise 0,107-0,124; lag1 -0,14/-0,17 | _điền_ | _điền_ | | |
| BR06 | C | như OV06 | _điền_ | _điền_ | | |
| BR07 | C+D | như BR04 | _điền_ | _điền_ | | |
| BR08 | C+D | như BR01 | _điền_ | _điền_ | | |
| BR09 | A | noise 0,104-0,115; giao cắt 2,4-4,0/tuần | _điền_ | _điền_ | | |
| BR10 | E | 2,42-2,61 bậc/tuần; 80-82% đổi; 3,3 giao cắt/tuần | _điền_ | _điền_ | | |
| BR11 | C | như BR04 | _điền_ | _điền_ | | |
| BR12 | C | như BR04 | _điền_ | _điền_ | | |
| FV01 | B | noise 0,040; mẫu ngày, 51 đổi/năm | _điền_ | _điền_ | | |
| FV02 | B | noise 0,039 | _điền_ | _điền_ | | |
| FV03 | B+D | noise 0,045 | _điền_ | _điền_ | | |
| FV04 | B+D | noise 0,050 | _điền_ | _điền_ | | |
| FV05 | B | 0,040 | _điền_ | _điền_ | | |
| FV06 | B | 0,039 | _điền_ | _điền_ | | |
| FV07 | B | ~0,04 | _điền_ | _điền_ | | |
| FV08 | B | 0,040 | _điền_ | _điền_ | | |
| FV09 | B | 0,039 | _điền_ | _điền_ | | |
| FV10 | B | 0,045 | _điền_ | _điền_ | | |
| FV11 | B | đổi 4 lần/năm (bậc thang); noise 0,016 | _điền_ | _điền_ | | |
| FV12 | B | 0,017 | _điền_ | _điền_ | | |
| FV13 | B | 0,018 | _điền_ | _điền_ | | |
| FV14 | B | 0,020 | _điền_ | _điền_ | | |
| FV15 | B | 0,010-0,012; lẫn đơn vị (2 trục) | _điền_ | _điền_ | | |
| BT01-BT10 | G | thống kê tĩnh theo kỳ/năm | _điền_ | _điền_ | | |
| BT11-BT13 | G | thống kê theo loại tín hiệu | _điền_ | _điền_ | | |
| BT14 | B | đếm | _điền_ | _điền_ | | |
| BT15 | B | noise 0,023 | _điền_ | _điền_ | | |
