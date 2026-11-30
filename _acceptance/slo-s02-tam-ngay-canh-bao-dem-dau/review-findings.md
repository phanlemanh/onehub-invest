## Trong hợp đồng

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **moTaLoi ưu tiên e.code hơn e.message: lỗi SQL của pg chỉ còn in mỗi mã SQLSTATE**
  Người dùng thấy gì: Khi phép đo độ tươi hỏng vì lỗi truy vấn cơ sở dữ liệu, người vận hành chỉ thấy một mã lỗi ngắn mà không thấy câu giải thích. Việc cảnh báo vẫn nổ đúng (lệnh vẫn báo lỗi), nhưng tra nguyên nhân sẽ chậm hơn.
  Căn cứ: Hậu quả nhẹ: cảnh báo không bị nuốt, không mất hay lộ dữ liệu, chỉ khó đoán nguyên nhân hơn một chút và người vận hành tra được mã lỗi; sửa sau rẻ nên ghi hạn chế đã biết rồi ship.
  file: `scripts/check-freshness.mjs`
  severity: medium
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
