# Review findings: data-api-v1-me (round 3)

## Trong hợp đồng

(không có)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Hợp đồng công khai của /v1/me ghi «null = no cap», trong khi null thật ra nghĩa là không có thoả thuận đang hiệu lực**
  Người dùng thấy gì: Trang tài liệu công khai cho lập trình viên nói rằng ô hạn mức để trống nghĩa là được gọi không giới hạn. Thực tế để trống nghĩa là khoá chưa có thoả thuận nên bị chặn, nên khách có thể hiểu nhầm về quyền của mình.
  Căn cứ: Chỉ là chữ mô tả sai trong tài liệu, dữ liệu và hành vi thật vẫn đúng, không mất hay lộ dữ liệu; khách gặp lỗi chặn sẽ thấy ngay và sửa chữ về sau rất rẻ.
  file: `data-api/src/contract/openapi.ts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): trạng thái «owner hạ trần giữa ngày» và «khoá thứ hai» dựng bằng INSERT chép tay, không qua bên ghi thật**
  Người dùng thấy gì: Bài kiểm tra dựng tình huống hạ trần giữa ngày và khoá thứ hai bằng cách chép tay, không qua đường ghi thật của ứng dụng. Nếu đường ghi thật đổi cách làm, bài kiểm tra vẫn xanh trong khi khách có thể thấy số sai.
  Căn cứ: Hôm nay hai cách cho cùng kết quả nên người dùng chưa chịu hậu quả nào; rủi ro chỉ xuất hiện khi đường ghi thật đổi sau này và có thể phát hiện khi đó.
  file: `data-api/test/v1-me.test.ts`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
