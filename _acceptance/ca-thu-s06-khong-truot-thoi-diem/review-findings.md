# Review findings: ca-thu-s06-khong-truot-thoi-diem

## Trong hợp đồng

(không có)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Phép đếm «một chỗ gửi TERM» của E7 chỉ khớp đúng chuỗi kill("SIGTERM"), nên bỏ sót các cách gửi TERM khác**
  Người dùng thấy gì: Hôm nay bộ ca thử đúng và CI xanh. Nhưng nếu sau này có người thêm một cách gửi lệnh dừng viết khác đi, phép kiểm tự động sẽ không báo đỏ, và lỗi ca thử CI đỏ ngẫu nhiên do máy chạy chậm có thể quay lại mà không ai hay.
  Căn cứ: Nhẹ: không có lỗi đang xảy ra với ai, chỉ là lưới an toàn hẹp; nếu có chuyện thì chỉ làm CI đỏ lẻ tẻ, chạy lại là qua, và ghi chú lại rẻ hơn mở thêm việc.
  file: `_acceptance/ca-thu-s06-khong-truot-thoi-diem/probes/khong-doi.sh`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5: AC-4 nói «tệp chỉ có một chỗ gửi TERM», nhưng phép kiểm chỉ đếm một cách viết kill("SIGTERM"), và chiều đỏ cũng cấy đúng cách viết ấy**
  Người dùng thấy gì: Phép kiểm chỉ nhận ra một cách viết lệnh dừng nên nếu ai thêm cách viết khác thì không có cảnh báo. Hiện chưa ảnh hưởng gì tới người dùng hay CI.
  Căn cứ: Nhẹ: chỉ là hạn chế của phép kiểm cho tương lai, không mất dữ liệu, và nếu CI đỏ lẻ lại thì người sửa thấy ngay và chạy lại được.
  file: `_acceptance/ca-thu-s06-khong-truot-thoi-diem/probes/khong-doi.sh`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
