---
slug: doi-gia-cung-can
at: 2026-12-18T05:12:13Z
verdict: findings
p0: 1
p1: 3
p2: 1
claims_input: ok
---

# Phản biện context sạch — GT6 đổi giá cùng căn

Một tác tử mới, chỉ đọc thiết kế, hợp đồng, evals, sổ quyết định, ô cơ hội, bảng phủ ca và tệp bài học từ hồ sơ trước.

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | contract | Ngưỡng của ô cơ hội «47 về 0» bị đổi thành «số nền đo bằng cùng lệnh về 0» mà sổ không ghi; hạn 10/12 của ô đã qua | Mạnh ký Cổng Phạm vi mà tưởng ngưỡng cũ còn; Cổng Bằng chứng đặt số đo cạnh ngưỡng không ai ký, hoặc phải phán việc đã quá hạn | Dòng sổ chỉ-người ghi ngưỡng cũ, ngưỡng mới, hạn mới; Đường đo trỏ eval | human-gate1: thêm Hỏi-4 (ngưỡng mới, hạn 31/12), Đường đo ghi «ngưỡng theo Hỏi-4» |
| P1 | contract | AC-8 đếm cặp đủ bốn trường chỉ khác giá, gần như tự về 0; chưa biết bao nhiêu trong 165 cặp đủ trường [bang-sau-so-cua-nen#F1] | Người ký tưởng 165 cặp về một tin; thực tế chỉ vài cặp đủ trường, Căn giá tốt gần như không đổi mà E8 vẫn xanh | Tách 165 cặp theo độ đủ trường trước Cổng Phạm vi; E8 có khoảng số nền và SQL độc lập | fixed: probe tách 165 cặp trên M5 (đủ trường 15, thiếu phân khu 60, thiếu số phòng hay diện tích 90), mở Hỏi-5 cho luật gộp khi thiếu trường; AC-8 ghi khoảng số nền 100–200; E8 đếm bằng SQL riêng, không gọi gomHaiTang, thoát 1 khi số nền lệch khoảng ghi ở hợp đồng |
| P1 | evals | Lịch sử giá trên bản chép chỉ có cận trên (mỗi cặp tin, bài tối đa một dòng), không có cận dưới | Bộ ghi bỏ sót dòng cho tin từ ba bài hay tin thừa kế offer_id; E9 vẫn xanh | Với mọi tin: số dòng price_change bằng số lần giá đổi trong chuỗi bài, SQL độc lập; đối chứng > 0; chiều đỏ xoá một dòng | fixed: E9 và AC-9 thêm cận dưới, đối chứng và chiều đỏ xoá dòng |
| P1 | contract | AC-5 nạp lại cùng chuỗi nên trigger 059 không bao giờ chạy; đột biến bỏ SET LOCAL có thể không đỏ | Lượt đêm có bài giảm giá mới thì trigger và bộ ghi cùng ghi, hai dòng cho một lần đổi, B5 sai; E5 vẫn xanh | E5 hai pha: nạp A·A·B rồi thêm bài A; bỏ SET LOCAL phải ra ba dòng; E9 đếm dòng khoá bài NULL | fixed: AC-5 và E5 thành hai pha, ghi lần chạy đỏ; E9 đếm dòng khoá bài NULL bằng 0 |
| P2 | evals | Ghi giá hiện hành, ba cột tín hiệu và thân trigger mới đi qua DB mà E4, E6 chỉ là test hàm; không eval nào kiểm trigger vẫn ghi cho S05, S06 | View dựng lại thiếu cột, hay trigger lỗi khi biến phiên vắng làm mất lịch sử giá của S06; mọi eval vẫn xanh | Kiểm trên bản chép: view đủ cột, price_vnd bằng giá bài mới nhất, previous_list_price khớp có đổi giá; DB thử: tin S06 đổi giá ra một dòng | fixed: E9 kiểm view, price_vnd, previous_list_price trên bản chép; E5 thêm ca tin S06 có và không có biến phiên |
