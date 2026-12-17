# Hình tại điểm quyết định — huong-view-noi-that (Cổng Phạm vi)

| Điểm | Đếm | Hình |
|---|---|---|
| Đường giá trị: payload/chữ → phát biểu → phân xử → cột → cloud → bộ lọc (sổ: trigger chiếu cột, CLOUD_ALLOW) | 6 bước nối tiếp | `duong-gia-tri.html` / `.png` |
| Hỏi-1 nhãn mã pháp lý (ZT đọc nhãn / suy từ chữ) | 2 nhánh rẽ | gộp vào hình trên (nhánh pháp lý) |
| Hỏi-2 áp DDL cloud (có / chỉ máy thu) | 2 nhánh rẽ | gộp vào hình trên (nhánh cloud) |
| Hướng căn hộ = ban công, loại khác = cửa | dưới ngưỡng: 1 quy tắc | — |
| Nội thất 1,2→furnished · 3→partially · 4→unfurnished | dưới ngưỡng: 1 bảng mã | — |
| Bỏ design-pass | dưới ngưỡng: 1 bước | — |

## Đề bài hình `duong-gia-tri`

- Loại: luồng dữ liệu (data flow), trái → phải.
- Nút: «payload S06 (hướng, nội thất, pháp lý)» · «chữ bài S06 + S03» → «phát biểu field_assertions (source_field fact / e1_rule observed, có trích)» → «phân xử resolve_offer_fields → field_provenance» → «trigger chiếu 4 cột sale_offer_records» → «/ops/deals máy thu: 4 ô lọc + số phủ» và nhánh «CLOUD_ALLOW + DDL Supabase (Hỏi-2) → /ops/deals cloud».
- Nhãn rẽ: ở «payload S06 pháp lý»: «Hỏi-1: nhãn mã từ trang nguồn (khuyến nghị) / chưa có nhãn → chỉ ghi từ chữ». Ở nhánh cloud: «Hỏi-2: áp DDL (khuyến nghị) / không áp → ô lọc ẩn, dòng "chỉ có ở máy thu"».
- AC: AC-2, AC-3 (phát biểu) · AC-4 (cột) · AC-5, AC-6 (lọc + số phủ) · AC-7 (cloud) · AC-9 (đo).
