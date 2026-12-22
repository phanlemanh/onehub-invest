# Hình tại điểm quyết định — NG5 (Cổng Phạm vi, trình lại 19/12)

| Điểm | Đếm | Hình |
|---|---|---|
| Hỏi-7 câu đọc NG2, NG3 trên cloud | ba nhánh rẽ (a/b/c) × ba quan hệ chỉ ở máy thu | `cau-doc-cloud` (đã nhìn; sửa nhãn party_aliases cột cloud thành bảng) |
| Hỏi-5 bí danh dưới `party_aliases` | hai nhánh (bảng riêng · qua TV9/TV13) | dưới ngưỡng: đã trình 05/12, không đổi |
| Hỏi-6 mã tài khoản S03 | hai nhánh | dưới ngưỡng: một bộ lọc view |
| Hỏi-1, 2, 3, 4 | một bước | dưới ngưỡng |

## Đề bài `cau-doc-cloud`

- Loại: sơ đồ luồng dữ liệu hai cột (Máy thu → Cloud), cột phải là trang /ops/people trên cloud.
- Nút trái: sáu bảng Người (parties, party_aliases [view], party_roles, party_contacts, party_activity_stats, party_activity_weeks) → mũi tên «sync-cloud» → cùng sáu bảng trên cloud.
- Nút trái chỉ máy thu (gạch, không mũi tên lên cloud): sale_offer_records, offer_project (leak gate giữ 0 dòng), registry_events.
- Bảng thay thế đã có trên cloud: sale_offers (bỏ tin đọc từ ảnh), offer_registry_link → nối vào vùng «tin», «dự án» của hồ sơ; vùng «lịch sử gộp» → nhãn «Chỉ ở máy thu».
- AC liên quan: AC-2, AC-6. Nhãn tiếng Việt.
