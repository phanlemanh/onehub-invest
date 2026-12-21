---
slug: ops-cloud-hien-s03
at: 2026-12-21T12:00:40Z
verdict: findings
p0: 2
p1: 3
p2: 0
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | contract, design, evals | Hai cảnh báo im lặng và lệch danh sách của ống S03 bị giấu mà trang vẫn được ghi «Mọi thứ ổn» | Ống đang im thật, trang máy thu có cảnh báo, Ops cloud ghi ổn | Ca hai cờ bật trên bản tin thật | fixed: cảnh báo hiện thành một dòng «trong 24 giờ qua», chặn «Mọi thứ ổn»; AC-6, AC-7, E6, E7; dòng sổ mới thay dòng cũ |
| P0 | sổ quyết định, contract | Ngoại lệ «Dò trễ» và việc bỏ bản bấm được ghi là máy quyết, câu trích không quyết được | Người ký tưởng ngưỡng ở ô cơ hội còn nguyên | Mỗi dòng máy quyết có căn cứ quyết đúng lựa chọn | human-gate1: ngoại lệ thành Hỏi-2; fixed: bỏ bản bấm được đổi căn cứ và kèm hình minh hoạ; Đường đo ghi rõ ngoại lệ |
| P1 | contract, evals | Không ca nào thử kênh nối mà tuổi tín hiệu vắng, null hay là chuỗi | Mã so null với 20 ra đúng, trang tô xanh khi không biết tuổi | Ba ca trên bản tin thật | fixed: AC-5, E5 lên mười ca; màn ghi «Chưa có tín hiệu sống» |
| P1 | contract, evals, design | Chỉ thử chuỗi đứt ngắn, trong khi sự cố dài 34 giờ | Giờ đứt sai đúng ở sự cố cần nó nhất | Chạy bộ đọc thật trên nhật ký 13–14/11 | fixed: chạy thật ra đúng 13/11 01:09:22Z; AC-1, E1 thêm chuỗi 34 giờ |
| P1 | contract, evals | Danh sách có việc mà còn phần chưa đo thì chưa có bài đo | Danh sách hiện một mục, giấu việc khối nguồn lỗi | Ma trận chạy lại khi có việc | fixed: AC-6, E6 thêm ca «có việc mà thiếu phần» |
