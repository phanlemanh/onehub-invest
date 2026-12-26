# Review findings: ca-thu-chia-tran-khong-giet-phien-khac (round 1)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Hồ sơ mới không có hàng HT101 trong lo-trinh.json, nên lưới trước gộp chặn**
  Người dùng thấy gì: Việc này chưa có dòng nào trong kế hoạch lộ trình, nên trang lộ trình báo thêm một chỗ cần sửa và bước kiểm trước khi gộp được báo là đang chặn. Người dùng sản phẩm không thấy gì khác.
  Căn cứ: Không mất hay lộ dữ liệu và bổ sung sau rất rẻ, nhưng theo báo cáo thì việc chưa gộp được khi còn thiếu dòng kế hoạch, nên người ký cần biết là ghi nhận hạn chế không tự gỡ được chỗ chặn này.
  file: `_acceptance/ca-thu-chia-tran-khong-giet-phien-khac/evals.yaml`
  severity: medium
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
