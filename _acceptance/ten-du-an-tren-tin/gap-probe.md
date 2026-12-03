---
slug: ten-du-an-tren-tin
at: 2026-12-01T10:30:00Z
verdict: findings
p0: 1
p1: 2
p2: 2
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | design | Dòng sổ bỏ design-pass ghi máy quyết (một lối) trong khi lối dựng bản mẫu chỉ tốn công, không chết, và nó chạm Hỏi-1 là lựa chọn của người | Mạnh ký Hỏi-1 chỉ trên chuỗi ví dụ, tới Cổng Bằng chứng ảnh 390 px mới cho thấy dòng vị trí rối hay cắt mất đường, phải lật Hỏi-1 sau S3 | Dòng sổ mới chuyển thành câu chỉ-người, hoặc kèm ảnh hai lối ở Cổng Phạm vi | human-gate1: dòng sổ mới supersedes thành Hỏi-3 (bỏ bản mẫu hay dựng bản mẫu trước), trình ở Cổng Phạm vi |
| P1 | evals | Ma trận E2 thiếu ô cây khu có bậc trung gian và khu không có thị trường tổ tiên; AC-2 không nói đầu ra ca không có thị trường | Phép nối cha trực tiếp trả NULL, thẻ in dấu phẩy thừa hay mất thị trường mà E2 vẫn xanh | Hai ô viết tay mới trong E2; đếm độ sâu cây khu trên bản chép M5 ghi vào Coverage | fixed: AC-2 nói rõ đi lên tổ tiên và ca không có thị trường; E2 thêm hai ô; Coverage ghi 97.742 / 33 / 0 / 0 |
| P1 | contract | Ngưỡng 10.645 và 4.734 trên cloud chỉ có đường đo là E12 not-run gắn sai AC và chỉ so mẫu 20 tin | Ký Cổng Bằng chứng rồi coi là xong trong khi cloud hiện thiếu tên dự án, mẫu 20 tin vẫn khớp | AC-10 sau triển khai, đếm toàn tập, lệch 0 | fixed: thêm AC-10, E12 chuyển sang AC-10 và đếm toàn tập; contract ghi chữ ký chưa phủ việc xong khi E12 chưa chạy |
| P2 | evals | AC-1 hứa mọi màn Invest không còn «Block» nhưng E1 chỉ quét bốn trang | Một trang khác dưới /vn/** còn in «Block», E1 xanh | Quét mã nguồn giao diện Invest ra 0 chuỗi | fixed: AC-1 nói phạm vi mã nguồn, E1 thêm bước quét mã nguồn app/src/app/(app) và components trừ ops |
| P2 | evals | E6 so với danh sách «ghi trước hàng» không nói nguồn, có thể chép từ đầu ra mã mới | Loader nhân dòng hay đổi thứ tự mà danh sách kỳ vọng chép từ lượt sau sửa nên E6 vẫn xanh | Danh sách viết tay trước khi sửa loader, đối chứng đỏ khu hai thị trường | fixed: E6 ghi danh sách viết tay từ fixture, commit trước khi sửa loader, kèm đối chứng đỏ khu có hai thị trường tổ tiên |
