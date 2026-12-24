# Hồ sơ áp — tran-chung-tien-model

> **Điều kiện gộp: chỉ gộp khi áp được migration 183 trong cùng ngày, trước 00:00 giờ Việt Nam.** Khung giờ: 09:00–11:00, dự phòng 19:00–21:00;
> trễ quá 21:00 thì dời sang hôm sau. Thứ tự: gộp, sao lưu, áp 183 từ commit vừa gộp, rồi mới kéo main về checkout chính. Kéo mã trước khi áp thì
> mọi lời gọi model trên máy thu bị từ chối; để tới 00:00 thì đêm ấy không đọc bài nào. Chi tiết: mục «Gộp và áp lên máy thu» của kế hoạch.

**Việc kèm theo, làm trước khi kéo main:** kho nhận cảnh báo `phanlemanh/onehub-canh-bao` có bộ xử lý riêng, chưa biết bốn khoá `tran-tien-…`.
Chép lại bằng `node scripts/canh-bao-day/cai.mjs xuat-workflow --dich <bản sao kho nhận>` rồi commit và đẩy ở kho ấy. Bỏ bước này thì trần vẫn
chặn đúng, nhưng cảnh báo 80% và chạm trần không thành issue. Bộ xử lý mới nhận mọi khoá cũ, nên đẩy trước không ảnh hưởng gì.

Năm mục dưới điền ở bước chấm, bằng số chạy thử thật. Còn mục nào ghi «chưa có» thì chữ ký Cổng Bằng chứng không phủ việc áp.

| Mục | Nội dung |
|---|---|
| Lệnh áp | chưa có |
| Số chạy thử | chưa có |
| Sao lưu trước | chưa có |
| Cách lùi | chưa có |
| Lệnh kiểm sau | chưa có |
