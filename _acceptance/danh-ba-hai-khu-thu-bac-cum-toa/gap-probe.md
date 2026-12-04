---
verdict: findings
p0: 0
p1: 2
p2: 3
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | contract | Đường lên cloud (`registry_buildings`, `offer_registry_link`) và tên trên Invest không có AC; L6, L7 viết như có bộ kiểm máy | Lượt sync kế đẩy 815 tin trỏ cụm; nút cụm thiếu trên cloud thì tên rỗng, E6 vẫn xanh | AC mới dựng tập dòng bằng chính hàm chọn của sync-cloud, đo tên Invest và số tin theo dự án | Sửa ngay: thêm AC-9 + E9 (hàm chọn của sync-cloud, tên qua nối asset_nodes của offers-public.ts, số tin theo dự án). Đã dò: Invest chỉ nối tên, không lọc theo phân khu; data-api đọc cột gốc không đổi. Kho chưa có bộ kiểm L6, L7: AC-6/E6 và design đổi lời thành truy vấn viết theo lời luật, trước bằng sau. |
| P1 | evals | Danh sách bên đọc ở AC-8/E8 viết tay (5 tệp), không rút từ lần dò toàn kho | Một bên đọc ngoài danh sách lọc theo phân khu làm rơi 38 toà mà E8 vẫn xanh | Ma trận viết trước từ lệnh dò, test assert tập bằng tập dò lúc chạy | Sửa ngay: lệnh dò ra 22 tệp (lưu `ben-doc.txt`, lệnh ở Đường đo); AC-8/E8 viết lại: assert ma-tran bằng tập dò lúc chạy, mỗi tệp một assert (ca toà-trong-cụm hay assert tĩnh không lọc theo nút vùng). |
| P2 | evals | Tệp lùi chỉ thử trên fixture, không trên bản chép thật | Thân view 114 chép lệch thì lùi trên máy thu hỏng mà E5 vẫn xanh | E4 thêm bước áp tệp lùi trên bản chép, so bản chụp trước áp | Sửa ngay: E4 áp tệp lùi trong cùng giao dịch, in «sau lùi: 0 toà khác», thoát 1 khi khác > 0. |
| P2 | contract | Hai nhánh COALESCE (phân khu S09, cột gốc) không có ca cấy | Đóng ngoặc sai làm toà rơi lệch nhánh, bản chép không có tổ hợp ấy nên E4 không bắt | E3 thêm hai ca so với thân view 114 | Sửa ngay: E3 thêm ca pk-s09 và cot-goc, số assert = 7; Coverage ghi mỗi nhánh một ca cấy. |
| P2 | contract | Ngưỡng CHẾT dựa vào timebox để trống | Không phán được lúc nào kết quả là CHẾT | Điền ngày, chép ngưỡng vào Đường đo | Sửa ngay: timebox tới 2026-12-11 (đề xuất, chưa gắn mốc vì hàng nạp bù); Đường đo ghi SỐNG/CHẾT. Người duyệt đổi ngày ở Cổng Phạm vi nếu muốn. |
