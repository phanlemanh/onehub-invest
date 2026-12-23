---
slug: kiem-duong-lui-khong-bao-trung-oan
at: 2026-12-23T01:16:57Z
verdict: findings
p0: 0
p1: 5
p2: 6
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | AC-1, E3 | Gõ sai tên bảng thì in «vang» và thoát 0 | Trước và sau cùng gõ sai một chữ, so ra trùng oan | E3 | fixed: bảng vắng thì hỏng, trừ khi khai --co-the-vang |
| P1 | AC-3, E3 | Khai sai chỉ báo ở stderr | Hai lượt cùng khai sai, đầu ra trống, so ra trùng | E3 | fixed: năm kiểu khai sai đi qua cùng hai cách so |
| P1 | AC-4, E1 | Đòi số dòng field_assertions bằng script cũ, mà script cũ để trống | E1 luôn đỏ | E1 | fixed: bảng ấy so với count(*) riêng |
| P1 | AC-7 | Lý do miễn chỉ gắn với dòng nhắc tên bảng | Thêm vòng băm qua mảng có sẵn mà lý do vẫn còn hiệu lực | E7 | fixed: gắn cả mọi dòng băm; thêm chiều đỏ |
| P1 | AC-7 | Không nói đo dạng chữ hay dạng jsonb | Bảng 45% dạng chữ vượt trần khi băm dạng jsonb | E7 | fixed: lấy số lớn hơn |
| P2 | E7 | 79% là bảng thật hay giả | Bảng thật lớn thêm chút là đỏ oan | E7 | fixed: cỡ giả đưa vào hàm |
| P2 | Known limits | Sót hai script dien-tap.sh | Chạy lại thì in trùng oan | đọc hồ sơ | fixed: thêm vào Known limits |
| P2 | Out of scope | HT80 ghi «HT81 sửa» mà bản này bỏ với E3 | Mạnh duyệt mà không biết lời hẹn bị rút | đọc thẻ | fixed: nói thẳng trên thẻ và hợp đồng |
| P2 | sổ quyết định | Lời duyệt cũ chưa bị thay | Hai lời trái nhau cùng còn hiệu lực | đọc sổ | accepted: khi Mạnh trả lời thì ghi dòng thay d-20261223T000015Z-7 |
| P2 | E1, E5 paths | Tệp được đọc không có trong paths | Bằng chứng cũ mà không ai biết | đọc evals | accepted: script cũ đọc ở commit gốc; sổ ghi thêm liên tục, lý do ghi ở đầu evals |
| P2 | AC-1 | Không hứa chỉ đọc | Script chung chạy trên DB máy thu mà mất cờ chỉ đọc | E3 | fixed: thêm vế và chiều đỏ |
