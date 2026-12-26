---
slug: tran-chung-tien-model
at: 2026-12-23T10:48:41Z
verdict: findings
p0: 0
p1: 4
p2: 1
---

# Phản biện ngữ cảnh sạch — tran-chung-tien-model

Một tác tử tươi đọc design doc, contract, evals, sổ quyết định, số đo nền và kiểm từng khẳng định trên mã. Tác tử không chạy phép đo nào.

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | evals | Nhận «ngoài máy thu» chỉ bằng tên DB, trong khi M5 cũng có DB tên oneinvest | Lời gọi thật từ M5 qua được lớp trần và cộng vào sổ riêng; hai máy hai trần 20 USD | Ca DB tên oneinvest với vai máy phát triển phải ra 0 yêu cầu | fixed: nhận máy thu bằng vai của máy cộng tên DB, thiếu tệp vai thì từ chối; E5 thêm hai ca |
| P1 | contract | Phần chừa 10 và 2 USD thực ra là trần 8 và 10 USD cho hai nhóm dưới, hợp đồng không nói | Người ký tưởng mọi việc dùng được tới 20 USD; ngày thường tổng dừng ở khoảng 15,7 USD | Ba mức viết trong AC-3 và trên thẻ | fixed: AC-3, design, hình và E3 ghi rõ 8, 10, 20 USD; ba mức do giám sát chốt theo lời duyệt trần |
| P1 | design | Bộ gọi tự gửi lại hai lần nhưng chỉ giữ chỗ một lần | Nhà cung cấp chậm cả đêm thì tổng vượt trần mà phép đo vẫn xanh | Ca quá giờ sát trần; ca quá giờ rồi thành công; ca quá giờ rồi lỗi | fixed: tắt gửi lại trong bộ gọi, lớp trần tự gửi lại, mỗi lần một lần giữ chỗ; E2, E4 thêm các ca ấy |
| P1 | contract | Mất DB hay chưa áp migration thì lượt đọc không dừng; hợp đồng không nêu khoảng chờ áp | Áp trễ qua 00:00 thì lượt đêm đi hết khoảng 4.000 bài, mỗi bài một lỗi | Lượt ba bài: một dòng lỗi, mã thoát 7, không thêm dòng sổ | fixed: AC-5, E5 đòi dừng ở lời đầu với mã 7; Notes ghi chỉ gộp khi áp được trong cùng ngày |
| P2 | evals | So tiền giữ với tiền thật gần như không thể đỏ, vì riêng phần chữ ra đã lớn hơn lời đắt nhất | Hàm ước bỏ quên ảnh mà phép đo vẫn xanh | So riêng số token vào, có nhóm bài nhiều ảnh | fixed: AC-4, E4 so token vào ước với token vào thật, chiều đỏ là bỏ ảnh khỏi phép ước |
