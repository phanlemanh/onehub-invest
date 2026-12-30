---
slug: sua-phep-do-e11
at: 2026-12-29T04:43:05Z
verdict: findings
p0: 2
p1: 3
p2: 0
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | decisions 3, contract AC-1 | Sổ chỉ loại lối «đòi bản chép trống», không nêu lối xoá riêng dòng của ngày đang đo | E11 xoá sạch dòng của C2 nên trạng thái thật từ 29/12 không bao giờ được đo; người duyệt tưởng đã đo trên DB có số thật | Giữ dòng ngày trước, đòi chúng không đổi | fixed: E11 chỉ xoá dòng của ngày đang đo; AC-1, E1, design §2 và dòng sổ mới thay dòng 3 |
| P0 | decisions 4 | Câu trích Ngoài-5 chỉ nói E11 có lỗ, không quyết cách vá; không nêu lối khác và giá | Máy tự chọn cách vá một phép đo đã ký bằng câu trích chỉ liên quan | Nêu lối khác, lý do loại, giá | fixed: dòng sổ mới thay dòng 4, nêu hai lối bị loại và giá bốn lượt; cách làm cũng nằm trong câu hỏi ở cổng |
| P1 | E4 | Chỉ xử lý ca đã nằm trong main, không xử lý nhánh của việc khác sau khi gộp | Việc sau sửa tệp test của C2, E4 chạy lại trên nhánh ấy và đỏ dù không ai sai | Ca thử nhánh giả tách sau khi gộp | fixed: điểm tách đã chứa hồ sơ này thì chuyển chế độ; E4 có ca thử |
| P1 | E3 | Không nói hai dòng dựng cây lấy từ đâu; vế «đo được mà lệch vẫn ở mục đã biết» không có chiều đỏ | Hai dòng bị gỡ sau 05/01 thì không dựng được cây «còn cả hai», E3 gãy | Ghim nội dung ở một commit; thêm chiều đỏ | fixed: lấy từ commit 80a754b1d, thêm lượt trên cây đã gỡ hai dòng và chiều đỏ |
| P1 | design §2, E1, E2 | Ngày và tuần không chốt một lần; số lượt lệch giữa E1 và E2 | Lượt vắt qua nửa đêm thì phép «ghi lại» đỏ dù mã đúng | Chốt ngày, tuần, múi giờ; thông điệp riêng | fixed: chốt kỳ ở đầu lượt, vắt nửa đêm thì thoát 2 kèm thông điệp; E1 kể đủ bốn lượt |

Soạn hồ sơ tự thấy thêm một chỗ khi sửa mục 5: dòng theo tuần trên bản chép do máy thu tính từ đầu tuần, nên điểm nghỉ phải do bản cũ tính lại sau khi xoá dòng của kỳ này. Đã
ghi vào design §2 và E2.
