# Job trên máy thu hỏng mà không ai được báo — số đo 21/12/2026 (VH5)

Nguồn: nhật ký máy thu (chỉ đọc), `launchctl print`, kho cảnh báo riêng tư. Lệnh đếm lại:
`python3 _acceptance/don-bao-dong-gia/do/phat-lai-14-ngay.py` (chạy trên Mac mini).

## 1. Chỗ hở

- Bộ đẩy cảnh báo (VH1) đọc dòng `JOB FAIL` nhưng danh sách job được báo đang rỗng (`JOB_BAT`, `scripts/canh-bao-day.mjs`).
  Kho cảnh báo có 3 issue từ ngày chạy (11/12), không issue nào từ job hỏng.
- Cùng thời gian đó đồng bộ cloud đỏ 45 trên 663 lượt (08–21/12), có chuỗi 11 lượt liền (10/12, gần 4 giờ) và 8 lượt liền (11/12).
- Lượt theo lịch của S09 sáng 16/12 thoát mã 1 vì lỗi cấu hình. Phiên thu chạy bù bằng tay nên không ai thấy lịch đang hỏng.

## 2. Hai lỗi mã chặn việc bật danh sách cũ

- Bộ đẩy chỉ đọc phần nhật ký mới của mỗi lượt 5 phút. Lượt sau không có dòng mới thì job rời danh sách đỏ, và issue đóng sau
  10 phút dù job chưa chạy lại. Đọc từ mã; `review-findings` của `canh-bao-day-toi-nguoi` đã ghi.
- Một bước bất kỳ mã 0 sau dòng hỏng được tính là hồi, kể cả bước khác trong chính lượt hỏng ấy.
- Nhiều job không in dòng `JOB FAIL` (S08, S09, S10, S16, thu đuôi S06, chạy thử S01, S02), nên khuôn dòng không phủ được.

## 3. launchd đã giữ sẵn kết cục từng lượt

`launchctl print gui/<uid>/<nhãn>` cho `runs`, `last exit code` và trạng thái đang chạy. Đọc mọi job `com.oneinvest.*` mất 0,07 giây.
launchd chỉ đếm lượt do chính nó khởi, nên lượt gõ tay không đổi số này. Đã xem trên máy: khởi động lại máy đưa `runs` về 0 và mã về
`(never exited)` (S09, S16 đang như vậy từ 17/12); `runs` tăng lúc lượt bắt đầu, còn mã là của lượt đã xong. Nhật ký hệ thống
chỉ giữ dòng «exited due to» khoảng 16 giờ, nên bộ đẩy phải tự nhớ.

## 4. Phát lại 08–21/12

| Job | Lượt | Đỏ | Ngưỡng | Issue | Ghi chú |
|---|---|---|---|---|---|
| cloud-sync | 663 | 45 | 2 lượt liền | 8 | gồm 1 deadlock 11/12; ngưỡng 1 cho 23, ngưỡng 3 cho 3 |
| s03-nap-15phut | 833 | 4 | 2 lượt liền | 2 | cả hai là deadlock (10/12, 12/12) |
| thu-duoi-s06 | 3.432 | 5 | 6 lượt liền | 0 | 4 lượt đỏ 17/12 lúc DB sập |
| zalo-import | 13 | 1 | 1 lượt | 1 | 16/12, DB sập giữa lượt đêm |
| s09-danh-ba | 1 | 1 | 1 lượt | 1 | ca 16/12 ở mục 1 |
| thu-so-s06 | 12 | 1 | 1 lượt | 1 | 18/12 mã 1; các lượt mã 2 (dừng theo luật) không đếm vào cột nào |
| s10-bang-hang | 3 | 0 | 1 lượt | 0 | |
| s16-thuoc-tinh | 0 | 0 | 1 lượt | 0 | mã 40 (mất phiên) đã có cảnh báo đăng nhập riêng, không tính |
| **Tổng** | | | | **13** | gần 1 issue mỗi ngày |

Bật cả job nạp S05 thì thêm khoảng 33 lượt đỏ oan trên 52 (chờ khoá nạp chung quá 5 phút). Vì vậy job này chưa bật.

Phát lại không thấy: lượt bị giết giữa chừng mà không để dòng kết, và khoảng máy tắt 17/12.

## 5. Bước đọc model

Trong 14 ngày không lượt nào hỏng chỉ vì model. Lần cuối là 27/11 (đọc gộp đêm) và 15/11 (mẫu soát: 110 lượt trong 11–15/11).
`doc-gop-hang-ngay` in `moi loi goi hong (N/N: …)`, `mau-soat-cuon-chieu` in `doc-gop-s03 chay lỗi (mã N)`, `enrich-run` thoát mã 3.
Đêm 16/12 bước đọc gộp hỏng vì DB sập: ca này phải còn là lỗi thật.
