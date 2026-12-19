---
slug: s06-du-an-len-tin-can
at: 2026-12-04T21:27:22Z
verdict: findings
p0: 2
p1: 4
p2: 2
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | design §3, AC-1 | Không có luật cho ô đã điền khi tin sống ra 0 dự án (bí danh rút, thẻ luật đảo) hay ra hai dự án | Đảo một thẻ luật, căn giữ dự án sai và mang lên cloud | Ô (l) bí danh rút, ô (m) thành xung đột; hôm nay 0/6 thẻ đảo, 0/341 bí danh rút | fixed: bảng luật ô ở design §3 (rút về trống); AC-1 thêm (l), (m); E1 chiều đỏ bỏ luật rút; dòng sổ d-…-12 supersedes d-…-4 |
| P0 | contract AC-7, Hỏi-2 | Không có công tắc hay thứ tự áp: gộp main là job đêm tự ghi khoảng 10.420 căn và đồng bộ lên cloud | Dữ liệu lên cloud trước lời áp của Mạnh; hồ sơ áp thiếu năm phần | Công tắc mặc định tắt; ap.md năm phần | fixed: công tắc ops_audit danh-ba:du-an-can mặc định tắt (design §3.4, AC-8, E8); AC-5 có lượt mốc công tắc tắt; ap.md năm phần viết ở S3 (Notes); Hỏi-2 nêu bật công tắc là lời riêng lúc áp |
| P1 | design §3, AC-1 (i) | «Nút gần nhất» mâu thuẫn với nguồn đọc offer_project (chỉ trả gốc) | Hai dự án con cùng gốc: một cách ra điền, cách kia ra xung đột; bí danh trỏ phân khu ghi nút không phải dự án | Ô hai con cùng gốc, ô bí danh trỏ phân khu | fixed: đọc s06_offer_project rồi đi lên nút project gần nhất; AC-1 thêm (n), (o); dòng sổ d-…-11 supersedes d-…-3 |
| P1 | design §5 Hỏi-2 | Câu hỏi không nêu hạng tin cậy của nút | Mạnh duyệt theo tiền đề «dự án công khai» trong khi phần lớn là nút một lời khai | 9.216/10.497 căn gắn nút mot_loi_khai; 324/334 nút | fixed: Hỏi-2 nêu khoảng 88% mot_loi_khai kèm lối khác «chỉ nút xac_minh»; dòng sổ d-…-14 supersedes d-…-9; AC-5 in theo catalog_tier |
| P1 | design §2, E6 | Không kiểm mọi nút project_node trỏ tới có trong asset_nodes của gói | DN4 hay HT10 lọc asset_nodes thì cloud mồ côi khoá | Câu kiểm nút trong gói | fixed: AC-6, E6 thêm kiểm và chiều đỏ nút mồ côi |
| P1 | design §3, AC-1 (f, j) | «Tin sống» chưa định nghĩa | Tin withdrawn/sold vẫn được tính | 167.934/167.934 liên kết là active hôm nay | fixed: tin sống = dòng sale_offers có offer_status = 'active' (design §3, AC-1) |
| P2 | AC-5, E5 | Băm năm cột gồm street mà cùng lượt còn bước điền đường; hoàn tác chỉ lùi mục cuối | Đỏ oan; qua hai đêm hoàn tác không về trống | So băm với lượt mốc công tắc tắt; hoàn tác lùi nhiều bước | fixed: AC-5 so băm sau lượt bật với sau lượt mốc; AC-2, E2 lùi mọi mục theo thứ tự ngược, có ca đổi hai lần |
| P2 | E3, AC-3 | Chiều đỏ cấy lỗi sai view; vế «bước trước vẫn xong» luôn xanh | Eval xanh dù bọc JOB WARN sai | Cấy lỗi đúng view bước đọc, kiểm dòng Stage B | fixed: AC-3, E3 cấy lỗi vào s06_offer_project, kiểm dòng Stage B và thoát 0, chiều đỏ bỏ bọc |
