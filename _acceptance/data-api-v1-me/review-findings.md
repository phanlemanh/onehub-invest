# Review findings: data-api-v1-me (round 1)

## Trong hợp đồng

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Hình dạng 2: fixture lượt dùng viết tay đúng khuôn bên đọc, không đi qua bên viết demLuot/giaLienHe**
  Người dùng thấy gì: Bài thử tự chèn số lượt dùng bằng tay thay vì để hệ thống ghi thật. Nếu sau này cách hệ thống ghi lượt dùng đổi, trang xem hạn mức của khách có thể vẫn báo xanh trong khi thực tế đọc sai.
  Căn cứ: Chỉ làm bài thử bớt nhạy với thay đổi sau này, hiện người dùng vẫn thấy số đúng; bổ sung sau rẻ và không mất dữ liệu.
  file: `data-api/test/v1-me.test.ts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5: ca "không thoả thuận" chỉ có một điểm, thiếu ô (b) valid_from tương lai trong ma trận viết trước**
  Người dùng thấy gì: Chỉ thử trường hợp khách có thoả thuận đã hết hạn, chưa thử trường hợp thoả thuận chưa bắt đầu. Khách ở tình huống thứ hai có thể thấy kết quả không như mong đợi mà bài thử chưa phát hiện.
  Căn cứ: Tình huống hiếm, hậu quả nhẹ (chỉ hiển thị hạn mức), và có thể thêm ca thử sau mà không ảnh hưởng dữ liệu.
  file: `data-api/test/v1-me.test.ts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5: soát lộ AC-5 thiếu phần tử trong tập bí mật đã hứa (key_prefix của hai khoá, so không phân biệt hoa thường)**
  Người dùng thấy gì: Bài kiểm tra chống lộ khoá chưa quét hết các chuỗi nhạy cảm đã hứa, nên một lần lộ tiền tố khoá thứ hai có thể lọt qua phép quét phụ. Danh sách trường trả ra vẫn bị khoá chặt nên rủi ro thực tế thấp.
  Căn cứ: Có lớp chặn khác cùng che rủi ro lộ khoá, và sửa sau chỉ là bổ sung bài thử, không đụng dữ liệu người dùng.
  file: `data-api/test/v1-me.test.ts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4: thông điệp ghim của chiều đỏ AC-2 không do phép đo sinh ra, có một thông điệp gán cứng theo giá trị 10**
  Người dùng thấy gì: Các thông báo lỗi mẫu trong bài thử chưa được chứng minh là thật sự xuất hiện khi hệ thống sai. Người dùng không bị ảnh hưởng, chỉ là bài thử kém chắc chắn hơn lời hứa.
  Căn cứ: Không ảnh hưởng trực tiếp đến người dùng cuối hay dữ liệu; chỉ làm bằng chứng nghiệm thu yếu hơn và có thể gia cố sau.
  file: `data-api/test/v1-me.test.ts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5: ma trận AC-4 hứa "số ô assert = 6" nhưng không có assert đếm**
  Người dùng thấy gì: Nếu ai đó lỡ xoá bớt một ca thử khoá không dùng được, bài thử vẫn xanh mà không báo thiếu. Người dùng không thấy khác biệt nào.
  Căn cứ: Chỉ là lớp bảo vệ phụ cho chính bài thử, hậu quả rất nhẹ và dễ nhận ra khi xem lại, chi phí sửa không đáng.
  file: `data-api/test/v1-me.test.ts`
  severity: low
  Đề xuất: wont-fix

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
