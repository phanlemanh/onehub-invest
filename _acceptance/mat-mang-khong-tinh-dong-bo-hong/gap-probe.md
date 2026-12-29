---
slug: mat-mang-khong-tinh-dong-bo-hong
at: 2026-12-29T13:36:14Z
verdict: findings
p0: 2
p1: 3
p2: 0
---

Một lượt, tác tử context sạch, chỉ đọc hồ sơ và bài học từ hồ sơ khác, không đọc mã. Máy soạn đối chiếu ba điểm phụ thuộc mã với `origin/main` 31eda2287 và nhánh PL22 trước khi sửa. Các sửa sau lượt này chưa được soát lại.

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | contract, evals | Vi phạm đã thấy có thể bị lỗi mạng của câu sau che mất; AC-5 và E5 nói trái nhau | Bảng bị mở quyền đọc công khai, cả ba lần đều thấy rồi câu sau hỏng: lượt chỉ báo cloud lỗi, không cờ | Ca «vi phạm rồi câu sau hỏng mãi» phải nêu tên bảng, chạy đúng một lần | fixed: đối chiếu mã thấy leakGate làm mất danh sách thật; AC-5, thiết kế §5.4, bảng §4, E5 bảy ca, E9a |
| P0 | decisions | Ba lựa chọn máy quyết mà câu trích không đủ; câu hỏi cho người không nêu giá của ca đã ghi mà chưa soát được | Người duyệt tưởng chỉ duyệt chuyện mất mạng | Tách thành câu hỏi riêng, mỗi câu một giá | fixed: hai câu hỏi riêng cho AC-9 và AC-4; căn cứ mới cho ba dòng còn lại; Notes thêm hai cái giá |
| P1 | evals, design | Phép ranh giới thiếu tệp lộ trình và tệp máy sinh; ba cách gọi mốc so khác nhau [d-20261229T093426Z-30] | Lấy main có PL22 là phép đo đỏ dù mã đúng | Một mốc chung, cập nhật khi lấy main; ca đối chứng | fixed: design §7, đầu evals, E9a |
| P1 | contract, evals | PL22 không nằm trong danh sách phép đo đã ký phải giữ | Ca đã ký của PL22 đỏ trên main sau khi gộp | Thêm PL22 vào AC-9, E9c | fixed: AC-7, AC-9, E7, E9c. Đối chiếu: hợp đồng PL22 không có câu về cờ, ca của nó cấy lỗi không rõ loại nên vẫn xanh |
| P1 | contract, evals | Câu soát bị cơ sở dữ liệu cắt vì quá hạn rơi vào hai luật trái nhau | Cloud quá tải mà lượt kế lại chép trọn | Ô riêng cho 57014, hai ca riêng | fixed: định nghĩa «không được trả lời kịp», AC-6, bảng §4, E6 bốn ca |
