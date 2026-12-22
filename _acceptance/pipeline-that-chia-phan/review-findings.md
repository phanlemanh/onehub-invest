# Review findings: pipeline-that-chia-phan (round 2)

## Trong hợp đồng

- **Đường nhiều thợ gọi process.exit khi stdout (pipe) chưa xả hết: mất dòng tổng, tên ca đỏ và «ℹ fail»** — `pipeline/chay-that.mjs:340` · medium · AC: AC-3
  `chayDonVi` ghi cả đầu ra của một đơn vị bằng một lần `process.stdout.write` (dòng 264). Cuối `nhieuTho`, mã in khối tổng rồi gọi ngay `process.exit(do_ ? 1 : 0)`. Trên macOS, stdout là pipe thì ghi bất đồng bộ, nên `process.exit` bỏ phần còn trong bộ đệm.  Bình thường vòng chờ thợ phụ xoá DB (dòng 316) vô tình cho đủ thời gian xả. Khi không có thợ phụ nào (bớt thợ vì trần DB hoặc đĩa, hay hàng đợi hết trước khi mở thợ), `Promise.all([])` xong ngay và phần cuối bị cắt.  Đã chạy thử `chay-that.mjs` thật với docker giả, vai may-phat-trien, DB_THU_DB khớp URL, một ca đỏ in khoảng 560 KB, đọc qua `spawnSync`. Cả 4 lần đều nhận đúng 65.536 byte, không có dòng `── tổng`, không có `ℹ fail 1`, không có `✖ <tên ca>`; mã thoát vẫn là 1. Cùng ca ấy qua đường một thợ (vai may-thu) và qua bản ở commit gốc (stdio inherit) đều ra đủ.  Hậu quả: lượt đỏ mà bên đọc không có tên ca đỏ hay dòng tổng, trái AC-3. Điều kiện là đơn vị xong cuối in hơn 64 KB, ví dụ một assert deepEqual lệch lớn; lượt M5 đã đo chỉ khoảng 8 KB mỗi đơn vị nên chưa gặp. Các ca E3 dùng ca giả in ít nên không bắt được.  Hướng sửa: đặt `process.exitCode` rồi để tiến trình tự hết, hoặc chờ callback của lần `process.stdout.write` cuối trước khi thoát. Đường một thợ (dòng 127) cũng gọi `process.exit` ngay sau khi ghi nên nên sửa cùng cách; thử với bên đọc nhanh thì chưa mất dữ liệu.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Lượt đỏ vì ca tự bỏ qua vẫn in «ℹ fail 0», nên bên đọc theo dòng tổng hiểu là xanh**
  Người dùng thấy gì: Khi lượt kiểm đỏ vì có ca tự bỏ qua, dòng tổng vẫn ghi không có ca hỏng. Ai hoặc công cụ nào chỉ đọc dòng tổng có thể tưởng lượt đã đạt.
  Căn cứ: Lượt vẫn báo đỏ và nêu tên ca bị bỏ qua, không mất hay lộ dữ liệu; chỉ bên đọc riêng dòng tổng mới bị nhầm.
  file: `pipeline/chay-that.mjs`
  severity: medium
  Đề xuất: known-limits

- **`--canh` và tiến trình mẹ không xử lý SIGHUP: nhóm `node --test` tách rời bị bỏ lại khi cả nhóm nhận tín hiệu treo máy**
  Người dùng thấy gì: Đóng cửa sổ dòng lệnh hoặc phiên bị treo giữa chừng có thể để lại tiến trình kiểm chạy ngầm trên máy.
  Căn cứ: Chỉ ảnh hưởng máy phát triển, tốn tài nguyên tạm thời, người dùng tự tắt tiến trình được và không mất dữ liệu thật.
  file: `pipeline/chay-that.mjs`
  severity: low
  Đề xuất: known-limits

- **m5-luot.sh ghi «db_con_lai 0» khi câu đếm DB bị lỗi**
  Người dùng thấy gì: Nếu việc đếm cơ sở dữ liệu tạm bị trục trặc, bản bằng chứng vẫn ghi là đã dọn sạch dù chưa đếm được.
  Căn cứ: Chỉ xảy ra khi riêng bước đếm hỏng, ảnh hưởng độ tin của bằng chứng chứ không ảnh hưởng dữ liệu người dùng, sửa sau rẻ.
  file: `_acceptance/pipeline-that-chia-phan/rang/m5-luot.sh`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (âm tính một mình): «0 DB của lượt còn lại» của E6 xanh cả khi không dò được DB nào của lượt**
  Người dùng thấy gì: Phép kiểm việc dọn dẹp có thể báo đạt cả khi không nhận ra được cơ sở dữ liệu tạm nào để đếm. Kết quả của lượt đo hiện tại không bị ảnh hưởng.
  Căn cứ: Bằng chứng đang trình có đủ danh sách để đếm; rủi ro chỉ ở lần đo sau, không mất hay lộ dữ liệu.
  file: `_acceptance/pipeline-that-chia-phan/rang/e6.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3 (chuỗi có mặt thay cho quan hệ): «khe khác đang chạy lượt chấm» chỉ được kiểm bằng một chuỗi không rỗng lúc khởi**
  Người dùng thấy gì: Phép kiểm chưa thật sự chứng minh lượt đo diễn ra lúc máy đang bận việc khác; một dấu vết cũ cũng được tính là đạt.
  Căn cứ: Số đo hiện có cho thấy máy đã có tải song song, nên hậu quả chỉ là phép kiểm lỏng cho các lần đo sau.
  file: `_acceptance/pipeline-that-chia-phan/rang/e6.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên nhiều ca, chỉ có một điểm): E7 khai chiều đỏ «bản sao còn 1.800.000» và «HEAD khác commit chốt» nhưng không chạy**
  Người dùng thấy gì: Một số tình huống mà phép kiểm hứa sẽ bắt được thì chưa từng được thử, nên chưa chắc chúng được phát hiện nếu xảy ra.
  Căn cứ: Giới hạn giờ hiện tại vẫn đúng, không ảnh hưởng người dùng hay dữ liệu, bổ sung ca thử sau tốn ít công.
  file: `_acceptance/pipeline-that-chia-phan/rang/e7-e8.mjs`
  severity: low
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 4/7 lỗi rơi vào file không bộ đo nào phủ (_acceptance/pipeline-that-chia-phan/rang/m5-luot.sh, _acceptance/pipeline-that-chia-phan/rang/e6.mjs, _acceptance/pipeline-that-chia-phan/rang/e7-e8.mjs) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
