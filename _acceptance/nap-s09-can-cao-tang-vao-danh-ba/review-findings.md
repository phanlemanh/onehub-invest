## Trong hợp đồng

(không có)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Hình dạng 2: fixture viết tay đúng khuôn bên đọc, thiếu round-trip. Evidence của thẻ «Căn lệch» được gõ tay theo đúng khoá mà app đọc**
  Người dùng thấy gì: Nếu phía tạo thẻ đổi tên một mục số liệu, trang duyệt thẻ «Căn lệch» có thể hiện số 0 mà bài kiểm vẫn báo xanh. Người duyệt sẽ thấy số sai mà không có cảnh báo nào.
  Căn cứ: Chỉ là lỗ hổng của bài kiểm chứ chưa có số sai thật; người dùng nhìn thấy số 0 bất thường và báo lại được, không mất dữ liệu, và duyệt thẻ ở hàng này không đổi dữ liệu nên ghi lại hạn chế rồi sửa sau là hợp lý.
  file: `app/tests/review-can-lech.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2: fixture viết tay đúng khuôn bên đọc. Kết nối giả của `ganTenToa` bỏ qua câu SQL và trả dòng gõ tay**
  Người dùng thấy gì: Tên toà hiện trên thẻ duyệt chưa được thử với câu truy vấn thật. Nếu câu đó sai, thẻ có thể thiếu hoặc nhầm tên toà.
  Căn cứ: Hậu quả nhẹ: chỉ ảnh hưởng chữ hiển thị trên thẻ, không mất hay lộ dữ liệu, người duyệt vẫn nhận ra toà qua mã và số liệu; nên ghi hạn chế đã biết và kiểm lại khi diễn tập trên dữ liệu thật.
  file: `app/tests/review-can-lech.test.tsx`
  severity: low
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 2/2 lỗi rơi vào file không bộ đo nào phủ (app/tests/review-can-lech.test.tsx) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
