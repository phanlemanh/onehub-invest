# Tờ xin lời riêng: PB41 đường tìm dự án cho Inventory

**Trạng thái: soạn sẵn 22/12, CHƯA trình, CHƯA chạy lệnh nào.** Chữ ký Cổng Bằng chứng không phủ bốn việc dưới đây; nó chỉ phủ B1 trên máy thu. Lệnh đầy đủ
nằm ở `ap.md`; tờ này không chép lại để hai chỗ không lệch nhau.

## Chỉ trình khi đủ các điều này

- [ ] PB41 đã vào `main` và checkout chính trên máy thu đã kéo về.
- [ ] Lần chụp mã thứ hai đã chạy, rồi B1 (migration 180, làm tươi đầu) đã áp và kiểm khớp.
- [ ] Số chạy thử bên dưới đã thay bằng số của lượt chấm sau khi lấy main. Số đang ghi đo ở commit `3da077f` (21/12), trước khi NG5 và HT69 đổi `pipeline/sync-cloud.mjs`.
- [ ] Lượt chạy khô (`ap.md` B3) trên DB máy thu ra đúng số dòng sổ và 0 tên nguồn.

## Các việc xin

| Lời | Việc | Tác động | Dòng gõ |
|---|---|---|---|
| 1 | Tạo bảng `registry_projects` trên cloud, cấp quyền đọc, chèn, xoá cho role đồng bộ | Bảng rỗng; khách và người dùng đăng nhập không đọc được | `Cho tạo bảng sổ dự án trên cloud` |
| 2 | Lượt đồng bộ đầu chép sổ dự án lên | Khoảng 706 dòng tên, tỉnh, chủ đầu tư, số toà, số căn. Bản API đang chạy chưa đọc bảng này | `Cho chép sổ dự án lên cloud` |
| 3 | Cấp khoá thật cho Inventory | Inventory gọi được `vnre.io` | Mạnh tự bấm trên Ops |
| 4 | Đẩy data-api 0.3.0, nâng DB bản mẫu | Đối tác thấy tên khác, trạng thái, phần đổi | `Cho đẩy data-api 0.3.0 lên vnre.io và nâng DB bản mẫu` |

- **Lời 1 và 2 phải có đủ cả hai rồi mới chạy lời 1.** Bảng vừa có thì lượt đồng bộ kế tự chép trong khoảng 40 phút, không có công tắc giữ lại.
- **Lời 4 chỉ dùng sau khi việc 2 kiểm khớp.** Mã mới chạy lúc bảng thiếu hay rỗng thì `/v1/projects` trả 503.
- **Lời 3 độc lập**, làm trước hay sau đều được.

## Năm thứ của từng việc

| | 1: tạo bảng, cấp quyền | 2: lượt đồng bộ đầu | 3: khoá thật | 4: data-api 0.3.0 |
|---|---|---|---|---|
| Lệnh áp | `ap.md` B2, hai tệp SQL gõ liền nhau | `ap.md` B3: lượt kế tự chạy | `ap.md` A4, ba bước trên Ops | `ap.md` B4 |
| Số chạy thử | 4/4 ca; áp hai lần không lỗi; đúng ba quyền | 29/29 ca; 706 dòng dự kiến | Khoá thử cùng thoả thuận: L0 200, tin rao 403 | API 18/18, bản sao 8/8, bản mẫu 5/5 và 18/18, lệnh kiểm sau 6/6 |
| Sao lưu trước | Chưa có bảng; kiểm câu trả `null` | Bảng rỗng | Chỉ thêm dòng; ghi số khách trước khi bấm | Ghi mã bản đang chạy của hai project |
| Cách lùi | Xoá bảng | Xoá bảng; máy thu còn nguyên sổ | Thu hồi khoá, 401 sau tối đa 60 giây | «Promote to Production» bản đã ghi |
| Kiểm sau | Đúng ba quyền; `--kiem-anon` sạch | Số dòng và giờ đổi hai phía bằng nhau | `live ["L0"] 0` và 403 | `0.3.0`; số dự án bằng sổ; 0 mã mất |

`--kiem-anon` và phép so hai phía chưa chạy thử được vì cần cloud thật. Khi đã lên 0.3.0 mà phải xoá bảng thì lùi việc 4 trước.

## Câu trình (điền số mới rồi mới gửi)

> PB41 đường tìm dự án cho Inventory: xin anh hai lời riêng, (1) tạo bảng sổ dự án trên cloud kèm quyền cho role đồng bộ, (2) cho lượt đồng bộ đầu chép `___` dự án lên.
> Bảng có là lượt kế tự chép, nên em chỉ làm khi có đủ hai lời. Đối tác chưa thấy gì đổi cho tới khi anh cho đẩy bản 0.3.0; việc ấy em xin riêng sau khi hai phía khớp số.
