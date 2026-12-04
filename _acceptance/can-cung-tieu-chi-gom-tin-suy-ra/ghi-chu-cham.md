# Ghi chú cho lượt chấm CG22

- **E9 (bộ app_ui) chạy tách khỏi E6.** Chạy xong E6 rồi mới chạy E9, hoặc ngược lại; không chạy cùng lúc. Lý do: vòng 4 ở 9c745d2fc,
  E9 có một ca quá 120 giây khi chạy chung với E6; chạy riêng 6/6 đạt (GS chuyển lời M5.chấm-1, U2 chưa tự đọc nhật ký).
- **E6 đo tại một mốc giờ cố định**, lấy ngay sau bước chấm. Vì sao và ba chỗ yếu của cách đo cũ: dòng sổ d-20261203T072521Z-25.
- **E6 đỏ khi tập căn đổi giữa chừng**, khi danh sách đi trang có căn trùng hay không đủ số căn. Câu mô tả E6 trong evals.yaml vẫn viết
  «in riêng»; phép đo nay chặt hơn câu đó.
- **E1 đếm đủ mọi căn**: mỗi căn của tập độc lập phải được xét đúng hai chế độ.

## Known limits phải có trong báo cáo và thẻ

- E5: test ghim mã lỗi 25P02 chứ không phải mã gốc 42P01 (thiếu bảng). App chạy thêm một câu ngay sau lỗi, trong cùng giao dịch của ca,
  nên mã gốc bị che. Ca kiểm riêng rằng bảng offer_inferred_price_range vắng trong DB của ca. Nguồn: M5.chấm-1 chạy ở 12ddd4251, GS chuyển.

## Góp ý ngoài phạm vi vòng 4 (GS chuyển nguyên văn) và cách xử

1. «Phép thử «phá mã» của E3 khác với điều evals.yaml đã khai» — medium — đã sửa: thêm ca «CG22-AC-3 đột biến đổi thứ tự sắp».
2. «Phép thử «phá mã» của E5 nhận cả kết quả không có mã lỗi» — low — đã sửa: ghim đúng thông điệp và mã 25P02.
3. «Hình dạng 5 (chỉ có điểm-case): AC-3 hứa so cả thứ tự, nhưng đột biến thứ tự trong E3 không có trong tệp test» — medium — đã sửa cùng mục 1.
4. «Hình dạng 4 (không ghim thông điệp): đột biến AC-5 nhận bất kỳ lỗi nào, không ghim mã lỗi thiếu bảng» — low — đã sửa một phần: ghim 25P02
   kèm phép kiểm bảng vắng; không ghim được 42P01, xem Known limits.

## Thẻ vòng 5 phải nói về suite

- Liệt kê từng suite: đã chạy hay bị bỏ qua, và vì sao bỏ qua. Không gộp «thoát 0» của lệnh bọc thành «đạt».
- Vòng 3 ở 186744ce7 chỉ chạy 6/8 suite (`agent`, `pipeline_that` bị bỏ qua): xem mục Đính chính trong cham-m5-0212.md.
