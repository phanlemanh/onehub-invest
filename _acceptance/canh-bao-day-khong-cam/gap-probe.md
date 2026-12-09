---
slug: canh-bao-day-khong-cam
at: 2026-12-01T13:10:45Z
verdict: findings
p0: 0
p1: 2
p2: 3
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | design | Thuật toán chiếm khoá cũ (dời tệp rồi so inode) không xử nhánh linkSync gặp EEXIST và để tên dời mồ côi; căn cứ «mkdir không có trong node:fs» của dòng sổ sai | Ba lượt: A, B cùng thấy khoá cũ; B chiếm và giữ khoá mới; A dời khoá của B; C mở wx; A link trả gặp EEXIST → B và C cùng giữ, khoá B mồ côi ở tên dời | Ca xen kẽ tất định ba bên trong E5, ghim «ba lượt: hai lượt cùng giữ khoá» | fixed: đổi thuật toán sang khoá chiếm .chiem, không dời khoá người khác (design, AC-5b, E5b); dòng sổ mới supersedes căn cứ cũ, sửa căn cứ lối mkdir |
| P1 | evals | E2(a) ghim LỖI GHI TRẠNG THÁI ENOTDIR trong khi mkdir trên đường là tệp trả EEXIST | Bản cài đúng design báo EEXIST ở bước ghi, E2(a) đỏ oan, tốn một vòng chấm | Mã chờ đợi khớp design trước Cổng Phạm vi | fixed: design ghi ghiTrangThai bỏ qua lỗi mkdir để writeFileSync trả mã gốc ENOTDIR; E2 giữ ENOTDIR |
| P2 | evals | E4 đo ô biên 15′00″ mà không tiêm đồng hồ | Vài ms trôi làm tuổi lớn hơn 900000, bản sửa '>' vẫn xanh, chiều đỏ không đỏ | Tiêm bayMs, đặt mtime đúng bayMs − 900000 | fixed: layKhoa nhận bayMs; E4 gọi thẳng layKhoa ở hai ô biên, đầu-cuối qua chayLuot ở 20′ |
| P2 | evals | Thông điệp ghim chiều đỏ E1 mâu thuẫn hành vi mới (ENOENT rơi nhánh lỗi, vẫn gửi) | Bỏ mkdir → lượt vẫn gửi 1 lần, mã 5; thông điệp «0 lời gọi» không xuất hiện | Assert mã 0 và không LỖI KHOÁ trước assert đếm | fixed: E1 ghim «LỖI KHOÁ ENOENT, mã 5 thay vì tự tạo, mã 0», assert mã đứng trước |
| P2 | evals | E5(b) đếm lời gọi mở cũng xanh khi không có khoá nhờ khử trùng | Bản sửa bỏ khoá vẫn 20/20 xanh khi hai tiến trình nối đuôi | Đo quan hệ khoá, không đo khử trùng | fixed: gh giả chậm 400 ms cho mọi lời gọi để hai lượt chắc chồng; đếm đúng 1 tiến trình in «lượt trước còn chạy» mỗi cặp; đối chứng bản sao không khoá phải đỏ |
