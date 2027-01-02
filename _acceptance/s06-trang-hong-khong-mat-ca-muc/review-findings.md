# Review findings: s06-trang-hong-khong-mat-ca-muc (vòng 2)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **runtime-map chưa ghi mã thoát 4 (thu dở) của chotot-daily.sh (đã có trong sổ giới hạn, mục may-1)**
  Người dùng thấy gì: Khi lượt thu đêm bị dở, người trực tra bảng hướng dẫn vận hành không thấy trường hợp này và có thể đi tìm lỗi cơ sở dữ liệu không có thật.
  Căn cứ: Hậu quả nhẹ: không mất hay lộ dữ liệu, nhật ký vẫn ghi rõ lượt thu dở, và bổ sung tài liệu sau này rất rẻ.
  file: `scripts/chotot-daily.sh`
  severity: low
  Đề xuất: known-limits

- **chia() coi một lời gọi con trả 0 tin là hết danh sách: mất im lặng tin lành và chính tin hỏng, mục vẫn báo trọn (đã có trong sổ giới hạn, may-2)**
  Người dùng thấy gì: Nếu nguồn trả về danh sách trống đúng lúc đang đọc lại đoạn có tin hỏng, một số tin lành có thể bị thiếu trong lượt đó mà mục vẫn được báo là đủ.
  Căn cứ: Chưa thấy nguồn thật trả trống như vậy và hợp đồng đã chấp nhận không nhận ra được trường hợp này; nếu xảy ra thì thiếu ít tin và không có cảnh báo.
  file: `pipeline/lib/quet-muc-s06.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3 (đo tổng thay vì QUAN HỆ thứ tự): ca «mỗi lời gọi thêm đều nghỉ trước» chỉ đếm tổng số lần nghỉ**
  Người dùng thấy gì: Người dùng hiện không thấy khác gì; rủi ro là một lần sửa sau làm bộ thu gọi nguồn dồn dập mà phép kiểm không phát hiện, dễ bị nguồn chặn.
  Căn cứ: Đây là lỗ ở phép kiểm chứ chưa phải lỗi khi chạy, đã ghi trong sổ giới hạn và siết lại sau này rẻ.
  file: `pipeline/scripts/quet-muc-s06.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét LỚP nhưng chỉ có điểm-case): «đúng từng tin như bản trước vòng» chỉ so nội dung bản ghi tin[0]**
  Người dùng thấy gì: Người dùng hiện không thấy khác gì; rủi ro là một lần sửa sau làm sai nội dung tin ở các trang sau mà phép kiểm vẫn báo đạt.
  Căn cứ: Chưa có dữ liệu nào bị sai, điểm này đã ghi trong sổ giới hạn và mở rộng phép kiểm sau này rẻ.
  file: `pipeline/scripts/s06-thu-do-ca-luot.test.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 5 (tuyên quét LỚP nhưng chỉ có điểm-case): «403/429 ném qua» chỉ thử 429, không ca nào đưa mã 403 qua bộ quét**
  Người dùng thấy gì: Người dùng hiện không thấy khác gì; rủi ro là một lần sửa sau khiến bộ thu tiếp tục gọi khi nguồn đã từ chối truy cập mà phép kiểm không phát hiện.
  Căn cứ: Hành vi hiện tại chưa bị nêu là sai, điểm này đã ghi trong sổ giới hạn và thêm một ca kiểm sau này rẻ.
  file: `pipeline/scripts/quet-muc-s06.test.mjs`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
