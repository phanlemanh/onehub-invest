# HT134 xoá DB thử khi kết nối đã đóng xong: thiết kế (nháp 02/01/2027)

## Đã thấy gì

- Lượt CI 53237411368, job `app`: tệp `thuoc-tinh-can-giu-cho.test.tsx` đạt cả hai ca rồi bị tính hỏng. Nhật ký Postgres cùng giây: «terminating connection due
  to administrator command» trên đúng DB thử của tệp.
- `after()` của tệp: đóng client, `pool.end()`, rồi `xoaDbThu`. Bốn tệp test của app viết y như vậy.
- pg-pool 3.14.0: `end()` gọi `client.end()` cho từng phiên nhưng không chờ; danh sách phiên trống là báo xong. Lỗi tới sau đó không có ai bắt.
- `discovery/thu-vien.mjs` (máy chủ giả, không DB): sau `pool.end()` còn 3 phiên mở, xoá ngay thì 3 lỗi 57P01 rơi ra; `client.end()` không lỗi; chờ hết phiên rồi
  xoá thì không lỗi.

Chưa biết: tỉ lệ đỏ trên Postgres thật. Trên CI mới có một lượt làm chứng.

## Cách sửa đang xét

| Cách | Được | Mất |
|---|---|---|
| **A. `xoaDbThu` chờ số phiên của DB về 0, có hạn 5 giây, rồi mới xoá kèm FORCE** (khuyến nghị) | Sửa một chỗ, mọi tệp đi qua khung đều hưởng; quên đóng kết nối vẫn xoá được | Tệp nào quên đóng thì chậm thêm 5 giây mỗi DB |
| B. Từng tệp chờ sự kiện đóng của pool | Không đổi khung chung | Sửa bốn tệp, tệp mới viết sau vẫn mắc lại |
| C. Bỏ FORCE | Mã ngắn nhất | Còn một phiên là không xoá được, sót DB |
| D. Bắt và bỏ qua 57P01 | Nhanh | Che cả lỗi cắt phiên thật giữa ca; không chữa gốc |

Hạn 5 giây là số tạm. Đo ở M5 xong mới đặt theo số đo.

## Phép tái hiện ở M5

`discovery/tai-hien.mjs`, cụm dùng một lần, bốn nhánh: nối thẳng 200 vòng, lời đóng trễ 300 ms 10 vòng, client 10 vòng, pool bị bỏ quên 2 vòng. Ước 2 tới 4 phút,
chưa đo.

- Nhánh `tre` đỏ và `client` xanh: đúng nguyên nhân, đi cách A.
- Nhánh `tre` không đỏ: nguyên nhân trên giấy sai ở Postgres thật, dừng và tìm lại.
- Nhánh `tu-nhien` không đỏ vòng nào: vẫn đi A, nhưng thẻ phải nói tỉ lệ thật chưa đo được.
