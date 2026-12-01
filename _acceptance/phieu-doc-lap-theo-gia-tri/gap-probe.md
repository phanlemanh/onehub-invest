---
slug: phieu-doc-lap-theo-gia-tri
at: 2026-11-29T04:50:25Z
verdict: findings
p0: 3
p1: 1
p2: 1
claims_input: ok
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | design | Dòng sổ bỏ chấm lại lô 28/11 ghi lối khác đã chết vì «chỉ giữ băm», trong khi dựng lại lời nhắc rồi so băm là làm được | Cổng Phạm vi duyệt bỏ chấm lại vì tin rằng không làm được, trong khi một phần 297 giá trị ghi tạm có thể từ phiếu không độc lập | Viết lại dòng sổ với lối còn sống và giá, hoặc kèm số đo dựng lại và so băm | fixed: dòng sổ mới thay dòng cũ — hai lô truoc-doc-lap chưa bao giờ được tính là phiếu độc lập (lời nhắc mang hai dòng đáp án cũ, hạn đo bù 12/12); chỉ 2 đề xuất mang doc_lap, AC-8 dựng lại lời nhắc của chúng, so băm và đếm rò |
| P0 | design | Dòng sổ «một lối» cho cách tách phần ngoài chữ tin bỏ sót lối bộ dựng trả phần bối cảnh tách sẵn [ops-hien-dung-chang-s03#F1] | Người duyệt không cân rủi ro chữ tin bị biến đổi làm mọi lời nhắc thành không tách được | Ghi hai lối kèm giá hoặc nêu lý do chọn | fixed: dòng sổ mới nêu lối tách sẵn chết vì kiểm bộ dựng chứ không kiểm lời nhắc thật sự gửi đi (NB10 AC-2); rủi ro biến đổi chữ tin đo bằng ngưỡng khong-tach-duoc = 0 ở AC-8 |
| P0 | design | Căn cứ «muc-tieu» của ca không tách được trích chú thích về lời nhắc null, không quyết ca này [ghi-tam-do-sau-co-han#F1] | Cổng Phạm vi tưởng NB10 đã quyết sẵn ca không tách được | Đổi phần trích sang câu quyết thật hoặc đổi nguồn | fixed: dòng sổ mới trích ROADMAP mục 63 QĐ3 «tự ghi … khi đủ bốn điều kiện: (1) hai phiếu độc lập» — không chứng được độc lập thì không đủ điều kiện |
| P1 | contract | AC-8 chỉ đếm «vì giá trị», không đếm khong-tach-duoc, rong, không ngưỡng | run.ts truyền chữ tin lệch làm 4.191 tin không tách được, ghi tạm chết mà E8 vẫn xanh | Đếm theo từng lý do trên toàn tập, ngưỡng khong-tach-duoc 0, rong 0, số độc lập bằng NB10 | fixed: AC-8 và E8 đếm theo từng lý do, ngưỡng khong-tach-duoc 0 và rong 0, số độc lập bằng phép NB10 trừ số bị đánh vì giá trị |
| P2 | evals | Khâu tách cụm luật từ typeBasis ở run.ts không có ca trên typeBasis thật; E2 đòi đột biến run.ts ngoài paths | Khâu tách trả cả chuỗi lý do, cụm «chung cư» rò mà E2, E8 vẫn xanh | Chuyển đột biến sang E6, thêm ca cụm tách đúng trên typeBasis thật | fixed: đột biến bỏ cụm luật chuyển sang E6 (paths có run.ts, typeBasis từ resolveContext thật); E8 đếm cụm tách được trên mọi typeBasis có loại hình theo danh sách cụm viết tay |
