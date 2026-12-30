---
slug: noi-can-vao-thang-bac
at: 2026-12-30T02:12:06Z
verdict: findings
p0: 0
p1: 5
p2: 0
---

Một lượt, tác tử context sạch, chỉ đọc bốn tệp hồ sơ và bài học các việc trước; không đọc mã, không chạy test, không DB. Các sửa sau lượt này chưa được soát lại.

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | contract, design | Số 38 chưa trừ tin có loại nhà do máy ghi tạm | Số thật nhỏ hơn hoặc bằng 0, người duyệt duyệt theo số sai | Đếm trước Cổng Phạm vi | fixed: đo 09:24 30/12, 0 trên 47 tin ghi tạm, vẫn 38 căn |
| P1 | contract AC-5, AC-7, AC-9, evals | Lệnh kiểm sau không có chiều đỏ lệch số; vế cloud và cách đếm dòng mục tiêu không có phép đo | Áp lệch mà báo xong; cách đếm đổi âm thầm | Chiều đỏ cho từng vế | fixed: E5, E9 thêm chiều đỏ và ca dữ liệu đổi giữa chừng; vế cloud chuyển về phần ngoài phạm vi |
| P1 | design §3, contract AC-5 | Báo cáo sau khi lùi không được định nghĩa | Báo cáo vẫn ghi đã nối cạnh số 0 | Thử lúc lùi và lúc áp lại | fixed: xét theo thân hàm đang chạy; E5 đo năm thời điểm |
| P1 | design §5, evals E8 | Hồ sơ đã ký bị chạm không có danh sách lệnh viết trước [chin-phep-do-cu-do-san#F1] | Gộp xong mới lộ phép đo cũ đỏ | Bảng hồ sơ và lệnh, quét chỗ gọi | fixed: 16 lệnh viết trước, 37 tệp gọi hàm có tên; hai phép đo còn nợ đã soát bằng đọc: một phải sửa, một không bị chạm |
| P1 | contract Context, decisions | Chỉ báo một số đổi trong khi có ba chỗ đổi; đổi nghĩa một dòng báo cáo mà để máy tự quyết | Người đọc hiểu nhầm số nhảy | Liệt kê mọi số đổi, hỏi người | fixed: Context nêu ba chỗ; giám sát phán việc đếm gì là cách làm, ghi ở mục máy đã quyết |
