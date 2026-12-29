# Review findings: chin-phep-do-cu-do-san (round 2)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Hai hồ sơ đã ký nay phụ thuộc pipeline/collect-s06-duoi.mjs và thư viện HT99 nhưng `paths` của eval không khai (r1)**
  Người dùng thấy gì: Sau này nếu ai đổi phần ghi bản thu, hai hồ sơ đã ký không tự được đánh dấu cần chấm lại. Phép đo của chúng có thể hỏng mà không ai biết cho tới lần chạy tay.
  Căn cứ: Không mất hay lộ dữ liệu và bổ sung sau rẻ, nhưng đây đúng kiểu đỏ sẵn âm thầm mà hàng này đi dọn nên cần ghi lại.
  file: `_acceptance/s06-thu-duoi-lich-va-chon-snapshot/evals.yaml`
  severity: medium
  Đề xuất: known-limits

- **E1 và E3 của HT99 chạy trên mã sản phẩm của cây hôm nay nhưng `paths` chỉ khai tệp probe (r1 · tệp đã đổi)**
  Người dùng thấy gì: Đổi cách cài lịch hay script chạy tuần về sau có thể làm phép đo hỏng trong khi hồ sơ vẫn được coi là còn mới.
  Căn cứ: Chỉ ảnh hưởng độ tươi của bằng chứng, không chạm dữ liệu người dùng, bổ sung sau rẻ.
  file: `_acceptance/chin-phep-do-cu-do-san/evals.yaml`
  severity: low
  Đề xuất: known-limits

- **Phép 12: vế «chỉ đọc» của do-lai-2012.mjs không còn đỏ được khi bộ thu ghi vào thư mục snapshot (r1)**
  Người dùng thấy gì: Nếu về sau bộ thu lỡ ghi thêm dữ liệu lúc chỉ được đọc, phép đo vẫn báo đạt và không ai được cảnh báo.
  Căn cứ: Hiện bộ thu không ghi như vậy nên chưa gây hại, nhưng đây là mất một lớp canh cho dữ liệu thu thật; sửa sau rẻ.
  file: `_acceptance/s01-luat-tuan-ghim-danh-sach/probes/do-lai-2012.mjs`
  severity: medium
  Đề xuất: known-limits

