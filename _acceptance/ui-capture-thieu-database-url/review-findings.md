## Trong hợp đồng

Không có finding nào.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Hình dạng 4 — Assertion âm-tính-một-mình: RD-4 không ghim thông điệp hay mã thoát**
  Người dùng thấy gì: Phép kiểm cho ca địa chỉ trang không đọc được chỉ xác nhận công cụ có dừng, chứ không xác nhận dừng đúng vì lý do đó. Nếu sau này có lỗi khác khiến công cụ dừng sớm, phép kiểm này vẫn báo xanh.
  Căn cứ: Hậu quả nhẹ vì công cụ vẫn dừng và không ghi gì vào dữ liệu chung. Các ca khác đã ghim đúng lý do dừng, và bổ sung kiểm sau này rẻ.
  file: `scripts/ui-capture-rao-db.test.mjs`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
