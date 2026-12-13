# Review findings: tai-lieu-data-api-tham-chieu-chinh-sach (round 3)

## Trong hợp đồng

(không có)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Test PB30 đọc tệp và lịch sử git ngoài data-api: sẽ đỏ khi bản data-api được đẩy sang kho công khai**
  Người dùng thấy gì: Khi bản data-api được đẩy sang kho công khai, hai bài kiểm tra tài liệu sẽ báo đỏ vì thiếu tệp và lịch sử chỉ có ở kho chính. Người dùng cuối không bị ảnh hưởng, chỉ người chạy kiểm tra ở kho công khai thấy lỗi.
  Căn cứ: Chỉ ảnh hưởng người phát triển ở kho công khai, không mất hay lộ dữ liệu, và việc đẩy sang kho công khai còn chờ lời riêng nên chưa xảy ra.
  file: `data-api/test/docs-tham-chieu.test.ts`
  severity: low
  Đề xuất: known-limits

- **Chú thích executor pb29_ten_nguon chưa cập nhật dù PB30 E11 dùng lại và nay quét chín trang**
  Người dùng thấy gì: Chú thích trong tệp cấu hình nghiệm thu còn ghi bốn trang trong khi thực tế quét chín trang. Người dùng cuối không thấy gì, chỉ người tra cấu hình có thể hiểu sai phạm vi.
  Căn cứ: Chỉ là chữ giải thích cho người bảo trì, không đổi hành vi nào và người đọc tự đính chính được khi cần.
  file: `_acceptance/config.yaml`
  severity: low
  Đề xuất: wont-fix

- **Docstring ganTrangDocs vẫn ghi «bốn đường /docs»**
  Người dùng thấy gì: Lời chú thích trong mã vẫn nói bốn trang trong khi nay có chín. Khách API không bị ảnh hưởng, chỉ người đọc mã sau này có thể hiểu nhầm.
  Căn cứ: Sai chỉ ở chữ ghi chú, không ảnh hưởng người dùng, sửa sau lúc nào cũng rẻ.
  file: `data-api/src/docs/pages.ts`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 1 — đo chỉ dẫn thay vì đầu ra: assert DAU_HAN_MUC bằng danh sách viết trước, nhưng trang không đọc hằng này**
  Người dùng thấy gì: Một phép kiểm tra tên các đầu hạn mức đang so một danh sách nội bộ chứ không phải chữ trên trang. Trang vẫn được kiểm riêng nên khách đọc tài liệu không bị sai thông tin.
  Căn cứ: Rủi ro nhẹ vì phép kiểm chữ thật trên trang vẫn chạy, chỉ là có thêm một phép kiểm không có giá trị.
  file: `data-api/test/docs-tham-chieu.test.ts`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 và 4 — tuyên quét cả lớp chữ cấm nhưng chiều đỏ chỉ có một điểm (S08); khuôn khoá ohk_ không có chiều đỏ**
  Người dùng thấy gì: Bộ kiểm tra chữ cấm chỉ được thử bắt lỗi với một từ trong bảy phép, nên nếu một phép kia hỏng thì có thể không ai biết. Hiện trang không chứa chữ cấm nào.
  Căn cứ: Hiện không có chữ cấm nào lọt ra tài liệu; rủi ro chỉ là bộ kiểm có thể lặng lẽ yếu đi về sau, sửa lúc nào cũng được.
  file: `data-api/test/docs-tham-chieu.test.ts`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 — chiều đỏ của cụm hứa không ghim mẫu nào bắt; /\b99\b/ không có ca riêng**
  Người dùng thấy gì: Bộ kiểm tra lời hứa quá mức trên trang điều khoản có một mẫu bắt số 99 chưa được thử riêng. Trang hiện không hứa điều gì như vậy nên khách không bị ảnh hưởng.
  Căn cứ: Trang đúng ở hiện tại; chỉ là một mẫu bắt có thể hỏng mà không bị phát hiện, hậu quả nhẹ và sửa sau rẻ.
  file: `data-api/test/docs-tham-chieu.test.ts`
  severity: low
  Đề xuất: known-limits

## Chưa adversarial-verify (refuter chết)

(không có)

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
