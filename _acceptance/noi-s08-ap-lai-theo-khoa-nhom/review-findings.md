## Trong hợp đồng

(không có)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Probe E4 có ghi DB nhưng tự viết chốt tên DB riêng, không dùng chốt chung pipeline/lib/db-thu-chot.mjs**
  Người dùng thấy gì: Bộ kiểm tra dùng một cách riêng để từ chối chạy trên dữ liệu thật, thay vì cách chung của kho. Dữ liệu thật vẫn được bảo vệ, nhưng quy tắc cho phép DB nào nằm ở hai chỗ nên sau này dễ lệch nhau.
  Căn cứ: Hậu quả nhẹ: dữ liệu thật vẫn không bị ghi, không mất gì, chỉ là chuyện gọn gàng bảo trì và sửa sau không đắt.
  file: `_acceptance/noi-s08-ap-lai-theo-khoa-nhom/probes/ap-lan-hai-ban-chep.mjs`
  severity: low
  Đề xuất: known-limits

- **bat-bien-that (B)/(C) chọn mẫu không loại tên đã có hậu tố «_TT»/đầu «TMDV », nên phép phân biệt (C) có thể FAIL giả tùy thứ tự dự án**
  Người dùng thấy gì: Bộ kiểm tra có thể báo đỏ nhầm trên một số dữ liệu dự án nhất định dù tính năng vẫn đúng. Người dùng cuối không bị ảnh hưởng, chỉ có thể gây một lần báo lỗi giả khi kiểm lại.
  Căn cứ: Hậu quả nhẹ: chỉ là báo động giả ở khâu kiểm, không làm sai hay mất dữ liệu, chạy lại hoặc sửa bộ kiểm sau đều rẻ.
  file: `_acceptance/noi-s08-ap-lai-theo-khoa-nhom/probes/bat-bien-that.mjs`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
