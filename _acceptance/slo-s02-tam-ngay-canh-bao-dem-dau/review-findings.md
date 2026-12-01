## Trong hợp đồng

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Hình dạng 4 — assertion âm tính một mình: E11 chỉ đo «fail 0» và không có đối chứng nào cho thấy bản chép đã mang migration 140**
  Người dùng thấy gì: Phép kiểm phụ «thêm cột mới không làm hỏng các ca chạy trên dữ liệu thật» có thể báo xanh dù cơ sở dữ liệu thử chưa có cột mới. Việc cảnh báo độ tươi S02 vẫn được kiểm riêng trên bản chép dữ liệu thật đã áp cột mới, nên tính năng không bị ảnh hưởng.
  Căn cứ: Hậu quả nhẹ: không mất hay lộ dữ liệu, chỉ là một lớp kiểm phụ kém chặt, phần chính đã có phép đo riêng trên dữ liệu thật; ghi lại để sau này siết nếu cần.
  file: `_acceptance/slo-s02-tam-ngay-canh-bao-dem-dau/evals.yaml`
  severity: medium
  Đề xuất: known-limits

- **moTaLoi ưu tiên e.code hơn e.message: lỗi SQL của pg chỉ còn in mỗi mã SQLSTATE (r2)**
  Người dùng thấy gì: Khi phép đo độ tươi hỏng vì lỗi truy vấn cơ sở dữ liệu, người vận hành chỉ thấy một mã lỗi ngắn mà không thấy câu giải thích. Việc cảnh báo vẫn nổ đúng (lệnh vẫn báo lỗi), nhưng tra nguyên nhân sẽ chậm hơn.
  Căn cứ: Hậu quả nhẹ: cảnh báo không bị nuốt, không mất hay lộ dữ liệu, chỉ khó đoán nguyên nhân hơn một chút và người vận hành tra được mã lỗi; sửa sau rẻ nên ghi hạn chế đã biết rồi ship.
  file: `scripts/check-freshness.mjs`
  severity: medium
  Đề xuất: known-limits

## Chưa adversarial-verify (refuter chết)

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).

