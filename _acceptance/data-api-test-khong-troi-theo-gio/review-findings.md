# Review findings: data-api-test-khong-troi-theo-gio (round 2)

## Trong hợp đồng

Không có finding nào.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Design doc vẫn tả lượt đếm khẳng định dải là dùng now() mới, ngược với bản sửa vòng 2**
  Người dùng thấy gì: Tài liệu thiết kế còn mô tả cách đếm cũ, ngược với cách đã ký. Người đọc sau này có thể hiểu sai cơ chế, nhưng bài kiểm tra chạy đúng và người dùng cuối không bị ảnh hưởng.
  Căn cứ: Chỉ là tài liệu lệch so với mã, không mất hay lộ dữ liệu, không đổi hành vi bài kiểm tra; sửa lại câu chữ sau rất rẻ và an toàn.
  file: `docs/superpowers/specs/2026-11-30-data-api-test-khong-troi-theo-gio-design.md`
  severity: low
  Đề xuất: known-limits

## Chưa adversarial-verify (refuter chết)

Không có.

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
