---
slug: thuoc-tinh-can-theo-tung-ma
at: 2026-12-23T22:19:42Z
verdict: findings
p0: 1
p1: 6
p2: 3
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | contract, design | Trần của lệnh S16 đếm dòng, không đếm ô; S16 không có luật cho ô nguồn bỏ trống | Lần thu 5.000 căn không đổi số nào vẫn ra hàng chục nghìn dòng; người chạy nới trần, vài nghìn ô mất lẫn vào đó | E3, E6: 200 căn thu lại y nguyên qua trần; 101 ô thành trống bị chặn | fixed: trần đếm ô mới, ô đổi, ô mất cho cả hai lệnh; ô xác nhận lại in riêng; S16 có lý do nguon-bo-trong |
| P1 | contract, design | Khoá mã chưa nói chuẩn hoá thế nào | Nguồn viết mã khác dấu giữa hai lần thu, hai lần bị gộp chéo, ô bị rút | E5 có ca đổi dấu, ca đổi mã dự án nguồn | fixed: chọn lần thu mới nhất sau khi quy về dự án S16 và mã chuẩn hoá |
| P1 | contract, evals | Số 67 ghi cứng; E8 luôn ghi bằng lệnh DA77 dù bản chép có thể đã có | Bản chép mới hơn thì E8 chạy đúng lượt ghi đang bị cấm | E8 đếm dòng đã có trước khi ghi | fixed: chỉ ghi khi chưa có; số mong đợi tính bằng SQL độc lập, 67 là mốc in kèm |
| P1 | contract, design | Chỉ đòi DA81 vào main, không đòi đã áp | DA80 gộp trước thì trần chặn lượt ghi của DA81 | E6 có ca khai số | fixed: thêm lối khai số dự kiến theo lời giám sát 24/12, nên lượt áp của DA81 qua được dù hàng nào gộp trước |
| P1 | contract, bang-phu-ca | Sót nhãn «Chưa chốt loại hình» của DA81 | Lần thu sau thiếu căn đang chờ thì nhãn thành gạch, tức nguồn không khai | E10 có ca căn chỉ ở lần thu cũ | fixed: nhãn cũng đọc theo từng mã |
| P1 | bang-phu-ca | Ghi sai rằng phần soát diện tích danh mục chỉ đọc số S16 | Số bù làm đổi trung vị, sinh thêm thẻ duyệt | E8 đếm nhóm lệch trước, sau | fixed: sửa dòng ấy, trần tăng 30 nhóm như DA81 |
| P1 | contract, evals | «Căn rời bảng hàng» chưa định nghĩa cho S10, số đếm không có đơn vị; mọi dòng rút khác gộp một lý do | Loại khối thu ở lần khác bị đếm là đã rời | E5 có ca loại khối, một ca mỗi nguyên nhân | fixed: định nghĩa theo dự án, với S10 thêm loại khối; in cả số căn và số ô; in nguyên nhân |
| P2 | design, ap | Lệnh rút cả nguồn S08 rút luôn 730 dòng của DA77 | Lùi xong mất số đã có từ trước | E8 thử câu lùi | fixed: lùi theo lượt chạy; lượt áp đầu có dòng rút thì không ghi, báo giám sát |
| P2 | contract, design | Lần thu không giờ kèm --ghi; căn hai mã; ô bị giữ có tính vào nhóm so không; lời cấm S10 của DA77 | Số không giờ thắng mãi; chạy lại không về 0; tỉ lệ nhóm đổi; hai tờ chỉ dẫn trái nhau | E3, E7, E9 | fixed: từ chối ghi; theo mã có giờ mới hơn; vẫn tính vào nhóm so; tài liệu quy ước nêu luật thay |
| P2 | design, contract | Vài mốc giây ghi lệch; hai định nghĩa dự án lớn nhất; lượt đầu có thể sát trần | Người đọc tưởng lượt đầu chắc chắn qua trần | — | fixed: sửa số; đo cả hai dự án; ap.md nói trước cách xử khi vượt |
