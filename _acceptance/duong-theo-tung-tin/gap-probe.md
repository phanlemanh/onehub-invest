---
slug: duong-theo-tung-tin
at: 2026-12-24T21:48:29Z
verdict: findings
p0: 0
p1: 7
p2: 0
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | design, contract AC-3, E5, Hỏi-2 | Cả lượt không có trần; số trên câu hỏi là kịch bản thuận, chưa tính lúc nhường và các bước 15 phút | Lượt trên máy thu dài hơn 5 phút, lượt kế bị bỏ, p50 vượt 10 mà mọi phép đo xanh | Mô phỏng lại với thời lượng máy thu, đồng bộ thường, chép trọn 03:00 | fixed: mô phỏng nhường, báo p50 khoảng 7, p90 9–13; AC-3 có trần cả lượt; AC-7 tách các bước 15 phút; Hỏi-2, Hỏi-3 viết lại |
| P1 | design, AC-7, AC-8, E9, E10 | Không nói các bước của lượt đêm sau bước model; cảnh báo lệch không loại tin có bài mới | Lượt đêm cầm danh sách cũ cho tin mới nghỉ; đêm nào cũng cảnh báo giả | Dừng lượt đêm sau model, chạy lượt nhanh, cho đi tiếp | fixed: đọc tệp lịch, sau model không bước nào dựng tin; ca chạy bộ thật ở E9; so trên cùng tập bài ở AC-8, E10 |
| P1 | E1, E2, E4 | Bên đối chứng không ghim phiên bản | Lỗi ở phần dùng chung có ở cả hai bên, phép so ra 0 khác | Đối chứng chạy từ cây trước vòng, in sha | fixed: ghim sha main trước vòng, thêm chiều đỏ cấy lỗi vào hàm dùng chung |
| P1 | design, AC-4, AC-6, E8 | Phần bị nhường không có nơi giữ | Lượt kế không có bài mới nên không gửi, tin chờ lượt thường | Lượt A bị nhường, lượt B không bài mới, cloud phải đủ | fixed: mỗi lượt so mọi tin S03 với sổ băm; ca ở E8 |
| P1 | design, AC-4, Coverage, E6 | Tin trỏ dòng cha chưa có trên cloud | Một tin làm cả lượt bị từ chối, lặp lại tới lượt thường | Ca tin trỏ cha chưa có cùng lượt với tin thường | fixed: chỉ khu vực có khoá ngoại; hoãn riêng phần ấy; trục Coverage và ca ở E6 |
| P1 | AC-9, E11 | Thước chính chấm bằng nhật ký tự cấy; tin kẹt không được đếm | Bộ đẩy ghi khác khuôn, thước bỏ qua mà vẫn xanh | Nhật ký do bộ đẩy thật ghi; cấy một tin kẹt | fixed: AC-9, E11; thêm hai tệp ghi vào paths |
| P1 | Hỏi-1, AC-5, E7 | Câu hỏi không nói có rút tin; tải nói thấp; chặn quá nửa tính từng lượt | Ba lượt liền mỗi lượt mất 40% mà không chặn | Số tin rút mỗi ngày; ca ba lượt liền | fixed: Hỏi-1 viết lại với 56 phút đọc và số tin rút; thêm trần rút 100 tin một lượt vào AC-5, E7 |
