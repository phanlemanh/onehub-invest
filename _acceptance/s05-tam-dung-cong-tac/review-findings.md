# Review findings: s05-tam-dung-cong-tac (vòng 1)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Script lịch đổi sang hàm `thu_may` làm đỏ test đã có `scripts/s05-khoa-nap.test.mjs` ca (5)**
  Người dùng thấy gì: Một bài kiểm tự động có sẵn đang báo hỏng vì thay đổi này, nên bản sửa nhiều khả năng bị chặn ở bước kiểm trước khi gộp và lượt lịch S05 trên máy thu vẫn báo hỏng oan cho tới khi xử lý.
  Căn cứ: Không mất hay lộ dữ liệu và sửa rẻ, nhưng chặn việc đưa bản này vào dùng và cần mở rộng phạm vi đã duyệt, nên người ký phải quyết trước khi gộp chứ không thể chỉ ghi nhận rồi bỏ qua.
  file: `scripts/apify-facebook-daily.sh`
  severity: high
  Đề xuất: new-contract

- **Tệp test mới chưa xếp vào `pipeline/test-nua.json`: ca CN-1 đỏ, và `test:a`/`test:b` không chạy nó**
  Người dùng thấy gì: Bộ kiểm tự động của kho đang báo hỏng vì bài kiểm mới chưa được đăng ký, và khi chạy chia hai nửa thì bài kiểm mới không được chạy.
  Căn cứ: Người dùng cuối không bị ảnh hưởng trực tiếp và sửa rẻ, nhưng nó chặn việc gộp và cần mở rộng phạm vi đã duyệt, nên cần người ký quyết trước khi gộp.
  file: `pipeline/scripts/s05-ma-tam-dung.test.mjs`
  severity: high
  Đề xuất: new-contract

- **Tự chế mã 42 và biến `S05_MA_TAM_DUNG` thay cho cổng `vong-doi.mjs` mà các script lịch khác đang dùng**
  Người dùng thấy gì: Lượt S05 biết nguồn đang tạm dừng theo một cách riêng, khác các nguồn khác; người vận hành không thấy khác biệt nhưng người bảo trì sau này phải nhớ thêm một lối.
  Căn cứ: Không gây hậu quả cho người dùng và cách làm này đã được duyệt trong hợp đồng, nên ghi nhận là đủ; muốn thống nhất thì làm sau.
  file: `scripts/apify-facebook-daily.sh`
  severity: medium
  Đề xuất: known-limits

- **Đổi lệnh bước thu sang hàm thu_may làm đỏ test đã có scripts/s05-khoa-nap.test.mjs ca (5)**
  Người dùng thấy gì: Một bài kiểm tự động có sẵn đang báo hỏng vì thay đổi này, nên bản sửa nhiều khả năng không gộp được và lượt lịch S05 vẫn báo hỏng oan cho tới khi xử lý.
  Căn cứ: Không mất hay lộ dữ liệu và sửa rẻ, nhưng chặn việc đưa bản này vào dùng và làm đỏ cả phép kiểm của hồ sơ đã ký trước, nên người ký phải quyết trước khi gộp.
  file: `scripts/apify-facebook-daily.sh`
  severity: high
  Đề xuất: new-contract

- **Tệp test mới s05-ma-tam-dung.test.mjs chưa xếp vào pipeline/test-nua.json: chia-nua CN-1 đỏ và hai nửa bộ test không chạy nó**
  Người dùng thấy gì: Bộ kiểm tự động của kho báo hỏng vì bài kiểm mới chưa được đăng ký, và bài kiểm đó không chạy khi bộ kiểm chia hai nửa.
  Căn cứ: Không ảnh hưởng dữ liệu và sửa rẻ, nhưng chặn việc gộp và đòi mở rộng phạm vi đã duyệt, nên cần quyết trước khi gộp.
  file: `pipeline/scripts/s05-ma-tam-dung.test.mjs`
  severity: high
  Đề xuất: new-contract

- **Hình dạng 4 (assertion một mình, không ghim thông điệp): ca (c) «lỗi đọc trạng thái» chỉ đo mã thoát 1, nên bản bộ thu mở toang khi DB lỗi vẫn xanh**
  Người dùng thấy gì: Nếu sau này ai sửa làm bộ thu vẫn gọi nhà cung cấp khi không đọc được trạng thái nguồn, bài kiểm mới có thể không phát hiện ra.
  Căn cứ: Hiện chưa gây hại cho người dùng, chỉ là lưới kiểm còn thưa cho lần sửa sau; bổ sung sau rẻ.
  file: `pipeline/scripts/s05-ma-tam-dung.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): bộ thu giả trả 42 vô điều kiện, bỏ mất điều kiện S05_MA_TAM_DUNG=1 của bộ thu thật**
  Người dùng thấy gì: Một bài kiểm đi kèm dùng bộ thu giả dễ dãi hơn bản thật, nên riêng nó không phát hiện được lỗi báo hỏng oan quay lại.
  Căn cứ: Các phép kiểm khác của vòng đã bắt đúng lỗi này nên rủi ro cho người dùng rất nhỏ, không đáng mở việc riêng.
  file: `scripts/apify-facebook-daily.test.mjs`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 5 (tuyên quét lớp nhưng thiếu ma trận): AC-3 khai trục «mã bộ thu × khoá» mà chỉ đo ở khoá trống**
  Người dùng thấy gì: Khi bộ thu S05 hỏng thật đúng lúc lượt nạp khác đang chạy, lượt lịch vẫn báo hỏng nhưng không nạp bản có sẵn và không giữ đúng loại lỗi ban đầu, giống như trước đây.
  Căn cứ: Hành vi không đổi so với bản cũ, vẫn có báo hỏng và không mất dữ liệu vì lượt sau nạp được, nên ghi thành hạn chế đã biết.
  file: `_acceptance/s05-tam-dung-cong-tac/probes/lich.mjs`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
