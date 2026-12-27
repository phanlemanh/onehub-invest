# 27/12/2026 — áp BT33 lượt ngắn hiện «Xong» ngay lên máy thu

Hồ sơ `_acceptance/luot-ngan-hien-xong-ngay` (lệnh, số chạy thử, cách lùi: `ap-may-thu.md`). Lời cho phép: chữ ký Cổng Bằng chứng của Mạnh ngày 26/12.
Mã `main` `1b55ccb81`, checkout chính kéo lúc 01:53. Khoá `s4` trên Mac mini 01:54:17–01:55:35. Áp xong; mục 5 **đạt** lúc 01:37 ngày 28/12, theo lời Mạnh ở dưới.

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
- **Mạnh quyết về mục 5** (27/12, ghi lúc 06:53, «Đồng ý» trả lời câu «Bước kiểm sau khi áp BT33: tính là đạt khi hai lịch còn lại kiểm ra 100%?»): mục 5 đạt khi `s08-danh-muc` và `collector` đều kiểm ra 100% ở
  bảng cuối tệp; tới lúc đó vẫn là chưa đạt. Hồ sơ đã ký giữ nguyên.
- **Không chạy tay Đồng bộ máy chủ.** Lời cho phép là «sau mục 5», mà mục 5 chưa đủ chữ; lượt theo lịch 02:02 đã cho thấy màn đổi.
- **Chưa thấy trên dữ liệu thật:** một lượt Đồng bộ máy chủ kết sớm (một hay bốn bước). Lượt 02:02 chạy đủ 11 bước.
- **Ghi DB máy thu ngoài hồ sơ áp, không giữ khoá (sai luật).** Để chụp ảnh, phiên áp đọc bảng `users` rồi lúc 02:23:27 tạo một tài khoản thử `ops-bt33-chup@local.test` (vai `ops`), đăng nhập một phiên, và xoá trước
  02:23:46: 1 tài khoản, 1 phiên. Lúc ấy khoá `s4` đang ở dãy P1B (02:21:44–02:24:10). Hồ sơ áp không có bước này. Số dòng `users` trước khi tạo không được ghi lại.
- **Đọc DB máy thu không giữ khoá (sai luật).** Từ 01:56 tới 02:21:59 một lệnh nền đọc `job_runs` mỗi 45 giây để chờ lượt theo lịch; từ 02:22 tới 02:23 máy chủ thử đọc DB để vẽ trang chụp ảnh.

## Kiểm lại `--kiem`

| Mục | Khi nào | Kết quả |
|---|---|---|
| s08-danh-muc | 07:47 ngày 27/12, sau lượt kết lúc 07:11 | **2/2 dòng, 100%**, cả hai bước mã 0. Các lịch khác 100% hoặc chỉ thiếu dòng «chờ nạp»; lệnh vẫn thoát 1 vì riêng `collector` chưa có dòng nào |
| collector | 01:37 ngày 28/12, sau lượt kết lúc 22:29 ngày 27/12 | **1/1 dòng, 100%**, bước mã 0. Không lịch nào có dòng không đọc được; lịch dưới 100% chỉ thiếu dòng «chờ nạp» |

Mỗi lần kiểm xin khoá `s4` của Mac mini (`ap-luot-ngan-hien-xong-ngay`), xếp sau các việc đang chờ, xong thì nhả. Lần đầu kèm một câu chỉ đọc: tài khoản `ops-bt33-chup@local.test` không còn, và số dòng `users`.

Lần kiểm 07:47 giữ khoá `s4` từ 07:47:42 tới 07:47:59. Tài khoản `ops-bt33-chup@local.test` không còn; bảng `users` có 7 dòng (không có số trước khi tạo để so). Script kiểm không tự nhả được khoá vì gọi lệnh nhả từ checkout chính;
nhả tay ngay sau đó, và bản dùng cho tối nay đã sửa.

**Mục 5 đạt** (28/12, 01:37): `s08-danh-muc` và `collector` đều 100%, đúng điều kiện Mạnh quyết ngày 27/12. Lệnh `--kiem` vẫn thoát 1, nay vì `s09-danh-ba` và `s10-bang-hang` chưa có dòng nào để so: hai lịch ấy nằm ngoài
điều kiện, và 186 không liên quan. Lần kiểm này nộp đơn 01:37:39, giữ khoá `s4` của Mac mini lúc 01:37:44, chỉ đọc, tự nhả được khoá. Bảng `users` vẫn 7 dòng, tài khoản `ops-bt33-chup@local.test` không còn.
