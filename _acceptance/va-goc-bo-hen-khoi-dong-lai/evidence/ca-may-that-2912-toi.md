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

## Đọc mã thêm, 19:35

- Mốc 7 giây là hạn giờ của một lượt sức khoẻ: `HEALTH_COLLECTION_TIMEOUT_MS = 7_000`, `src/gateway/health/collector.ts:64`. Lượt `health` 7.014 ms lúc
  18:13:28 là lượt bị cắt vì chưa có câu trả lời. Lượt ấy có hỏi phiên S03, nên phiên đang hỏi không được đúng lúc hẹn nối lại tới hạn.
- Mã 1000 kèm «no reason» là dấu của chính thư viện khi plugin gọi `listener.stop()` (`ManualClosure = 1000`). Plugin gọi hàm ấy sau mỗi lượt hỏi phiên
  hỏng (`invalidateApi`, `zalo-js.ts:464`).

## Suy ra, chưa chứng minh

- Chuỗi khớp mọi dấu: máy chủ kênh trả lời chậm từ khoảng 18:13:15; lượt hỏi mỗi phút quá 12 giây; plugin tự tắt kết nối đang sống (mã 1000); 5 giây sau
  lượt hỏi của bước mở kênh cũng hỏng; kênh bị bỏ qua. Nếu đúng thì lỗi này vừa làm đứt vừa giữ kênh chết, và AC-1 chặn cả hai.
- Đã dựng lại được chuỗi ấy trên bản chép (khung `collector/openclaw/tests/hoi-phien/`, 19:39): máy chủ giả chỉ chậm 30 giây, không ai đóng kết nối, thì
  bản đang chạy tự tắt kết nối với đúng dòng «Zalo listener closed (1000): no reason» rồi nằm chết 60 phút, dấu `linked=false`, `restartPending=false`,
  `reconnectAttempts=1` như máy thật. Phép dựng lại chứng minh chuỗi ấy xảy ra được, không chứng minh 18:13 chính là nó.
- Máy chủ cũng có thể tự đóng bằng mã 1000. Lượt hỏi mỗi phút không ghi nhật ký nên không phân biệt được trên ca này; AC-3 thêm dòng ấy.

## Kênh mở lại

| Giờ | Chuyện gì |
|---|---|
| 19:13:42 | Mạnh gõ «Cho phép mở lại» ở phiên giám sát |
| 19:19:26 | ZV mở riêng kênh, không khởi động lại gateway |
| 19:20:05 · 19:20:11 | bài đầu tiên · bản thu đầu tiên |
| 19:32:06 | kiểm sau 10 phút: `running=true`, 181 bài và 13 bản thu trong 12 phút, hai lượt bộ canh «ok» sau khi mở, không cảnh báo mới, bảy khoá đủ, 0 lượt agent |

S03 đứt 1 giờ 6 phút (18:13:27 tới 19:19:26). Không bù, theo lời thường trực của Mạnh.
