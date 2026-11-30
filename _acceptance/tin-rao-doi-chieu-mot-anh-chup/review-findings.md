# Review findings: tin-rao-doi-chieu-mot-anh-chup (round 2)

## Trong hợp đồng

(không có finding nào map được vào AC)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Rào của ca TRMA không bắt buộc cụm dùng một lần, dù ca commit tin thử và không dọn**
  Người dùng thấy gì: Nếu ai đó chạy riêng bài thử này trên một cơ sở dữ liệu thử có tên đúng dạng nhưng được giữ lâu dài, các tin thử sẽ nằm lại vĩnh viễn trong đó. Việc này chỉ ảnh hưởng cơ sở dữ liệu thử, không ảnh hưởng dữ liệu thật hay người dùng cuối.
  Căn cứ: Hậu quả nhẹ: chỉ bẩn cơ sở dữ liệu thử khi chạy sai cách, không mất hay lộ dữ liệu thật, và dọn tay được; đường chạy chuẩn qua cụm dùng một lần vẫn sạch.
  file: `app/tests/tin-rao-doi-chieu-mot-anh.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **cungAnhChup bỏ client trong giao dịch hỏng khi SET LOCAL ném sau BEGIN**
  Người dùng thấy gì: Nếu bước chuẩn bị của phép kiểm tra gặp lỗi kết nối hiếm gặp, các lỗi theo sau sẽ che mất lỗi gốc nên khó đọc nguyên nhân hơn. Bài thử vẫn báo đỏ, người dùng cuối không bị ảnh hưởng.
  Căn cứ: Chỉ làm thông báo lỗi khó đọc trong tình huống hiếm ở bài thử nội bộ; bài thử vẫn đỏ nên không bỏ sót lỗi, chạy lại là xong, và sửa không đáng công.
  file: `app/tests/helpers/doi-chieu-dem.ts`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 4 (không có đối chứng phân biệt): assert lock_timeout '30s' trong ảnh chụp đúng cả khi cungAnhChup không đặt trần chờ khoá**
  Người dùng thấy gì: Phép kiểm trần chờ khoá của bài thử sẽ vẫn xanh kể cả khi ai đó lỡ bỏ việc đặt trần này, nên việc mất trần có thể không bị phát hiện. Người dùng cuối không bị ảnh hưởng.
  Căn cứ: Chỉ là một lưới an toàn của bài thử yếu hơn dự kiến, không gây mất dữ liệu hay lỗi cho người dùng; nếu trần bị bỏ thì cùng lắm bài thử chờ lâu hơn, và có thể bổ sung đối chứng sau.
  file: `app/tests/tin-rao-doi-chieu-mot-anh.test.tsx`
  severity: medium
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
