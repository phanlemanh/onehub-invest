# Review findings: s06-du-an-len-tin-can (round 2)

## Trong hợp đồng

- **Hình dạng 1 (đo chỉ dẫn thay vì đầu ra): E5 xác nhận «lượt hai 0 ô» chỉ bằng dòng stdout mà resolve tự in**
  AC: AC-5
  file: `pipeline/scripts/do-du-an-can.mjs:84`
  severity: medium
  source: measurement
  detail: AC-5 và E5 hứa «lượt hai đổi 0 ô». Thước chỉ kiểm điều này bằng `kiem(r2.ma === 0 && s2 && s2.dien + s2.doi + s2.rut === 0, …)`, trong đó `s2` là số mà dienDuAnCan tự đếm (CTE `ghi`) rồi in ra. Thước không chụp project_node hay enrichment_log trước và sau lượt hai để so trên DB. Phép băm ở dòng 85 (`bamNamCot`) chỉ phủ năm cột `street, bedrooms, bathrooms, area_id, property_type`, nên cũng không thấy hai cột mà bộ này ghi. Hệ quả: nếu lượt hai vẫn ghi project_node hay nối thêm mục log mà bộ đếm báo 0, E5 vẫn xanh. Trên bản chép DB máy thu, đây chỉ là lời tự khai của chương trình, không phải đầu ra DB. Ở itest, AC-1 có so `deepEqual(await anh(m.can), sau)`, nhưng E5 thì không có phép tương đương.
  rationale: AC-5 đòi «lượt hai đổi 0 ô» trên bản chép DB máy thu, mà phép đo chỉ tin con số chương trình tự in, không đối chiếu DB trước và sau, nên chưa chứng minh được yêu cầu này.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **haiPhia đọc ~/.oneinvest/cloud.env vô điều kiện nên đường dự phòng SUPABASE_MGMT_TOKEN từ biến môi trường không bao giờ dùng được**
  Người dùng thấy gì: Trên máy không có tệp khoá cloud, lệnh đối chiếu số căn giữa máy thu và cloud báo lỗi khó hiểu thay vì dùng khoá đã đặt sẵn. Người vận hành chỉ cần đặt tệp khoá đúng chỗ rồi chạy lại.
  Căn cứ: Chỉ ảnh hưởng một lệnh đo chỉ-đọc chưa chạy, không mất hay lộ dữ liệu, người dùng tự khắc phục được bằng cách đặt tệp khoá và chạy lại.
  file: `pipeline/scripts/do-du-an-can.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét LỚP nhưng chỉ có điểm-case): chiều đỏ AC-1 tuyên hai ô đỏ nhưng chỉ ghim ô đầu**
  Người dùng thấy gì: Bài thử cố ý phá luật chọn dự án chỉ chứng minh được một trong hai ô mà mô tả hứa, nên nếu luật hỏng đúng ô còn lại thì bài thử có thể không bắt được.
  Căn cứ: Chỉ làm bài thử bắt lỗi kém chặt hơn lời hứa, không làm sai dữ liệu của người dùng; các ô còn lại vẫn được kiểm ở ca xuôi, và bổ sung sau rẻ.
  file: `pipeline/tests/du-an-can.itest.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (assertion âm-tính-một-mình): chiều đỏ AC-3 bỏ bọc JOB WARN không ghim nguyên nhân thoát khác 0**
  Người dùng thấy gì: Bài thử kiểm tra việc cảnh báo lỗi vẫn hiện có một ca đối chứng chưa chặt: nó xanh cả khi tiến trình dừng vì một lý do khác, nên có thể bỏ sót bản phá sai chỗ.
  Căn cứ: Chỉ làm một ca đối chứng của bài thử lỏng hơn cần thiết, không ảnh hưởng dữ liệu hay chức năng người dùng thấy, và chức năng chính đã được ca xuôi kiểm riêng.
  file: `pipeline/tests/du-an-can.itest.mjs`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
