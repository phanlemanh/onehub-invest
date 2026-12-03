# Đính chính lượt máy GT0 vòng 2 trên M5 (M5.chấm-2, 03/12/2026)

Lượt máy ở `2cf43a59fd7dc420976ddd1a37c8a862fcddce3f` (02/12, 19:27Z–20:39Z). Tin báo của M5.chấm-2 nói cả 33 ca bỏ qua đều cần DB máy thu thật
hoặc đủ 34 thị trường thật. Sai. Đếm theo lý do in trong nhật ký:

| Lý do | Ca |
|---|---:|
| DB của suite không có 34 thị trường thật | 12 |
| không có bản chép thật của DB máy thu | 6 |
| CI: không có DB máy thu | 1 |
| cần DATABASE_URL trỏ DB thử | 5 |
| chạy riêng qua lệnh khác | 8 |
| DB của lượt không có dữ liệu S03 | 1 |
| Tổng | 33 |

Vậy 19 ca đúng như đã báo, 14 ca vì lý do khác. Mã thoát và số ca đạt không đổi. Danh sách nguyên văn từng ca: `m5-gt0-v2-may.md`, thư mục ghi chú của GS.
