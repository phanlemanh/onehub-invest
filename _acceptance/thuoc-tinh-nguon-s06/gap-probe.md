---
slug: thuoc-tinh-nguon-s06
at: 2026-12-05T11:20:25Z
verdict: findings
p0: 2
p1: 3
p2: 0
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | design | Gộp năm chữ nội thất vào ba mã DD Furnished là quyết định nghĩa người dùng thấy mà sổ không có dòng; «Hoàn thiện cơ bản», «Bàn giao thô» nói mức hoàn thiện, Furnished nói đồ nội thất [s06-duoi-toi-invest-trong-nhip#F1]. | Mạnh ký Cổng 1 không biết phép gộp; tin bán «Bàn giao thô» hiện cùng chữ với tin thuê «Nhà trống» dưới nhãn «theo tin đăng»; E1 vẫn xanh vì ghim đúng phép gộp đã viết. | Dòng sổ chi-nguoi thành Hỏi trên thẻ; ma trận E1, E4 ghim theo lời trả. | human-gate1: thành Hỏi-3 (sổ d-20261205T112209Z-9), khuyên giữ năm mã hiện nguyên văn; AC-4 và bảng «Giá trị viết trước» viết theo khuyến nghị kèm dạng thay thế. |
| P0 | design | d-5 ghi muc-tieu cho trường local legal_documents nhưng câu trích chỉ liên quan; lối DD DocumentsAvailable mang giá trị local chưa chết; tên cột đi vào DDL cloud mà kho_dao false [gia-tot-theo-vi-tri-invest#F1]. | Duyệt cột legal_documents trên máy thu, view, DDL cloud; soát RESO-first sau buộc đổi tên ở cả máy thu, cloud, CLOUD_ALLOW, Trang tin, cloud cần lời riêng lần nữa. | Dòng sổ mới thay d-5, chi-nguoi, thành Hỏi. | human-gate1: thành Hỏi-4 (sổ d-20261205T112209Z-10, supersedes d-20261205T111709Z-5, kho_dao true), khuyên tên DD documents_available. |
| P1 | contract | AC-7 Given «migration đã áp trên DB máy thu» trái luật áp sau gộp; không có tờ áp máy thu năm thứ; E3 không ghim DB. | Ở S4 E3 chạy trên :5433 chưa có migration nên BLOCKED, hoặc áp trước gộp là phạm luật; chữ ký Gate 2 không phủ việc áp. | Số chạy thử trên bản chép M5 với lệnh ghim DB; tờ áp máy thu năm thứ; báo số thật cạnh số chạy thử. | fixed: AC-7 đổi sang số chạy thử trên bản chép M5 kèm tờ áp ap-may-thu/ năm thứ, áp thật sau gộp từ main; E3 ghim DB bằng TS1_DB_URL; design mục 5 thêm đoạn áp. |
| P1 | evals | AC-7, E3 đòi ±5% bảng phủ ca mà không ghim số đích từng trường; hướng có hai số 12.177 và 12.797; chiều đỏ phá probe chứ không phá mã. | Mã đúng ra khoảng 12.797 hướng, so 12.177 thì lệch +5,09% nên đỏ oan; hoặc mã sai trong 5% vẫn xanh. | Bảng đích từng trường với khoảng tính sẵn; chiều đỏ phá mã. | fixed: AC-7 có bảng đích (tầng 3.669, hướng 12.797, nội thất 44.509, pháp lý 37.900, khoảng ±5% tính sẵn); E3 chiều đỏ chạy bộ đọc bản phá bỏ luật ban công trên cùng bản thô. |
| P1 | contract | AC-8 hứa chữ của sổ từ vựng nhưng không có bảng giá trị viết trước cho 8 hướng, nội thất, 9 mã pháp lý; E1 để người viết mã tự đặt mã và đáp án; E4 thử một tin. | Bảng nhãn thiếu mã «Giấy tờ viết tay»: 181 tin in mã thô hay bỏ trống; hai chữ gộp một mã mà E1, E4 vẫn xanh. | Bảng chữ nguồn → mã → hiện viết trước; E1, E4 lặp toàn bảng; ca nối E1 → E4; chín mã khác nhau từng đôi. | fixed: contract có mục «Giá trị viết trước» (8 hướng, 9 pháp lý, 5 nội thất dạng khuyến nghị); E1, E4 đọc bảng ấy, lặp toàn bảng, thêm ca nối E1 → E4 và chiều đỏ thiếu mã; AC-5 thêm «chín mã khác nhau từng đôi». |
