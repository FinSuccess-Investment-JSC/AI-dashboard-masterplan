# NẠP-3 — dòng P7 của CSV AI ngoài (06/12/2026)

Nguồn đầu vào: `data/raw/gas-supply/external-ai/vietnam_gas_lng_P1_P7_2026-12-06.csv` (dữ liệu chưa tin cậy; mỗi dòng A-rated phải được mở trang gốc và đối chiếu câu/ngày trước khi nạp). File gốc tải về để đối chiếu: `data/raw/gas-supply/projects-verify/` (gitignored).

## Đã đối chiếu và nạp (đúng câu/ngày ở trang gốc)
| Dòng CSV | Kết quả |
|---|---|
| FID Lô B 28/03/2024 (MOECO) | Khớp nguyên văn ("on March 28, 2024"). Nạp, FID của MOECO. |
| Ô Môn IV: ký EPC 06/06/2025 | Khớp (Petrovietnam). Nạp; là EPC nhà máy điện, không phải EPC mỏ. |
| Khởi công tuyến ống trên bờ 02/07/2025 | Khớp. Nạp (phần trung nguồn). |
| First gas Lô B: QĐ 338 (12/2026) | Khớp, PDF trang 13 (Công báo 605+606 ngày 10/05/2024, QĐ ngày 24/04/2024). Nạp là kế hoạch **đã thay**. |
| First gas Lô B: quý III/2027 (Petrovietnam, bản tin 06/2025) | Khớp (bài đăng sau 08/11/2025). Nạp là kế hoạch đã thay. |
| First gas Lô B: cuối tháng 8/2027 (Petrovietnam 18/11/2026) | Khớp. Nạp là kế hoạch **hiện hành** (`current_plan=true`). |
| COD Ô Môn IV cuối 2028 | Khớp (cả bản 06/2025 và 18/11/2026). Nạp, precision=year. |
| Sư Tử Trắng 2B: giếng ST-9P đón khí thương mại 13h15 29/06/2026 | Khớp (bài đăng 20/07/2026). Nạp, ghi rõ là mốc giếng, không phải plateau toàn mỏ. |
| Kình Ngư Trắng–Nam First Oil 14/07/2025 | Khớp, là DẦU. Nạp, ghi rõ không phải first gas. |
| Cá Voi Xanh first gas 2028 | Khớp QĐ 338 (trang 13). Nạp, kế hoạch, chưa có FID. |
| Cái Mép 3 MTPA mở rộng 6 MTPA, thương mại 06/2025 | Khớp GIIGNL 2026 (PDF trang 26 = trang in 48). Nạp. |
| Cái Mép vận hành từ Q3/2025 | Khớp AG&P LNG 21/04/2026 (trang 1). Nạp song song với GIIGNL, không chọn hộ. |
| Thị Vải 1 Mtpa vận hành 07/2023; 1 → 3 Mtpa, hoàn thành 2030 | Khớp trang PV GAS "Nhập khẩu khí" (mở bằng trình duyệt; curl bị 403). Nạp (ngày đăng metadata 2018 nhưng nội dung 2026). |
| Tái hóa 288 t/h ≈ 9,5 triệu Sm³/ngày | Khớp trang PV GAS (đã có sẵn từ DATA-6 qua vietstock). |
| Sơn Mỹ 3,6 → 6 Mtpa; Petrovietnam cũ 3 Mtpa | Khớp trang PV GAS và Petrovietnam. Nạp, bản 3 Mtpa đánh dấu `superseded`. |

## Bổ sung ngoài CSV (đã đối chiếu cùng lúc)
- QĐ 338 Bảng 3: đường ống Lô B–Ô Môn 6,4 tỷ m³/năm (329 km); đường ống Cá Voi Xanh 7–11 tỷ m³/năm (90–110 km, khoảng giá trị `value_min/value_max`, `value=null`); Bảng 6: nhà máy xử lý khí Cá Voi Xanh 9–11 tỷ m³/năm.
- QĐ 338 Bảng 4: mở rộng Thị Vải ghi 2 triệu tấn/năm (khác 3 của PV GAS).
- Cái Mép: bồn chứa 220.000 m³ (3 bồn, AG&P).
- Vũng Áng: chủ trương đầu tư QĐ 41/QĐ-UBND 18/09/2025, giai đoạn 1 ~3 triệu tấn/năm, dự kiến 2029–2030 (PV GAS).
- Tài sản mới trong `assets.json`: `terminal_son_my`, `terminal_vung_ang`, `field_ca_voi_xanh`, `field_kinh_ngu_trang` (27 tài sản).

## Bỏ / không nạp
- Các dòng "KHÔNG CÓ" (Liên Chiểu, Cá Voi Xanh FID/EPC, Sơn Mỹ, Cái Mép FID, Thị Vải mở rộng FID...): giữ nguyên là chưa có.
- Không nạp: Liên Chiểu, Cà Ná, Hải Phòng (chưa mở được trang gốc).
- Mốc đã có từ trước, không thuộc CSV, vẫn chưa đối chiếu: hàn mối đầu tiên 25/05/2026, FDP Sư Tử Trắng 2B 20/08/2025, mục tiêu GSPA cuối 2027 (xung đột với mốc ST-9P; giữ, ghi rõ chưa đối chiếu).

## Mâu thuẫn giữa các nguồn (không tự chọn)
1. First gas Lô B: 12/2026 (QĐ 338, 04/2024) → quý III/2027 (Petrovietnam, 2025) → cuối tháng 8/2027 (Petrovietnam, 18/11/2026). Mốc hiện hành dùng bản mới nhất theo ngày công bố; hai mốc cũ giữ lại với `superseded=true`.
2. Cái Mép vận hành thương mại: 06/2025 (GIIGNL) so với Q3/2025 (AG&P).
3. Thị Vải mở rộng: 3 triệu tấn/năm (PV GAS, GIIGNL) so với 2 triệu tấn/năm (QĐ 338 Bảng 4).
4. Cái Mép bồn chứa: 220.000 m³ / 3 bồn (AG&P) so với 1 bồn 120.000 m³ (bảng GIIGNL).
5. Sư Tử Trắng 2B: first gas giếng ST-9P 29/06/2026 (Petrovietnam) so với mục tiêu GSPA cuối 2027 (báo chí, chưa đối chiếu).

## Lưu ý cho agent giao diện (Gantt)
- Trường mới trong `gas_project_milestones.json`: `superseded`, `current_plan`, `source_page`, `date_precision` ∈ {day, month, quarter, year, range, unverified}. Mốc `superseded=true` không nên vẽ như mốc hiện hành.
- `gas_project_capacity.json`: dòng có `value=null` dùng `value_min/value_max`.
- `lng_terminal_project_milestones.json`: thêm `terminal_cai_mep`, `terminal_son_my`, `terminal_vung_ang`; mốc `vung_ang_cod_planned` có `date_end`. Mốc không ngày (`date=null`) không vẽ thanh.
- Không chạy `build_bundle.py` / `build_registry.py` (theo yêu cầu); cần chạy lại ở bước tích hợp.

## File
`scripts/gas_supply/{projects.py,lng_terminal.py,goget_assets.py}`, `data/gas-supply/{assets,gas_project_milestones,gas_project_capacity,lng_terminal_capacity,lng_terminal_project_milestones}.json`, `data/gas-supply/registry/project_milestones_verified.json`.
