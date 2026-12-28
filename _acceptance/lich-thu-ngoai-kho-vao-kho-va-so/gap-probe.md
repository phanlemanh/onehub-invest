---
slug: lich-thu-ngoai-kho-vao-kho-va-so
at: 2026-12-26T00:49:06Z
verdict: findings
p0: 0
p1: 3
p2: 2
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | contract AC-1, evals E1, E2, E5 | Rào «lượt trước còn chạy» của S09, S10 không bao giờ chạy; mọi phép đo che nó bằng pgrep giả | Có người chạy tay S10 đúng giờ lịch: tệp bọc không bỏ lượt như hợp đồng viết | Chạy bản cũ với pgrep thật khi có tiến trình mang đúng đối số | fixed: bỏ rào chết, khoá của bộ thu vẫn chặn; E1 chạy với pgrep thật và hai tiến trình như vậy; hợp đồng nói rõ |
| P1 | contract AC-2, đường đo | Bản thu rỗng mà bộ thu thoát 0 thì sổ ghi «ok» | Trang đầu S10 không ra dự án nào: 0 item, DB có một bản 0 dòng, không ai biết | Hai ca bản rỗng với bộ nạp thật; đường đo đếm dòng | fixed: bước nạp từ chối bản rỗng, mã 65; ca LNK-2; đường đo so số dòng với bản trước |
| P1 | ap-may-thu.md bước 5 | Lệnh kiểm sau thoát 1 dù áp đúng | Người áp thấy đỏ rồi lùi oan | Đọc mã của lệnh kiểm | fixed: tách hai mốc, đặt biến DB, ghi rõ khi nào mã 1 là bình thường |
| P2 | evals E5 | Mẫu bản thu khác khuôn lượt theo lịch | Bộ lọc khoá của S09 không bao giờ chạy trong phép đo | Mẫu v16 quy-can, S10 v4, ca khoá lạ | fixed: đổi mẫu, thêm ca khoá lạ |
| P2 | contract AC-5, evals E10 | Mất vế «không mang tên nguồn thật» của hàng | Chú thích ghi tên nguồn bằng chữ thường vẫn xanh | Dò theo danh sách tên của sổ nguồn, có bản cấy | fixed: thêm vế vào AC-5, ca dò trong E2 |
