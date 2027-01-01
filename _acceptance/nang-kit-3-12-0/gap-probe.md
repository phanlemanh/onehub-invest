---
slug: nang-kit-3-12-0
at: 2027-01-01T02:36:32Z
verdict: findings
p0: 0
p1: 4
p2: 5
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | tài liệu, evals | Công cụ chỉ so số bản của chợ, không so commit của thẻ | Đầu nhánh kho kit có mã mới mà chưa tăng số thì cài nhầm mã ấy, vẫn báo đạt | E6 | fixed: so commit của thẻ trước từng lần cài; E6 có ca và bản phá |
| P1 | tài liệu | Bước 3, 4 dừng mà không nói cách mở lại đợt | Đợt đứng, không cấp lượt và không tự gộp | E7 đọc tài liệu | fixed: một lối thoát chung cho bước 2, 3, 4; nói cách xử khi bản sao lưu lệch |
| P1 | tài liệu | Lùi không trả số bản trong luật của đợt | Dãy gọi đường gói 3.12.0 đã bị dời | E7 đọc tài liệu | fixed: cả hai chiều có lệnh soát LUAT.md kèm đạt khi |
| P1 | contract | Chưa cài 3.12.0 bằng lệnh claude thật mà chỉ hẹn | Hỏng lần đầu ngay trên máy thật | lượt diễn 01/01 | fixed: đã diễn nâng và lùi với 70 bản ghi; lộ thêm lỗi lệnh claude tự kéo chợ về bản cũ, công cụ đã sửa, E6 có ca và bản phá |
| P2 | tài liệu | Mục chờ gộp bị cất có thể trùng tên với mục lõi mới ghi | Giám sát không biết giữ bản nào | E7 đọc tài liệu | fixed: giữ bản mới, xoá bản cất |
| P2 | tài liệu, evals | Bước đóng lại pha khi thử chỉ nằm trong câu chữ; lưới không chạy cũng ra đạt | Pha mở cho mọi dãy trước khi lượt thử có kết quả | E8 | fixed: thêm khối lệnh đóng pha, E8 chạy cả lệnh ấy; lệnh soát lưới nói ra khi lưới không chạy |
| P2 | evals, contract | E7 đòi lệnh ở cả bước thao tác tay; bộ dò hồ sơ cũ không có phép đo | E7 đỏ oan; điều kiện 5 dựa vào công cụ chưa có đối chứng | đọc hồ sơ | fixed: sửa câu hỏi E7; bộ dò ghi vào Known limits |
| P2 | decisions | Câu trích của Mạnh không nói nâng giữa đợt | Người duyệt tưởng đã chốt thời điểm | đọc hồ sơ | fixed: dòng sổ chỉ nhận bản nâng và bản lùi, lúc ngừng do giám sát báo, ghi rõ giá theo phút |
| P2 | evals | E1, E4 chỉ có nghĩa trước khi gộp | Chấm lại sau này thì E4 đỏ dù không sai | đọc hồ sơ | accepted: ghi vào Known limits |
