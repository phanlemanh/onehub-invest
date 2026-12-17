# db-thu chọn nguồn chép, bản chép một DB có thống kê — thiết kế

Hồ sơ `_acceptance/db-thu-nguon/` · T2 · giao bởi GS đợt dot0-cam-mau 04/12 19:19Z · vật nhận: nhánh `feat/db-thu-nguon` ＠4d7022b57 (PR #663).

## Vấn đề

1. Trên M5, `db/db-thu.sh` (cả `--chay` lẫn chép một DB) luôn chép từ DB `oneinvest` của M5. DB đó tụt migration so với máy thu
   (thiếu 148 lúc 19:08Z 04/12) vì M5 chỉ nhận bản chép máy thu ở DB `oneinvest_may_thu` (hồ sơ chep-nguyen-db-sang-m5). Các phiên chấm
   né bằng cách đặt `DATABASE_URL` vào một DB làn cố định; lần chạy lại suite dùng lại DB lần trước đã ghi dữ liệu thử → đỏ giả (HG1, DA14
   04/12: trùng khoá `cg10-tinh`).
2. Đường chép một DB (`db-thu.sh <tên>`) dùng pg_dump, không mang thống kê; chỉ đường `--chay` có `VACUUM ANALYZE` (trong `dung_mau`).
   Bản nhân `CREATE DATABASE -T` của bản chép ấy không có bộ đếm thay đổi nên autovacuum không tự phân tích. GT5 E10 lát 0 treo 31 phút
   04/12 trên đúng bản chép như vậy.

## Phương án

- Nguồn chép `NGUON` đọc theo thứ tự: biến `DB_THU_NGUON` → dòng `DB_THU_NGUON=` trong tệp vai máy (`HAI_MAY_ENV`, mặc định
  `~/.config/onehub/hai-may.env`; tác tử chấm không nhận biến môi trường của phiên) → `oneinvest`. Nguồn phải khớp
  `^oneinvest(_[a-z0-9_]+)?$` và không phải `oneinvest_suite_*`; sai thì thoát 2 trước mọi lệnh docker. Nguồn chỉ được đọc (dấu lược đồ
  chạy chỉ đọc, pg_dump). Tên đích trùng nguồn thì thoát 2 trước mọi lệnh docker, để `dropdb` không bao giờ chạm nguồn.
- Test docker giả trỏ `HAI_MAY_ENV` vào thư mục tạm: tệp vai máy thật của máy chấm (M5 sẽ có dòng nguồn) không lọt vào ca.
- Dấu bản mẫu: nguồn khác `oneinvest` mang tiền tố `<nguồn>:`, để đổi nguồn là dựng lại mẫu dù lược đồ trùng.
- `VACUUM ANALYZE` chuyển vào cuối đường chép một DB (sau pg_dump, trước dòng «dựng xong»); lỗi thì xoá bản chép, thoát 1. `dung_mau`
  bỏ lần phân tích riêng vì đã gọi đường chép một DB — mỗi bản chép phân tích đúng một lần.

Lối khác đã loại: (a) chỉ ANALYZE ở người gọi (probe GT5 làm vậy) — mọi người gọi khác vẫn dính; (b) đổi DB `oneinvest` của M5 thành
bản máy thu — chạm DB không thuộc hàng, và lượt chép mới sẽ ghi đè.

## Bảng phủ ca

| Chiều | Giá trị | Ca | Ai đọc phía sau |
|---|---|---|---|
| Nguồn từ đâu | mặc định · tệp vắng · biến · tệp vai · cả hai (biến thắng) · khuôn shell env (chú thích, export, nháy, CRLF) | DN-AC-1, DN-AC-2 | mọi lệnh db-thu, phiên chấm M5 |
| Nguồn hợp lệ | `postgres` · `oneinvest_suite_mau` · chuỗi có `;` · đích trùng nguồn (cả `--xoa`) | DN-AC-3 | — |
| Đường | một DB · `--chay` dựng mẫu · `--chay` mẫu còn tốt | DN-AC-4, DT-AC-3 | probe GT5, các suite |
| ANALYZE | chạy · lỗi · đối chứng bỏ bước | DN-AC-4 | planner trên bản chép |
| Postgres thật | M5, nguồn `oneinvest_may_thu` | E5 | lượt chấm M5 |

Ô ngoài phạm vi: đường `--chay-trong` (cụm dùng một lần, DB trống từ migration — không chép nguồn nào); `--neu-chua-co` giữ DB có sẵn
nguyên trạng.

## Sau gộp

GS thêm dòng `DB_THU_NGUON=oneinvest_may_thu` vào `~/.config/onehub/hai-may.env` của M5. Mac mini không thêm gì (mặc định `oneinvest`).
