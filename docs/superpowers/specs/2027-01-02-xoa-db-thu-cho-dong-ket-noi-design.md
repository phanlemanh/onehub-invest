# HT134 xoá DB thử khi kết nối đã đóng xong: thiết kế (02/01/2027)

## Đã thấy gì

- Lượt CI 53237411368, job `app`: tệp `thuoc-tinh-can-giu-cho.test.tsx` đạt cả hai ca rồi bị tính hỏng. Nhật ký Postgres cùng giây: «terminating connection due
  to administrator command» trên đúng DB thử của tệp.
- `after()` của tệp: đóng client, `pool.end()`, rồi `xoaDbThu`. Bốn tệp test của app viết y như vậy.
- pg-pool 3.14.0: `end()` gọi `client.end()` cho từng phiên nhưng không chờ; danh sách phiên trống là báo xong. Lỗi tới sau đó không có ai bắt.
- `discovery/thu-vien.mjs` (máy chủ giả, không DB): sau `pool.end()` còn 3 phiên mở, xoá ngay thì 3 lỗi 57P01 rơi ra; `client.end()` không lỗi; chờ hết phiên rồi
  xoá thì không lỗi.

Trên Postgres thật ở M5 (`discovery/SO-DO-M5.md`): lời đóng trễ 300 ms thì 10/10 vòng đỏ 57P01; client cùng độ trễ 0/10; nối thẳng 0/200. Tỉ lệ đỏ thật
không đo được, trên CI mới có một lượt làm chứng.

## Cách sửa: để Postgres tự chờ

`DROP DATABASE` không kèm FORCE đã có sẵn bước chờ. Mã nguồn Postgres 17, hàm `CountOtherDBBackends`: đếm phiên ngay; còn phiên thì ngủ 100 ms rồi đếm lại, tối
đa 50 lần (5 giây); hết lượt thì báo lỗi 55006 kèm số phiên còn mở. Kèm FORCE thì máy chủ cắt phiên trước rồi mới chờ.

| Cách | Được | Mất |
|---|---|---|
| **E. DROP không FORCE trước; gặp 55006 thì in số phiên rồi DROP kèm FORCE** (chọn) | Không tự viết vòng chờ; sửa một chỗ, mọi tệp qua khung đều hưởng; không để sót DB | Hạn 5 giây cố định trong Postgres |
| A. Tự đọc `pg_stat_activity` tới khi về 0 rồi xoá | Chỉnh được hạn | Viết lại thứ máy chủ đã có; phải sửa máy chủ giả của hồ sơ `db-thu-khong-treo` |
| B. Từng tệp chờ sự kiện đóng của pool | Không đổi khung chung | Chữa được bốn tệp hôm nay, tệp viết sau mắc lại |
| C. Bỏ hẳn FORCE | Mã ngắn nhất | Quên đóng một phiên là sót DB |
| D. Bắt và bỏ qua 57P01 | Nhanh | Che cả lỗi cắt phiên thật giữa ca |

- Chỉ đổi thân `xoaDbThu(ten)`. Giữ chữ ký hàm, `khoDbThu`, `taoDbThu` (câu xoá trước khi tạo vẫn FORCE: lúc ấy chưa có kết nối nào của lượt).
- Lỗi khác 55006 thì ném ra, không thử FORCE. Hai câu chạy trên hai kết nối riêng.
- Giá khi test quên đóng: thêm 5 giây cho MỖI DB; `dong()` xoá lần lượt nên ba DB kẹt là 15 giây. Hook `after()` của node:test không có hạn mặc định, nên không hạn
  nào cắt ngang bước xoá; hạn 1,5 giây trong test cũ là của `before()`.

## Phép tái hiện ở M5

`discovery/chay-m5.sh` chạy `tai-hien.mjs` trên cụm dùng một lần: nối thẳng 200 vòng, lời đóng trễ 300 ms 10 vòng, client 10 vòng, pool bị bỏ quên 2 vòng; mất 35
giây. Nhánh trễ đỏ, nhánh client xanh: đúng nguyên nhân. Nhánh nối thẳng không đỏ vòng nào, nên thẻ phải nói tỉ lệ thật chưa đo được.
