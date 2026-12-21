## Trong hợp đồng

(không có)

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Tin mới sinh ở lượt GT6 bật có dòng new_listing mang giá bài MỚI NHẤT tại first_seen, mâu thuẫn với chuỗi price_change theo bài**
  Người dùng thấy gì: Với tin mới sinh khi bật tính năng, lịch sử giá có thể ghi «rao lần đầu giá mới» rồi lại «đổi từ giá cũ sang giá mới». Chuỗi đọc ra tự mâu thuẫn và có thể làm lệch việc xếp căn theo số mốc giá.
  Căn cứ: Chỉ ảnh hưởng dữ liệu lịch sử trên máy thu, chưa lên cổng, và tính năng còn đang chờ bật, nên ghi lại làm hạn chế đã biết rồi sửa ở việc sau.
  file: `pipeline/transform-zalo.mjs`
  severity: medium
  Đề xuất: known-limits

- **Biến phiên tắt trigger 059 cho cả giao dịch nạp S03: lần đổi price_vnd không nằm trong chuỗi bài thì mất lịch sử**
  Người dùng thấy gì: Khi giá một tin đổi vì lý do không phải bài mới (đọc lại bài ra giá khác), lịch sử giá có thể không ghi lần đổi đó mà không báo.
  Căn cứ: Hiếm gặp, chỉ thiếu một dòng lịch sử chứ không sai giá hiện hành, và chạy lại lượt nạp không khôi phục được nên cần ghi rõ để người dùng biết.
  file: `pipeline/transform-zalo.mjs`
  severity: medium
  Đề xuất: known-limits

- **Tắt GT6 sau khi đã bật: ba cột tín hiệu giữ giá trị cũ trong khi price_vnd quay về giá bài đầu**
  Người dùng thấy gì: Nếu tắt tính năng sau khi đã bật, một số tin còn giữ dấu hiệu tăng giảm giá cũ không khớp với giá đang hiện.
  Căn cứ: Hiện chưa có chỗ nào đọc ba cột này và chúng không lên cloud, nên chưa ai thấy sai; chỉ cần nhớ khi mở màn dùng tín hiệu giá.
  file: `pipeline/transform-zalo.mjs`
  severity: low
  Đề xuất: known-limits

- **Tệp lùi đặt tên lệch khuôn đang có trong db/migrations/lui/**
  Người dùng thấy gì: Tên tệp lùi giống tên tệp tiến nên người vận hành có thể gõ nhầm khi cần lùi.
  Căn cứ: Chỉ là chuyện đặt tên, không ảnh hưởng dữ liệu người dùng, đổi tên sau rất rẻ nếu muốn.
  file: `db/migrations/lui/176_doi_gia_cung_can.sql`
  severity: low
  Đề xuất: wont-fix

- **Lượt GT6 bật tắt trigger 059 cho cả giao dịch: đổi price_vnd không nằm trong chuỗi theo bài thì mất lịch sử mà không báo**
  Người dùng thấy gì: Khi một bài rời tin hoặc bộ đọc đổi phiên làm giá tin đổi, lịch sử giá không có dòng nào và lượt nạp không cảnh báo.
  Căn cứ: Giá hiện hành vẫn đúng, chỉ thiếu dấu vết lần đổi, và trường hợp này hiếm nên ghi lại làm hạn chế đã biết.
  file: `pipeline/transform-zalo.mjs`
  severity: medium
  Đề xuất: known-limits

- **Dòng new_listing của tin mới ghi giá bài MỚI NHẤT lúc first_seen, mâu thuẫn với chuỗi price_change bắt đầu từ giá bài đầu**
  Người dùng thấy gì: Lịch sử giá của tin mới có thể ghi giá rao lần đầu bằng giá mới nhất thay vì giá bài đầu, nên chuỗi đọc ra tự mâu thuẫn.
  Căn cứ: Chỉ làm lệch lịch sử và phép đếm mốc giá trên máy thu, người dùng chưa thấy, và sửa được ở việc sau mà không mất dữ liệu gốc.
  file: `pipeline/lib/lich-su-gia.mjs`
  severity: medium
  Đề xuất: known-limits

- **ON CONFLICT DO NOTHING giữ dòng lịch sử cũ khi chuỗi giá của bài đã có khoá thay đổi**
  Người dùng thấy gì: Khi một bài đến muộn chen vào giữa chuỗi giá, một dòng lịch sử có thể giữ giá «từ» cũ sai và không ai biết.
  Căn cứ: Chỉ xảy ra với bài đến muộn, giá hiện hành vẫn đúng, nhưng lịch sử sai âm thầm nên cần ghi rõ.
  file: `pipeline/lib/lich-su-gia.mjs`
  severity: medium
  Đề xuất: known-limits

- **Bật gom hai tầng (kể cả khi GT6 tắt) thì giá/m² ghi trong bài bị thay bằng giá chia diện tích**
  Người dùng thấy gì: Giá trên mỗi m² ghi trong bài (ví dụ 45 triệu) có thể bị thay bằng số tính lại từ giá tổng chia diện tích, lệch vài phần trăm, ảnh hưởng xếp hạng giá.
  Căn cứ: Lệch nhỏ, không mất dữ liệu gốc vì bài vẫn còn, và chỉ khi bật gom hai tầng nên chấp nhận và ghi lại.
  file: `pipeline/lib/lich-su-gia.mjs`
  severity: medium
  Đề xuất: known-limits

- **Tắt công tắc GT6 sau khi đã bật để lại ba cột tín hiệu cũ, lệch với price_vnd**
  Người dùng thấy gì: Sau khi tắt tính năng, một số tin vẫn mang dấu hiệu đổi giá cũ không khớp với giá đang hiện.
  Căn cứ: Chưa có nơi nào đọc các cột này nên chưa gây sai cho người dùng, chỉ cần xử lý khi làm màn dùng tín hiệu giá.
  file: `pipeline/transform-zalo.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét LỚP nhưng chỉ có điểm-case): ma trận AC-2 theo lớp mã thiếu lớp `ma-tin` dù lớp này nằm trong MA_DAY_DU**
  Người dùng thấy gì: Bộ kiểm chưa thử riêng lớp mã dạng ABCD12345, nên nếu lớp này gom sai thì kiểm tự động chưa bắt được.
  Căn cứ: Lớp này chỉ có 20 tin trên dữ liệu thật và đã được kiểm gián tiếp, nên rủi ro thấp và thêm ô kiểm sau rất rẻ.
  file: `pipeline/scripts/gom-tin-doi-gia.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4 (assertion âm-tính-một-mình): ca «tin không mã đầy đủ giữ nguyên object GT5» chỉ dùng every(), không có đối chứng dương về số tin**
  Người dùng thấy gì: Một ca kiểm tự động có thể vẫn xanh dù gom làm rơi mất tin, nên lỗi kiểu đó có thể lọt.
  Căn cứ: Chỉ là độ chặt của bài kiểm, không ảnh hưởng dữ liệu người dùng, và các ca khác đã đếm số tin nên chấp nhận.
  file: `pipeline/scripts/gom-tin-doi-gia.test.mjs`
  severity: low
  Đề xuất: wont-fix

## Chưa adversarial-verify (refuter chết)

(không có)

⚠ Cụm ngoài vùng phủ: 2/11 lỗi rơi vào file không bộ đo nào phủ (pipeline/scripts/gom-tin-doi-gia.test.mjs) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
