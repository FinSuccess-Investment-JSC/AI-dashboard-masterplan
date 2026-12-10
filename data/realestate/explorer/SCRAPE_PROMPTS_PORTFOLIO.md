# Prompt P12. Danh mục sản phẩm theo dự án: tổng, đã bán, còn lại trong rổ hàng

Mục tiêu: trả lời "doanh nghiệp có bao nhiêu sản phẩm, và còn bao nhiêu chưa bán trong danh mục" (kiểu chi tiết như tab KCN). Khác P1 ở chỗ: P1 lấy TỔNG cấp dự án; P12 tách theo LOẠI SẢN PHẨM (căn hộ, nhà phố, biệt thự, shophouse, đất nền, condotel, NOXH...) và là bảng mới `project_products` (chưa có trong repo; thêm bảng và khối giao diện sau khi bạn có dữ liệu).

- Độ khó: 4/5. Số theo loại sản phẩm thường nằm trong: quyết định phê duyệt QH 1/500 (bảng chỉ tiêu), ĐTM, slide "Quỹ đất / Land bank" của bản tin nhà đầu tư, báo cáo thường niên, trang dự án chính thức của chủ đầu tư, bảng hàng/CBTT mở bán.
- Chạy ở: Đợt 2, sau P1 (dùng lại tài liệu đã tải). Chạy MỖI LẦN MỘT MÃ.
- Bảng đích: project_products (mới), data_sources.
- Cách dùng: dán khối dưới đây, điền `______` (mã), AI trả JSON; lưu vào `data/realestate/explorer/staging/P12_products_<MÃ>.json` rồi báo tôi để nạp.

