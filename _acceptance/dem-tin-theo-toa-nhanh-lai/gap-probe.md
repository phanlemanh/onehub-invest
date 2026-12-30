---
slug: dem-tin-theo-toa-nhanh-lai
at: 2026-12-27T10:57:49Z
verdict: findings
p0: 1
p1: 6
p2: 7
---

Một lượt, tác tử context sạch, đọc hồ sơ, migration, bộ kiểm data-api và phép đo của các hồ sơ liên quan; không chạy test, không DB. Máy soạn kiểm lại các
điểm nặng trên mã trước khi sửa. Các sửa sau lượt này chưa được soát lại.

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | evals E2 | Ba trong năm lượt phá không thể đỏ, vì bước gắn tin đã chặn trước câu đếm | Phép đo không bao giờ đạt, hoặc bị nới cho đạt | Dữ liệu giả vi phạm từng điều kiện | fixed: E2 dùng ba bảng giả |
| P1 | contract bảng phủ | Ca toà đã ngừng xanh dù bỏ luật bản chiếu | Tưởng câu đếm có canh, thật ra bước trước canh | Ghi rõ chỗ chặn | fixed: thêm cột «Chỗ chặn» |
| P1 | evals E7 | So tệp lùi với chính nó, vì DB trống đã có 190 | Tệp lùi sai mà vẫn xanh | Mốc dựng từ thư mục bỏ 190 | fixed |
| P1 | contract Coverage | Hai phép đo đã ký so nguyên văn câu cũ | Ghim lại hai hồ sơ ấy sau 190 thì dừng | Quét tên câu đếm | fixed: khai ở Coverage và Out of scope |
| P1 | rang/do-view.mjs | Không đo câu mã băm | Câu ấy chậm thì bộ kiểm API vẫn kẹt sau 190 | Đo đủ ba câu còn lại | fixed |
| P1 | rang/do-view.mjs | Cộng trần quá khe 40 phút; chạy song song làm nhiễu số | Hết khe mà chưa có số nào dùng được | Câu mới đo trước, một mình | fixed: viết lại |
| P1 | contract AC-4 | Lượt làm tươi không có ngưỡng | Không nhanh hơn mà vẫn đạt | Mức giảm tối thiểu | fixed: thêm mức, điền sau lượt đo |
| P2 | design | Nguyên nhân chậm đã có ghi chép trong kho | Đo lại từ đầu điều đã biết | Dẫn nguồn | fixed |
| P2 | evals E3 | Chưa đo cách đọc lọc theo toà | Đọc vài toà lại chậm hơn trước | Đọc lọc ba toà | fixed |
| P2 | design | Hai phương án dùng chung phần gắn tin | Phần ấy chậm thì cả hai hỏng | Đo riêng từng phần | fixed |
| P2 | rang/do-view.mjs | Nhãn số đếm rộng hơn ca | Điền sai số vào bảng phủ | Đổi nhãn, chỉ đếm tin đang rao | fixed |
| P2 | design | Áp có thể chờ và chặn lượt làm tươi | Câu đếm bị khoá tới 18 phút | lock_timeout, lệnh kiểm ngay | fixed: AC-8 |
| P2 | contract AC-6 | Câu chữ rộng hơn phép so | Tưởng cả lược đồ mẫu đã được so | Ghi giới hạn | fixed |
| P2 | evals E7 | Chưa kiểm câu chú thích khi lùi | Lùi không trọn | So chú thích | fixed |
