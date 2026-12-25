---
slug: quyen-thu-qua-hop-dong-doc
at: 2026-12-25T13:31:07Z
verdict: findings
p0: 0
p1: 5
p2: 0
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | contract, evals | Ca cũ của `cong-tac-that` đòi xanh nguyên trong khi nguồn sự thật đã đổi sang tệp quyền | Ca đặt nguồn tạm dừng trong DB thử rồi chạy ngay: tệp bọc không thấy tệp quyền nên thoát khác 0, E11 đỏ dù mã đúng | Bảng tên ca theo nhóm giữ, đổi bàn thử, thay | fixed: đếm 10 ca, 9 đổi bàn thử giữ điều kiểm, 1 thay; ghi vào AC-9, E11, Notes |
| P1 | design, contract | Khoảng giữa lúc gộp và lúc build lại khối thu không ai canh | Tệp bọc mới bỏ hỏi DB, bản build cũ chưa có cổng: nguồn tạm dừng vẫn thu | Ca tệp bọc mới với bản build cũ phải 0 lời gọi | fixed: tệp bọc tự hỏi quyền ở đầu lượt, không dựa vào bản build; thêm ca vào E7, thứ tự gộp và lùi vào design, Notes |
| P1 | contract, evals | Dừng từng đơn vị S02, S05 và chế độ liệt đơn vị không có phép đo | Dừng một nhóm S05 mà bộ thu vẫn lấy cả hai, mọi phép đo vẫn xanh; khoá S05 lọt nhật ký | E7 thêm nhóm S05, E5 thêm ca liệt đơn vị, soát nhật ký | fixed: thêm cả ba; vùng S02 đưa ra ngoài phạm vi có tên |
| P1 | decisions | Máy tự quyết chặn lệnh gõ tay, câu trích không quyết điều đó | Làn thu gõ lệnh thu thử nguồn nháp ra 0 lời gọi, thoát 0, trông như chạy xong | Đưa thành câu hỏi, lệnh bị chặn thoát 3 | fixed: thành Hỏi-3; thoát 3 kèm lý do; E7 thêm nguồn nháp |
| P1 | evals | Bàn thử của S09, S10, E5, E6 không dựng được như lời hứa | Tệp bọc S09, S10 nằm ngoài kho nên M5 không có; thiếu DB thì tệp quyền bị viết tay | Bảng 10 lối vào kèm lệnh thật; E5, E6 dựng DB lượt | fixed: phía khối thu đứng sau ZC37; E5, E6 vào danh sách dựng DB; thêm đường dẫn hai tệp bọc |
