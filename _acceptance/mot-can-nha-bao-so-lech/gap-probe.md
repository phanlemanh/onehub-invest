---
slug: mot-can-nha-bao-so-lech
at: 2026-12-21T16:56:07Z
verdict: findings
p0: 1
p1: 3
p2: 1
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | decisions | Hai lựa chọn «nhãn ở cả bốn tab khu vực» và «không thêm Alert đầu khối» ghi là máy quyết nhưng câu trích không loại được lối kia; cùng kiểu lỗi với [ops-cloud-hien-s03#F2] | Người ký tưởng ô cơ hội đã chốt hai điều này | Đọc riêng câu trích thì lối khác phải chết | human-gate1: thành Hỏi-1 và Hỏi-2; vế «số vẫn hiện» tách thành dòng riêng có câu trích quyết được |
| P1 | contract, design | Cột Tuần trước không được nhắc | Dòng tuần trước lệch, tuần này khớp: số sai sang cột Tuần trước mà không có nhãn | Thêm ca đo, hay ghi vào Out of scope | fixed: ghi Out of scope và dòng sổ bỏ; kịch bản không xảy ra vì mã đo tính lại số tuần trước từ dữ liệu gốc ở mỗi lượt, không chép dòng cũ |
| P1 | evals E2, contract AC-2 | Ca «chưa soát» so với bản `pass`, trong khi dòng chưa soát thật là `skip` | Chữ «chưa soát» biến mất khi lệch mà E2 vẫn xanh | 40 ca chưa soát so với bản `skip`, khẳng định chữ còn trên màn | fixed: AC-2, E2 đổi mốc, thêm khẳng định dương và chiều đỏ MAT CHUA SOAT KHI LECH |
| P1 | design, contract AC-4, evals E4 | Chưa có luật chữ khi một cột gộp hai dòng lệch khác tên phép soát | Căn lệch vì cộng sai, Toà lệch vì thiếu ô: màn gán lý do của Căn cho Toà | Bốn ca so nguyên văn từng cặp phần và tên phép | fixed: design §3, AC-4, E4 thêm bốn ca và chiều đỏ TEN PHEP SAI PHAN |
| P2 | evals E5, contract AC-5 | Hứa chín ô trạng thái × khung nhìn mà chỉ chụp sáu; chưa thử đầu cột dài nhất | Đầu cột ba nguồn cùng lệch đè chữ ở 390 px mà không ai nhìn | Chụp đủ 9/9, cấy cả ba nguồn cùng lệch | fixed: E5 chụp đủ chín ô, cấy năm dòng |
