---
slug: danh-ba-len-cloud-sua-dong-bo
at: 2026-12-16T21:58:00Z
verdict: findings
p0: 1
p1: 3
p2: 1
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | design | Dòng sổ d-6 để máy tự quyết nới bộ chặn mã nguồn ở cột tầng: miễn mọi mã dự án toàn chữ số (805/814 mã), ghi một-lối và kho_dao false, trong khi còn lối hẹp (chỉ miễn mã số có thể là số tầng thật). | Một mã dự án nguồn 4–6 chữ số rơi nhầm vào cột tầng; bộ soát cho qua; giá trị lên cloud và ra /v1/properties, rút lại không được. Cổng Phạm vi ký như sửa lỗi đếm. | Dòng sổ mới thay d-6 thành Hỏi cho Mạnh, kho_dao true, khuyến nghị miễn hẹp ≤ N chữ số; E5 thêm ca tang-so-dai có chiều đỏ. | human-gate1: dòng sổ mới (supersedes d-6) thành Hỏi-1 kho_dao true, khuyến nghị miễn hẹp ≤ N chữ số đo từ DB; AC-5, E5 (ca tang-so-ngan, tang-so-dai, hai chiều đỏ), design §4 đổi theo |
| P1 | evals | E2 chiều đỏ TRUNCATE dựa trên thứ tự sai (A đọc trước nên giữ khoá); ca người đọc tới giữa lúc làm tươi không có. | Bản hàm sau đổi về TRUNCATE mà E2 vẫn xanh; lượt sync tới giữa lúc làm tươi bị khoá suốt thời gian làm tươi. | Đảo thứ tự: B làm tươi trước, A đọc với lock_timeout 2s; chiều đỏ ghim chữ lock timeout và tên bảng. | fixed: làm tươi đổi sang dựng bảng _moi rồi đổi tên (giám sát phán); E2 có ca doc-trong-luc-dung (B chờ giữa pha dựng và pha đổi tên qua GUC thử, A đọc với lock_timeout 2s ra số cũ), ca doc-giu-bang, chiều đỏ TRUNCATE ghim lock timeout và tên bảng |
| P1 | design | Dòng d-2 ghi một-lối nhưng lối viết lại view cho nhanh (bản chiếu sống mỗi lượt) vẫn sống. | Cổng Phạm vi duyệt «trễ tới 20 giờ» như bắt buộc; Mạnh không được hỏi đánh đổi độ tươi với khối việc. | Đưa lối viết lại view vào Hỏi-2 làm lối khác kèm giá. | fixed: dòng sổ mới (supersedes d-5) Hỏi-2 có lối khác «viết lại thân view, bản chiếu sống» kèm giá; dòng thay d-2 nêu lựa chọn theo lối khuyên của Hỏi-2; design §Đánh đổi nêu lối này |
| P1 | evals | E10 đòi số chạy thử từ M5 mà inputs không có đầu ra thật của lượt E6. | ap.md chép số áp 16/12 hay số ước tay rồi gọi là số chạy thử; E10 vẫn PASS. | Thêm tệp nhật ký đầu ra E6 vào inputs, câu hỏi đòi mỗi số khớp một dòng. | fixed: E6 ghi evidence/do-sync-m5.txt (run id, giờ, máy); E10 thêm tệp này vào inputs, câu hỏi đòi mỗi số chạy thử khớp một dòng |
| P2 | evals | E6 nhân hệ số cố định 1,25, không hiệu chuẩn M5 với máy thu. | M5 nhanh hơn máy thu có tải; lần làm tươi đầu cộng lượt sync dài quá kỳ, hay pha đọc chạm trần. | Đo pha đọc các bảng FILL hiện có trên M5, so với tám lượt thật, lấy tỉ số làm hệ số. | fixed: hệ số máy = max(1,25; tỉ số pha đọc tám lượt thật trên pha đọc cùng bảng ở M5), áp cho tổng ước và số phút làm tươi; AC-6, E6, design §5 đổi theo |
