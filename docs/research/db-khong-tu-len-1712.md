# Vì sao DB máy thu không tự lên ngày 17/12

Hàng HT73. Đo 21/12/2026 trên Mac mini, chỉ đọc. Colima 0.10.3, Lima 2.2.0.

## Kết luận

Máy sập để lại hai tệp ghi số tiến trình cũ của máy ảo (`ha.pid`, `vz.pid`, cùng số 1106). Sau khi máy khởi động lại, số 1106 thuộc về một
chương trình khác của macOS (`AudioConverterService`). Lima 2.2.0 thấy số ấy còn sống nên tưởng máy ảo đang chạy, hỏi không được, và thoát lỗi.

Còn tệp thứ ba cùng kiểu, `_lima/_networks/user-v2/usernet_user-v2.pid`, chưa gây sự cố nhưng cùng cách đọc. Lima 2.3.1 chỉ vá hai tệp đầu.

## Diễn biến ngày 17/12 (giờ VN)

| Giờ | Việc | Nguồn |
|---|---|---|
| 10:51 | Máy khởi động lại không qua tắt máy. Không có báo cáo lỗi nhân; `kern.shutdownreason` ghi `por`, hợp với mất nguồn điện, chưa chắc chắn | `last`, `sysctl` |
| 10:51–12:34 | Máy chờ người đăng nhập (FileVault bật), 1 giờ 43 phút. Mọi LaunchAgent, kể cả bộ thu, đều chưa chạy | `last` |
| 12:34:22 | launchd chạy colima, thoát lỗi ngay: `failed to get Info from …/ha.sock: connection refused` | `/opt/homebrew/var/log/colima.log` |
| 12:44 | Cảnh báo DB được gửi, 10 phút sau khi đăng nhập | `pipeline/logs/canh-bao-day.log` |
| 12:58:22 | Chạy tay `colima start`: vẫn đúng lỗi ấy | nhật ký phiên giám sát |
| 12:58:35 | `ha.pid` = `vz.pid` = 1106; `ps -p 1106` ra `AudioConverterService` | như trên |
| 12:58:38 | `colima stop --force` rồi `colima start`: DB lên lúc 12:59 | như trên |

DB nằm chết 2 giờ 8 phút: 1 giờ 43 phút chờ đăng nhập, 25 phút do lỗi Lima.

## Chứng cứ nguyên nhân

**Mã nguồn Lima 2.2.0**, `pkg/store/instance.go`: `ReadPIDFile` gửi tín hiệu 0 tới số trong tệp. Tiến trình đã chết thì tự xoá tệp; còn sống thì tin
tệp, dù đó là chương trình nào. Dòng lỗi «failed to get Info» chỉ in ra khi số ấy còn sống.

**Tái hiện** bằng `limactl` 2.2.0 thật, thư mục `LIMA_HOME` tạm, không dựng máy ảo:

| `ha.pid`, `vz.pid` | `limactl list` | `limactl start` |
|---|---|---|
| không có | Stopped | — |
| tiến trình lạ còn sống | Broken, đúng dòng lỗi 17/12 | thoát 1, đúng dòng lỗi 17/12 |
| chỉ xoá `ha.pid` | Broken, «vz driver is running but host agent is not» | — |
| xoá cả hai | Stopped | — |
| tiến trình đã chết | Stopped, tự xoá hai tệp | — |

**Vì sao lần sập trước không dính.** Lần sập trước 04/12, colima do launchd chạy lại lúc 05:05 ngày 24/11, nhiều giờ sau khi máy lên, nên số tiến
trình cao. Lần 17/12, colima chạy ngay lúc đăng nhập 09/12 nên số thấp (1106). Lúc đăng nhập, macOS cấp số quanh vùng ấy cho hàng trăm chương
trình. Ngày 21/12, 68 trong 401 số từ 900 tới 1300 đang có chủ, khoảng 17%. Lỗi vì vậy sẽ gặp lại, nhưng không phải lần nào cũng gặp.

**Hôm nay** máy ảo chạy từ lúc bật tay, số 7305. Máy có sập lúc này thì khả năng dính thấp. Nguy cơ quay lại sau mỗi lần colima tự lên lúc đăng nhập.

