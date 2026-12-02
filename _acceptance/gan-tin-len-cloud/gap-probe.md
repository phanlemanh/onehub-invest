---
slug: gan-tin-len-cloud
at: 2026-12-01T07:47:50Z
verdict: findings
p0: 1
p1: 3
p2: 1
claims_input: ok
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | design | Dòng sổ bỏ cột status và ẩn tin xung đột ghi muc-tieu, kho_dao false, mà câu trích không quyết giữa ẩn và chở; lựa chọn nằm trong DDL cloud | Ký Hỏi-1 tưởng câu xung đột đã có quyết, sau PL37 cần nhãn «đang xung đột» thì phải xin DDL lần hai | Dòng chi-nguoi mới supersedes dòng cũ thành Hỏi trên thẻ | human-gate1: thành Hỏi-4 (supersedes d-20261201T074513Z-3), nháp theo khuyến nghị chở cờ xung_dot + xung_dot_muc; AC-1, AC-2, design §3 sửa theo nháp |
| P1 | contract | Không AC nào đo đóng tham chiếu UPI → registry_buildings và nút → asset_nodes; ô toà nghỉ không có Then | Tin trỏ toà đã gộp mang UPI cũ, cloud ghép ra NULL, PL37 hiện «có toà» không tên | Đếm mồ côi = 0 trên lược đồ cấy và DB thật, chiều đỏ cấy toà nghỉ | fixed: AC-2 thêm Then toà nghỉ + đóng tham chiếu; E2 và E8 thêm đếm mồ côi; AC-8 thêm vế dữ liệu thật |
| P1 | evals | Trục tin đọc từ ảnh (GT9) gán AC-4 mà GWT và E4 không có ca | Quên IMAGE_ONLY_ROWS khi rebase, dòng gắn tin ảnh lên cloud mồ côi, AC-9 lệch | Ca cấy tin ảnh, chiều đỏ bỏ mục | fixed: AC-4 thêm vế tin ảnh; E4 thêm ca và chiều đỏ; Notes ghi bắt buộc trước Cổng Bằng chứng |
| P1 | contract | Tập đếm và kiểu đếm (cộng dồn hay loại trừ) không thống nhất giữa design, AC-1, AC-9 | E1 so loại trừ với cộng dồn, đỏ giả; hoặc hai phía đếm hai tập | Một định nghĩa, một hàm đếm dùng chung E1, E8, E9 | fixed: AC-1 khai tập đếm chung (tập sync gửi) và hai kiểu đếm; E1, E8, E9 cùng hàm; design §2 ghi bảng VISIBLE chỉ để so audit |
| P2 | evals | Không ca hai bí danh cùng nguồn; đối chứng THU_TU_TEN so chuỗi hằng thay vì quan hệ | Toà hai bí danh S08 ra tên tuỳ thứ tự quét, lệch data-api | Ca cùng nguồn + so kết quả hai luật | fixed: AC-3, E3 thêm ca cùng nguồn (bí danh cũ nhất, bất biến thứ tự chèn) và so kết quả với hàm data-api; deferred: tie-break cùng nguồn ở data-api (properties.ts lấy dòng đầu, ngoài vùng) — ghi hàng việc phụ |
