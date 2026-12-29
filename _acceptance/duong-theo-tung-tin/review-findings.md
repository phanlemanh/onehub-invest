# Review findings: duong-theo-tung-tin (round 2)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Hình dạng 5 (tuyên quét lớp, thiếu phần tử): E1 hứa so «dải» giữa hai cây nhưng nền cấy không sinh được dải nào**
  Người dùng thấy gì: Một trong các phép kiểm hứa so khoảng diện tích ước tính giữa cách làm cũ và mới, nhưng dữ liệu thử không tạo ra khoảng nào. Nếu cách tính này sai, phép kiểm ấy không báo, và người xem tin có thể thấy khoảng diện tích khác trước.
  Căn cứ: Chưa thấy người dùng bị sai số nào và không mất hay lộ dữ liệu; phần này còn được trông vào lượt so trên bản chép dữ liệu thật, nên người ký cần xem lượt ấy có chạy đạt trước khi chấp nhận.
  file: `pipeline/tests/lan-nhanh-s03-hai-cay.itest.mjs:194`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3 (assert «có đổi» trong khi lời hứa là quan hệ): sáu ca E1 không kiểm rằng sự kiện mang tên ca đã xảy ra**
  Người dùng thấy gì: Các phép kiểm mang tên nối tin, nhập tin, tin nghỉ chỉ xác nhận có tin thay đổi, không xác nhận đúng việc ấy đã xảy ra. Về sau có thể vẫn báo đạt dù tình huống đó không còn được kiểm.
  Căn cứ: Người dùng hiện chưa gặp lỗi nào từ điểm này và không mất hay lộ dữ liệu; kết quả cũ và mới vẫn được so với nhau, còn việc siết phép kiểm có thể làm sau với chi phí thấp.
  file: `pipeline/tests/lan-nhanh-s03-hai-cay.itest.mjs:159`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture dựng tay theo khuôn bên đọc): bảng tạm `dtsr_gan` do test tự tạo, không lấy từ bộ ghi thật**
  Người dùng thấy gì: Một phép kiểm về khoảng diện tích ước tính so trên dữ liệu trung gian do chính phép kiểm tự dựng, không phải dữ liệu hệ thống thật tạo ra. Nếu bước thật dựng sai, phép kiểm này không báo.
  Căn cứ: Hậu quả nhẹ và chưa thấy sai số nào, không mất hay lộ dữ liệu; sửa sau rẻ và còn các lượt so trên dữ liệu thật để phát hiện lệch.
  file: `pipeline/tests/dien-tich-suy-ra.itest.mjs:417`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
