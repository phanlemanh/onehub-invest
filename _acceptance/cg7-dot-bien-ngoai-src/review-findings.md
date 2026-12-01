# Review findings: cg7-dot-bien-ngoai-src (round 1)

## Trong hợp đồng

(không có finding)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Probe đối chứng chuyển đường dẫn chưa đủ: ../../CONTEXT.md trỏ sai khi bản cũ nằm ở app/tests/_cg7-mut**
  Người dùng thấy gì: Công cụ kiểm chứng phụ của hàng này có một ca đối chứng báo lỗi không tìm thấy tệp. Lỗi chỉ làm người đọc nhật ký thấy thông báo lạ, không đổi kết quả kiểm và không ảnh hưởng người dùng cuối.
  Căn cứ: Hậu quả rất nhẹ: chỉ có thêm dòng lỗi gây nhiễu trong bằng chứng, không mất hay lộ dữ liệu, kết luận nghiệm thu vẫn đúng, và sửa sau rẻ nhưng không đáng mở việc riêng.
  file: `_acceptance/cg7-dot-bien-ngoai-src/probes/khong-ghi-src.mjs`
  severity: low
  Đề xuất: wont-fix

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
