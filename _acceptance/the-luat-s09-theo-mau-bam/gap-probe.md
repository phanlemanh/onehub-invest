---
slug: the-luat-s09-theo-mau-bam
at: 2026-11-29T04:52:36Z
verdict: findings
p0: 1
p1: 2
p2: 2
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | design | Dòng sổ d-20261129T045011Z-3 (đường CLI, bỏ nút /ops/review) ghi máy quyết theo câu trích của S16, câu ấy không quyết cho S09 | Mạnh ký tưởng đường CLI cho S09 đã có lời mình | Đổi thành câu chỉ-người có khuyến nghị và lối khác | human-gate1: thành Hỏi-3 (dòng sổ mới supersedes d-20261129T045011Z-3), contract có mục Câu hỏi |
| P1 | contract | Hỏi-1, Hỏi-2 nháp theo khuyến nghị nhưng contract không liệt câu hỏi và bảng lối khác → AC đổi | Mạnh chọn lối khác mà AC-2, AC-4, E2, E4 không đổi theo | Mục câu hỏi trỏ sổ, kèm bảng lối → AC | fixed: thêm mục «Câu hỏi cho Cổng Phạm vi» (Hỏi-1..3) kèm cột lối khác → AC đổi; Notes sửa câu làn V |
| P1 | contract | Ca sau --dao: dựng lại bị khoá item_id chặn thẻ, --ap cùng băm ra khongDoi, cặp mắc kẹt | Đảo một luật rồi không còn thẻ nào để duyệt lại | Ghim kết cục ca đảo → dựng → áp | fixed: AC-3 ghim thẻ về pending khi đảo, 0 thẻ trùng băm, --ap sau đảo tạo luật mới (khongDoi chỉ với luật chưa đảo); E3 thêm assert và đột biến |
| P2 | evals | E3 đo «nút giữ» bằng số dòng asset_nodes thay vì quan hệ từng cặp | --dao đặt asset_node_id NULL mà E3 vẫn xanh | So từng cặp (du_an, node) trước/sau | fixed: E3 so tập (source_project_id, asset_node_id) từng dòng, đột biến NULL phải đỏ |
| P2 | evals | E2 dựng luật bằng fixture tay, không round-trip từ bên ghi --ap | Khuôn mau_bam bên ghi lệch bên đọc mà E2 xanh | E2 tạo luật bằng apTheLuat rồi dựng lại | fixed: E2 sinh luật bằng apTheLuat, áp rồi dựng lại assert 0 thẻ mới |
