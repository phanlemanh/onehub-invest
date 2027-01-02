# Hình tại điểm quyết định: thu-duoi-s06-dia-chi-nguon-tu-cau-hinh

Kê từ sổ quyết định (5 dòng), thiết kế, bảng phủ và `gap-probe.md`. Không có chỗ thiết kế lệch kế hoạch gốc, không có dòng `[GIẢ ĐỊNH]`, không có phát hiện `human-gate1`.

| Điểm | Đếm | Hình |
|---|---|---|
| Đã tra tri thức (dòng sổ 1) | 0 bước, 0 nhánh: dưới ngưỡng | không |
| Địa chỉ nằm ở một tệp riêng trên máy thu (dòng sổ 2) | 1 bước, 0 nhánh: dưới ngưỡng | không |
| Bộ thu tự đọc tệp, kiểm sau bước quyền và trước bước mở DB (dòng sổ 3) | 5 bước nối tiếp: cần hình | mot-nhip-thu.html |
| Thiếu tệp hay tệp sai thì dừng, không có địa chỉ dự phòng (dòng sổ 4) | 3 nhánh rẽ: cần hình | mot-nhip-thu.html (chung hình với dòng trên) |
| Không sửa bộ quét hằng ngày (dòng sổ 5) | 0 bước, 0 nhánh: dưới ngưỡng | không |

## Đề bài mot-nhip-thu

- Loại hình: luồng (flowchart), một trục chính năm bước, một chỗ rẽ ba nhánh ở bước 3.
- Trục chính: «1. Nhịp 5 phút gọi bộ thu» → «2. Được phép thu S06?» → «3. Địa chỉ nguồn lấy từ đâu?» → «4. Mở kho dữ liệu» → «5. Lấy tin mới như hôm nay».
- Ba nhánh ở bước 3: «Có địa chỉ đặt tay (chỉ dùng khi thử)» và «Tệp địa chỉ trên máy thu đúng khuôn» đều đi tiếp bước 4; «Tệp vắng hoặc sai» → «Dừng, báo đường dẫn tệp và lý do. Chưa gọi nguồn lần nào». Nhánh này là trọng tâm của hình.
- Ghi chú dưới nhánh dừng: «Hỏng 6 nhịp liền, khoảng 30 phút, thì máy thu kêu. Tin S06 chậm lại, không mất tin».
- AC liên quan: AC-1 (thu y như cũ), AC-2 (dừng và báo lý do). Không ghi tên miền, tên nguồn thật hay đường dẫn nào lên hình; nguồn chỉ gọi là S06.