## Vì sao launchd không thử lại

Plist Homebrew khai `KeepAlive: SuccessfulExit = true`: chỉ chạy lại khi chương trình thoát 0. Colima thoát 1 nên launchd thôi (`runs = 1`).

Đổi sang luôn chạy lại cũng không cứu được ngày 17/12: 24 phút sau, số 1106 vẫn có chủ và `colima start` tay vẫn lỗi. Homebrew còn ghi đè plist này mỗi
lần chạy `brew services`.

## Hai điều cần biết khi xử tay

- **Đừng dùng `colima stop --force` khi đang mắc lỗi này.** Lệnh ấy gửi SIGKILL tới số trong `ha.pid`, tức giết nhầm chương trình lạ. Ngày 17/12
  chương trình bị giết là `AudioConverterService`, vô hại. Cách đúng: xem `ps -p $(cat ~/.colima/_lima/colima/ha.pid)`; nếu không phải `limactl` thì
  chuyển cả ba tệp `ha.pid`, `vz.pid`, `usernet_user-v2.pid` ra chỗ khác, rồi khởi động colima.
  **Chỉ dời khi `ps` cho thấy không còn tiến trình `limactl` nào**: dời lúc máy ảo còn sống thì có thể sinh máy ảo thứ hai trên cùng đĩa DB. Để sót `vz.pid` hay chỉ dời `ha.pid` thì vẫn hỏng.
- **Khoá đĩa cũ `in_use_by` không chặn.** Lỗi mở lima-vm/lima#4929 không áp cho máy ảo VZ khởi động lại chính nó: `LockForInstance` nhận lại khoá của cùng
  máy ảo, ở cả 2.2.0 lẫn 2.3.1.

## Tệp thứ ba

Máy ảo dùng mạng `user-v2`, do một tiến trình `limactl usernet` riêng giữ; số của nó nằm ở `usernet_user-v2.pid`. Hàm `usernet.Start` đọc tệp ấy bằng cùng
`ReadPIDFile`, và chỉ dựng mạng khi đọc ra 0. Số trỏ một chương trình lạ còn sống thì mạng không được dựng và máy ảo không nối được mạng. Theo mã
nguồn, đoạn này không đổi từ 2.2.0 tới 2.3.1. Chạy thử trên M5 ngày 21/12: riêng tệp này cũ thì
colima 0.10.3 vẫn lên, vì trước khi khởi động nó xoá cả thư mục mạng khi không có máy ảo nào đang chạy (`writeNetworkFile`). Ca này chỉ hỏng khi gọi thẳng Lima. Số ấy luôn sát số `ha.pid` (hôm nay 7303 và 7305), nên khả năng dính cùng cỡ.

## Bản Lima có bản vá

- 2.3.0: tệp số tiến trình ghi từ lần khởi động máy trước thì bỏ qua (`pidFileFromPreviousBoot`).
- lima-vm/lima#5088, có trong mã 2.3.1: `ha.sock` từ chối kết nối thì xoá tệp cũ và khởi động tiếp, **không gửi tín hiệu tới tiến trình nào**. Nó
  phủ cả tệp do bản 2.2.0 để lại, với điều kiện tệp `ha.sock` còn đó.
- Cả hai không đụng `usernet_user-v2.pid`, nên nâng Lima một mình chưa đủ.
- Homebrew hôm nay có 2.3.1 (`brew upgrade --dry-run lima`: 2.2.0 → 2.3.1, 53 MB, không kéo theo gói khác). Colima 0.10.3 đã là bản mới nhất.

## Phần không sửa được bằng Lima

1 giờ 43 phút chờ đăng nhập là phần lớn thời gian chết. FileVault khoá đĩa tới khi có người gõ mật khẩu. Từ macOS 26, người có mật khẩu mở khoá được
từ xa qua SSH khi bật Remote Login (`man apple_ssh_and_filevault`). Trang ấy chỉ nói mở được ổ đĩa, không nói có phiên đăng nhập màn hình, nên chưa chắc LaunchAgent sẽ chạy. Phải thử trên
Mac mini mới biết.
