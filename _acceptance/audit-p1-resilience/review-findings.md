# Review findings: audit-p1-resilience (round 5)

## Trong hợp đồng

Không có finding.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Đối chứng «gán module chỉ có cp -f» luôn xanh: lỗi gọi tên gan-cp.mjs đến từ dòng cp -f, không từ nhánh gán**
  Người dùng thấy gì: Phép thử dùng để bắt lỗi nhận nhầm dạng gán module có thể vẫn xanh dù lỗi đó quay lại. Người dùng cuối không thấy gì, chỉ là lưới an toàn của bộ kiểm nghiệm lỏng hơn dự định.
  Căn cứ: Chỉ làm bộ kiểm yếu đi ở một ca đối chứng, không ảnh hưởng dữ liệu hay vận hành, và có thể vá sau với chi phí thấp.
  file: `scripts/audit-p1-resilience/acceptance.mjs`
  severity: medium
  Đề xuất: known-limits

- **Đối chứng AC-8 «script không spawn» không thể đỏ**
  Người dùng thấy gì: Bằng chứng «script không được chạy» và «môi trường sạch khoá DB» xanh theo cách dựng, không do quan sát thật. Nếu sau này thước hỏng, nó có thể không báo.
  Căn cứ: Rủi ro chỉ nằm ở độ tin của bằng chứng nghiệm thu, không làm mất dữ liệu; người dùng không thấy và có thể bổ sung ca đối chứng sau.
  file: `scripts/audit-p1-resilience/acceptance.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3/5: lời hứa đếm «đủ hai lần $ROOT» của module tuỳ chọn nhưng assert chỉ là «> 0»**
  Người dùng thấy gì: Bộ kiểm chỉ xác nhận có module tuỳ chọn chứ không ghim đúng hai đường. Nếu một đường rơi sang nhóm khác, bộ kiểm vẫn xanh.
  Căn cứ: Chỉ làm lỏng một phép đếm trong bộ kiểm, không chạm dữ liệu hay người dùng, và tổng số lần vẫn được đối chiếu ở chỗ khác.
  file: `scripts/audit-p1-resilience/acceptance.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3/1: dòng «an toàn: HOME và TMPDIR dưới sandbox» luôn được in, không có check, và chỉ in ở ca 1**
  Người dùng thấy gì: Dòng báo «an toàn» luôn hiện trên màn kết quả dù điều kiện có thể sai, nên người chấm đọc chuỗi này sẽ luôn thấy xanh. Không ảnh hưởng người dùng sản phẩm.
  Căn cứ: Là sai lệch ở cách trình bày bằng chứng, không gây mất dữ liệu, và các chốt chặn thật vẫn dừng thước khi cần.
  file: `scripts/audit-p1-resilience/acceptance.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4: phép soát DATABASE_URL/PG*/khoá model chạy trên một object literal, không bao giờ đỏ được, cũng không có đối chứng**
  Người dùng thấy gì: Phép kiểm «môi trường không có khoá DB» luôn đạt vì chính nó dựng môi trường, nên không chứng minh được script con thật sự không thấy khoá. Người dùng không bị ảnh hưởng trực tiếp.
  Căn cứ: Chỉ giảm độ tin của một bằng chứng an toàn trong bộ kiểm, không làm lộ khoá hay dữ liệu thật, và bổ sung ca đối chứng sau không đắt.
  file: `scripts/audit-p1-resilience/acceptance.mjs`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
