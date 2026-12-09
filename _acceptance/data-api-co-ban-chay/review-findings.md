# Review findings: data-api-co-ban-chay (round 2)

## Trong hợp đồng

(không có)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Mục Vercel trong README chỉ bảo đặt DATABASE_URL, bỏ sót LISTING_KEY_SECRET mà chính README ghi là bắt buộc ngoài development/test**
  Người dùng thấy gì: Người làm theo hướng dẫn triển khai sẽ có bản chạy được, nhưng các đường xem tin thuê ngắn hạn sẽ báo lỗi 503 vì thiếu một biến cấu hình. Lệnh kiểm bản chạy vẫn báo đạt nên không ai thấy ngay.
  Căn cứ: Chỉ ảnh hưởng nhóm tin thuê ngắn hạn, không mất hay lộ dữ liệu, và thêm biến rồi triển khai lại là khắc phục được; việc đặt biến vốn cần lời riêng của Mạnh.
  file: `data-api/README.md`
  severity: medium
  Đề xuất: known-limits

- **Ô do-mo: điều kiện đối chứng dương /ĐẠT \/health/ khớp luôn dòng «KHÔNG ĐẠT /health», nên vô tác dụng**
  Người dùng thấy gì: Công cụ kiểm của chính nhóm làm việc có thể báo đạt một ô trong khi máy chủ thử đã hỏng hoàn toàn. Người dùng cuối không bị ảnh hưởng.
  Căn cứ: Chỉ làm công cụ kiểm nội bộ kém chặt ở một ô, các ô chạy trước vẫn đo thật và sửa sau rẻ.
  file: `data-api/scripts/kiem-vercel-build.mjs`
  severity: medium
  Đề xuất: known-limits

- **Ô do-framework coi mọi lần vercel build đỏ là ĐẠT mà không ghim thông điệp**
  Người dùng thấy gì: Ô kiểm việc bỏ cấu hình khung có thể báo đạt dù build đỏ vì lý do khác như mạng hỏng. Người dùng cuối không thấy gì.
  Căn cứ: Chỉ làm một ô kiểm nội bộ kém chính xác, không ảnh hưởng bản chạy, chạy lại hay siết sau đều rẻ.
  file: `data-api/scripts/kiem-vercel-build.mjs`
  severity: medium
  Đề xuất: known-limits

- **Chú thích đầu tệp ghi «Three cells», trong khi tệp liệt kê năm ô và chạy tám ô**
  Người dùng thấy gì: Một dòng ghi chú trong công cụ kiểm nói sai số lượng ô kiểm; người đọc mã công khai có thể hiểu lệch đôi chút.
  Căn cứ: Chỉ là chữ chú thích, không ảnh hưởng hành vi nào và sửa lúc nào cũng được.
  file: `data-api/scripts/kiem-vercel-build.mjs`
  severity: low
  Đề xuất: wont-fix

- **Bỏ khối functions nhưng vẫn giữ api/[...route].ts: Vercel dựng thêm một hàm, và thước «một lối vào Hono» không bắt được**
  Người dùng thấy gì: Vercel có thể dựng thêm một hàm phụ ngoài lối vào chính; người dùng API không thấy khác biệt, chỉ tài liệu nói một hàm là hơi lệch.
  Căn cứ: Không làm sai kết quả cho người gọi API và không mất dữ liệu; dọn sau khi cho phép sửa phần api là được.
  file: `data-api/vercel.json`
  severity: low
  Đề xuất: known-limits

- **Ô do-mo: regex «ĐẠT /health» cũng khớp «KHÔNG ĐẠT /health», nên điều kiện «/health vẫn đạt» không kiểm gì**
  Người dùng thấy gì: Công cụ kiểm nội bộ có thể báo đạt dù máy chủ thử hỏng cả hai đường. Người dùng cuối không bị ảnh hưởng.
  Căn cứ: Chỉ làm công cụ kiểm kém chặt ở một ô, hậu quả nhẹ và sửa sau rẻ.
  file: `data-api/scripts/kiem-vercel-build.mjs`
  severity: low
  Đề xuất: known-limits

- **Mục Vercel của README chỉ bảo đặt DATABASE_URL, thiếu LISTING_KEY_SECRET; tin ngắn hạn sẽ trả 503 mà kiem-ban-chay.sh vẫn báo đạt**
  Người dùng thấy gì: Làm đúng hướng dẫn thì bản chạy lên được nhưng tin thuê ngắn hạn báo lỗi 503, trong khi lệnh kiểm vẫn báo đạt nên dễ bỏ sót.
  Căn cứ: Chỉ một nhóm đường bị lỗi tạm, không mất hay lộ dữ liệu, thêm biến cấu hình là hết; việc đặt biến cần lời riêng của Mạnh.
  file: `data-api/README.md`
  severity: low
  Đề xuất: known-limits

- **Assertion âm-tính-một-mình (hình 4): đối chứng dương của ô do-mo rỗng, regex /ĐẠT \/health/ khớp cả «KHÔNG ĐẠT /health»**
  Người dùng thấy gì: Công cụ kiểm nội bộ có thể báo đạt ở chế độ mở dù máy chủ thử đã chết. Người dùng cuối không thấy gì.
  Căn cứ: Chỉ làm một ô kiểm nội bộ yếu hơn tuyên bố, ô kiểm chạy trước vẫn xanh thật và sửa sau rẻ.
  file: `data-api/scripts/kiem-vercel-build.mjs`
  severity: low
  Đề xuất: known-limits

## Chưa adversarial-verify (refuter chết)

(không có)

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
