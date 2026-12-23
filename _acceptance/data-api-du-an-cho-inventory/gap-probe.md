---
slug: data-api-du-an-cho-inventory
at: 2026-12-21T13:59:27Z
verdict: findings
p0: 1
p1: 4
p2: 1
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | design | Giờ đổi lấy từ sổ còn giá trị trả ra nối từ bảng hồ sơ và toà đồng bộ riêng, hai nguồn lệch nhịp. | Hồ sơ đi A→B→A giữa hai lượt làm tươi; Inventory nhận B kèm giờ cũ rồi giữ B mãi. | Diễn lại chuỗi A→B→A với một lần chép bảng ở giữa, so với lần đọc trọn mới của API. | fixed: mọi trường có tính vào giờ đổi nằm trong dòng sổ, chỉ sáu trường giá và quỹ căn còn nối; giờ và dòng đọc cùng một câu lệnh, cùng mục đệm (AC-6, AC-7, E9, E10) |
| P1 | design | Mã giao ra khi triển khai trước (chặng A) có thể không vào sổ. | Dự án hết tin rao trước lần làm tươi đầu; mã Inventory đã lưu trả «không có». | So sổ và API với bản chụp mã của chặng A, 0 mã mất. | fixed: chụp mã hai lần, đưa vào sổ ở lần đầu (AC-1, AC-10, E4, E15); giới hạn còn lại ghi ở design và ở Hỏi-3 |
| P1 | evals | Đổi dự án nhận hay slug không làm đổi giờ, và phép đo bỏ qua cả hai. | A gộp vào B, sau đó B gộp vào C; Inventory vẫn trỏ A sang B. | Ca gộp nối chuỗi: dòng A giữ trạng thái, đổi dự án nhận, đổi giờ. | fixed: AC-3 thêm slug và dự án nhận; E2, E10 thêm ca nối chuỗi |
| P1 | design | Không có phanh khi nhiều dự án cùng rời trạng thái đang dùng. | Lượt đọc hụt danh bạ làm hàng trăm dự án thành ngừng; Inventory gỡ hàng loạt khỏi ô chọn. | 21 dự án cùng rời thì không ghi, 20 dự án thì ghi. | fixed: phanh 20 dự án mỗi lượt, tập nút rỗng thì dừng (AC-2, E1) |
| P1 | decisions | Máy tự quyết việc giờ đổi không tính giá và quỹ căn, và kiểu trả lời khi tra mã đã gộp, bằng câu trích không quyết được. | Inventory lưu cả giá, phần đổi không báo khi giá đổi; người duyệt không được hỏi. | Mỗi lựa chọn có lối khác còn sống phải là câu hỏi hoặc có căn cứ quyết được. | fixed: việc không tính giá thành Hỏi-4; tra mã đã gộp đổi về nếp 404 MERGED của căn hiện có; dòng «hết tin vẫn đang dùng» ghi lại căn cứ |
| P2 | evals | Cách dùng mốc giờ và việc tìm bằng tên cũ không có phép đo. | Tài liệu ghi chung chung, Inventory dùng đồng hồ của mình và sót dòng; gõ tên cũ không ra dự án. | Tài liệu nêu đủ ba ý, bỏ ý nào thì đỏ; đổi tên rồi tìm bằng tên cũ. | fixed: AC-4, AC-9, E9, E12 |