- **Dòng «du N dong kiem cua ban da ky» vẫn in đạt khi phép so thực ra bị bỏ qua (r1)**
  Người dùng thấy gì: Khi phép đo đã báo lỗi, nhật ký vẫn có thể ghi là đủ mọi dòng kiểm dù chưa so, dễ làm người đọc hiểu lầm.
  Căn cứ: Kết quả chung vẫn báo đỏ nên không lọt lỗi, người đọc chỉ cần xem dòng đỏ.
  file: `_acceptance/s06-thu-duoi-lich-va-chon-snapshot/probes/chon-nap.mjs`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 2 — bộ soát tên giả viết tay trả sai khuôn bản thật; ca «TU DIEN RONG» của phép 2 đi nhánh chỉ có cho bản giả (r1)**
  Người dùng thấy gì: Trường hợp danh sách tên nguồn thật bị rỗng chưa từng được thử đúng như khi chạy thật, nên có thể không được cảnh báo.
  Căn cứ: Liên quan tới việc canh lộ tên nguồn nhưng chỉ ở tình huống hiếm và chưa thấy lỗi thật; bổ sung ca thử sau không tốn nhiều.
  file: `_acceptance/chin-phep-do-cu-do-san/probes/lib/kho-tam.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 — E2 tuyên mỗi phép nhận đủ (a)(b)(c), phép 7 «soát ba loại tệp cấm», nhưng GAI chỉ là vài điểm-case (r1)**
  Người dùng thấy gì: Lời mô tả bằng chứng nói đã thử nhiều hơn thực tế: một số loại tệp cấm chưa từng được gài thử để xem phép đo có báo không.
  Căn cứ: Các phép này chỉ xác nhận lại phạm vi của hàng đã gộp, nên thiếu ca thử ít gây hại cho người dùng.
  file: `_acceptance/chin-phep-do-cu-do-san/probes/gai-loi-pham-vi.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3 — «gọi chuyển đổi SAU bước nạp» chỉ so vị trí chữ với dòng báo in TRƯỚC khi nạp (r1)**
  Người dùng thấy gì: Nếu về sau bước chuyển đổi bị dời lên chạy trước khi nạp xong, phép đo vẫn báo đạt và tin mới có thể chậm xuất hiện một lượt.
  Căn cứ: Thứ tự hiện tại chưa bị đổi nên chưa có hại, nhưng phép đo hứa canh thứ tự này mà chưa canh được, người ký nên biết; siết sau rẻ.
  file: `_acceptance/chin-phep-do-cu-do-san/probes/lib/transform-gia.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 — dòng «chỉ đọc: … thư mục snapshot không đổi» của phép 12 nay không thể đỏ vì bộ thu, và không ca nào làm nó đỏ (r1)**
  Người dùng thấy gì: Dòng xác nhận bộ thu không ghi gì thêm nay luôn báo đạt, kể cả khi bộ thu có ghi.
  Căn cứ: Cùng một hạn chế với mục về vế chỉ đọc của phép này: chưa gây hại nhưng mất lớp canh dữ liệu thu, sửa sau rẻ.
  file: `_acceptance/s01-luat-tuan-ghim-danh-sach/probes/do-lai-2012.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 — «bước cài thử chạm lịch thật (cài, gỡ, sửa)» chỉ thử tệp plist; trạng thái nạp của launchctl không có ca nào (r1)**
  Người dùng thấy gì: Chưa có bằng chứng là phép đo sẽ báo khi bước cài thử bật hay tắt lịch thật mà không sửa tệp lịch.
  Căn cứ: Phép đo có nhìn vào trạng thái này, chỉ chưa được thử ngược; thêm ca thử sau rẻ.
  file: `_acceptance/chin-phep-do-cu-do-san/probes/lich-khong-doi.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 — «không dòng THIEU KET LUAN» (E7) là phép kiểm không thể đỏ với ô kết luận trống (r1 · tệp đã đổi)**
  Người dùng thấy gì: Một dòng trong bảng soát bỏ trống phần kết luận vẫn được tính là đã soát.
  Căn cứ: Chỉ ảnh hưởng bảng soát nội bộ, người đọc bảng nhìn thấy ô trống được, sửa sau rẻ; nhưng tiêu chí có nhắc kết luận nên người ký nên biết.
  file: `_acceptance/chin-phep-do-cu-do-san/evals.yaml`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 — máy thu giả của E14 viết tay bản thu và checkpoint theo khuôn bên đọc, không qua SnapshotWriter (r1)**
  Người dùng thấy gì: Nếu cách bộ thu lưu dữ liệu đổi, phép thử này vẫn báo đạt trên dữ liệu mẫu kiểu cũ.
  Căn cứ: Hậu quả nhẹ, không chạm dữ liệu thật, và phép đo chính vẫn chạy trên dữ liệu thật của máy thu.
  file: `_acceptance/chin-phep-do-cu-do-san/probes/do-lai-hai-chieu.mjs`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 4 — E4 hứa «đỏ khi mất một dòng kiểm» nhưng THIEU DONG KIEM không có ca đỏ nào (r1)**
  Người dùng thấy gì: Chưa có bằng chứng là phép đo sẽ báo khi ai đó bỏ bớt một mục kiểm đã ký.
  Căn cứ: Chỉ xảy ra khi có người sửa chính phép đo, việc đó vẫn qua soát; thêm ca thử sau rẻ.
  file: `_acceptance/chin-phep-do-cu-do-san/probes/lib/dong-kiem.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 — nhánh kiểm mục Notes của E11 không có tự kiểm đỏ và chỉ soi chữ «AC-n» có mặt (r1 · tệp đã đổi)**
  Người dùng thấy gì: Phép đo chỉ kiểm ghi chú có nhắc tên tiêu chí, không kiểm ghi chú có nói đúng là tiêu chí đã đổi nghĩa.
  Căn cứ: Người ký đọc trực tiếp ghi chú được, còn kiểm ý nghĩa câu chữ bằng máy tốn hơn lợi ích.
  file: `_acceptance/chin-phep-do-cu-do-san/probes/ranh-gioi-hang.mjs`
  severity: low
  Đề xuất: wont-fix

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
