# Ca máy thật 29/12/2026: mạng hỏng, phiên còn sống, kênh S03 nằm chết

Chỉ đọc. Giờ Việt Nam. Nguồn: nhật ký gateway, lệnh đọc `health` và `channels.status` của gateway, nhật ký bộ canh.

| Giờ | Chuyện gì | Nguồn |
|---|---|---|
| 07:03:23 | bài cuối tới kênh | `health`, lastInboundAt |
| 07:03:41 | kết nối đóng, mã 1006; gateway hẹn nối lại sau 5 giây, lần 1/10 | nhật ký gateway |
| sau 07:03:46 | không còn dòng nào về kênh: không «kênh lên», không «bỏ qua», không lần hẹn 2 | nhật ký gateway |
| 07:07:07 | bộ canh báo «bộ hẹn treo»; 07:26:52 nhịp báo đứt kéo dài; 07:39:30 không có bản thu mới | nhật ký cảnh báo |
| 07:04 tới 11:30 | mạng máy thu lỗi, mọi kết nối ra ngoài báo chứng chỉ hết hạn | giám sát báo; máy soạn không tự đo |
| 11:33:11 · 11:34:11 · 11:35:17 | gateway tự hỏi phiên: `linked=true`, `running=false`, `not-running` | `health` |
| 11:34:02 | trạng thái đóng băng của bước mở kênh: `linked=false`, `restartPending=false`, `reconnectAttempts=1` | `channels.status` |
| 14:33:33 | ZV mở riêng kênh bằng `channels.start`, theo lời Mạnh lúc 14:21; không khởi động lại gateway, không quét QR | nhật ký gateway |
| 14:33:38 | bài đầu tiên vào cổng nhận; tới 14:47 có 290 bài, kênh không đóng lại, hai lượt canh đều «ok» | nhật ký đường ống, `health`, nhật ký bộ canh |

## Chứng minh được

- Phiên còn sống mà kênh vẫn nằm chết sau khi mạng lành. Đây là lần đầu đo được cả hai điều cùng lúc trên máy thật.
- Bộ hẹn có chạy: `reconnectAttempts=1`, `restartPending=false`. Kênh bị bỏ qua mà không có dòng nhật ký nào.
- Khớp ca «kết nối vừa đóng, lỗi mạng kéo dài» của AC-1. Theo số đo trên bản giả, bản vá sẽ tự nối lại chậm nhất 15 phút sau khi mạng lành.
- Mở riêng kênh là đủ: phiên cũ dùng lại được, không cần khởi động lại gateway. Kênh nằm chết 7 giờ 30 phút, từ 07:03:41 tới
  14:33:33, và chỉ lên lại khi có người gọi lệnh. Bài lỡ không bù, theo lời Mạnh.

## Chưa chứng minh

- Plugin trả lời gì lúc 07:03:46: không có dòng nhật ký, đúng chỗ AC-3 thêm vào.
- Lượt hỏi mỗi phút tự tắt kết nối đang sống: lần này kết nối đóng bằng mã 1006, không phải mã plugin tự tắt.
- Ca 09/11: vẫn không còn nhật ký để so.
