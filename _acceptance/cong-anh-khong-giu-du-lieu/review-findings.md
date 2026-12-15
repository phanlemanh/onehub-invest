# Review findings: cong-anh-khong-giu-du-lieu (round 1)

## Trong hợp đồng

(không có)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Probe E4: dùng `printf | grep -q` dưới `set -o pipefail` có thể báo đỏ giả**
  Người dùng thấy gì: Phép thử chứng minh bản cũ bị đỏ có thể báo nhầm là không đỏ nếu kết quả in ra quá dài. Người dùng cuối không bị ảnh hưởng, chỉ có phép kiểm nội bộ thất thường.
  Căn cứ: Hậu quả nhẹ: chỉ làm phép kiểm nội bộ báo sai, không mất hay lộ dữ liệu, và hiện chưa xảy ra với số ca hiện tại; chạy lại hoặc sửa sau đều rẻ.
  file: `_acceptance/cong-anh-khong-giu-du-lieu/probes/ban-cu-do.sh`
  severity: low
  Đề xuất: known-limits

## Chưa adversarial-verify (refuter chết)

(không có)

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
