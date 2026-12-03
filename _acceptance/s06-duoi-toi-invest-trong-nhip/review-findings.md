## Trong hợp đồng

- **Lệnh đo AC-10 bỏ khỏi mẫu p90 những tin lượt nhỏ làm lỡ và lượt đầy đủ phải vớt**
  file: `pipeline/scripts/do-s06-cho-thanh-tin.mjs:49`
  severity: medium
  AC: AC-10
  source: conventions
  detail: Câu lấy mẫu chỉ nhận tin có tên trong một dòng lượt nhỏ của nhật ký (`s.list_id = ANY($2)`). Tin đuôi thu sau mốc mà lượt nhỏ không xử kịp, rồi lượt 05:30 hoặc 14:00 vớt, bị loại khỏi p90. Các tin ấy cũng không còn trong số «kẹt», vì đã có bản ghi.

  Ví dụ: lượt nhỏ hỏng từ 06:00 đến 14:00, lượt đầy đủ 14:00 dọn hết tin chờ, sau đó lượt nhỏ chạy lại. Đo lúc 15:30 thì kẹt = 0, p90 tính trên các tin nhanh nên đạt, lệnh thoát 0. Những tin chờ 8 giờ không hiện ở con số nào.

  AC-10 đòi p90 trên tin đuôi thu sau mốc áp đã thành tin, và kẹt = 0 phải đến từ lượt nhỏ. AGENTS.md cũng đòi hàng xong bằng số thật. Lệnh không in và không chặn theo số tin bị lượt đầy đủ vớt. Bài kiểm hiện chỉ có ca mọi tin đều do lượt đầy đủ ghi (ra 0 tin, thiếu mẫu), chưa có ca trộn.
  rationale: AC-10 đòi p90 trên tin đuôi thu sau mốc áp đã thành tin; bỏ các tin bị lượt đầy đủ vớt làm số đo lệch đẹp hơn thực tế.

- **Hình dạng 5 (tuyên quét lớp, thiếu ca): AC-3 không có ca nào bắt được lượt nhỏ gán số cho cả bảng**
  file: `pipeline/tests/transform-chotot-phan-moi.itest.mjs:148`
  severity: medium
  AC: AC-3
  source: measurement
  detail: AC-3 hứa tin khác tài khoản không đổi một cột nào, kể cả số điện thoại. Tin khác tài khoản duy nhất trong bộ mồi là CU.ngoai (203, dòng 72): tài khoản Z, không có số, stg không đổi sau lượt nền. Vì vậy chạy ganSdtS06 cả bảng hay thu hẹp đều cho 203 cùng kết quả. Các tin 201, 202, 204 cùng tài khoản với tin mới nên đằng nào cũng được gán số. Đọc mã: bản sao đổi `ganSdtS06(client, { listIds })` thành `ganSdtS06(client)` vẫn làm mọi assert AC-2 và AC-3 xanh. Các bản đỏ AC-3 chỉ phá bước đường và bước tên nguồn, không có bản nào cho bước số. Cần một tin khác tài khoản có số trong stg đã đổi sau lượt nền, kèm bản đỏ gán số cả bảng. (Chưa chạy bản sao này.)
  rationale: AC-3 hứa tin khác tài khoản không đổi cột nào kể cả số; bài kiểm không bắt được việc gán số cả bảng.

- **Hình dạng 3 (không đo quan hệ): AC-10 không phân biệt p90 với trung vị hay trung bình, vì mọi tin mồi trễ như nhau**
  file: `pipeline/tests/do-s06-cho-thanh-tin.itest.mjs:65`
  severity: medium
  AC: AC-10
  source: measurement
  detail: `mau()` cho mọi tin cùng giờ thu (120 phút trước) và cùng một dòng lượt nhỏ, nên độ trễ của cả 20 tin bằng nhau. Assert «trung vị 5.0′, p90 5.0′» và ca `sau: 40` đúng với mọi phân vị. Đổi `pc(0.9)` thành `pc(0.5)` hay `pc(0)`, hoặc bỏ sắp xếp, thì test vẫn xanh. Ngưỡng p90 ≤ 10 phút, tức lời hứa của AC-10, không được đo. Cần mẫu lệch, ví dụ 17 tin 5 phút và 3 tin 40 phút phải thoát 1, và 18 tin 5 phút với 2 tin 40 phút phải đạt.
  rationale: Ngưỡng p90 ≤ 10 phút là lời hứa của AC-10 mà bài kiểm không đo được.

- **Hình dạng 4 (không ghim thông điệp): ca «quá trần p90» và bốn bản đỏ AC-10 xanh cả khi lệnh hỏng vì lý do khác**
  file: `pipeline/tests/do-s06-cho-thanh-tin.itest.mjs:118`
  severity: medium
  AC: AC-10
  source: measurement
  detail: Ca quá trần (dòng 68) chỉ đòi `r.ma === 1`. CLI cũng thoát 1 khi gặp lỗi bất kỳ (`main().catch(... process.exit(1))`), nên lỗi SQL hay lỗi kết nối vẫn cho ca này xanh; không assert p90 40 phút. Bốn bản đỏ ở dòng 118 chỉ đòi `notEqual(ma, dung)` với dung là 0 hoặc 3: bản sao hỏng cú pháp hay văng lỗi (thoát 1) cũng tính là «đỏ đúng». Cần ghim mã thoát và câu in cụ thể của từng bản sao, ví dụ «chưa thành tin: 1» cho bản bỏ mốc 15 phút.
  rationale: Các ca đỏ của AC-10 không ghim đúng lý do thoát, nên không chứng minh được lệnh đo chặn đúng điều kiện AC-10.

- **Hình dạng 4 (không ghim thông điệp): hai bản đỏ khoá của lượt đầy đủ nhận mọi lỗi mang tiền tố PL38-AC-6**
  file: `pipeline/tests/transform-chotot-khoa.itest.mjs:99`
  severity: low
  AC: AC-6
  source: measurement
  detail: Dòng 99 và 101 dùng `assert.rejects(dayDuGiuNhoNhuong(sao), /PL38-AC-6/)`. Hàm `toi()` cũng ném «PL38-AC-6 không thấy: lượt đầy đủ đứng ở khoá dòng» khi tiến trình bản sao chết ngay lúc mở. Vậy bản sao hỏng vì lý do khác (lỗi cú pháp, lỗi import) vẫn làm bản đỏ xanh mà không chứng minh được vế nhường khoá. Hai bản đỏ của lượt nhỏ ngay phía trên thì ghim câu cụ thể.
  rationale: AC-6 đòi lượt đầy đủ chờ lượt nhỏ xong; bản đỏ nhận lỗi khác nên chưa chứng minh vế nhường khoá.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Hình dạng 4 (không ghim thông điệp): ca «phiên chỉ đọc» chỉ so chữ của câu đầu**
  Người dùng thấy gì: Lệnh đo thời gian chờ có thể vô tình ghi vào dữ liệu mà bài kiểm không phát hiện. Hiện lệnh chỉ đọc nên người dùng không thấy ảnh hưởng.
  Căn cứ: Rủi ro thấp: chỉ xảy ra nếu sau này ai đó sửa lệnh đo thêm câu ghi, và sửa bài kiểm lúc đó rất rẻ.
  file: `pipeline/tests/do-s06-cho-thanh-tin.itest.mjs`
  severity: low
  Đề xuất: known-limits

## Chưa adversarial-verify (refuter chết)

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
