# Đối chiếu số trên màn máy thu thật — BT6b xem lượt chạy trên Ops

BT6b không áp gì lên DB: không migration, không lượt ghi dữ liệu. Tệp này ghi bước kiểm sau khi gộp, theo thiết kế §9.

- **Lúc đo:** 2026-12-24 13:37:26Z tới 13:37:32Z (20:37 giờ Việt Nam), giữ khoá `s4` từ 13:35:39Z.
- **Bản chạy:** `next build` rồi `next start` ở cây `7745b7b48`, cùng nội dung với commit gộp `6538f1d61` (PR 868) và với `main` lúc đo. Chỉ nghe ở 127.0.0.1.
- **Dữ liệu:** DB máy thu thật, sổ nạp lần cuối 13:34:33Z; màn in «Sổ nạp lúc 20:34 · 24/12».
- **Cách đếm sổ:** câu đếm viết riêng của `probes/ban-chep.ts`, trong giao dịch chỉ đọc, một lần trước và một lần sau khi đọc màn. Hai lần cho cùng số.

| Tác vụ | Màn: lượt | Sổ: lượt | Màn: hỏng | Sổ: hỏng |
|---|---|---|---|---|
| S03 · Nạp 15 phút | 173 | 173 | 1 | 1 |
| S03 · Nạp đêm | 2 | 2 | 0 | 0 |
| S03 · Đọc gộp trong lượt đêm | 2 | 2 | 0 | 0 |
| S05 · Thu và nạp | 11 | 11 | 0 | 0 |
| S06 · Chế biến hằng ngày | 6 | 6 | 0 | 0 |
| Hệ thống · Nạp sổ lượt chạy | 164 | 164 | 0 | 0 |
| Hệ thống · Đồng bộ máy chủ | 114 | 114 | 5 | 5 |

**Kết quả: khớp cả bảy tác vụ, lệch 0.** Cột «Số lượt» cũng bằng tổng bảy ngày trong dải ngày của từng hàng.

Đăng nhập bằng tài khoản ops thử có sẵn: một dòng thêm vào bảng `sessions`, tự hết hạn; không ghi gì khác. App tắt lúc 13:37:34Z, cổng 3456 không còn ai nghe.
