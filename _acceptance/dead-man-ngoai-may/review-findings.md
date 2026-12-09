# Review findings: dead-man-ngoai-may (round 3)

## Trong hợp đồng

Không có finding nào.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Luật đóng dm-s03 đã đổi (chỉ đóng khi connected === true) nhưng runtime-map và bảng luật trong design doc vẫn ghi «đóng ở lượt lành đầu tiên»**
  Người dùng thấy gì: Người trực đọc tài liệu vận hành sẽ tưởng cảnh báo S03 tự đóng ngay khi hết đỏ. Thực tế nó chỉ đóng khi S03 nối lại thật, nên có thể thấy cảnh báo còn mở lâu hơn dự kiến.
  Căn cứ: Chỉ sai lệch chữ trong tài liệu, không làm mất hay sai cảnh báo nào, và sửa lại sau rất rẻ.
  file: `scripts/lib/dead-man.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 6: đường dẫn ROOT viết cứng trong probe chấm r2 «biến thể connected null»**
  Người dùng thấy gì: Nếu ai phát lại phép đo cũ này ở một bản làm việc khác thì nó vẫn đo bản cũ. Người dùng cuối không bị ảnh hưởng gì.
  Căn cứ: Chỉ ảnh hưởng tệp bằng chứng của một vòng chấm đã xong, không chạm người dùng, và vòng chấm sau sẽ có bằng chứng mới.
  file: `_acceptance/dead-man-ngoai-may/evidence/cham-r2-dm-s03-bien-the-null.mjs.txt`
  severity: low
  Đề xuất: wont-fix

## Chưa adversarial-verify (refuter chết)

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).

- **Route dead-man ghi machine_tokens.last_used_at mỗi lượt gọi qua kiemTokenMay, trong khi mục Never của hợp đồng ghi «route ghi bất cứ thứ gì» (người chấm soát, giữ từ vòng 1)**
  Người dùng thấy gì: Không ai thấy gì; trên cloud có thêm một câu UPDATE mỗi 30′ vào cột mốc dùng cuối của token dead-man.
  Căn cứ: app/src/lib/token-may.ts (UPDATE machine_tokens SET last_used_at), cùng hành vi với route ops:pull; kế hoạch đã khai kiemTokenMay là đầu vào. Chỉ là cột kiểm toán của chính token, không chạm dữ liệu sản phẩm.
  file: `app/src/lib/token-may.ts`
  severity: low
  Đề xuất: known-limits
