## Trong hợp đồng

Không có finding nào.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Bằng chứng E5 mới chép nguyên chuỗi kết nối DB (DATABASE_URL có user:pass) vào hồ sơ trên kho công khai**
  Người dùng thấy gì: Hồ sơ bằng chứng có ghi nguyên địa chỉ kết nối của cơ sở dữ liệu thử, kèm tên và mật khẩu mặc định. Người dùng không gặp gì khi dùng sản phẩm. Chỉ có thể vướng khi đẩy hồ sơ lên máy chấm khác.
  Căn cứ: Mật khẩu chỉ là mặc định của cơ sở dữ liệu thử trên máy, không mở ra dữ liệu thật nào, và sửa một dòng chữ sau này rất rẻ nếu có vướng khi đẩy.
  file: `_acceptance/s06-du-an-len-tin-can/evidence/E5-may-thu-20261218T062128Z.txt`
  severity: low
  Đề xuất: wont-fix

- **haiPhia đọc ~/.oneinvest/cloud.env vô điều kiện nên đường dự phòng SUPABASE_MGMT_TOKEN từ biến môi trường không bao giờ dùng được (r2)**
  Người dùng thấy gì: Trên máy không có tệp khoá cloud, lệnh đối chiếu số căn giữa máy thu và cloud báo lỗi khó hiểu thay vì dùng khoá đã đặt sẵn. Người vận hành chỉ cần đặt tệp khoá đúng chỗ rồi chạy lại.
  Căn cứ: Chỉ ảnh hưởng một lệnh đo chỉ-đọc chưa chạy, không mất hay lộ dữ liệu, người dùng tự khắc phục được bằng cách đặt tệp khoá và chạy lại.
  file: `pipeline/scripts/do-du-an-can.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét LỚP nhưng chỉ có điểm-case): chiều đỏ AC-1 tuyên hai ô đỏ nhưng chỉ ghim ô đầu (r2)**
  Người dùng thấy gì: Bài thử cố ý phá luật chọn dự án chỉ chứng minh được một trong hai ô mà mô tả hứa, nên nếu luật hỏng đúng ô còn lại thì bài thử có thể không bắt được.
  Căn cứ: Chỉ làm bài thử bắt lỗi kém chặt hơn lời hứa, không làm sai dữ liệu của người dùng; các ô còn lại vẫn được kiểm ở ca xuôi, và bổ sung sau rẻ.
  file: `pipeline/tests/du-an-can.itest.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (assertion âm-tính-một-mình): chiều đỏ AC-3 bỏ bọc JOB WARN không ghim nguyên nhân thoát khác 0 (r2)**
  Người dùng thấy gì: Bài thử kiểm tra việc cảnh báo lỗi vẫn hiện có một ca đối chứng chưa chặt: nó xanh cả khi tiến trình dừng vì một lý do khác, nên có thể bỏ sót bản phá sai chỗ.
  Căn cứ: Chỉ làm một ca đối chứng của bài thử lỏng hơn cần thiết, không ảnh hưởng dữ liệu hay chức năng người dùng thấy, và chức năng chính đã được ca xuôi kiểm riêng.
  file: `pipeline/tests/du-an-can.itest.mjs`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
