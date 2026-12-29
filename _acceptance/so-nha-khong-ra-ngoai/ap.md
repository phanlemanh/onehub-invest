# Tờ áp — PB43 số nhà không ra ngoài

Hàng không có migration, không ghi DB, không đổi `pipeline/`. Sau khi gộp có hai mặt, mỗi mặt một đường.

## Trang tin (app)

Đi theo lần triển khai app thường lệ của `main`. Kiểm sau: mở một tin có ô đường mở đầu bằng «Hẻm <số>», dòng «Đường» không còn số.
Lùi: hoàn lại commit gộp; không có dữ liệu nào phải khôi phục.

## API công khai (`vnre.io`) — cần lời riêng của Mạnh

**Điều kiện cứng: chưa có dòng nhật ký cho `streetName` ở `/docs/changelog` thì không đẩy bản mới lên `vnre.io`.** Trang ấy hứa với khách:
đổi ý nghĩa một trường thì tăng phiên bản và ghi trước khi có hiệu lực.

- `vnre.io` chạy 0.3.0 từ 21:22 ngày 23/12; PB42 (PR 857) giữ số 0.3.1. Dòng này thuộc phiên bản kế sau PB42, không thêm vào mục 0.3.0.
- Tăng `API_VERSION` và ghi `NHAT_KY` ở một PR nhỏ lúc triển khai, vì `data-api/src/docs/tham-chieu.ts` nằm ngoài danh sách tệp của AC-10.
- Chữ đề nghị: «`streetName` chỉ còn tên đường: số nhà và số ngõ đã bỏ, chữ «Ngõ», «Hẻm» còn. Tin không nêu tên đường trả `null`.»
- Kiểm sau: `/health` in phiên bản mới; `/docs/changelog` có dòng trên; một tin có ô đường «Hẻm <số> …» trả `streetName` không số.
- Lùi: triển khai lại bản trước.
