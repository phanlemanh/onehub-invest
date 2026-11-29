# Review findings: soat-ten-nguon-data-api-moc-doc-lap (round 1)

## Trong hợp đồng

(không có finding nào map được vào AC)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **pham-vi.mjs (E4) đỏ khi có tạo phẩm chấm s4-args-r*.json trong thư mục hồ sơ: quét tên nguồn trọn tệp, không loại trừ**
  Người dùng thấy gì: Phép kiểm phạm vi của hàng này báo đỏ nhầm khi có tệp phụ do lượt chấm sinh ra trong thư mục hồ sơ. Test soát tên nguồn của data-api vẫn hoạt động đúng, người dùng cuối không thấy gì khác.
  Căn cứ: Chỉ làm một phép kiểm nội bộ đỏ nhầm trong lúc chấm, không mất hay lộ dữ liệu, và tự hết khi bỏ tệp phụ hoặc chỉnh phép kiểm sau.
  file: `_acceptance/soat-ten-nguon-data-api-moc-doc-lap/probes/pham-vi.mjs`
  severity: high
  Đề xuất: known-limits

## Chưa adversarial-verify (refuter chết)

(không có)

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
