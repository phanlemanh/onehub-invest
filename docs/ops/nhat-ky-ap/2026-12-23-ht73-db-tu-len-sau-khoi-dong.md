# HT73 DB máy thu tự lên sau khởi động — đã áp cả hai phần, 23/12/2026

Theo `_acceptance/db-tu-len-sau-khoi-dong/ap-may-thu.md` (hồ sơ đã ký, giữ nguyên). Cả hai phần chạy trên Mac mini.

- **Lời Mạnh** (phiên P1), nguyên văn: «Cài tác vụ» cho phần A, «Diễn tập 23/12» cho phần B, khung 23:00–23:40.
- **Phần A**, 22/12 17:06: cài tác vụ `com.oneinvest.colima-tu-len`. DB đang chạy nên tác vụ không làm gì.
- **Phần B**, 23/12: đặt lại dấu vết của lần máy sập 17/12 rồi để launchd tự dựng. Chạy một lần, đạt, không phải lùi.

| Lúc (giờ VN) | Việc | Kết quả |
|---|---|---|
| 23:00:05 | Bản khô | dừng ở rào: lượt đồng bộ cloud đang chạy |
| 23:01:46 | Bản thật, đủ rào, đếm dòng | 131 bảng, 4 giây |
| 23:01:50–23:01:57 | Dừng êm máy ảo | 7 giây |
| 23:01:57 | Đặt dấu vết 17/12, nạp lại hai tác vụ | `ha.sock` trả «Connection refused»; số tiến trình trỏ một tiến trình lạ còn sống |
| 23:02:13 | Tác vụ gỡ gọi lại colima | lượt trước của colima thoát 1, đúng lỗi của 17/12 |
| 23:02:27 | DB trả lời | 30 giây từ lúc nạp, ngừng tổng 37 giây |
| 23:03:32 | DB chạy liền 60 giây | tiến trình lạ còn sống, launchd giữ colima |
| 23:03:37 | Đếm lại | không bảng nào ít dòng đi |
| 23:29:50 | Lượt đồng bộ cloud đầu tiên sau đó | mã 0, 2.265.477 dòng, 32 bảng, 785 giây |

- **Cạnh số chạy thử** (máy ảo ở M5, 21/12): DB trả lời sau 28 giây, ngừng 30 giây. Ngưỡng của hồ sơ là 3 phút.
- **Tác vụ khác**: mã thoát của mọi tác vụ `com.oneinvest.*` như trước diễn tập. S16 quá hạn từ trước, không liên quan.
- **Chưa thử**: khởi động lại cả Mac mini. Chưa đăng nhập vào máy thì colima và tác vụ gỡ đều chưa chạy.
- **Lần sau cần biết**: đồng bộ cloud mất khoảng 13 phút và lặp mỗi 15 phút, có lượt bỏ qua rất ngắn. Khoảng trống để qua rào chỉ vài phút, nên cho bản thật
  tự thử lại tới hết khung thay vì chạy tay.
