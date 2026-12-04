# Thép Trung Quốc — báo cáo kỹ thuật (03/12/2026)

Tab con **Thép Trung Quốc** trong Bức tranh ngành (`Thep/?sub=china#mt2`; link cũ `#mt15` tự chuyển tới đây). Giao diện: `Thep/app/steel-china.js` + `steel-china.css`;
tab con khai báo trong PICT của `Thep/app/steel-frame.js` (khóa `china`, dựng khi tab con hiện). Dữ liệu: `data/steel/china/china-steel.js`
(`window.STEEL_CN`), dựng bởi `scripts/build_china_steel.py` từ tệp gốc đã lưu, không gõ tay số.

## Đường dữ liệu

| Bước | Tệp |
|---|---|
| WiData (thủ công qua routine Claude, tháng) | lời gọi: `data/steel/china/wi-contract.json` → tệp gốc nguyên văn `data/raw/wi/china-steel/*.json` |
| CISA 10 ngày (CI) | `scripts/fetch_mdh_page_table.py china-steel-output-inventory-cisa-2648 data/raw/public/cisa_tenday_long.csv` (đọc trang công khai, gộp kỳ mới vào CSV — lịch sử tích lũy dần) |
| Hải quan TQ theo lượng (CI) | `scripts/fetch_gacc_commodity.py data/raw/public/gacc_trade_YYYY.csv [YYYY]` — bảng (13)(14) hàng hóa chủ yếu theo lượng và giá trị |
| Dựng | `PYTHONUTF8=1 python scripts/build_china_steel.py` → `data/steel/china/china-steel.js` (ghi nguyên tử; thiếu tệp gốc thì giữ chuỗi cũ, ghi vào `missing`) |
| CI | `scripts/ci_public_feeds.sh` (khối "Thép Trung Quốc"), `scripts/ci_stage_data.sh` (commit `data/steel/china/china-steel.js`, `data/raw/public`) |
| Lịch | `updates/registry.json`: `steel.wi.china`, `steel.public.china` |

Mỗi chuỗi có: `series_id, name, unit, freq, source, coverage, method, status (actual/derived), pts, captured_at, last_updated`; chuỗi hải quan có thêm `jf` (tháng 2 là số gộp tháng 1–2 nếu có).

## Nguồn và endpoint đã kiểm

| Nguồn | Endpoint | Chuỗi | Kỳ có số |
|---|---|---|---|
| NBS qua WiData | `wi_data_macro` bảng 168 (sản phẩm công nghiệp), 158/160 (BĐS), IIP, PMI, FAI | thép thô, gang, thép cán, thép thanh vằn, thép dây, thép tấm cán nguội, thép băng khổ vừa, ống hàn, quặng sắt thô, than cốc, xe cơ giới, xi măng; diện tích khởi công/đang xây/hoàn công, đầu tư BĐS, FAI hạ tầng, IIP, PMI | 2010–T10/2026 (BĐS từ 2012, hạ tầng từ 2017); NBS không có số riêng tháng 1–2 (để trống) |
| Hải quan TQ qua WiData | bảng 176 (theo mặt hàng, USD), 317/318 (HS4 × đối tác, USD) | giá trị xuất/nhập sắt thép, quặng + phế liệu, than; TQ xuất sang Việt Nam HS 7207/7208/7209/7210/7213/7214; nhập quặng sắt (HS 2601), than (HS 2701) theo 6 nước; xếp hạng đối tác HS 7208, 7210 năm 2025 | 2018–T10/2026 (mặt hàng); 2015–T10/2026 (HS4) |
| Hải quan TQ (english.customs.gov.cn) | `http://english.customs.gov.cn/statics/report/monthly.html`, `monthlyYYYY.html` → trang tháng `/Statics/<guid>.html` | KHỐI LƯỢNG + giá trị: xuất khẩu thép thành phẩm (tổng, thanh que, góc hình, tấm lá, dây), xuất than cốc; nhập thép thành phẩm, quặng sắt, than đá và than non; đơn giá = giá trị ÷ lượng | 2018–T10/2026 |
| worldsteel qua WiData | `wi_data_industry_supply_and_demand` bảng 359 | thép thô, gang: Trung Quốc và thế giới | thép thô 2022–T9/2026; gang 2025–T9/2026; TQ không có số riêng tháng 1 |
| CISA qua MacroDataHub | trang `https://macrodatahub.com/data/china-steel-output-inventory-cisa-2648` (dữ liệu nhúng trong HTML) | thép thô, gang, thép thành phẩm bình quân ngày; tồn kho thép thành phẩm — doanh nghiệp trọng điểm; thép thô ước toàn quốc | trang chỉ có 31 kỳ gần nhất (20/01–20/11/2026); lịch sử tích lũy từ nay |
| Hải quan Việt Nam qua WiData | `wi_data_macro` 97252, 92755 | Việt Nam nhập sắt thép từ TQ, tổng nhập sắt thép (USD); tỷ trọng TQ | 2015–T10/2026 |
| Giá nguyên liệu | dùng lại `data/steel-public-data.js` (WiData) đã có trên trang | quặng sắt giao ngay, than cốc, thép phế (CNY/tấn) | 2024–T11/2026 |

