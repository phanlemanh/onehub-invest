---
slug: thuoc-dang-den-invest-theo-nguon
at: 2026-11-29T22:40:00Z
verdict: findings
p0: 2
p1: 3
p2: 0
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | design | Dòng sổ chọn mẫu số của thước (tin đã hiện) ghi căn cứ mục-tiêu trích chú thích offers-public.ts; câu ấy định nghĩa «hiện» chứ không quyết mẫu số của thước Mạnh chốt | S03 ~2.400 bài/ngày có nhãn offer mà ~100 tin hiện; tin rơi khỏi VISIBLE làm p50 đẹp giả; cổng duyệt như thủ tục | Dòng sổ mới thành Hỏi ở Cổng Phạm vi; contract ghi AC đổi nếu chọn lối khác | human-gate1: dòng sổ mới (supersedes -4) thành Hỏi-1 chỉ-người, contract Coverage ghi AC-1, AC-4, AC-5 đổi ở lối khác |
| P0 | design | Bỏ coverage-scan trích AGENTS.md, câu ấy không quyết việc bỏ quét; bảng phủ ca thiếu chiều tin S03 nhiều bài, bài nhiều nhãn | Mốc đăng của tin gộp sai mà không eval nào chạm | Căn cứ mới; thêm chiều post_ids vào bảng phủ ca kèm số; E1 thêm tin hai bài | fixed: dòng sổ mới (supersedes -8) căn cứ một-lối; bảng phủ ca thêm hai chiều (296 · 658 tin; 0 bài hai nhãn); E1 và AC-1 thêm tin S03 hai bài |
| P1 | evals | E3 chỉ so hằng số, AC-3 hứa quan hệ tập tin đo bằng tập VISIBLE | SQL bỏ sót điều kiện khu, E3 vẫn xanh | So tập mã tin với vị từ app trên DB thử, mỗi điều kiện một tin vi phạm | fixed: E3 chuyển lên DB thử, so tập với chuỗi VISIBLE rút từ app; chiều đỏ bỏ area_id |
| P1 | evals | Log sync giả soạn tay, E2 không assert múi giờ mã run | Mã run hiểu sai múi giờ, chọn sai lượt cho mọi tin | E2 assert 0 ≤ xong − bat_dau ≤ 60′ trên log thật; fixture cắt từ log thật | fixed: E2 thêm quan hệ trên ≥ 50 lượt thật và chiều đỏ giờ VN; E1 dùng đoạn log thật dời giờ (đã kiểm: mã run là UTC) |
| P1 | evals | E9 ghim 26/11 mà chạy cửa sổ mặc định; không so n và thiếu mốc | Sau 03/12 E9 đỏ oan; khoá nối sai làm n tụt mà p50 vẫn trong biên | Hai lượt: mặc định và --ngay 26/11, so p50, n, thiếu mốc; hạn hiệu lực số nền | fixed: AC-9 và E9 tách hai lượt, so p50 và n ±10%, thiếu mốc ≤ 1%, số nền hiệu lực tới 07/12 |
