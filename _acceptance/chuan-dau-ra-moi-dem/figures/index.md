# Hình tại điểm quyết định — C2 ghi chỉ số thu thập mỗi đêm

| Điểm | Đếm | Hình |
|---|---|---|
| Hỏi-1 giờ đo trong ngày, cùng luật một lần mỗi ngày và thử lại | bốn nhánh rẽ (chưa tới giờ · đã có dòng · đo xong · đo hỏng) | `mot-ngay-do` |
| Nguồn không đạt đủ bốn ô lên báo cáo buổi sáng | dưới ngưỡng: hai bước, không nhánh | — |
| Lệnh đếm ngày liền | dưới ngưỡng: hai kết quả | — |

## Đề bài `mot-ngay-do`

Loại hình: luồng quyết định theo một ngày, đọc từ trái sang phải. Nút: chuỗi đồng bộ mỗi 15 phút → «đã 11:00 chưa?» → «hôm nay đã có dòng
chưa?» → «chạy lệnh chuẩn đầu ra, trần 120 giây» → xong: «ghi bảy dòng, mỗi nguồn đang thu một dòng» → ba nơi đọc (Kiểm chất lượng trên Ops,
báo cáo buổi sáng, lệnh đếm ngày liền; BT34 vẽ nét đứt vì chưa có). Hỏng: «không ghi gì, thử lại sau một giờ, tối đa ba lần».
AC liên quan: AC-1, AC-3, AC-4, AC-5, AC-6, AC-7.
