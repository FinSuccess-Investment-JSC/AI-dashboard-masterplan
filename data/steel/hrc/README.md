# HRC Market Monitor — dữ liệu và phương pháp (03/12/2026)

Tab **Thép › Bức tranh ngành › 03 HRC (thép cán nóng)**. Giao diện `Thep/app/steel-hrc.js` (dùng bộ chart `SteelChina.kit` trong `steel-china.js`);
dữ liệu `data/steel/hrc/hrc-monitor.js` (`window.STEEL_HRC`) dựng bởi `scripts/build_steel_hrc.py`; sản lượng bán hàng HRC toàn ngành giữ ở `data/steel/hrc-sales.js`.
Đã bỏ toàn bộ chart, KPI, công thức spread lò cao khỏi tab này (chuỗi spread còn dùng ở Tổng quan và bảng so cùng kỳ Toàn ngành nên chưa xóa dữ liệu).

## Nguồn (`sources/`)

| Tệp | Nội dung | Kỳ |
|---|---|---|
| `hpg_hrc.json` | Hòa Phát bán HRC theo quý (tổng; nội địa/xuất khẩu từ Q2/2024), sản lượng sản xuất Q1/2025–Q2/2026 — báo cáo CTCK (WiData), CBTT HPG; mỗi số có URL + trích dẫn | Q1/2021–Q3/2026 |
| `vsa_hrc.json`, `fhs_hrc.json`, `capacity.json` | VSA sản xuất/bán HRC, Formosa, công suất từng nhà máy — thưa, nguồn lệch nhau → chưa dựng chart | rải rác |
| `offer_prices.json` | giá chào HRC Hòa Phát (53), Formosa (61); giá tham chiếu SAE1006 CFR Việt Nam (151, SteelOrbis) — trích dẫn đã đối chiếu trang gốc | 12/2022–10/2026 |
| `trade_defense_events.json` | 9 mốc AD20, AC03.AD20 (Bộ Công Thương): số quyết định, ngày ký, ngày hiệu lực, phạm vi, mức thuế | 07/2024–07/2026 |
| `comtrade_vn_{imports,exports}_hrc.csv` | UN Comtrade, Việt Nam báo cáo, theo HS6 × đối tác × tháng (`scripts/fetch_comtrade_vn_hrc.py`) | 01/2018–12/2023 (Comtrade chưa có số Việt Nam mới hơn) |
| `hs_mapping.csv` | phạm vi mã HS tính là HRC, lý do từng mã | — |
| `../../raw/wi/steel-hrc/*.json` | WiData: Nhật (HS 7208+7225, kg), Hàn (tấn), Ấn Độ (7208, kg), Trung Quốc (7208+7225, chỉ USD) báo cáo xuất sang Việt Nam | 2018–09/10/2026 |

**Phạm vi HRC (thống kê thương mại):** HS 7208 dạng cuộn (720810, 720825–27, 720836–39) + 722530 (HRC hợp kim bo, giai đoạn 2018–2021 hàng Trung Quốc khai chủ yếu mã này). Không gồm thép tấm (720840, 720851–54, 722540), thép băng < 600 mm (7211), 720890. Phạm vi chịu thuế AD20 khác (độ dày 1,2–25,4 mm, rộng ≤ 1.880 mm…) — không trộn.

## Chưa dựng (thiếu số nhất quán)

- Cân đối cung cầu / tiêu thụ biểu kiến, tỷ trọng nhập khẩu trên tiêu thụ: chưa có chuỗi **sản lượng sản xuất** HRC toàn ngành theo kỳ (VSA chỉ có vài quý), và số nhập khẩu Việt Nam mới tới 12/2023.
- Cơ cấu nguồn cung theo doanh nghiệp: thiếu bán nội địa Formosa theo kỳ.
- Công suất theo nhà máy, tỷ lệ huy động: nguồn lệch (Formosa 5,0 / 5,2 / ~6 triệu tấn; Dung Quất 1 cán nóng 3,5 vs 2 triệu tấn; tổng HPG 8,6 vs 9 triệu tấn); chưa có ngày vận hành chính thức của Formosa.
- Sản lượng hạ nguồn (tôn mạ, CRC, ống) theo kỳ: chưa có chuỗi toàn ngành trên dashboard.
- Giá chào quy VND: chuỗi tỷ giá USD/VND hiện có chỉ từ 2025.
- KPI nhập khẩu HRC: số Việt Nam mới nhất 12/2023.

## Ghi chú phương pháp

- Mỗi quý HPG chọn một số chính: ưu tiên một nguồn ghi đủ tổng + nội địa + xuất khẩu (để cộng khớp), rồi số công bố trực tiếp, chính xác nhất; nguồn khác ghi ở `alt`. Bỏ Q3/2020 (100.000 tấn tròn, mâu thuẫn mốc ra mắt).
- 03/12/2026: bỏ chart chênh lệch giá chào nội địa − CFR (lệch thời điểm: giá chào chốt đầu tháng so với bình quân CFR cả tháng). Dữ liệu `premium` vẫn dựng trong hrc-monitor.js nhưng không hiển thị.
- Giá nhập khẩu bình quân theo nước = tổng trị giá ÷ tổng khối lượng cùng tháng.
- Mốc chính sách dùng ngày hiệu lực; khi chỉ có ngày ký thì ghi rõ "ký".
