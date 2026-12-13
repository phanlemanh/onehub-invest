## Trong hợp đồng

Không có finding nào.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **E9-network.txt chỉ còn bản in thô của công cụ, không ghi lại lời gọi /health hay lần chặn**
  Người dùng thấy gì: Trang Trạng thái vẫn hiện đúng trạng thái, phiên bản và nút Thử lại khi lỗi theo ảnh chụp. Chỉ có bản ghi lưu vết mạng đi kèm quá sơ sài để người sau tự kiểm lại.
  Căn cứ: Người dùng không bị ảnh hưởng gì; đây chỉ là chỗ lưu vết kiểm tra còn thiếu, chụp lại sau lúc nào cũng được và không đụng tới sản phẩm.
  file: `_acceptance/tai-lieu-data-api-tham-chieu-chinh-sach/evidence/E9-network.txt`
  severity: low
  Đề xuất: known-limits

- **E9-network.txt vòng 3 ghi đè bằng đầu ra thô của công cụ, không còn bản ghi lời gọi /health, nhưng báo cáo vẫn ghi network_observed: clean**
  Người dùng thấy gì: Báo cáo ghi mạng sạch nhưng tệp lưu vết không cho thấy trang Trạng thái có gọi kiểm tra sức khoẻ hay không. Trang hiện ra đúng như ảnh chụp, nên người dùng không thấy lỗi.
  Căn cứ: Hậu quả chỉ là bằng chứng yếu hơn mức báo cáo tự nhận, không làm mất hay lộ dữ liệu của người dùng; chụp lại bản ghi rẻ và làm sau cũng được.
  file: `_acceptance/tai-lieu-data-api-tham-chieu-chinh-sach/evidence/E9-network.txt`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4 — kết luận âm tính đứng một mình: E9-network.txt ghi «0 thông điệp» mà không có đối chứng dương, nên không phân biệt được «mạng sạch» với «không bắt được gì»**
  Người dùng thấy gì: Bản ghi mạng báo không có lỗi nhưng không chứng tỏ công cụ đã bắt đúng lúc đang mở trang Trạng thái. Người dùng vẫn thấy trang chạy đúng như ảnh chụp.
  Căn cứ: Không ảnh hưởng người dùng cuối, chỉ làm bằng chứng kiểm tra kém chắc chắn; người dùng không phải tự xử lý gì, và bổ sung bản ghi sau rất rẻ.
  file: `_acceptance/tai-lieu-data-api-tham-chieu-chinh-sach/evidence/E9-network.txt`
  severity: medium
  Đề xuất: known-limits

- **Test PB30 đọc tệp và lịch sử git ngoài data-api: sẽ đỏ khi bản data-api được đẩy sang kho công khai (r3)**
  Người dùng thấy gì: Khi bản data-api được đẩy sang kho công khai, hai bài kiểm tra tài liệu sẽ báo đỏ vì thiếu tệp và lịch sử chỉ có ở kho chính. Người dùng cuối không bị ảnh hưởng, chỉ người chạy kiểm tra ở kho công khai thấy lỗi.
  Căn cứ: Chỉ ảnh hưởng người phát triển ở kho công khai, không mất hay lộ dữ liệu, và việc đẩy sang kho công khai còn chờ lời riêng nên chưa xảy ra.
  file: `data-api/test/docs-tham-chieu.test.ts`
  severity: low
  Đề xuất: known-limits

- **Chú thích executor pb29_ten_nguon chưa cập nhật dù PB30 E11 dùng lại và nay quét chín trang (r3)**
  Người dùng thấy gì: Chú thích trong tệp cấu hình nghiệm thu còn ghi bốn trang trong khi thực tế quét chín trang. Người dùng cuối không thấy gì, chỉ người tra cấu hình có thể hiểu sai phạm vi.
  Căn cứ: Chỉ là chữ giải thích cho người bảo trì, không đổi hành vi nào và người đọc tự đính chính được khi cần.
  file: `_acceptance/config.yaml`
  severity: low
  Đề xuất: wont-fix

- **Docstring ganTrangDocs vẫn ghi «bốn đường /docs» (r3)**
  Người dùng thấy gì: Lời chú thích trong mã vẫn nói bốn trang trong khi nay có chín. Khách API không bị ảnh hưởng, chỉ người đọc mã sau này có thể hiểu nhầm.
  Căn cứ: Sai chỉ ở chữ ghi chú, không ảnh hưởng người dùng, sửa sau lúc nào cũng rẻ.
  file: `data-api/src/docs/pages.ts`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 1 — đo chỉ dẫn thay vì đầu ra: assert DAU_HAN_MUC bằng danh sách viết trước, nhưng trang không đọc hằng này (r3)**
  Người dùng thấy gì: Một phép kiểm tra tên các đầu hạn mức đang so một danh sách nội bộ chứ không phải chữ trên trang. Trang vẫn được kiểm riêng nên khách đọc tài liệu không bị sai thông tin.
  Căn cứ: Rủi ro nhẹ vì phép kiểm chữ thật trên trang vẫn chạy, chỉ là có thêm một phép kiểm không có giá trị.
  file: `data-api/test/docs-tham-chieu.test.ts`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 và 4 — tuyên quét cả lớp chữ cấm nhưng chiều đỏ chỉ có một điểm (S08); khuôn khoá ohk_ không có chiều đỏ (r3)**
  Người dùng thấy gì: Bộ kiểm tra chữ cấm chỉ được thử bắt lỗi với một từ trong bảy phép, nên nếu một phép kia hỏng thì có thể không ai biết. Hiện trang không chứa chữ cấm nào.
  Căn cứ: Hiện không có chữ cấm nào lọt ra tài liệu; rủi ro chỉ là bộ kiểm có thể lặng lẽ yếu đi về sau, sửa lúc nào cũng được.
  file: `data-api/test/docs-tham-chieu.test.ts`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 — chiều đỏ của cụm hứa không ghim mẫu nào bắt; /\b99\b/ không có ca riêng (r3)**
  Người dùng thấy gì: Bộ kiểm tra lời hứa quá mức trên trang điều khoản có một mẫu bắt số 99 chưa được thử riêng. Trang hiện không hứa điều gì như vậy nên khách không bị ảnh hưởng.
  Căn cứ: Trang đúng ở hiện tại; chỉ là một mẫu bắt có thể hỏng mà không bị phát hiện, hậu quả nhẹ và sửa sau rẻ.
  file: `data-api/test/docs-tham-chieu.test.ts`
  severity: low
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 3/3 lỗi rơi vào file không bộ đo nào phủ (_acceptance/tai-lieu-data-api-tham-chieu-chinh-sach/evidence/E9-network.txt) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
