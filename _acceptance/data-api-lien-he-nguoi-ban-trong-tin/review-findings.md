# Review findings: data-api-lien-he-nguoi-ban-trong-tin (round 2)

Nguồn: soát mã ngữ cảnh mới ở vòng 2 (tác tử riêng, chỉ đọc mã, không chạy test hay truy vấn DB) trên bốn commit của riêng PB18:
efac6f3cc, 79be3917a, ace07d23e, 964c32be2. Sáu phát hiện: một mức trung (trong hợp đồng), năm mức thấp (ngoài hợp đồng).

## Trong hợp đồng

Phải sửa trước vòng 3 (verdict vòng 2 là REJECT):

- **R2-1 · AC-4 «không gì → không khối và không tính hạn mức»:** `data-api/src/lib/lien-he.ts` `khoiLienHe` xét số gốc chứ không xét
  số đã kiểm khuôn E.164. Tin không có tên (NULL hay chỉ khoảng trắng) mà có số lệch khuôn (vd `0911000006`) nhận khối
  `{memberFullName: null, memberPreferredPhone: null, phoneBasis: null}` và bị trừ một suất hạn mức. E4 không bắt vì tin mẫu số
  lệch khuôn duy nhất (`b1-so-lech`) có tên. Đã sửa ở d259e1f56: trả không khối khi không tên và không số đúng khuôn; thêm tin
  mẫu `b4-trong-lech` (tên khoảng trắng, số lệch khuôn) vào ca AC-4. Vòng 3 (`m5-pb18-r3-20261205T075137Z`) đã chứng: test mới
  trên `lien-he.ts` cũ thoát 1 ở ca AC-4 («khong-gi có khối», «tin không liên hệ bị tính hạn mức»), trên mã đã sửa xanh 7/7.

Đã kiểm, thấy đúng (tóm tắt từ soát mã):

- Khoá thiếu L3, chế độ mở, khoá không thoả thuận: không khối, không đếm, không header.
- Câu đọc người bán chỉ ghi tên bốn cột tường minh, không `to_jsonb`, không `*`; không tệp nào khác trong `data-api/src` đọc `seller_*`.
- S02, S08 lọc bằng cùng `SOURCE_HIDDEN` ở route và câu liên hệ; chi tiết S02/S08 trả 404 trước khi gắn khối. Tin đã rút đứng ngoài
  view. Tin `rent_st` không có khối và không bị đếm.
- Đường danh sách (kể cả nhánh căn giá tốt) và đường chi tiết cùng gọi `ganLienHe`. Câu giành chặn dưới 0; khoá tư vấn theo khách
  (không gian khác khoá PB15) giữ hai lời đồng thời của cùng khách không vượt trần.
- Lỗi giành hạn mức (kể cả lỗi COMMIT) → không khối, không `X-Contact-Remaining`, tin vẫn 200 (AC-6).
- Sửa test sau vòng 1 (964c32be2) chỉ miễn đúng `listAgent` ở openapi (API1-AC-5) và so thêm khoá tuỳ chọn (PB2-AC-10c).

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Chờ khoá hạn mức liên hệ không có trần thời gian**
  Người dùng thấy gì: Nếu một lời gọi của một khách bị treo khi đang giữ khoá đếm, mọi lời gọi khoá L3 khác của khách ấy chờ mãi; pool data-api chỉ có 5 kết nối nên vài lời chờ là cả API (mọi khách) xếp hàng. Hạn mức lượt gọi của PB15 đã có trần 2 giây cho đúng tình huống này; hạn mức liên hệ thì chưa.
  Căn cứ: Chưa thấy xảy ra và cần một giao dịch treo mới kích hoạt, nhưng hậu quả là cả API đứng chứ không riêng khách L3; sửa nhỏ (đặt `lock_timeout` như PB15) nhưng cần ca test chờ khoá riêng nên tách thành việc có tiêu chí.
  file: `data-api/src/lib/lien-he.ts`
  severity: medium
  Đề xuất: new-contract

- **Lỗi đọc người bán làm cả trang trả 500 cho khoá L3**
  Người dùng thấy gì: Khi câu đọc tên, số người bán lỗi (lược đồ thiếu cột hay DB lỗi tạm), khách L3 nhận lỗi 500 cho cả trang tin trong khi khách L2 vẫn nhận tin bình thường.
  Căn cứ: Lược đồ thật và lược đồ mẫu đều có ba cột người bán (AC-8 buộc), nên chỉ lỗi DB tạm mới kích hoạt; không lộ dữ liệu vì bộ xử lý lỗi trả thông điệp chung.
  file: `data-api/src/lib/lien-he.ts`
  severity: low
  Đề xuất: known-limits

- **Lời gọi HEAD vẫn trừ hạn mức tin có liên hệ**
  Người dùng thấy gì: Công cụ dò liên kết, giám sát hay proxy gửi HEAD bằng khoá L3 làm khách mất suất liên hệ trong ngày mà không nhận được khối nào.
  Căn cứ: Hono chạy HEAD qua handler GET; hạn mức lượt gọi của PB15 cũng chịu y như vậy, nên là hành vi chung của data-api, sửa chung một lần.
  file: `data-api/src/routes/listings.ts`
  severity: low
  Đề xuất: known-limits

- **README hứa header hạn mức liên hệ «luôn có», openapi không khai hai header**
  Người dùng thấy gì: Đối tác đọc README tưởng mọi phản hồi cho khoá L3 có `X-Contact-Limit` và `X-Contact-Remaining`, nhưng trang không có tin có liên hệ, chi tiết 404 và các nhánh trả danh sách rỗng sớm thì thiếu một hay cả hai header; `/openapi.json` không mô tả chúng.
  Căn cứ: Số liệu và khối liên hệ vẫn đúng; chỉ là tài liệu nói quá, sửa chữ README và khai header trong openapi là đủ.
  file: `data-api/README.md`
  severity: low
  Đề xuất: known-limits

- **Trình duyệt không đọc được hai header hạn mức liên hệ**
  Người dùng thấy gì: Khách gọi API từ trình duyệt không đọc được `X-Contact-Limit`, `X-Contact-Remaining` vì CORS chỉ mở header hạn mức lượt gọi.
  Căn cứ: Đối tác L3 dự kiến gọi từ máy chủ; thêm hai tên vào `exposeHeaders` khi có đối tác cần.
  file: `data-api/src/app.ts`
  severity: low
  Đề xuất: known-limits
