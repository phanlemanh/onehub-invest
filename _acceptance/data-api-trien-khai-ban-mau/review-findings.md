# Review findings: data-api-trien-khai-ban-mau (round 2)

## Trong hợp đồng

(không có)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **dem-khoa-cu.mjs lấy số cloud từ so-cloud.json đã commit khi không có cờ hay biến, rồi thoát 0 mà không kiểm số ấy cũ hay mới**
  Người dùng thấy gì: Một phép đo cũ về khoá họ cũ trên cloud có thể báo đạt dựa trên con số đã lưu từ trước, nên nếu sau đó có khoá cũ được cấp lại thì phép đo vẫn xanh. Khách API và bản mẫu không bị ảnh hưởng trực tiếp, chỉ là bằng chứng của đợt đổi tên có thể không phản ánh trạng thái hiện tại.
  Căn cứ: Lỗi chỉ làm một phép kiểm của hồ sơ đổi tên có thể xanh giả, không làm mất hay lộ dữ liệu của khách; người vận hành tự chạy lại phép đo kèm số mới được, nên ghi nhận là hạn chế đã biết là đủ.
  file: `_acceptance/data-api-doi-ten-vnre/probes/dem-khoa-cu.mjs`
  severity: medium
  Đề xuất: known-limits

- **kiem-db-ban-mau.mjs (and dung-db-ban-mau.mjs) silently exit 0 when run through a symlinked path, so the DB check can pass without running (r1 · tệp đã đổi)**
  Người dùng thấy gì: Nếu người vận hành chạy lệnh soát DB mẫu qua đường dẫn tắt (ví dụ ~/dev/one-invest), lệnh im lặng báo thành công mà không soát gì. Họ có thể tưởng DB mẫu đã được kiểm khi thực tế chưa.
  Căn cứ: Chỉ xảy ra khi chạy qua đường tắt, người dùng tự tránh được bằng cách chạy từ đường dẫn thật; sửa sau rẻ nhưng hậu quả là báo xanh giả nên nên ghi rõ hạn chế.
  file: `data-api/scripts/kiem-db-ban-mau.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3 (assert chuỗi có mặt thay cho quan hệ): ô /v1/markets của AC-5 chỉ được đếm dòng «ĐẠT», quan hệ «mọi mã thuộc thi_truong, data không rỗng» không có ca đỏ nào (r1)**
  Người dùng thấy gì: Bộ kiểm bản mẫu chưa được thử là sẽ báo đỏ khi danh sách thị trường trống hoặc có mã lạ. Nếu lệnh kiểm có lỗi ở chỗ này, nó vẫn có thể báo đạt sai.
  Căn cứ: Chỉ là độ chắc của phép thử, không làm sai bản mẫu cho khách; bổ sung sau rẻ và không ảnh hưởng người dùng cuối.
  file: `data-api/test/ban-mau.test.ts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): rào «không lộ chuỗi kết nối, máy chủ» của AC-1 chỉ có đối chứng đỏ cho mật khẩu; máy chủ không được đặt cho phân biệt được (r1)**
  Người dùng thấy gì: Phép thử chống lộ thông tin kết nối mới chứng minh được cho mật khẩu, chưa chứng minh cho tên máy chủ. Nếu lệnh dựng in tên máy chủ ra, phép thử có thể không bắt được.
  Căn cứ: Tên máy chủ lộ ra là rủi ro nhẹ so với mật khẩu và chỉ ở đầu ra của người vận hành; củng cố phép thử sau rẻ.
  file: `data-api/test/ban-mau.test.ts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (đối chứng dương không khớp điều đo): bộ đếm câu dữ liệu của AC-6 đối chứng bằng tổng ba đường, còn chiều âm khẳng định 0 cho từng đường (r1)**
  Người dùng thấy gì: Phép thử xác nhận bản mẫu không chạm dữ liệu thật chưa chứng minh bộ đếm thấy được truy vấn của từng đường dữ liệu riêng lẻ. Có thể có đường không được giám sát mà phép thử vẫn xanh.
  Căn cứ: Bản mẫu vẫn bị chặn bằng rào riêng nên rủi ro thực thấp; chỉ là phép đo thiếu chặt, sửa sau rẻ.
  file: `data-api/test/ban-mau.test.ts`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 1 (đo dụng cụ thay vì đầu ra): AC-3 «lệnh soát chỉ đọc» đo hàm moKetNoiChiDoc gọi trực tiếp, không đo phiên của lệnh kiem-db-ban-mau.mjs (r1)**
  Người dùng thấy gì: Phép thử chỉ chứng minh hàm mở kết nối chỉ đọc hoạt động, chưa chứng minh lệnh soát DB mẫu thật sự dùng kết nối đó. Nếu sau này lệnh đổi cách kết nối, phép thử vẫn xanh trong khi lệnh có thể ghi vào DB.
  Căn cứ: Hiện lệnh vẫn dùng kết nối chỉ đọc nên chưa có hại; chỉ là lưới an toàn thiếu chặt, bổ sung sau rẻ.
  file: `data-api/test/ban-mau.test.ts`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
