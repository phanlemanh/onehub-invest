---
slug: canh-bao-day-node-on-dinh
at: 2026-12-06T00:26:00Z
verdict: findings
p0: 1
p1: 2
p2: 1
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | contract | Dòng sổ d-20261206T002043Z-6 ghi mot-loi, kho_dao false: lý do «nạp job thử cần lời riêng của Mạnh» chỉ cho thấy việc thuộc người quyết, không cho thấy lối khác chết; lối launchd thử nhãn tạm trên M5 vẫn còn, trong khi ngưỡng ô ghi «trên bản cài thử». | Mạnh ký vì tin «bản cài thử» đã đo, thật ra chỉ có tiến trình con; nếu launchd giải symlink lúc nạp thì job lại câm ở lần nâng kế mà AC-4 vẫn xanh. | Dòng sổ mới thay d-6, nguồn chi-nguoi, thành Hỏi; lối khuyên: eval trên M5 bootstrap job nhãn tạm từ plist cai sinh, đổi symlink, xoá bản cũ, chờ dòng log thứ hai. | fixed: dòng d-20261206T002606Z-11 thay d-6 thành Hỏi-2 (chi-nguoi); thêm AC-9 và E9 (launchd thật trên M5, chỉ chạy khi Mạnh cho); Mạnh không cho thì bỏ AC-9 và sửa ngưỡng ô. |
| P1 | evals | Mẫu plist cho AC-5 «mang số phiên bản» và đối chứng đỏ AC-4 không sinh được qua cai mới nên phải viết tay; bộ đọc dùng chung chưa được đối chiếu với writer thật hay plutil thật. | Plist thật do vePlist ghi khác mẫu tay; bộ đọc đọc sai nên kiem in «plist: vắng» hay «ổn định» trong khi job đã câm; E4, E5 vẫn xanh. | Sinh mẫu bằng vePlist thật với node có số phiên bản hay đã giải; trên macOS so bộ đọc với plutil -extract ProgramArguments.0 raw. | fixed: AC-4, AC-5 ghi «plist do chính vePlist sinh, không viết tay»; E5 thêm ca so bộ đọc với plutil -extract trên macOS. |
| P1 | evals | E8 ghim «pass ≥ 75» theo sha nhánh VH1b chưa gộp, và AC-8 cho sửa test VH1b mà không đo tên ca hay độ chặt khẳng định. | #681 đổi số ca trước khi gộp, hoặc một ca bị nới khẳng định; đếm vẫn ≥ 75, AC-8 xanh mà ma trận VH1b đã yếu. | Script so tập tên ca với origin/main sau khi #681 gộp, không skip hay todo, số assert mỗi ca không ít hơn cơ sở. | fixed: AC-8 viết lại theo cơ sở origin/main; E8 đổi sang script probes/vh1b-khong-lui.mjs (tập tên, skip, todo, số assert mỗi ca, chạy trọn tệp). |
| P2 | contract | Ma trận AC-5 thiếu trạng thái của sự cố thật: plist mang số phiên bản VÀ tệp node đã xoá; không nói dòng in nào thắng. | kiem in «mang số phiên bản», người vận hành đọc như cảnh báo kiểu dáng, không phải HỎNG; job đã chết mà không ai biết ngay. | Thêm dòng thứ năm: số phiên bản + tệp vắng → in HỎNG, thoát 1, ghim câu in. | fixed: AC-5 và E5 thành năm trạng thái, HỎNG thắng khi tệp vắng. |
