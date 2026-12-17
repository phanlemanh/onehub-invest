---
slug: data-api-co-ban-chay
at: 2026-12-07T23:12:00Z
verdict: findings
p0: 1
p1: 2
p2: 2
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | design | Dòng sổ d-20261207T230731Z-2 ghi căn cứ một-lối mà lối chết không nêu ràng buộc nào: ghim đủ phiên bản @vercel/node chỉ là thừa, bỏ preset cộng rewrite chỉ tốn thêm một tầng; lối khai lối vào tường minh vẫn sống. | Cổng Phạm vi duyệt vì tưởng chỉ có một cách sửa; sau này Vercel đổi thứ tự dò lối vào hoặc thêm tệp gốc nhập hono, production dựng nhầm tệp. | Dòng sổ mới supersedes d-2 nêu ràng buộc đo được, hoặc chuyển thành câu hỏi. | fixed: đo hai lối tại máy (ghim @vercel/node@37 đỏ ERESOLVE; @5.10.2 vẫn dựng index.func từ src/app theo preset; framework null cộng rewrite đỏ «No Output Directory named public» và route api một đoạn) — design §2, dòng sổ mới supersedes d-2; rủi ro luật dò có thước canh do-loi-vao |
| P1 | contract | Môi trường dựng thử và biến khi nạp hàm do máy tự viết, không đối chiếu cấu hình project thật (preset, Node, override, tên biến Production). | Máy xanh, sau gộp production đỏ vì override dashboard hay biến Production khác mặc định. | Ô đối chiếu cấu hình project thật với cấu hình dựng thử. | fixed: đo project thật 07/12 23:00Z (preset Hono, Node 24.x, không override, Production chỉ DATABASE_URL) ghi thành bảng design §1, AC-2 trỏ bảng; AC-6 bước (0) đo lại trước khi đẩy. Đối chiếu tự động trong lượt chấm không làm: cần đăng nhập Vercel ở máy chấm (M5 không có) |
| P1 | contract | AC-6 cho phép bỏ lùi khi chưa có bản Ready trước («khi có») trong khi Coverage tính vế lùi đã chạy thử. | Bản đầu Ready, kiểm xanh, bước lùi bỏ qua hợp lệ; vế «lùi đã chạy thử» đánh dấu xong mà lệnh lùi chưa từng chạy. | Đòi hai bản Ready, lùi, kiểm, gỡ lùi, kiểm. | fixed: AC-6 và E6 đòi bản A, dựng lại thành B (vercel redeploy), rollback về A, promote B, kiểm ở cả bốn bước; bỏ chữ «khi có» |
| P2 | evals | paths của E1 không phủ tệp gốc app/index/server nhập hono, là ứng viên lối vào đứng trước src/app. | PR sau thêm data-api/server.ts nhập hono, production đổi lối vào mà E1 không bị đánh cũ. | Thêm tệp gốc vào paths, thêm ô cấy server.ts. | fixed: paths E1 thêm data-api/*.{ts,js,mjs,cjs,mts,cts} và tsconfig.json; ô do-loi-vao cấy server.ts, thước đỏ «lối vào Hono phải là src/app.js, thấy server.js» |
| P2 | evals | AC-2 hứa version bằng API_VERSION nhưng expected E2 ghi cứng 0.2.0, lệnh kiểm không biết API_VERSION. | Nâng API_VERSION thì E2 đỏ oan; hoặc bản dựng trả version từ nguồn khác mà vẫn trùng 0.2.0. | Đọc API_VERSION từ src/app.ts, truyền làm kỳ vọng, ô đỏ khi lệch. | fixed: kiem-vercel-build đọc API_VERSION từ src/app.ts, kiem-ban-chay nhận phiên bản kỳ vọng; ô do-phien-ban đỏ «KHÔNG ĐẠT /health: version <v>, cần <v>-khac»; expected E2 bỏ chuỗi ghi cứng |
