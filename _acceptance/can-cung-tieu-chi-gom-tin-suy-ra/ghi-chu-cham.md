# Ghi chú cho lượt chấm CG22

- **E9 (bộ app_ui) chạy tách khỏi E6.** Chạy xong E6 rồi mới chạy E9, hoặc ngược lại; không chạy cùng lúc. Lý do: vòng 4 ở 9c745d2fc,
  E9 có một ca quá 120 giây khi chạy chung với E6; chạy riêng 6/6 đạt (GS chuyển lời M5.chấm-1, U2 chưa tự đọc nhật ký).
- **E6 đo tại một mốc giờ cố định**, lấy ngay sau bước chấm. Vì sao và ba chỗ yếu của cách đo cũ: dòng sổ d-20261203T072521Z-25.
- **E6 đỏ khi tập căn đổi giữa chừng**, khi danh sách đi trang có căn trùng hay không đủ số căn. Câu mô tả E6 trong evals.yaml vẫn viết
  «in riêng»; phép đo nay chặt hơn câu đó.
- **E1 đếm đủ mọi căn**: mỗi căn của tập độc lập phải được xét đúng hai chế độ.
