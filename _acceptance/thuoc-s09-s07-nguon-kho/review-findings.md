# Review findings: thuoc-s09-s07-nguon-kho (round 1)

## Trong hợp đồng

(không có)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Ca NK5-AC-7 không trả source_ids về trạng thái trước 149, nên phần kiểm source_ids sẽ không còn tác dụng sau khi áp thật**
  Người dùng thấy gì: Sau khi bản cập nhật sổ nguồn đã áp lên máy thu, một bài kiểm có thể vẫn báo xanh dù phần ghi thêm nguồn cho S07, S09, S16 bị bỏ sót. Người dùng cuối không thấy gì khác, chỉ là lưới an toàn mỏng hơn ở lần chạy sau.
  Căn cứ: Nhẹ: chỉ ảnh hưởng độ tin cậy của một bài kiểm lặp lại, không mất dữ liệu, và còn bài kiểm khác trên dữ liệu cấy bắt được lỗi này.
  file: `scripts/check-freshness.test.mjs`
  severity: low
  Đề xuất: known-limits

- **mongHienHanh sẽ báo đỏ sai khi người vận hành tạm dừng S07 sau khi áp 149**
  Người dùng thấy gì: Nếu sau này người vận hành tạm dừng nguồn S07 một cách hợp lệ, một bài kiểm nội bộ sẽ báo lỗi giả. Dữ liệu và màn hình không bị ảnh hưởng, chỉ gây báo động nhầm cho người bảo trì.
  Căn cứ: Nhẹ: chỉ là báo động giả trong bài kiểm, không mất hay lộ dữ liệu, và sửa bài kiểm lúc đó rất rẻ.
  file: `scripts/so-nguon-kho.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (assertion âm-tính-một-mình): probe may-thu.mjs vẫn exit 0 khi 149 không làm gì**
  Người dùng thấy gì: Phép thử áp thử trên bản chép của máy thu có thể báo xanh dù bản cập nhật không đổi gì. Khi đó người ký có thể tin là đã thử đạt trong khi thực tế chưa chứng minh được tác dụng.
  Căn cứ: Mức vừa: có thể cho cảm giác yên tâm giả khi ký áp lên máy thu, nhưng số đo sau áp trên màn vẫn cho thấy ngay việc có đổi hay không.
  file: `_acceptance/thuoc-s09-s07-nguon-kho/probes/may-thu.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (assertion âm-tính-một-mình): AC-7 kiểm source_ids trên dữ liệu thật không có đối chứng dương**
  Người dùng thấy gì: Bài kiểm trên dữ liệu thật có thể xanh khi danh sách nguồn của S07, S09, S16 đã đầy hoặc bị bỏ trống đúng chỗ. Người dùng không bị ảnh hưởng, chỉ là bằng chứng trên dữ liệu thật yếu hơn.
  Căn cứ: Mức vừa: chỉ làm yếu bằng chứng, không gây hại cho dữ liệu, và phần cấy dữ liệu giả vẫn bảo vệ hành vi này.
  file: `scripts/check-freshness.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét LỚP, thiếu ma trận): «mã khác bằng từng ô» bỏ trống S16 và các cột khác của S07, S09**
  Người dùng thấy gì: Nếu bản cập nhật vô tình đổi nhịp hoặc trạng thái của nguồn S16, không bài kiểm nào báo đỏ. Hậu quả là S16 có thể hiện sai trên màn độ tươi mà không ai hay.
  Căn cứ: Mức vừa: lỗi hiếm và hiện ra ngay trên màn độ tươi, người vận hành tự sửa được, nhưng chưa có lưới bắt trước khi áp.
  file: `scripts/check-freshness.test.mjs`
  severity: medium
  Đề xuất: known-limits

## Chưa adversarial-verify (refuter chết)

⚠ Cụm ngoài vùng phủ: 2/5 lỗi rơi vào file không bộ đo nào phủ (scripts/so-nguon-kho.test.mjs, _acceptance/thuoc-s09-s07-nguon-kho/probes/may-thu.mjs) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
