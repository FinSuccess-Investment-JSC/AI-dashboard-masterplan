# Tọa độ nhà máy thủy điện REE (07/12/2026)

18 nhà máy: 9 exact, 9 approx, 0 none. Cần xác minh: 10.

Nguồn: dữ liệu OSM trong repo (osm-vn.json, power-plants.json), vi.wikipedia, Wikidata, PowerAtlas (inzonex.co.uk, nguồn tổng hợp). Không truy cập được OSM API/Overpass và GEM wiki từ máy này, nên không đối chiếu trực tiếp hình học OSM.

## Cần xác minh

- **Sông Hinh** (exact): Ba nguồn lệch tới ~8 km (Wikipedia/PowerAtlas có thể là đập hoặc hồ; OSM là nhà máy). Giữ điểm OSM.
- **Thượng Kon Tum** (approx): Hai nguồn độc lập đồng thuận quanh 14,69°N 108,23°E (gần Kon Plông). Điểm OSM node đang có trong repo lệch ~21 km nên không dùng.
- **Mường Hum** (approx): Tọa độ ở mức trang Wikipedia, không phải hình học nhà máy; PowerAtlas lệch ~3,7 km.
- **Bản Xèo** (approx): Tâm xã, không phải vị trí nhà máy; chưa tìm được tọa độ nhà máy.
- **Thác Bà 2** (approx): Tâm xã Hán Đà (Yên Bình), không phải vị trí nhà máy; chưa tìm được tọa độ nhà máy.
- **Nậm Ban 2** (approx): Trang Wikipedia tên "Thủy điện Nậm Ban"; chưa xác nhận trùng chính xác Nậm Ban 2 (22 MW). Không có nguồn độc lập thứ hai.
- **Đắk Nghé** (approx): MÂU THUẪN: dataset REE ghi địa phương Măng Cành (Kon Plông) nhưng tọa độ trong repo là tâm xã Đăk Kôi (Kon Rẫy), cách ~13 km điểm Măng Đen. Không tìm được nguồn tọa độ nhà máy (PowerAtlas, OSM, GEM đều không có). Cần xác minh trước khi coi là đúng.
- **Đắk Rơ Sa 2** (approx): Chỉ có PowerAtlas (2,4 MW, Dak Ro Sa Hydropower JSC); không có OSM/Wikipedia để đối chiếu. Cách Đắk Rơ Sa khoảng 4 km.
- **Sông Ba Hạ** (approx): Hai nguồn độc lập đồng thuận quanh 13,02°N 108,90°E; điểm OSM trong repo (13,0653°N 108,9129°E) lệch ~4,8 km nên không dùng.
- **A Lưới** (approx): Ba nguồn lệch nhau tới ~22 km (Wikipedia 16,20°N 107,16°E; PowerAtlas 16,23°N 107,27°E). Giữ điểm OSM nhưng cần xác minh (đập và nhà máy cách xa nhau).

## Quy tắc chọn điểm

- Điểm OSM (power=plant) được ưu tiên khi Wikipedia/PowerAtlas lệch dưới ~3 km.
- Khi hai nguồn độc lập đồng thuận nhưng điểm OSM lệch xa (Thượng Kon Tum, Sông Ba Hạ) thì dùng điểm đồng thuận và ghi điểm OSM trong `alternatives`.
- Bản Xèo, Thác Bà 2 và Đắk Nghé chỉ có tọa độ cấp xã; Đắk Nghé còn mâu thuẫn xã (Măng Cành theo dataset REE, Đăk Kôi theo repo).
