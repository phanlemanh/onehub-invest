---
slug: chuan-dau-ra-moi-dem
at: 2026-12-26T01:45:34Z
verdict: findings
p0: 0
p1: 6
p2: 6
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | contract | Ngày không đo được thì không ai được báo | Lệnh hỏng cả ngày: không có dòng, báo cáo sáng hôm sau mất cả dòng đỏ cũ nên trông tốt lên | Báo cáo 07:00 hôm sau phải nêu nguồn thiếu số | fixed: báo cáo buổi sáng có dòng đỏ cho nguồn không có số; thêm vào AC-5, E5 |
| P1 | decisions | Máy tự quyết đếm nguồn lệch vào báo cáo, ngược tiền lệ 21/12 | S02 và S09 làm báo cáo đỏ mỗi sáng dù ai cũng đã biết | Đưa thành câu hỏi kèm tiền lệ | fixed: thành Hỏi-2, khuyên đếm và xếp hai nguồn ấy «đã biết» bảy ngày |
| P1 | design, contract | Phần chưa có mức không có tên để lưu | Kênh thiếu trần bị bỏ khỏi danh sách, các phần còn lại gộp ra «đạt» | Bảng E2 có ca kênh thiếu trần và nguồn không có mức | fixed: đặt tên cố định cho phần chưa có mức |
| P1 | contract, evals | Luật «không đo được thì để trống» chọi với số đo cũ và bộ canh im | Mất số thật khi số đã quá cũ; phép đo trên máy thu không dựng được | Bảng E2 có hai ca ấy, E12 đổi chiều so | fixed: chỉ để trống khi không có số; thêm số phút bộ canh im |
| P1 | evals | Đồng hồ giả và lệnh giả chưa có cửa vào | Ca đếm lần gọi đo nhầm mã của kho thật | Cây chép thật, biến giờ chỉ nhận với DB thử | fixed: khai trong thiết kế, thêm vào E6 |
| P1 | design | S02 có hai định nghĩa tuổi dưới một tên | Biểu đồ nhảy từ 150 xuống 40 giờ đúng ngày bộ thu chết | Ca S02 lỡ nhịp trong E2 | fixed: tách tuổi mới nhất và tuổi cũ nhất |
| P2 | design | Ngày của dòng tính theo giờ ghi hay giờ mốc; dòng gõ tay sớm chiếm mất ngày | Đo 23:59, ghi 00:01 thì mất hai ngày | Thêm ca vào E3, E6 | fixed: khoá theo ngày của giờ mốc |
| P2 | design, evals | Tệp đếm lần thử hỏng hay ghi muộn | Thử lại tới 56 lần một ngày, mỗi lần một cảnh báo | Bốn ca trong E5 | fixed: ghi trước khi gọi, khoá theo tên DB, không ghi được thì không đo |
| P2 | contract | Dòng cũ của nguồn vừa tạm dừng, nguồn vừa bật lại | Báo cáo vẫn gọi tên nguồn đã dừng | Ca trong E4, E6 | fixed: báo cáo lọc theo nguồn đang thu; bảng Ops ghi thành giới hạn đã biết |
| P2 | design | Trần thời gian chỉ đặt ở lệnh con | Bảng bị khoá thì cả đường gửi cloud đứng | Ca giữ khoá trong E11 | fixed: trần tổng 180 giây, chờ khoá 10 giây |
| P2 | evals | Phép đo máy thu chạy trên kho đang ghi | Đỏ giả vì S06 ghi bản mới mỗi 5 phút | Chốt danh sách bản trước 10 phút | fixed: chép cách của BT21; kho rỗng thì không ghi dòng nào |
| P2 | evals, contract | Mốc so sánh và danh sách hồ sơ phải ghim lại | Main tiến thì phép đo đỏ dù hàng không chạm tệp ấy | So với điểm tách nhánh | fixed: E11, Notes |
