# Ghi chú cho lượt chấm CG22

- **E9 (bộ app_ui) chạy tách khỏi E6.** Chạy xong E6 rồi mới chạy E9, hoặc ngược lại; không chạy cùng lúc. Lý do: vòng 4 ở 9c745d2fc,
  E9 có một ca quá 120 giây khi chạy chung với E6; chạy riêng 6/6 đạt (GS chuyển lời M5.chấm-1, U2 chưa tự đọc nhật ký).
- **E6 đo tại một mốc giờ cố định**, lấy ngay sau bước chấm. Vì sao và ba chỗ yếu của cách đo cũ: dòng sổ d-20261203T072521Z-25.
- **E6 đỏ khi tập căn đổi giữa chừng**, khi danh sách đi trang có căn trùng hay không đủ số căn. Câu mô tả E6 trong evals.yaml vẫn viết
  «in riêng»; phép đo nay chặt hơn câu đó.
- **E1 đếm đủ mọi căn**: mỗi căn của tập độc lập phải được xét đúng hai chế độ.

## Known limits phải có trong báo cáo và thẻ (góp ý ngoài phạm vi vòng 4, GS chuyển nguyên văn)

- «Phép thử «phá mã» của E5 nhận cả kết quả không có mã lỗi» — low — Căn cứ: Hậu quả nhẹ, chỉ ở lớp kiểm thử, người dùng không mất hay lộ
  dữ liệu, và siết lại sau rất rẻ.
- «Hình dạng 4 (không ghim thông điệp): đột biến AC-5 nhận bất kỳ lỗi nào, không ghim mã lỗi thiếu bảng» — low — Căn cứ: Hậu quả nhẹ và nằm
  ở lớp kiểm thử, người dùng không mất dữ liệu, siết lại sau rất rẻ.

Hai mục này cùng nói một chỗ: câu mô tả E5 trong evals.yaml hứa «đỏ ở ca (a) với thông điệp nêu mã lỗi», còn mẫu của test nhận cả kết quả
khác trước hàng mà không có mã lỗi.

Hai góp ý còn lại (E3 thiếu đột biến thứ tự sắp) đã sửa: thêm ca «CG22-AC-3 đột biến đổi thứ tự sắp (bỏ khoá mã căn)».
