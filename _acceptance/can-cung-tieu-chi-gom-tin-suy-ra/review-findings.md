# Review findings — can-cung-tieu-chi-gom-tin-suy-ra (round 5)

## Trong hợp đồng

(không có)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Hình dạng 5 — Tuyên quét lớp nhưng chỉ có điểm-case: test nói «mỗi cách lấy giờ … đều bị bắt» nhưng chỉ thử 7 trên 12 cách**
  Người dùng thấy gì: Một bước kiểm tra phụ chỉ thử 7 trong 12 cách lấy giờ mà nó nói là bắt hết. Nếu sau này ai dùng 5 cách còn lại trong đường đọc thì bước kiểm tra này không báo, nhưng hiện chưa có chỗ nào dùng và số căn hiển thị cho người vận hành không bị ảnh hưởng.
  Căn cứ: Hậu quả nhẹ vì chỉ là khe hở trong công cụ kiểm tra, chưa có lỗi nào chạm tới người dùng và bổ sung ca sau này rẻ, nên ghi lại là đủ.
  file: `_acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/moc-gio.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 2 — Fixture viết tay đúng khuôn bên đọc: dòng của tab ở E7 gõ tay và ép kiểu, không lấy từ hàm ghi**
  Người dùng thấy gì: Test của ô «29–39 tr/m² · suy ra» trong tab dùng dữ liệu gõ tay, chưa kiểm cả chuỗi từ dữ liệu thật đến màn hình. Nếu có chỗ làm rơi khoảng giá giữa chừng thì test vẫn xanh và người vận hành có thể thấy ô giá không đúng.
  Căn cứ: Rủi ro thấp vì không có dấu hiệu lỗi thật, người dùng chỉ thấy ô giá sai chứ không mất dữ liệu, và việc kiểm bằng dữ liệu thật đã có ở bước chấm trên bản chép DB máy thu.
  file: `app/tests/can-cung-tieu-chi-suy-ra-ve.test.tsx`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
