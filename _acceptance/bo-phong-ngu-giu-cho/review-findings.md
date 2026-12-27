# Review findings — bo-phong-ngu-giu-cho, round 3

## Trong hợp đồng

Không có lỗi nào map vào tiêu chí của hợp đồng ở vòng này.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **E11 (AC-9) không khai trong paths hai tệp DDL mà phép đo đồng bộ đọc và chạy để dựng DB đích**
  Người dùng thấy gì: Hôm nay người dùng không thấy gì sai. Nếu sau này cấu trúc bảng căn trên cloud đổi, sẽ không ai được nhắc kiểm lại rằng lượt đồng bộ vẫn để trống đúng ô phòng ngủ.
  Căn cứ: Chưa ảnh hưởng người dùng và không mất hay lộ dữ liệu, chỉ là lời nhắc kiểm lại bị thiếu, nên ghi thành giới hạn đã biết để bổ sung sau với chi phí thấp.
  file: `_acceptance/bo-phong-ngu-giu-cho/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **Khối finally dọn bản sao lệnh bị phá không chạy khi lệnh lỗi, vì lenh() gọi process.exit**
  Người dùng thấy gì: Khách dùng API và Danh bạ không bị ảnh hưởng. Khi phép kiểm trên máy thu lỗi giữa chừng, một bản lệnh ghi dữ liệu thiếu bước rút số có thể bị để lại trong kho mã và lỡ được lưu kèm.
  Căn cứ: Chỉ xảy ra khi phép kiểm đã lỗi, không làm mất hay lộ dữ liệu người dùng, người làm xoá tay được và sửa sau rẻ.
  file: `_acceptance/bo-phong-ngu-giu-cho/probes/may-thu.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3 (có mặt chữ thay vì quan hệ giữa các giá trị): hai cột «Nhà thấp tầng» và «Gian hàng» của bảng SQL trong ap.md không được phép đo nào so**
  Người dùng thấy gì: Số trong tờ áp hiện đang đúng. Nhưng nếu phần chia giữa nhà thấp tầng và gian hàng bị ghi sai, phép kiểm vẫn báo đạt và người ký có thể đọc số sai.
  Căn cứ: Không đụng dữ liệu hay API, tổng số dòng rút vẫn được so, và số chia nhóm hiện khớp bản đo, nên ghi thành giới hạn đã biết là đủ.
  file: `_acceptance/bo-phong-ngu-giu-cho/probes/tai-lieu.mjs`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
