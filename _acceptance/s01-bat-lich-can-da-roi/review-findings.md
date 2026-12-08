# Review findings: s01-bat-lich-can-da-roi (round 2)

## Trong hợp đồng

(không có)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **firstWindow vẫn đọc cứng khoá lịch cũ, chưa sửa cùng lỗi mà hàng này đang vá**
  Người dùng thấy gì: Với căn có lịch trả về theo tên mới và hình dạng dữ liệu khác, lượt thử lại lấy giá có thể không chạy. Một số căn sẽ thiếu giá mà không có cảnh báo, nhưng vẫn có lịch.
  Căn cứ: Hậu quả nhẹ: chỉ một số căn có thể thiếu giá, lịch vẫn được bắt, và lượt đo thật sẽ cho thấy con số này có thật hay không.
  file: `collector/src/collectors/airbnb-listing.ts`
  severity: medium
  Đề xuất: known-limits

- **Bộ thu ghi kết quả phân loại (pageOutcome, httpStatus, pageTitle) vào payload thô mà không khai trong DATA-CONTRACT và không tăng schemaVersion**
  Người dùng thấy gì: Bản thu thô nay có thêm trường phân loại căn còn sống hay đã rời mà tài liệu giao diện dữ liệu chưa nhắc tới. Các bước phía sau có thể đọc nhầm căn đã rời là bản mới nhất nếu không biết lọc theo trường này.
  Căn cứ: Căn đã rời lọt vào số liệu có thể làm sai thống kê, và việc sửa tài liệu cùng cách lọc cần đi qua làn khác nên nên mở thành việc riêng.
  file: `collector/src/collectors/airbnb-listing.ts`
  severity: medium
  Đề xuất: new-contract

- **firstWindow vẫn đọc khoá cứng pdpAvailabilityCalendar: căn có lịch từ truy vấn tên mới mất lượt thử lại giá mà không báo lỗi**
  Người dùng thấy gì: Căn có lịch theo tên mới có thể bỏ lỡ lượt thử lại lấy giá, nên tỉ lệ căn có giá của lượt thử có thể thấp hơn thực tế mà không có dấu hiệu nào báo.
  Căn cứ: Ảnh hưởng nhẹ và thu hẹp ở phần giá, không làm mất lịch. Chạy lại lượt thu là bù được, và số đo thật sẽ phát hiện nếu có.
  file: `collector/src/collectors/airbnb-listing.ts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 — fixture viết tay đúng khuôn bên đọc cho lịch tên truy vấn mới, không round-trip từ bộ thu sang bộ nạp**
  Người dùng thấy gì: Chưa có bằng chứng thật rằng lịch tên mới đọc được cho tới khi chạy lượt đo thật. Nếu hình dạng dữ liệu khác dự kiến, các bài kiểm tra vẫn xanh nhưng lịch có thể vẫn trống.
  Căn cứ: Rủi ro đã được ghi trong hợp đồng và sẽ lộ ngay ở lượt đo thật sau khi gộp, người dùng không mất dữ liệu và thu lại được.
  file: `pipeline/tests/import-s01-lich.test.mjs`
  severity: medium
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).

