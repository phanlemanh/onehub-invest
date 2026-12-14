# Review findings: data-api-doi-ten-vnre (vòng 2)

## Trong hợp đồng

(không có)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Skill /sync-public vẫn mô tả đường đẩy cũ (onehub-data-api, subtree, đẩy ép tự động) và không nói gì về --lan-dau**
  Người dùng thấy gì: Hướng dẫn dùng lệnh đồng bộ kho công khai vẫn nói theo cách cũ. Nếu Mạnh chạy đúng theo hướng dẫn đó, kho công khai mới có thể mang theo lịch sử cũ còn tên OneHub mà không có cảnh báo nào.
  Căn cứ: Việc đồng bộ ra kho công khai chỉ chạy khi Mạnh gọi và hợp đồng đã ghi đẩy ép cần lời riêng, nên chưa ai bị lộ; nhưng nếu quên thì lịch sử cũ lên công khai và khó rút lại, trong khi sửa một trang hướng dẫn thì rẻ.
  file: `.claude/skills/sync-public/SKILL.md`
  severity: medium
  Đề xuất: new-contract

- **Rào chống lộ khoá của trang /docs (PB29) bị nới: từ «tiền tố + ≥20 ký tự» thành đúng khuôn đủ 43 ký tự**
  Người dùng thấy gì: Kiểm tra tự động chặn lộ khoá trên trang tài liệu giờ chỉ bắt khoá đầy đủ, nên một khoá bị cắt ngắn hiện trên trang sẽ không bị phát hiện.
  Căn cứ: Khoá bị cắt ngắn không dùng được để đăng nhập và trang tài liệu chỉ chứa khoá mẫu, nên hậu quả với khách rất nhẹ; sửa sau cũng rẻ.
  file: `data-api/test/docs.test.ts`
  severity: low
  Đề xuất: known-limits

- **sync-public now publishes HEAD:data-api (no longer main), and the /sync-public skill still describes the old subtree flow**
  Người dùng thấy gì: Lệnh đồng bộ có thể đẩy bản chưa gộp của nhánh đang mở ra kho công khai nếu chạy nhầm ở nhánh khác. Trang hướng dẫn đi kèm cũng còn mô tả cách làm cũ.
  Căn cứ: Chỉ xảy ra khi Mạnh tự chạy lệnh từ nhánh không phải main, nhưng một khi đã đẩy lên kho công khai thì nội dung chưa duyệt bị lộ ra ngoài; sửa trước sẽ rẻ hơn nhiều so với gỡ sau.
  file: `tools/sync-public.sh`
  severity: low
  Đề xuất: new-contract

- **The leaked-key check on the /docs pages got narrower: it now only catches a full 43-character key**
  Người dùng thấy gì: Kiểm tra tự động chặn khoá lộ trên các trang tham chiếu giờ chỉ bắt khoá đủ độ dài, khoá mẫu viết dở dang sẽ lọt qua mà không báo.
  Căn cứ: Khoá viết dở không đăng nhập được nên không gây mất dữ liệu hay lộ quyền; chỉ làm trang trông thiếu chuyên nghiệp và sửa sau rẻ.
  file: `data-api/test/docs-tham-chieu.test.ts`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 1, đo chỉ dẫn thay vì đầu ra: rào lộ khoá của PB29 chỉ được chứng bằng grep mã nguồn docs.test.ts, chiều đỏ chạy trên bản chép riêng**
  Người dùng thấy gì: Bài kiểm tự động cho chốt chặn lộ khoá chỉ xác nhận dòng khai báo có mặt, chưa chạy chốt chặn thật với khoá thử. Nếu sau này ai đổi cách chốt chặn hoạt động, bài kiểm vẫn xanh.
  Căn cứ: Hiện chốt chặn đang đúng và khách không thấy gì khác; rủi ro chỉ là bài kiểm không phát hiện được hỏng hóc về sau, và vá lúc nào cũng được.
  file: `data-api/test/ten-vnre.test.ts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 3, lời hứa là quan hệ nhưng chỉ kiểm thuộc tập: số độ dài khoá được so với hợp của mọi độ dài hợp lệ**
  Người dùng thấy gì: Tài liệu có thể nói sai độ dài khoá (ví dụ ghi 16 hay 43 ký tự cho cả khoá) mà bài kiểm vẫn không báo, vì con số đó trùng với một độ dài khác có thật.
  Căn cứ: Lỗi chỉ làm một câu mô tả sai, khách không mất gì và tài liệu sửa lại dễ dàng khi phát hiện.
  file: `data-api/test/ten-vnre.test.ts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4, chiều đỏ không ghim thông điệp: «PB36 miễn thừa: <chuỗi>» không bao giờ bị kích ở chiều đỏ**
  Người dùng thấy gì: Bài kiểm xác nhận mục miễn thừa làm đỏ nhưng chưa kiểm đúng dòng báo lỗi sẽ hiện ra. Nếu đoạn sinh dòng báo này hỏng, người đọc sẽ không được cảnh báo kịp.
  Căn cứ: Chỉ ảnh hưởng đến nhà phát triển nội bộ khi dọn danh sách miễn, khách API không thấy; sửa sau rất rẻ.
  file: `data-api/test/ten-vnre.test.ts`
  severity: medium
  Đề xuất: known-limits

## Chưa adversarial-verify (refuter chết)

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
