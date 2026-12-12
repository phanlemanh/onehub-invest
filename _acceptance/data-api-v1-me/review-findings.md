# Review findings — data-api-v1-me (round 4)

## Trong hợp đồng

Không có finding nào map được vào AC.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Hình dạng 4: kiểm tĩnh «không có đường đọc khoá thứ hai» chỉ có vế âm, không có đối chứng dương**
  Người dùng thấy gì: Đường xem hạn mức vẫn chạy đúng và không lộ khoá. Chỉ có một bài tự kiểm nội bộ chưa tự chứng minh được là nó sẽ báo đỏ nếu sau này ai đó vô tình thêm cách đọc khoá thứ hai.
  Căn cứ: Không ảnh hưởng người dùng hôm nay; rủi ro chỉ là một lỗi tương lai có thể lọt qua bài kiểm này, và các bài kiểm khác về lộ khoá vẫn đang chặn.
  file: `data-api/test/v1-me.test.ts`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4: kiểm «503 không lộ chữ lỗi pg» chỉ có vế âm; chiều đỏ duy nhất không đi qua nhánh này**
  Người dùng thấy gì: Khi kho dữ liệu lỗi, khách vẫn nhận thông báo lỗi chung chung. Chỉ có bài tự kiểm chưa được chứng minh là sẽ báo đỏ nếu sau này thông báo lỗi vô tình để lộ chữ kỹ thuật của cơ sở dữ liệu.
  Căn cứ: Không có hại cho người dùng hiện tại; chỉ là bài kiểm còn mỏng ở một nhánh hiếm, bổ sung sau rẻ và không gấp.
  file: `data-api/test/v1-me.test.ts`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
