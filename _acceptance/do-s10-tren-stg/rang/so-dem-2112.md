# Số đếm bản thu S10 — 21/12/2026

Nguồn: bản chép DB máy thu trên M5 (`oneinvest_may_thu`, chép lúc 2026-12-20T19:14:47Z), phiên chỉ đọc (`transaction_read_only = on`).
Câu đếm: `dem-may-thu.sql`. Giờ là UTC.

Tổng 363 bản thu: 69 có căn · 173 chỉ có tên dự án · 121 không có gì.

| Ngày | Bản thu | Có căn | Chỉ có tên | Không gì | Bản thu cuối | Bản thu có căn cuối |
|---|---|---|---|---|---|---|
| 10/11 | 119 | 0 | 0 | 119 | 10:39:30 | — |
| 11/11 | 120 | 33 | 86 | 1 | 02:21:29 | 02:11:00 |
| 24/11 | 1 | 0 | 1 | 0 | 08:06:34 | — |
| 01/12 | 121 | 34 | 86 | 1 | 00:54:45 | 00:43:50 |
| 10/12 | 1 | 1 | 0 | 0 | 11:25:00 | 11:25:00 |
| 14/12 | 1 | 1 | 0 | 0 | 02:56:54 | 02:56:54 |

**Sau giờ bản chép:** 21/12 12:15Z máy thu nạp thêm hai bản S10 (theo báo cáo của làn thu, chưa đo lại ở đây): bản đủ của 14/12 gồm 113.504
dòng, 34 dự án; bản 21/12 gồm 115.803 dòng, 37 dự án. Bản 14/12 thiếu cũ (55.537 dòng, 21 dự án) vẫn còn. Bảng căn tăng từ 370.360 lên
599.667 dòng. Mọi số trong tệp này chỉ đúng cho bản chép 20/12 19:14Z; số kỳ vọng sau khi gộp phải đếm lại bằng `dem-may-thu.sql`.

Rút ra, trên bản chép ấy:

- **Lỗi đã xảy ra thật.** Ngày 24/11 có một bản thu chỉ có tên dự án; lần có căn gần nhất là 11/11, cách 13 ngày. Câu đo cũ tính S10 tươi từ
  24/11; câu mới tính quá hạn tới lượt 01/12.
- **Gộp xong S10 không đổi màu.** Bản thu mới nhất (14/12 02:56:54) có căn, nên tuổi bằng nhau ở hai câu. Không có lượt mới thì cả hai câu
  cùng quá hạn từ 22/12 02:56:54.
- **Lượt đủ:** bản thu có căn cuối đứng trước bản thu cuối khoảng 11 phút, nên câu mới già hơn câu cũ khoảng 11 phút.
- **Hai lối của Hỏi-1 cho cùng kết quả trên sáu ngày thu này:** không ngày nào lối B đỏ mà lối A không đỏ, và lối B không đỏ nhầm lần nào.
- **Ngoài phạm vi, nêu để biết:** lượt đủ gần nhất là 01/12. Hai lượt sau (10/12, 14/12) mỗi lượt chỉ một bản thu, vậy mà S10 vẫn tươi ở cả
  hai câu đo.
