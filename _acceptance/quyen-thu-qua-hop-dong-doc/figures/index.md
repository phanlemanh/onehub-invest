# Hình tại điểm quyết định — quyen-thu-qua-hop-dong-doc

| Điểm | Đếm | Hình |
|---|---|---|
| Khối thu hỏi quyền ở đâu, và khi DB chết thì sao (Hỏi-1) | 4 bước nối tiếp, 3 nhánh theo tuổi | duong-quyen-thu.html |
| Hỏi-2 dừng S03 | 1 bước, 2 lối | dưới ngưỡng |
| Hỏi-3 gõ tay lệnh thu | 1 bước, 2 lối | dưới ngưỡng |

## Đề bài duong-quyen-thu

- Loại hình: luồng ngang trái sang phải, một hàng, có ba nhánh ở cuối.
- Nút: «Sổ nguồn (DB đường ống)» → «Đường ống phát quyền, mỗi phút» → «Tệp quyền trên máy thu, có giờ phát» → «Khối thu hỏi trước mỗi lượt».
- Ba nhánh từ nút cuối: «Quyền tươi, nguồn bật: thu» · «DB chết, quyền cũ dưới 24 giờ: vẫn thu, ghi rõ quyền cũ bao lâu» · «Nguồn tạm dừng, hoặc quyền cũ quá 24 giờ: không gọi nguồn».
- Mũi tên giữa «Sổ nguồn» và «Đường ống phát quyền» có nhãn «DB chết thì giữ tệp cũ».
- Ghi chú nhỏ: «24 giờ là số khuyên, chờ anh chọn ở Hỏi-1».
- Tiêu chí liên quan: AC-1, AC-2, AC-4, AC-5, AC-8.
