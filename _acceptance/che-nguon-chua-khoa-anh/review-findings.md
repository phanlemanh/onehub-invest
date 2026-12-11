# Review findings: che-nguon-chua-khoa-anh (round 3)

## Trong hợp đồng

(không có)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **khoaCongKhai/tenTep bỏ qua bước soát khi không truyền từ điển, trái quy ước «không có từ điển thì dừng» của bộ che tên nguồn**
  Người dùng thấy gì: Nếu sau này có người viết chỗ gọi mới mà quên đưa danh sách tên nguồn, khoá ảnh sẽ được tạo mà không soát. Khi đó khoá có thể chứa đoạn giống tên nguồn và làm đứng cả lượt đồng bộ lên cloud.
  Căn cứ: Hôm nay mọi đường chạy thật đều đã đưa danh sách, nên người dùng chưa gặp gì; rủi ro chỉ xuất hiện khi có mã mới và lỗi hiện ra ngay thành lượt đồng bộ dừng, thử lại được, không mất dữ liệu.
  file: `pipeline/lib/anh-cong-khai.mjs`
  severity: medium
  Đề xuất: known-limits

- **Mã chạy thật của lib thêm import động có đường lùi «../» chỉ để chiều theo cách test AC1 chép tệp vào thư mục con**
  Người dùng thấy gì: Không ảnh hưởng người dùng cuối. Chỉ có điều khi mô-đun nền bị thiếu, thông báo lỗi có thể chỉ sai nguyên nhân, làm người vận hành mất thêm thời gian tìm lỗi.
  Căn cứ: Chỉ tác động người bảo trì, không làm mất hay lộ dữ liệu và không đổi kết quả ảnh; sửa phải đụng cả test cũ nên tốn hơn lợi ích.
  file: `pipeline/lib/anh-cong-khai.mjs`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 4 (assertion âm tính đứng một mình, không ghim thông điệp): chiều đỏ AC2-AC-5 qua với bất kỳ lỗi nào ở pha scan**
  Người dùng thấy gì: Bài kiểm có thể báo xanh nhầm nếu lượt dừng vì một lý do khác, nên khả năng bắt lỗi chừa khoá ảnh yếu hơn vẻ ngoài. Người dùng không thấy gì trực tiếp.
  Căn cứ: Lỗi này chỉ làm thước đo lỏng hơn, không làm hỏng ảnh hay dữ liệu, và một ca khác trong bộ kiểm đã bắt đúng chỗ này; sửa sau rẻ.
  file: `pipeline/tests/che-chua-khoa-anh.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình, thiếu đối chứng dương trong ca): ma trận doesNotThrow của AC2-AC-5 không chứng minh bộ chặn sẽ ném nếu bỏ chừa**
  Người dùng thấy gì: Bài kiểm chưa tự giữ được điều rằng bộ chặn thật sự ném khi không chừa. Nếu sau này bộ chặn bỏ sót tên ngắn thì bài kiểm vẫn xanh, và có thể lọt khoá ảnh trùng tên nguồn.
  Căn cứ: Hôm nay phép đo đã đúng nên chưa có hại cho người dùng; rủi ro chỉ khi mã đổi về sau, và thêm đối chứng sau này rẻ.
  file: `pipeline/tests/che-chua-khoa-anh.test.mjs`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
