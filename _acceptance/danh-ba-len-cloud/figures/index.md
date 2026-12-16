# Hình tại điểm quyết định — danh-ba-len-cloud

| Điểm | Đếm | Hình |
|---|---|---|
| Hỏi-1 dữ liệu S16 lên cloud (ba lối) | ba nhánh rẽ | `duong-du-lieu.html` |
| Đường bảng chiếu (máy thu VIEW → sync → cloud BẢNG → route) | bốn bước nối tiếp | `duong-du-lieu.html` |
| Hỏi-2 lát đầu | hai nhánh, một bước | dưới ngưỡng: 1 bước |
| Nút vùng hiệu lực · L4 · số tin theo toà | một bước mỗi điểm | dưới ngưỡng: 1 bước |

## Đề bài `duong-du-lieu`

- Loại hình: luồng dữ liệu trái → phải, bốn cột: «Máy thu (bảng gốc)» → «View chiếu» → «sync-cloud (soát)» → «Cloud (bảng)» → «data-api vnre.io».
- Nút cột 1: buildings, units, registry_aliases, field_assertions, offer_building (ba bảng cuối có nhãn «không lên cloud — leakGate»).
- Nút cột 2: registry_buildings (938 → 913, lọc L4 25 toà), registry_units (310.390 căn + 2 gộp), registry_code_hashes (424.324 mã, chỉ băm CÓ KHOÁ — HMAC), registry_building_listing_counts (151 toà, số tin theo luật PB6 từ offer_building, không mang mã tin).
- Cột 3: ba chốt — soát tên nguồn, kiểm cột, soát L4. Cột 4: bốn bảng cùng tên (bỏ offer_registry_link khỏi hình — route không đọc nó nữa). Cột 5: /v1/properties 503 → 200.
- Nhánh Hỏi-1 trên registry_units/registry_code_hashes, bốn lối: A (khuyên) thuộc tính chữ rõ + mã S16 băm có khoá HMAC · B băm trơn sha256 (dò ngược được 109.918 mã S16) · C mã S16 chữ rõ · D S16 không lên (294.367 căn, 0 thuộc tính). AC: AC-1, AC-2, AC-7, AC-8. Hỏi-2 (lát đầu) không vẽ: một bước.
