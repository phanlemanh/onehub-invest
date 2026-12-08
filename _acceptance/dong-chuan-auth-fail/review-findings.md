# Review findings: dong-chuan-auth-fail (round 1)

## Trong hợp đồng

(không có)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **S08 in AUTH FAIL cả khi envelope code=1 nhưng thiếu dữ liệu (lệch phạm vi hợp đồng «code ≠ 1»)**
  Người dùng thấy gì: Khi nguồn S08 trả phản hồi hợp lệ nhưng thiếu dữ liệu, hệ thống vẫn báo nhầm là hỏng đăng nhập. Mạnh có thể nhận cảnh báo đòi đăng nhập lại dù phiên vẫn tốt.
  Căn cứ: Hậu quả nhẹ: chỉ là một cảnh báo thừa, không mất hay lộ dữ liệu, Mạnh nhìn là biết phiên còn tốt; ca này hiếm nên ghi lại là đủ.
  file: `collector/src/collectors/s08-danh-muc.ts`
  severity: medium
  Đề xuất: known-limits

- **S08 báo AUTH FAIL cả khi envelope code=1 nhưng thiếu data (không phải lỗi xác thực)**
  Người dùng thấy gì: Một phản hồi S08 hợp lệ nhưng không có dữ liệu (ví dụ dự án không có chi tiết) có thể làm hệ thống mở cảnh báo đăng nhập sai, dù lượt thu vẫn chạy xong.
  Căn cứ: Chỉ gây một cảnh báo nhầm, không mất hay lộ dữ liệu, và người dùng tự bỏ qua được; sửa sau cũng không đắt hơn.
  file: `collector/src/collectors/s08-danh-muc.ts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (assert âm tính đứng một mình, không đối chứng dương): ca E2.4 «hai dự án đều 401» không bao giờ chạm tới dự án thứ hai**
  Người dùng thấy gì: Một ca kiểm tra cho tình huống hai dự án cùng lỗi không thật sự thử tới dự án thứ hai, nên nó chưa chứng minh được chống báo lặp. Người dùng vẫn nhận đúng một cảnh báo ở ca này.
  Căn cứ: Không ảnh hưởng người dùng hiện tại; chỉ làm bài kiểm tra yếu hơn mức nó tuyên bố, và việc chống báo lặp đã được đo gián tiếp ở ca khác.
  file: `collector/src/test/s08-auth-fail.test.ts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 1 (đo chỉ dẫn thay vì đầu ra): E6 so timLogJob với một bản chép lại chính nó, cùng đọc một tệp plist**
  Người dùng thấy gì: Phép kiểm chỉ xác nhận khai báo đường ghi lỗi của job, chưa xác nhận job đang chạy thật có ghi dòng cảnh báo vào đó. Nếu khai báo lệch với thực tế chạy, cảnh báo có thể không tới nơi.
  Căn cứ: Khả năng lệch thấp vì đường log lấy từ chính cấu hình job; nếu có sai thì lượt chạy thật đầu tiên sẽ lộ ra, chưa gây mất dữ liệu.
  file: `_acceptance/dong-chuan-auth-fail/probes/log-job-may-thu.mjs`
  severity: medium
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
