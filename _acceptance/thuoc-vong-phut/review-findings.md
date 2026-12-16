# Review findings: thuoc-vong-phut (round 2)

## Trong hợp đồng

(không có finding nào map được vào AC)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Test BT22 nằm ngoài glob CI scripts/*.test.mjs, và paths của eval không phủ các mô-đun mà lõi nhập**
  Người dùng thấy gì: Sau khi ship, nếu ai đó đổi cách chọn lượt đồng bộ hay cách nhận biết tin chỉ có ảnh, lệnh đo độ trễ có thể sai mà không có cảnh báo tự động nào.
  Căn cứ: Công cụ đo chỉ đọc, không làm mất hay lộ dữ liệu, và chỉ ảnh hưởng khi có người sửa mã liên quan sau này; thêm chỗ chạy kiểm tra lúc đó vẫn rẻ.
  file: `scripts/thuoc-vong-phut/thuoc-vong-phut.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **that.mjs lệch hợp đồng mã thoát: lỗi đọc PROMPT_VERSION hay stdout hỏng ra mã 1 («đỏ») thay vì 2 («không đo được»)**
  Người dùng thấy gì: Khi phép thử trên máy thật không đọc được một tệp cấu hình, nó báo nhầm là kết quả đỏ thay vì báo không đo được, có thể làm người chấm hiểu sai nguyên nhân.
  Căn cứ: Chỉ gây hiểu nhầm lý do khi đo thử, không ảnh hưởng dữ liệu hay người dùng cuối, và chạy lại là thấy lỗi thật.
  file: `scripts/thuoc-vong-phut/that.mjs`
  severity: low
  Đề xuất: known-limits

- **that.mjs: lỗi «không đo được» ngoài try thoát 1 (đỏ) thay vì 2**
  Người dùng thấy gì: Khi phép thử trên máy thật gặp lỗi chưa đo được, nó có thể báo là đỏ thay vì chờ máy, làm người chấm tưởng điều kiện dữ liệu hỏng.
  Căn cứ: Hậu quả chỉ là báo sai loại lỗi ở bước thử, không mất dữ liệu, tự thử lại được và sửa rất rẻ.
  file: `scripts/thuoc-vong-phut/that.mjs`
  severity: low
  Đề xuất: known-limits

- **Bảng phủ ca đếm mốc model đọc bằng vị từ khác câu 461**
  Người dùng thấy gì: Một số con số trong bảng phủ ca có thể lệch nhẹ so với số lệnh đo thật in ra, nên người đọc bảng có thể hiểu sai độ phủ.
  Căn cứ: Chỉ ảnh hưởng tài liệu tham khảo, người dùng không thấy, và đếm lại bằng đúng cách rất rẻ khi cần.
  file: `_acceptance/thuoc-vong-phut/bang-phu-ca.sql`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4: assertion âm tính đứng một mình. Bốn ca CLI lỗi của E6 không ghim lý do, nên hai ca nhật ký sync xanh cả khi bỏ phép kiểm nhật ký**
  Người dùng thấy gì: Nếu sau này phần kiểm nhật ký đồng bộ bị hỏng, bài thử có thể vẫn báo xanh vì lỗi do nguyên nhân khác che mất.
  Căn cứ: Chỉ làm bài thử kém nhạy, không ảnh hưởng người dùng hay dữ liệu, và siết lại sau rất rẻ.
  file: `scripts/thuoc-vong-phut/thuoc-vong-phut.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5: tuyên quét cả lớp nhưng chỉ có điểm-case. Ma trận mốc model đọc của E2 thiếu ô trong tích các chiều đã khai**
  Người dùng thấy gì: Hai tình huống hiếm về thứ tự bài đọc và lượt xử lý chưa có bài thử riêng, nên nếu lệnh phân nhóm sai ở đó thì chưa bị phát hiện.
  Căn cứ: Tình huống hiếm, lệnh chỉ đọc nên sai chỉ là số liệu hiển thị, và bổ sung bài thử sau rất rẻ.
  file: `scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3: lời hứa là quan hệ «X = giờ chạy trừ mốc kẹp liền trước», nhưng đồ thử E4 làm quan hệ suy biến nên không phân biệt được với mốc khác**
  Người dùng thấy gì: Con số tuổi của tin chưa tới có thể sai nếu chọn nhầm mốc, và bài thử hiện tại sẽ không bắt được lỗi đó.
  Căn cứ: Chỉ ảnh hưởng ô chưa tới trong báo cáo đo, không mất dữ liệu, và chạy lại sau khi siết bài thử là kiểm chứng được.
  file: `scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs`
  severity: medium
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
