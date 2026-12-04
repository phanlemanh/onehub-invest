# Điểm quyết định — gan-tin-len-cloud (Cổng Phạm vi)

| Điểm | Đếm | Hình |
|---|---|---|
| Hỏi-3 Cổng Đáng VT1 | dưới ngưỡng: 1 bước, 2 lối không rẽ tiếp | — |
| Hỏi-1 DDL + ghi cloud | cần hình: 4 bước nối tiếp (gộp mã → áp DDL → lượt sync ghi → đo hai phía) và 2 nhánh (cho / hoãn) | `duong-len-cloud.html` |
| Hỏi-2 gộp với DN4 | dưới ngưỡng: 2 lối, mỗi lối 1 bước | — |

## Đề bài `duong-len-cloud`

- Loại hình: luồng (flowchart) trái → phải, hai làn: «máy thu» và «cloud».
- Nút: ba view gắn (offer_project, offer_building, offer_unit) → hai view mới (offer_registry_link, registry_buildings) → sync-cloud (che + soát) → [Hỏi-1] → hai bảng cloud → màn PL37/VT0 (mờ, hàng sau).
- Nhánh Hỏi-1: «Có» → áp DDL theo ap.md → lượt sync ghi → đo hai phía; «Hoãn» → sync bỏ qua hai bảng (một dòng cảnh báo), cloud vẫn 0 toà.
- Nhãn chữ: «không lên cloud: field_assertions, registry_aliases, ba view gắn» dưới làn cloud.
- AC liên quan: AC-1, AC-3, AC-4, AC-6, AC-9.
