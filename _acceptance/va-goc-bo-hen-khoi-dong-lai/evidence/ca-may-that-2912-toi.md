# Ca máy thật 29/12/2026, lần hai: kết nối đóng lúc 18:13, kênh S03 lại nằm chết

Chỉ đọc. Giờ Việt Nam. Nguồn: nhật ký gateway, lệnh đọc `health` và `channels.status`, nhật ký bộ canh. Lần một: `ca-may-that-2912.md`.

| Giờ | Chuyện gì | Nguồn |
|---|---|---|
| 14:33:33 tới 18:13:25 | kênh sống 3 giờ 40 phút, 3.639 bài vào cổng nhận | nhật ký gateway, nhật ký đường ống |
| 18:13:27.302 | kết nối đóng, mã 1000 «no reason» | nhật ký gateway |
| 18:13:27.304 | gateway hẹn nối lại sau 5 giây, lần 1/10 | nhật ký gateway |
| 18:13:28.2 tới 18:13:35.246 | một lượt `health` chạy 7.014 ms, trùm lên lúc hẹn tới hạn (18:13:32.3) | nhật ký gateway |
| sau 18:13:35 | không còn dòng nào về kênh: không «kênh lên», không «bỏ qua», không lần hẹn 2 | nhật ký gateway |
| 18:18:51 | bộ canh báo «bộ hẹn treo» | nhật ký cảnh báo |
| 18:21:41 | `health`: `linked=true`, `running=false`, `restartPending=false`, `reconnectAttempts=1` | `health` |
| 18:21:41 | bước mở kênh còn đóng băng: `linked=false`, `restartPending=false`, `reconnectAttempts=1` | `channels.status` |

## So với lần 07:03

| Dấu | 07:03 | 18:13 |
|---|---|---|
| Mã đóng | 1006 | 1000 |
| Hẹn nối lại | có, lần 1/10 sau 5 giây | có, lần 1/10 sau 5 giây |
| Sau lúc hẹn tới hạn | im lặng, không hẹn tiếp | im lặng, không hẹn tiếp |
| `restartPending` · `reconnectAttempts` | false · 1 | false · 1 |
| `linked` khi hỏi lại · khi bước mở kênh đóng băng | true · false | true · false |
| Mạng máy thu | giám sát báo lỗi từ 07:04 tới 11:30 | chưa đo; 10 nhật ký việc nền có ghi trong khoảng ấy không có dòng lỗi mạng |

## Chứng minh được

- Cùng dạng hỏng với lần 07:03: bộ hẹn chạy một lần, bước mở kênh nghe «mất phiên» rồi bỏ qua im lặng, trong khi phiên còn sống.
- Mã đóng không quyết định việc kênh có lên lại không. Từ 25/11 tới 26/12 có 10 lần đóng mã 1000 và một lần mã 1006; cả 11 lần kênh tự lên sau 5,6 tới 7,6 giây.
- Ca này xảy ra được cả khi các việc nền khác không báo lỗi mạng.

## Suy ra, chưa chứng minh

- Lượt hỏi phiên lúc 18:13:32 hỏng vì cùng lý do làm lượt `health` chậm 7 giây. Sáng 29/12, lúc mạng hỏng, nhiều lượt `health` cũng dừng quanh 7.004 tới
  7.016 ms, còn trung vị của 180 lượt trong nhật ký là 438 ms. Chưa tìm ra mốc 7 giây ở đâu trong mã.
- Ai đóng kết nối lúc 18:13:27: máy chủ, hay plugin tự tắt sau một lượt hỏi mỗi phút bị hỏng. Lượt hỏi mỗi phút không ghi nhật ký, đúng chỗ AC-3 thêm vào.
