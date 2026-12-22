# Review findings: job-step-gio-dong-ho (round 2)

## Trong hợp đồng

Không có finding nào.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Mô tả kỳ vọng E10 (và E6) trong evals.yaml đã cũ so với test ở HEAD**
  Người dùng thấy gì: Lời mô tả trong hồ sơ nghiệm thu nói hơi khác cách kiểm thật, nên người chấm có thể hiểu sai tiêu chí. Người dùng cuối không bị ảnh hưởng.
  Căn cứ: Chỉ gây nhầm cho người chấm, không mất hay lộ dữ liệu, sửa lại câu chữ sau rất rẻ.
  file: `_acceptance/job-step-gio-dong-ho/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3 (assert «chuỗi có mặt» thay cho quan hệ): JSG-AC-6 kiểm dòng đổi của bộ đo lượt đêm bằng cách xem chuỗi đuôi neo có trong dòng hay không, không so dòng bớt với dòng thêm**
  Người dùng thấy gì: Bài kiểm có thể bỏ lọt một sửa đổi sai ở phần tính giờ của bộ đo lượt đêm. Hiện chưa có sửa đổi sai nào, nên số đo trên màn vẫn đúng.
  Căn cứ: Rủi ro chỉ xảy ra nếu sau này có người sửa nhầm, không ảnh hưởng người dùng hiện tại, và bộ test khác vẫn bắt kết quả đo sai.
  file: `scripts/job-step-gio-doc.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 (phép khẳng định âm tính đứng một mình): JSG-AC-6 khẳng định diff tệp bọc và plist rỗng, nhưng không có đối chứng dương nào cho thấy cùng khoảng diff đó thấy được thay đổi**
  Người dùng thấy gì: Nếu cách so sánh thay đổi bị hỏng, bài kiểm vẫn báo xanh dù có tệp bị đổi ngoài phạm vi. Người dùng không thấy hậu quả ngay.
  Căn cứ: Chỉ là lỗ hổng bảo hiểm của bài kiểm, không làm hỏng dữ liệu, và ca khoảng vòng kế bên đã phần nào bắt được lỗi cùng loại.
  file: `scripts/job-step-gio-doc.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét LỚP nhưng chỉ có điểm-case): ca JSG-AC-1 «một bộ ghi» quét cả tệp .awk/.py và dòng awk trong .sh, nhưng mẫu nhận bộ ghi không có `print`**
  Người dùng thấy gì: Nếu sau này ai đó thêm một chỗ in dòng giờ bằng cách khác, bài kiểm có thể không phát hiện, và dòng ấy có thể thiếu giờ đồng hồ. Hiện chưa có chỗ nào như vậy.
  Căn cứ: Hậu quả nhẹ và chỉ là tiềm ẩn, không mất dữ liệu, sửa lưới quét sau này rẻ.
  file: `scripts/job-step-gio-doc.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét LỚP nhưng chỉ có điểm-case): lưới JSG-AC-4 tuyên «không bộ đọc nào neo cột nhanh ở cuối dòng», nhưng NEO_CUOI/TOKEN_CUOI chỉ là danh sách cú pháp cố định**
  Người dùng thấy gì: Một cách viết bộ đọc lạ hơn có thể đọc nhầm cột khi dòng có thêm giờ, và bài kiểm sẽ không báo. Hiện kho chưa có bộ đọc như vậy.
  Căn cứ: Chỉ xảy ra với cách viết hiếm trong tương lai, hậu quả là số đo sai nhưng không mất dữ liệu, tự phát hiện và sửa được.
  file: `scripts/job-step-gio-doc.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3 (quan hệ giữa các giá trị bị đo bằng fixture suy biến): ZC29-GIO-2 so mã/giây/nhanh của bộ đọc không neo với bộ đọc neo trên một dòng mà cả ba giá trị đều bằng 0**
  Người dùng thấy gì: Bài kiểm có thể không phát hiện nếu bộ đọc lẫn lộn mã, giây và cột lượt nhanh. Hiện bộ đọc đang cho kết quả đúng.
  Căn cứ: Chỉ là bài kiểm yếu, không ảnh hưởng dữ liệu hay người dùng, thêm một dòng mẫu có giá trị khác nhau là xong.
  file: `scripts/job-step-thoi-luong.test.mjs`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