## Chưa lấy được / chưa triển khai và lý do

- **Lịch sử CISA trước 01/2026**: MacroDataHub chỉ phục vụ toàn bộ lịch sử qua `/api/...` mà `robots.txt` cấm → không dùng. Chart theo mùa, Quanh Tết và heatmap tồn kho tự bật khi CSV tích lũy đủ ≥ 2 năm; hiện chỉ hiện chuỗi lịch sử. Muốn có ngay lịch sử từ 2019: xin phép MacroDataHub hoặc lấy từ bản tin CISA (chinaisa.org.cn).
- **Quyền tái phân phối CISA**: nhãn CC BY 4.0 do MacroDataHub gắn, chủ số liệu là CISA — cần xác nhận trước khi dùng rộng.
- **Tồn kho thương mại, tồn kho theo sản phẩm (rebar, HRC, CRC, thép dây, thép tấm), tồn kho quặng tại cảng, tỷ lệ vận hành / sử dụng công suất lò cao, tỷ lệ nhà máy có lãi, biên lợi nhuận nhà máy**: chỉ có ở Mysteel/SMM (trả phí). Không triển khai, không thay bằng số giả.
- **Sản lượng HRC riêng (NBS)**: NBS không công bố chỉ tiêu HRC; chỉ có thép tấm cán nguội, thép băng khổ vừa.
- **Nhập khẩu than luyện cốc riêng, thép phế riêng**: hải quan TQ (bảng chủ yếu) chỉ có "than đá và than non"; WiData gộp "quặng kim loại và phế liệu". Không tách, ghi rõ trong ⓘ.
- **Khối lượng TQ xuất sang Việt Nam theo HS (HRC, CRC, mạ)**: WiData chỉ có giá trị USD; UN Comtrade có khối lượng nhưng số TQ chỉ tới 12/2024. Đang dùng giá trị USD.
- **Khối lượng Việt Nam nhập thép từ TQ**: WiData chỉ có giá trị USD theo nước.
- **Bản đồ thế giới thị trường xuất khẩu**: thay bằng xếp hạng đối tác (HS 7208, 7210) — chưa có bản đồ thế giới trong bộ component.
- **Asset Map (Global Energy Monitor GIST)**: tải dữ liệu cần điền form đăng ký; để giai đoạn sau.
- **Tiêu thụ biểu kiến**: chưa tính — sản lượng (NBS thép cán) và xuất nhập khẩu (hải quan "thép thành phẩm") khác phạm vi sản phẩm.
- **Giá quặng/than/HRC dài từ 2016**: WiData nén chuỗi ngày dài thành quý; dùng chuỗi tháng đã có (từ 2024).

## Chi phí dữ liệu

Không phát sinh: WiData (tài khoản sẵn có), trang công khai hải quan TQ, MacroDataHub (trang công khai), không API trả phí.
