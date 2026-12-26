# 27/12/2026 — áp BT33 lượt ngắn hiện «Xong» ngay lên máy thu

Hồ sơ `_acceptance/luot-ngan-hien-xong-ngay` (lệnh, số chạy thử, cách lùi: `ap-may-thu.md`). Lời cho phép: chữ ký Cổng Bằng chứng của Mạnh ngày 26/12.
Mã `main` `1b55ccb81`, checkout chính kéo lúc 01:53. Khoá `s4` trên Mac mini 01:54:17–01:55:35. Áp xong, chờ Mạnh quyết câu chữ của mục 5 (xem dưới).

| Lúc (giờ VN) | Việc | Kết quả |
|---|---|---|
| 01:54:29 | mục 1, sao lưu | mã 0; `~/onehub-backups/db/truoc-bt33-20261226T185429Z.sql` 7,6 MB, `lui-186.sql`, ảnh chụp 4.966 lượt |
| 01:54:51 | mục 2, nạp bằng bản mới rồi migration 186 | mã 0; nạp thêm 11 dòng bước, view `job_runs` viết lại |
| 01:55:02 | mục 5, nạp lại rồi `--kiem` | **lệnh thoát 1**: 10/12 mục 100%; hai mục `collector` và `s08-danh-muc` chưa có dòng nào để so |
| 01:55:24 | phép so cuối của mục 5, chạy riêng vì lệnh trên dừng ở `--kiem` | «lệch 0 · đang chạy thành xong 1 · dấu kết không có căn cứ 0», thoát 0 |
| 02:02:21–02:21:24 | lượt Đồng bộ máy chủ theo lịch | 11/11 bước, `ok` ngay ở nhịp nạp kế tiếp |
| 02:23 | chụp hai ảnh ở `/ops/collections#luot-chay`, che email | hàng Đồng bộ máy chủ «Xong» 02:02 · 27/12, sổ nạp 02:21; không còn câu «có thể đã xong» |

| Lịch | Trước: ok / failed / incomplete / open | Sau: ok / failed / incomplete / open |
|---|---|---|
| cloud-sync | 1.512 / 211 / 1 / 0 | 1.512 / 211 / 1 / 0 |
| nap-s05 | 63 / 1 / 91 / 0 | 63 / 1 / 91 / 0 |
| s02-ngay | 2 / 0 / 0 / 0 | 2 / 0 / 0 / 0 |
| s03-nap-15phut | 2.232 / 27 / 2 / 0 | 2.232 / 27 / 2 / 0 |
| s03-nap-dem, gồm đọc gộp | 68 / 4 / 3 / 1 | 70 / 4 / 3 / 0 |
| s06-ngay | 79 / 0 / 0 / 0 | 79 / 0 / 0 / 0 |
| smoke | 2 / 0 / 0 / 0 | 2 / 0 / 0 / 0 |
| so-luot-chay | 377 / 0 / 0 / 0 | 378 / 0 / 0 / 0 |
| thu-duoi-s06 | 290 / 0 / 0 / 0 | 291 / 0 / 0 / 0 |

- **Lượt duy nhất đổi trạng thái là đúng.** Lượt nạp đêm S03 đang `open` ở 6/8 bước vì sổ chưa nạp hai bước cuối; hai bước ấy kết lúc 01:53, đều mã 0, và sổ nay 8/8. Ba lượt `ok` thêm khác (đọc gộp, `so-luot-chay`,
  `thu-duoi-s06`) là lượt mới vào sổ ở lần nạp này.
- **Mục 5 chưa đủ chữ.** Hồ sơ đòi «100% hoặc chờ nạp ở mọi mục». `kiem.mjs` trả mã 1 khi nhật ký không có dòng nào để so; ZC36 khai hai lịch ấy vào sổ ngày 24/12 và từ đó chưa lịch nào có lượt. 186 không liên quan. Giám sát
  phán giữ 186, không ghi mục 5 là đạt; câu chữ của hồ sơ do Mạnh quyết.
- **Không chạy tay Đồng bộ máy chủ.** Lời cho phép là «sau mục 5», mà mục 5 chưa đủ chữ; lượt theo lịch 02:02 đã cho thấy màn đổi.
- **Chưa thấy trên dữ liệu thật:** một lượt Đồng bộ máy chủ kết sớm (một hay bốn bước). Lượt 02:02 chạy đủ 11 bước.
- **Tài khoản thử:** tạo `ops-bt33-chup@local.test` (vai `ops`) trên DB máy thu để chụp ảnh, xoá ngay sau khi chụp cùng phiên của nó.

## Kiểm lại `--kiem`

| Mục | Khi nào | Kết quả |
|---|---|---|
| s08-danh-muc | sau lượt theo lịch 06:30 ngày 27/12 | chưa chạy |
| collector | sau lượt theo lịch tối 27/12 (19:30 cộng trễ ngẫu nhiên) | chưa chạy |
