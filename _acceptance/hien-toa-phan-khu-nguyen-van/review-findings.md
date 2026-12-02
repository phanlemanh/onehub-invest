## Trong hợp đồng

(không có)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Hình dạng 4 (assert âm tính một mình, đối chứng đỏ giả): đối chứng AC-5 không cho thước «≤ 1 dòng toà» chạy trên bản offerFacts hỏng**
  Người dùng thấy gì: Trang tin hiện đúng một dòng toà cho mỗi tin. Bài thử chưa chứng minh được là nó sẽ báo đỏ nếu sau này có người làm lỗi ra hai dòng toà.
  Căn cứ: Người dùng hiện không gặp lỗi gì, chỉ là lưới an toàn cho lần sửa sau còn mỏng, và bổ sung bài thử sau này rẻ, không mất dữ liệu.
  file: `app/tests/hien-toa-phan-khu-nguyen-van.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (assert âm tính một mình, đối chứng đỏ giả): đối chứng AC-7 dò Postgres chứ không dò loader thiếu bước dò cột**
  Người dùng thấy gì: Khi cột mới chưa có trên cloud, trang vẫn mở được như trước. Bài thử chưa chứng minh được là nó sẽ báo đỏ nếu ai đó bỏ bước kiểm cột và trang bắt đầu lỗi.
  Căn cứ: Hiện người dùng không bị ảnh hưởng, rủi ro chỉ xuất hiện nếu bước kiểm cột bị gỡ về sau, và người dùng tải lại không mất gì.
  file: `app/tests/hien-toa-phan-khu-nguyen-van.test.tsx`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (đối chứng không ghim đúng điều kiện): đối chứng đỏ của probe E9 lệch được cả khi điều kiện giá-trị-trong-trích không có tác dụng**
  Người dùng thấy gì: Con số đo trên dữ liệu thật vẫn được tính đúng. Phép tự kiểm của công cụ đo có thể cho kết quả đạt dù một điều kiện bên trong không có tác dụng.
  Căn cứ: Không làm sai gì cho người dùng hay dữ liệu, chỉ làm bằng chứng đo kém chặt hơn nhìn thấy, và có thể ghi chú rồi siết sau.
  file: `_acceptance/hien-toa-phan-khu-nguyen-van/probes/do-may-thu.mts`
  severity: medium
  Đề xuất: known-limits

## Chưa adversarial-verify (refuter chết)

(không có)

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
