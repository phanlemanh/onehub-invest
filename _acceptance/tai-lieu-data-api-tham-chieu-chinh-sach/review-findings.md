## Trong hợp đồng

- **Trang Lớp dữ liệu và hạn mức nói 503 không bị đếm, nhưng 503 và 500 do handler trả vẫn bị trừ lượt**
  AC: AC-11
  file: `data-api/src/docs/tham-chieu.ts:66`
  severity: medium
  source: bugs
  detail: Đoạn «Lời gọi nào được đếm» liệt kê các mã không bị đếm là `(401, 403, 429 DAILY_QUOTA_EXCEEDED, 503 kể cả USAGE_UNAVAILABLE)`. Người đọc sẽ hiểu mọi mã 503 đều không bị đếm. Mã thật làm khác. Trong `data-api/src/middleware/quota.ts` (taoQuota), `demLuot` tăng `calls` TRƯỚC `await next()`. Vì vậy mọi 503 do handler phát ra sau bước hạn mức đều đã bị trừ lượt: `DIRECTORY_UNAVAILABLE` (routes/properties.ts:248), `LISTING_KEY_NOT_CONFIGURED` (routes/listings.ts:289, 362), `HIDDEN_SOURCES_NOT_CONFIGURED` (lib/nguon-an.ts, đóng /v1/listings trong handler). `INTERNAL_ERROR` 500 cũng bị đếm. Chỉ các 503 phát trước hoặc tại bước hạn mức mới không bị đếm: AUTH_NOT_CONFIGURED, AUTH_UNAVAILABLE, ROUTE_LAYER_NOT_DECLARED, USAGE_UNAVAILABLE. Trang /docs/errors lại khuyên «Gọi lại sau» cho đúng các mã 503 bị đếm ấy. Đối tác làm theo tài liệu sẽ tốn trần lượt khi tưởng là không tốn. Câu này cũng lệch với mô tả trong `contract/openapi.ts:167` («whatever its result after that»). Nên ghi rõ những 503 nào không bị đếm, hoặc bỏ `503` khỏi danh sách và nói 5xx sau bước hạn mức vẫn bị đếm. Test AC-4 không bắt được lỗi này vì nó không đối chiếu câu đếm với thứ tự middleware.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Thư mục tạm của bộ quét tên nguồn không được dọn khi gặp lỗi: process.exit trong try bỏ qua khối finally**
  Người dùng thấy gì: Mỗi lần chạy phép đo tên nguồn có thể để lại một thư mục rác trong thư mục tạm của máy người chạy. Khách API không bị ảnh hưởng.
  Căn cứ: Chỉ làm đầy thư mục tạm trên máy chấm, nội dung là tài liệu công khai, hệ điều hành dọn được và không mất hay lộ dữ liệu.
  file: `scripts/data-api-docs-ten-nguon.mjs`
  severity: low
  Đề xuất: wont-fix

- **Hình dạng 4 (âm tính một mình): bộ soát «cụm hứa» trên /docs/terms không có chiều đỏ**
  Người dùng thấy gì: Phép kiểm trang Điều khoản không có từ hứa hẹn có thể không bắt được nếu ai đó lỡ viết cam kết sẵn sàng hay bồi thường vào trang sau này.
  Căn cứ: Trang hiện tại sạch, khách không bị ảnh hưởng ngay; rủi ro chỉ xảy ra khi sửa trang sau này và bổ sung phép thử sau rẻ.
  file: `data-api/test/docs-tham-chieu.test.ts`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 (thiếu ma trận viết trước): năm đầu hạn mức lấy từ hằng của chính mô-đun đang kiểm**
  Người dùng thấy gì: Nếu sau này ai đổi tên một đầu hạn mức trên trang tài liệu, phép kiểm vẫn có thể báo xanh dù tài liệu đã lệch với API.
  Căn cứ: Hiện trang đang đúng nên khách không bị sai tài liệu; lỗi chỉ phát sinh khi sửa sau này và thêm danh sách viết sẵn thì rẻ.
  file: `data-api/test/docs-tham-chieu.test.ts`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
