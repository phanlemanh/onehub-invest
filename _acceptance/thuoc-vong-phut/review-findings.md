# Review findings: thuoc-vong-phut (round 1)

Không có finder nào chết. Không có mục chưa phân loại.

## Trong hợp đồng

(không có finding nào map được vào AC)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Khai paths trong evals.yaml thiếu các mô-đun mà lệnh đo nạp vào, nên bằng chứng không bị đánh cũ khi chúng đổi**
  Người dùng thấy gì: Nếu sau này có người đổi một số quy tắc đầu vào của thước, bằng chứng đã ký có thể vẫn được coi là còn mới dù số đo đã đổi. Người dùng thước có thể tin một con số đã cũ.
  Căn cứ: Chỉ ảnh hưởng độ tin của hồ sơ khi có thay đổi sau này, không làm sai số đo hôm nay; có thể bổ sung khai báo bất cứ lúc nào.
  file: `_acceptance/thuoc-vong-phut/evals.yaml`
  severity: medium
  Đề xuất: known-limits

- **Bảng phủ ca ghi cứng một agent_id mang tên nguồn thật và chép tay hằng số mà lệnh đo nói phải nhập**
  Người dùng thấy gì: Một tên nguồn thật xuất hiện thêm trong một tệp hỗ trợ trên kho công khai, và các hằng số có thể lệch khỏi bản của lệnh đo mà không ai hay.
  Căn cứ: Lộ thêm một chỗ tên nguồn vào kho công khai là hậu quả vừa, nhưng kho đã có nhiều chỗ tương tự chờ đợt dọn chung và sửa sau rẻ.
  file: `_acceptance/thuoc-vong-phut/bang-phu-ca.sql`
  severity: low
  Đề xuất: known-limits

- **that.mjs gọi docPromptVersion() ngoài try, lỗi «không đo được» ra mã thoát 1 (đỏ) thay vì 2**
  Người dùng thấy gì: Khi tệp mô tả đọc bị đổi khuôn, lượt chấm có thể báo đỏ kèm dòng lỗi dài thay vì báo không đo được. Người dùng cuối không gặp.
  Căn cứ: Chỉ làm lượt chấm nội bộ báo nhầm màu trong tình huống hiếm, người chấm thấy ngay lý do nên sửa không đáng công.
  file: `scripts/thuoc-vong-phut/that.mjs`
  severity: low
  Đề xuất: wont-fix

- **bang-phu-ca.sql đếm «đảo chặng 2» theo m2 < m0, trong khi chặng 2 của thước là m1 → m2**
  Người dùng thấy gì: Bảng thống kê các ca bất thường sẽ gần như luôn báo không có tin nào bị đảo thứ tự ở chặng nạp, dù thực tế có thể có. Số đo độ trễ chính vẫn đúng.
  Căn cứ: Chỉ làm bảng phụ báo thiếu một loại ca, không làm sai con số độ trễ người dùng xem; đếm lại sau là được.
  file: `_acceptance/thuoc-vong-phut/bang-phu-ca.sql`
  severity: medium
  Đề xuất: known-limits

- **bang-phu-ca.sql đếm nhãn đọc gộp không lọc prompt_version, lệch với vị từ nhãn của 461**
  Người dùng thấy gì: Bảng thống kê phụ có thể báo nhiều tin đã được model đọc hơn số thước thực sự tính. Số độ trễ chính không bị ảnh hưởng.
  Căn cứ: Chỉ làm số đếm phụ phồng lên, không đổi kết quả đo và dễ phát hiện khi đối chiếu.
  file: `_acceptance/thuoc-vong-phut/bang-phu-ca.sql`
  severity: low
  Đề xuất: known-limits

- **that.mjs (E8) báo lỗi khuôn 461 và lỗi cú pháp SQL thành «chờ máy thu — DB thiếu bảng hoặc cột»**
  Người dùng thấy gì: Khi chính thước bị lỗi mã, lượt chấm có thể nói là máy thu thiếu dữ liệu, làm người chấm mất thêm thời gian tìm nguyên nhân.
  Căn cứ: Chỉ gây hiểu nhầm nhẹ cho người chấm nội bộ, người dùng cuối không thấy, chi phí sửa lớn hơn hậu quả.
  file: `scripts/thuoc-vong-phut/that.mjs`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 4 (assertion âm tính một mình, không ghim thông điệp): ca CLI lỗi E6 «nhật ký sync vắng», «chỉ SYNC FAIL», «cờ lạ» vẫn xanh khi bỏ đúng rào đang thử**
  Người dùng thấy gì: Bộ thử có thể không phát hiện nếu sau này ai đó vô tình gỡ một lớp báo lỗi, khi đó thước có thể báo lỗi sai lý do.
  Căn cứ: Hành vi hiện tại đúng, rủi ro chỉ xuất hiện khi sửa mã sau này, và thêm kiểm tra sau là rẻ.
  file: `scripts/thuoc-vong-phut/thuoc-vong-phut.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét lớp nhưng chỉ có điểm-case): ma trận mốc model đọc E2 tuyên bốn chiều nhân nhau nhưng chỉ có 10 ca chọn tay, không đếm số assert**
  Người dùng thấy gì: Bộ thử mốc model đọc phủ ít tổ hợp hơn mô tả, nên một vài tổ hợp hiếm có thể tính sai mà không ai hay.
  Căn cứ: Số đo hiện chưa thấy sai, và số liệu thật trên máy thu là một lớp kiểm khác; bổ sung ca sau không khó.
  file: `scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 1 (đo chỗ khác thay vì đầu ra): ca «--json cùng mã thoát» của E6 không chạy CLI, chỉ tuần tự hoá lại đối tượng trong bộ nhớ**
  Người dùng thấy gì: Chưa có phép thử nào chạy thật lệnh với chế độ JSON và so mã thoát với chế độ bảng, nên nếu hai đường lệch nhau sau này sẽ không bị bắt.
  Căn cứ: Đường JSON được thử ở chỗ khác và hiện chưa thấy sai; rủi ro nhẹ và bổ sung phép thử rẻ.
  file: `scripts/thuoc-vong-phut/thuoc-vong-phut.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (assertion âm tính một mình): «chỉ mã nguồn S03» ở E7 không có tin nguồn khác trong cửa sổ đo và không có chiều đỏ**
  Người dùng thấy gì: Phép thử chưa chứng minh được thước sẽ chặn việc lộ mã nguồn khác ngoài S03 nếu có tin nguồn khác lọt vào, dù hiện thước chỉ đo S03.
  Căn cứ: Thước chỉ đo S03 nên khả năng lộ mã khác rất thấp, và số đo thật trên máy thu kiểm lại điều này.
  file: `scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs`
  severity: low
  Đề xuất: wont-fix

⚠ Cụm ngoài vùng phủ: 4/10 lỗi rơi vào file không bộ đo nào phủ (_acceptance/thuoc-vong-phut/evals.yaml, _acceptance/thuoc-vong-phut/bang-phu-ca.sql) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
