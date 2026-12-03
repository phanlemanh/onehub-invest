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

## Vì sao 33 và 32 (GS hỏi 03/12)

Hai con số là của hai lượt khác nhau ở cùng sha:

- Lượt máy riêng (`m5-gt0-v2-may.md`): 33 ca bỏ qua.
- Lượt Workflow (`m5-gt0-v2-workflow.md`, phần lệnh dài): 32 ca bỏ qua. Phần này không có nhật ký suite agent.

So tên từng ca: 32 ca trùng hết, lệch đúng một ca, ở suite agent:
`DGS-AC-10 tóm tắt chấm Haiku thật trên 23 thẻ test khớp mã hiện tại và đạt ngưỡng`, lý do in ra «chạy qua executor dgs_so_that».

Cách U2 chia 32 ca (20 thiếu dữ liệu thật, 7 chạy riêng, 5 thiếu DB thử) khớp nhật ký: 20 = 12 + 6 + 1 + 1 của bảng trên, tính cả ca DB không có dữ liệu S03.
Số «14 ca vì lý do khác» ở trên tính ca đó vào «lý do khác», nên theo cách chia của U2 là 13 ca.