```text
Bạn là trợ lý thu thập dữ liệu bất động sản nhà ở Việt Nam. Bạn KHÔNG thấy kho mã nguồn; mọi ngữ cảnh nằm trong prompt này.

QUY TẮC CẤM BỊA (vi phạm = dòng bị loại):
1. Chỉ ghi số có trong tài liệu bạn ĐÃ MỞ. Không có thì null (không ghi 0, không ước lượng, không chia đều) và đưa vào "not_found". Số 0 chỉ khi tài liệu in đúng 0.
2. Mỗi dòng phải có source_id (khớp data_sources), quote = câu/dòng bảng NGUYÊN VĂN chứa số, page (số trang PDF hoặc tên mục), published (YYYY-MM-DD), data_type.
3. Cấm Widata/WiData/wi.vn/mcp.widata.vn; cấm link cần đăng nhập, link rút gọn, link cache. Link phải mở được công khai.
4. Không cộng/trừ để tạo số mới. Không tự tính units_remaining; chỉ ghi khi nguồn nêu. Nếu nguồn chỉ có tổng và đã bán, ghi hai số đó và để units_remaining = null (hệ thống sẽ tính và gắn calculated).
5. Phân biệt: units_total (quy hoạch/thiết kế theo QH 1/500 hoặc công bố), units_launched (đã mở bán), units_sold (đã bán: nói rõ sale_basis = deposit|spa|handed_over|recognised), units_unlaunched (chưa mở bán). Tỷ lệ hấp thụ = đã bán / đã mở bán, không chia tổng quy hoạch.
6. Số CTCK: data_type = "estimate", note có TÊN CTCK + NGÀY + tên báo cáo. Số doanh nghiệp tự công bố: "actual". Kế hoạch mở bán: "forecast".
7. Số cấp dự án gốc không được chia xuống phân khu; số phân khu không cộng lại vào gốc. Dùng ĐÚNG project_id trong danh sách bên dưới; dự án chưa có id thì để vào "new_projects_seen", không tự đặt id.
8. period = kỳ số liệu "YYYY-Qn" hoặc "YYYY"; số actual không sau 2026-Q3; published >= ngày cuối của period. Ưu tiên kỳ MỚI NHẤT có công bố (2026, tối thiểu 2025).
9. Cùng một dự án nhiều nguồn khác số: dòng chính là số của doanh nghiệp; số khác ghi ở note kèm nguồn + ngày.
10. Chỉ trả MỘT khối JSON hợp lệ (không chú thích, không dấu phẩy thừa), sau đó bảng tự kiểm. Không văn xuôi giữa hai phần.

MỤC TIÊU
Với MỖI dự án của mã được giao, lập danh mục sản phẩm theo LOẠI, mới nhất có thể:
- product_type: apartment | lowrise (nhà liền kề/phố) | villa | shophouse | land_plot (đất nền) | condotel | social_housing | commercial | other
- product_label: tên loại theo nguồn (vd "Căn hộ", "Biệt thự đơn lập", "Shophouse")
- units_total, units_launched, units_sold, units_remaining (đã mở bán chưa bán), units_unlaunched, nsa_m2 (diện tích sàn/diện tích đất bán), avg_price_mn_m2 (triệu đồng/m2, giá công bố của đợt mở bán gần nhất)
- Thêm một dòng tổng cấp dự án (product_type = "total") khi nguồn có tổng, để kiểm tra chéo: tổng các loại phải khớp dòng total trong sai số 2% (cùng kỳ, cùng nguồn). Nếu không khớp, KHÔNG ép; ghi note.
Ưu tiên theo thứ tự nguồn: (1) bản tin nhà đầu tư / báo cáo thường niên / CBTT của doanh nghiệp; (2) quyết định phê duyệt QH 1/500, ĐTM, trang dự án chính thức; (3) báo cáo CTCK (estimate).

MÃ LÀM LẦN NÀY: ______ (một mã trong danh sách dưới; làm hết dự án của mã đó rồi dừng).

DANH SÁCH DỰ ÁN (project_id | tên | trạng thái | tỉnh hiện hành | diện tích đất đã có):
VHM (15 dòng):
  - vhm-wonder | Vinhomes Wonder City | đang bán | Thành phố Hà Nội | land_ha=133.4
  - vhm-green-city | Vinhomes Green City | đang bán | Tây Ninh | land_ha=197.2
  - vhm-golden-city | Vinhomes Golden City | đang bán | Thành phố Hải Phòng | land_ha=240.6
  - vhm-green-paradise | Vinhomes Green Paradise | đang bán | Thành phố Hồ Chí Minh | land_ha=2870.0
  - vhm-happy-home-trang-cat | Happy Home Tràng Cát | đang bán | Thành phố Hải Phòng | land_ha=28.1
  - vhm-hai-van-bay | Vinhomes Hải Vân Bay | đang bán | Thành phố Đà Nẵng | land_ha=512.2
  - vhm-global-gate-ha-long | Vinhomes Global Gate Hạ Long | đang bán | Quảng Ninh | land_ha=4120.8
  - vhm-saigon-park | Vinhomes Sài Gòn Park | đang bán | Thành phố Hồ Chí Minh | land_ha=None
  - vhm-ocean-2 | Vinhomes Ocean Park 2 | đang bán | Hưng Yên | land_ha=None
  - vhm-ocean-3 | Vinhomes Ocean Park 3 | đang bán | Hưng Yên | land_ha=None
  - vhm-smart-city | Vinhomes Smart City | đang bán | Thành phố Hà Nội | land_ha=None
  - vhm-royal-island | Vinhomes Royal Island | đang bán | Thành phố Hải Phòng | land_ha=None
  - vhm-grand-park | Vinhomes Grand Park | đang bán | Thành phố Hồ Chí Minh | land_ha=None
  - vhm-phuoc-vinh-tay | Khu đô thị mới Phước Vĩnh Tây | chờ pháp lý | Tây Ninh | land_ha=1089.6
  - vhm-cam-ranh | Khu đô thị ven vịnh Cam Ranh | chờ pháp lý | Khánh Hòa | land_ha=1254.0
NVL (15 dòng):
  - nvl-aqua-city | Cụm Aqua City | đang bán | Đồng Nai | land_ha=None
  - nvl-phan-thiet | NovaWorld Phan Thiết | đang bán | Lâm Đồng | land_ha=None
  - nvl-ho-tram | NovaWorld Hồ Tràm | đang bán | Thành phố Hồ Chí Minh | land_ha=None
  - nvl-ho-tram-tropicana | The Tropicana | đang bán | Thành phố Hồ Chí Minh | land_ha=None [con của nvl-ho-tram]
  - nvl-ho-tram-wonderland | Wonderland | đang bán | Thành phố Hồ Chí Minh | land_ha=None [con của nvl-ho-tram]
  - nvl-grand-manhattan | The Grand Manhattan | chờ pháp lý | Thành phố Hồ Chí Minh | land_ha=None
  - nvl-victoria | Victoria Village | đang bán | Thành phố Hồ Chí Minh | land_ha=None
  - nvl-sunrise-riverside | Sunrise Riverside | đang bán | Thành phố Hồ Chí Minh | land_ha=None
  - nvl-palm-city | Palm City | hồ sơ ghi nhận | Thành phố Hồ Chí Minh | land_ha=None
  - nvl-aqua-waterfront | Aqua Waterfront City | đang bán | Đồng Nai | land_ha=None [con của nvl-aqua-city]
  - nvl-aqua-riverside | Aqua Riverside City | đang bán | Đồng Nai | land_ha=None [con của nvl-aqua-city]
  - nvl-aqua-marina | Aqua Marina City | đang bán | Đồng Nai | land_ha=None [con của nvl-aqua-city]
  - nvl-phoenix-island | Phoenix Island | đang bán | Đồng Nai | land_ha=None [con của nvl-aqua-city]
  - nvl-kingston | Kingston Residence | hồ sơ ghi nhận | Thành phố Hồ Chí Minh | land_ha=None
  - nvl-sun-avenue | The Sun Avenue | hồ sơ ghi nhận | Thành phố Hồ Chí Minh | land_ha=None
NLG (9 dòng):
  - nlg-waterpoint | Waterpoint | construction | Tây Ninh | land_ha=355.0
  - nlg-izumi | Izumi City | construction | Đồng Nai | land_ha=170.0
  - nlg-mizuki | Mizuki Park | construction | Thành phố Hồ Chí Minh | land_ha=26.0
  - nlg-akari | Akari City | construction | Thành phố Hồ Chí Minh | land_ha=None
  - nlg-can-tho | Nam Long II Central Lake | construction | Thành phố Cần Thơ | land_ha=None
  - nlg-dai-phuoc | Nam Long Đại Phước | construction | Đồng Nai | land_ha=45.0
  - nlg-trellia | Trellia Cove | construction | Thành phố Hồ Chí Minh | land_ha=None [con của nlg-mizuki]
  - nlg-can-tho-noXH | EHomeS Cần Thơ | construction | Thành phố Cần Thơ | land_ha=None [con của nlg-can-tho]
  - nlg-an-zen | An Zen Residences | construction | Thành phố Hải Phòng | land_ha=None
KDH (9 dòng):
  - kdh-gladia | Gladia by the Waters | hồ sơ ghi nhận | Thành phố Hồ Chí Minh | land_ha=None
  - kdh-clarita | The Clarita | hồ sơ ghi nhận | Thành phố Hồ Chí Minh | land_ha=None [con của kdh-gladia]
  - kdh-emeria | Emeria | hồ sơ ghi nhận | Thành phố Hồ Chí Minh | land_ha=None [con của kdh-gladia]
  - kdh-privia | The Privia | hồ sơ ghi nhận | Thành phố Hồ Chí Minh | land_ha=1.8
  - kdh-classia | The Classia | hồ sơ ghi nhận | Thành phố Hồ Chí Minh | land_ha=None
  - kdh-tan-tao-a | Khu đô thị Tân Tạo A | chờ pháp lý | Thành phố Hồ Chí Minh | land_ha=329.0
  - kdh-solina | The Solina (11A) | chờ pháp lý | Thành phố Hồ Chí Minh | land_ha=16.4
  - kdh-binh-trung-mo-rong | Bình Trưng mở rộng | hồ sơ ghi nhận | Thành phố Hồ Chí Minh | land_ha=18.2
  - kdh-phong-phu-2 | Phong Phú 2 | chờ pháp lý | Thành phố Hồ Chí Minh | land_ha=36.0
DIG (7 dòng):
  - dig-nam-vinh-yen | Khu đô thị mới Nam Vĩnh Yên | construction | Phú Thọ | land_ha=None
  - dig-nam-vinh-yen-noxh | Nhà ở xã hội lô E4-29 | hồ sơ ghi nhận | Phú Thọ | land_ha=None [con của dig-nam-vinh-yen]
  - dig-vi-thanh | Khu dân cư thương mại Vị Thanh | hồ sơ ghi nhận | Thành phố Cần Thơ | land_ha=None
  - dig-dai-phuoc | Khu đô thị du lịch sinh thái Đại Phước | construction | Đồng Nai | land_ha=None
  - dig-long-tan | Khu đô thị du lịch Long Tân | hồ sơ ghi nhận | Đồng Nai | land_ha=None
  - dig-csj | Cap Saint Jacques (CSJ) | hồ sơ ghi nhận | Thành phố Hồ Chí Minh | land_ha=None
  - dig-hiep-phuoc | Khu dân cư Hiệp Phước | hồ sơ ghi nhận | Đồng Nai | land_ha=None
TCH (6 dòng):
  - tch-new-city | Hoàng Huy New City | đang bán | Thành phố Hải Phòng | land_ha=None
  - tch-green-river | Hoàng Huy Green River | construction | Thành phố Hải Phòng | land_ha=None
  - tch-commerce | Hoàng Huy Commerce | hồ sơ ghi nhận | Thành phố Hải Phòng | land_ha=None
  - tch-golden-land | Golden Land | đang bán | Thành phố Hà Nội | land_ha=None
  - tch-tan-duong-hoa-dong | Khu đô thị Tân Dương – Hoa Động | chờ pháp lý | Thành phố Hải Phòng | land_ha=None
  - tch-150-to-hieu | 150 Tô Hiệu | chờ pháp lý | Thành phố Hải Phòng | land_ha=None
VPI (6 dòng):
  - vpi-thuy-nguyen | Vlasta – Thủy Nguyên | hồ sơ ghi nhận | Thành phố Hải Phòng | land_ha=32.5
  - vpi-terra-an-hung | The Terra – An Hưng | hồ sơ ghi nhận | Thành phố Hà Nội | land_ha=None
  - vpi-terra-bac-giang | The Terra – Bắc Giang | hồ sơ ghi nhận | Bắc Ninh | land_ha=4.5059
  - vpi-phu-thuan | Vlasta Premier – Phú Thuận | construction | Thành phố Hồ Chí Minh | land_ha=0.9065
  - vpi-phu-hoi | Vlasta Premier – Phú Hội | hồ sơ ghi nhận | Thành phố Huế | land_ha=None
  - vpi-sam-son | Vlasta – Sầm Sơn | hồ sơ ghi nhận | Thanh Hóa | land_ha=25.59
DXG (5 dòng):
  - dxg-prive | The Privé | hồ sơ ghi nhận | Thành phố Hồ Chí Minh | land_ha=6.7
  - dxg-gem-sky-world | Gem Sky World | hồ sơ ghi nhận | Đồng Nai | land_ha=None
  - dxg-home-park-city | Home Park City | hồ sơ ghi nhận | chưa rõ tỉnh | land_ha=None
  - dxg-regal-legend | Regal Legend | hồ sơ ghi nhận | chưa rõ tỉnh | land_ha=None
  - dxg-green-vision | Green Vision | hồ sơ ghi nhận | chưa rõ tỉnh | land_ha=None
NTL (5 dòng):
  - ntl-bac-ql32 | Khu đô thị mới Bắc Quốc lộ 32 | hồ sơ ghi nhận | Thành phố Hà Nội | land_ha=38.95
  - ntl-dich-vong | Khu đô thị mới Dịch Vọng | hồ sơ ghi nhận | Thành phố Hà Nội | land_ha=None
  - ntl-no11 | Chung cư NO11 – Dịch Vọng | hồ sơ ghi nhận | Thành phố Hà Nội | land_ha=None [con của ntl-dich-vong]
  - ntl-bai-muoi | Khu đô thị Bãi Muối | hồ sơ ghi nhận | Quảng Ninh | land_ha=None
  - ntl-oxh-01 | Nhà ở xã hội OXH-01 | đang bán | Quảng Ninh | land_ha=None [con của ntl-bai-muoi]
PDR (4 dòng):
  - pdr-bac-ha-thanh | Quy Nhơn Iconic (Bắc Hà Thanh) | đang bán | Gia Lai | land_ha=43.1
  - pdr-everrich-2 | The EverRich 2 | hồ sơ ghi nhận | Thành phố Hồ Chí Minh | land_ha=None
  - pdr-thuan-an-1 | Thuận An 1 | historical | Thành phố Hồ Chí Minh | land_ha=1.81
  - pdr-thuan-an-2 | Thuận An 2 | historical | Thành phố Hồ Chí Minh | land_ha=None
CEO (4 dòng):
  - ceo-hana | CEOHomes Hana Garden | hồ sơ ghi nhận | Thành phố Hà Nội | land_ha=None
  - ceo-river-silk | CEOHomes River Silk City | hồ sơ ghi nhận | Ninh Bình | land_ha=None
  - ceo-phu-quoc | Sonasea Villas & Resort | hồ sơ ghi nhận | An Giang | land_ha=None
  - ceo-sonasea-van-don | Sonasea Vân Đồn Harbor City | đang bán | Quảng Ninh | land_ha=None
AGG (4 dòng):
  - agg-gio | The Gió Riverside | construction | Thành phố Hồ Chí Minh | land_ha=None
  - agg-river-collection | River Collection | construction | Thành phố Hồ Chí Minh | land_ha=None
  - agg-westgate-2 | Westgate 2 | chờ pháp lý | Thành phố Hồ Chí Minh | land_ha=None
  - agg-la-village | The Lá Village | chờ pháp lý | Thành phố Hồ Chí Minh | land_ha=None
TAL (4 dòng):
  - tal-central-riverside | Central Riverside Thanh Hóa | hồ sơ ghi nhận | Thanh Hóa | land_ha=None
  - tal-central-square | Central Square Thái Nguyên | đang bán | Thái Nguyên | land_ha=None
  - tal-long-bien | Long Biên Central | đang bán | Thành phố Hà Nội | land_ha=None
  - tal-a-la-carte | À La Carte Hạ Long Bay | hồ sơ ghi nhận | Quảng Ninh | land_ha=None
HDC (4 dòng):
  - hdc-light-city | The Light City | hồ sơ ghi nhận | Thành phố Hồ Chí Minh | land_ha=49.0
  - hdc-ngoc-tuoc | Ngọc Tước 2 | hồ sơ ghi nhận | Thành phố Hồ Chí Minh | land_ha=15.1
  - hdc-dai-duong | Dự án Đại Dương | hồ sơ ghi nhận | Thành phố Hồ Chí Minh | land_ha=8.6
  - hdc-wonderland | Vũng Tàu Wonderland | hồ sơ ghi nhận | Thành phố Hồ Chí Minh | land_ha=234.0
HDG (2 dòng):
  - hdg-charm-villas | Hà Đô Charm Villas | hồ sơ ghi nhận | Thành phố Hà Nội | land_ha=None
  - hdg-centrosa | Hà Đô Centrosa Garden | đang bán | Thành phố Hồ Chí Minh | land_ha=None
KOS (2 dòng):
  - kos-cau-go | Kosy Cầu Gồ | hồ sơ ghi nhận | Bắc Ninh | land_ha=None
  - kos-song-cong | Khu đô thị Kosy Sông Công | hồ sơ ghi nhận | Thái Nguyên | land_ha=None
NRC (2 dòng):
  - nrc-nhon-hoi | Nhơn Hội New City | historical | Gia Lai | land_ha=None
  - nrc-ky-co | Kỳ Co Gateway | historical | Gia Lai | land_ha=None
SCR (2 dòng):
  - scr-jamona-city | Jamona City | historical | Thành phố Hồ Chí Minh | land_ha=None
  - scr-charmington | Charmington La Pointe | historical | Thành phố Hồ Chí Minh | land_ha=None
LDG (2 dòng):
  - ldg-viva | Viva Park | historical | Đồng Nai | land_ha=None
  - ldg-west-intela | West Intela | historical | Thành phố Hồ Chí Minh | land_ha=None
DPG (2 dòng):
  - dpg-casamia | Khu đô thị Casamia | hồ sơ ghi nhận | Thành phố Đà Nẵng | land_ha=None
  - dpg-casamia-calm | Khu đô thị Casamia Calm Hội An | hồ sơ ghi nhận | Thành phố Đà Nẵng | land_ha=None
NBB (1 dòng):
  - nbb-garden-iii | NBB Garden III | hồ sơ ghi nhận | Thành phố Hồ Chí Minh | land_ha=5.27

ĐỊNH DẠNG ĐẦU RA (một khối JSON):
{
  "table": "project_products",
  "ticker": "<MÃ>",
  "rows": [
    {"project_id": "...", "period": "2026-Q3", "published": "YYYY-MM-DD", "product_type": "apartment",
      "product_label": "...", "units_total": null, "units_launched": null, "units_sold": null,
      "units_remaining": null, "units_unlaunched": null, "sale_basis": "spa", "nsa_m2": null,
      "avg_price_mn_m2": null, "definition": "...", "data_type": "actual",
      "source_id": "...", "quote": "...", "page": "...", "note": null}
  ],
  "data_sources": [{"source_id": "...", "title": "...", "publisher": "...", "doc_type": "...", "url": "https://...", "published": "YYYY-MM-DD", "accessed": "YYYY-MM-DD"}],
  "not_found": [{"project_id": "...", "missing": "...", "tried": "..."}],
  "new_projects_seen": [{"name": "...", "ticker": "...", "source": "..."}]
}

BẢNG TỰ KIỂM (sau JSON): mỗi project_id một dòng: đã có / thiếu loại nào / tổng các loại có khớp dòng total không / nguồn mới nhất (ngày).
```

## Việc tôi làm sau khi bạn có dữ liệu
1. Thêm bảng `project_products` vào SCHEMA.md, builder và QA (tổng loại khớp tổng dự án ±2%, đã bán không vượt đã mở bán).
2. Thêm khối "Danh mục sản phẩm" vào tab: stacked bar theo loại sản phẩm (đã bán / còn lại đã mở bán / chưa mở bán), tổng "còn lại trong rổ hàng" ở KPI, dòng mở rộng trong bảng dự án.

## Thứ tự nên cào (nhiều insight nhất trước)
VHM, NVL, KDH, NLG, DXG, PDR, DIG (7 mã này có bản tin nhà đầu tư công bố quỹ đất và hàng tồn). Sau đó CEO, HDG, TCH, HDC.
