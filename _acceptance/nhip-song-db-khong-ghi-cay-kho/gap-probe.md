---
verdict: findings
p0: 2
p1: 2
p2: 0
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | contract | Dòng sổ d-20261220T152456Z-3 (bỏ coverage-scan) ghi nguồn mục-tiêu nhưng câu trích chỉ là một vế của bat_khi, không quyết việc bỏ quét [doc-json-khoa-khong-nhay#F1] [khuon-tra-loi-cong-anh#F1] | Người ký tưởng lộ trình đã chốt độ phủ đủ, duyệt bỏ quét trong khi rủi ro sót ca chạm cây có thật | Dòng mới supersedes d-3: nêu rõ ba vế đủ phủ là phán đoán của máy, đổi nguồn | Đã sửa: d-20261220T152819Z-6 supersedes d-3, nguồn một-lối, decision ghi «phán đoán của máy, không phải lời lộ trình»; Coverage trỏ dòng mới |
| P0 | design | Dòng sổ d-20261220T152456Z-2 ghi một-lối nhưng lối worktree sha cũ chỉ «nặng hơn», còn lối chép scripts/lib chưa nêu | Cổng 1 duyệt lựa chọn như bắt buộc trong khi máy cân nặng nhẹ giữa các lối sống | Ghi lối chết bằng ràng buộc kiểm được, liệt đủ lối | Đã sửa: design doc mục Hướng bị loại nêu ràng buộc chết của worktree (đổi lib sang 2de2ce5e = đổi phép đo đã ký VH2) và chép lib (GOC_KHO của sao-luu-ngoai-may.mjs trỏ thư mục tạm); d-20261220T152819Z-5 supersedes d-2 |
| P1 | evals | E1 chỉ chụp git status thường, không thấy tệp bị bỏ qua nên không phân biệt hướng đã chọn với hướng .gitignore; không bắt bước dọn đi theo symlink | Thêm mẫu vào .gitignore, hay TMPDIR trong thư mục bị bỏ qua, hay dọn xoá app/.env: E1 vẫn xanh | Chụp thêm lớp --ignored, đòi .gitignore không đổi, so mtime app/node_modules/pg và app/.env | Đã sửa: khong-ghi-cay.sh chụp hai lớp (trừ .acceptance-runs/), đòi git diff 94f294878 -- .gitignore rỗng, so mtime app/node_modules/pg, app/.env, scripts/lib; AC-1 và E1 cập nhật lời |
| P1 | evals | E3 chỉ đếm mã thoát, không chứng hai lệnh thật sự chồng nhau hay cùng gốc kho; thiếu đối chứng nền ca.sh chạy riêng | ca.sh trỏ checkout khác hay chạy sau khi nhip xong: 10/10 rỗng nghĩa; ca.sh tự đỏ vì hạ tầng bị gán cho HT68 | In mốc giờ và gốc kho, đỏ khi không giao nhau; chạy ca.sh riêng trước, đỏ thì BLOCKED | Đã sửa: song-song.sh so gốc kho của ca.sh với gốc chạy, chạy ca.sh 1 3 riêng trước (đỏ thoát 3 hạ tầng), mỗi lượt in mốc đầu/cuối và đòi hai khoảng giao nhau; AC-3 và E3 cập nhật lời. Không thêm lượt bản cũ cho E3: chiều đỏ của bộ dò nằm ở vế hai E1 |
