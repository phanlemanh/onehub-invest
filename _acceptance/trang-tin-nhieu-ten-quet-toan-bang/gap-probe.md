---
slug: trang-tin-nhieu-ten-quet-toan-bang
at: 2026-11-28T19:05:00Z
verdict: findings
p0: 0
p1: 4
p2: 1
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | contract, evals, design | Chỉ soát nhieuTen trong một tệp, chưa chứng câu chậm cloud đến từ đúng hai hàm | Một chỗ khác vẫn gom trọn bảng sau gộp, cloud vẫn chồng đống | Tìm mọi chỗ sinh nhieu_ten ở app, data-api, agent; chiều đỏ cấy tệp ngoài | fixed: grep cả kho 28/11 — một nơi sinh duy nhất (design §1); AC-4(a) soát app/src, data-api/src, agent/src kèm ô cấy tệp ngoài; câu cloud mở đầu WITH nhieu_ten khớp đúng hai hàm (danh sách mở đầu WITH khoa) |
| P1 | contract | «Xong» dựa GS đo lại mà không ngưỡng, không kiểm triển khai, sync-cloud | Đóng hàng khi số chưa khỏi hoặc bản chạy chưa có mã mới | Bốn số sau triển khai (a)-(d) | fixed: thêm mục Đường đo sau gộp + triển khai với bốn ngưỡng (a)-(d), GS đo trên bản chạy thật — không thuộc S4 trên M5 vì M5 không gọi cloud |
| P1 | contract, evals | Chỉ so hai cờ, không ghim tập tin so sánh và thứ tự giữ nguyên so cây nền | Viết lại thành khoa + LIMIT đổi tập kết quả mà AC-2 vẫn xanh | Khớp sâu đầu ra cây nền và cây mới trên ≥ 12 tin, chiều đỏ đảo thứ tự | fixed: AC-2 thêm khớp sâu với cây 8061db367 trên ≥ 12 tin; eval E2b probe khop-nen.mjs có ô đảo thứ tự trong khoa |
| P1 | contract | Ô ma trận chưa rõ theo tin được xem hay phần tử trả về; ô rỗng-NULL tin so sánh rỗng; đột biến khoa có thể xanh | AC-2 không đạt được hoặc xanh rỗng; E3 fail do ma trận | Ma trận theo phần tử, ô nhiều tên đòi phần tử có < 2 tên trong tập trả về, cặp tin cấy | fixed: AC-2 định nghĩa ô theo PHẦN TỬ trả về; ô nhiều tên đòi phần tử < 2 tên trong tập nhưng ≥ 2 trên trọn bảng; cặp tin cấy đưa tin seller_ref rỗng vào tin so sánh; AC-3 nêu vì sao đột biến khoa phải đỏ |
| P2 | contract, evals | Ngưỡng < 1000 ms không phân biệt trước/sau trên M5; work_mem M5 không đại diện cloud | Bản sửa nửa vời vẫn qua; Cổng Phạm vi duyệt bằng số không chứng gì | Ngưỡng tương đối, lượt work_mem 4MB, kiểu sort | fixed: AC-1 đòi dòng vào gom nhóm sau ≤ 0,3 × trước, thời gian ≤ 0,5 × trước, lượt SET LOCAL work_mem 4MB với sort không external; chạy chồng 8 câu: deferred — nằm ở đường đo cloud (c) |
