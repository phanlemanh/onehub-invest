---
slug: gia-tot-khong-lap-can
at: 2026-12-26T16:18:48Z
verdict: findings
p0: 0
p1: 6
p2: 1
---

# Phản biện ngữ cảnh sạch

Người đọc: một tác tử con chỉ đọc năm tệp (thiết kế, hợp đồng, phép đo, sổ quyết định, bài học từ hồ sơ trước). Giờ ở đầu tệp là lúc ghi tệp này.

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | contract AC-10, design §5, evals E12 | Lùi bằng xoá trắng cột không bền vì mỗi lượt xếp hạng ghi lại cả bảng | Xoá trắng sau khi gom nhầm, lượt kế gom lại y như cũ mà E12 vẫn xanh | Lùi, chạy lại xếp hạng, số dòng vẫn bằng số tin | fixed: cách lùi là bỏ cột; E12 chạy thêm một lượt, chiều đỏ là chính lệnh xoá trắng |
| P1 | contract AC-2, AC-3, evals E2, E3 | Bắc cầu qua phòng ngủ, giá, diện tích chưa có ca | A 2PN, B thiếu, C 3PN vào một nhóm; giá lệch 4% hai lần thành hơn 8% | Ca bắc cầu cho từng trường, đảo thứ tự; phép đếm riêng kiểm đủ trường | fixed: AC-2, AC-3 nêu đủ trường; E2 thêm bốn ca; bản đo thử có 0 cặp trái trong 94 nhóm |
| P1 | contract AC-1, evals E1 | Không nói chuỗi nào không phải mã hàng | Ngày tháng viết liền thành mã hàng, gom hai căn khác nhau | Ca âm cho ngày tháng, mã căn viết liền, số điện thoại, giá; đối chứng dương | fixed: AC-1 và E1 thêm bốn ca âm; đo trên 48 mã thật, 0 mã giống ngày tháng |
| P1 | contract AC-4, evals E4 | Một cặp mỗi nhóm không đo được nhóm sai; không ghi ai đọc; chiều đỏ không ở biên | Nhóm 9 tin lẫn một căn lạ chỉ trúng 8 trên 36 lần; tỉ lệ thô thay cận Wilson vẫn xanh | Đọc mọi tin so với đại diện, tính theo nhóm, chiều đỏ ở 3 và 4 nhóm sai | fixed: AC-4, E4 viết lại đúng như vậy, ghi danh tính người đọc |
| P1 | contract Số đổi trên màn, Hỏi-1, design §4 | Số trình người duyệt nói mạnh hơn bằng chứng | Người duyệt tưởng 100 dòng đầu hết lặp và mức sai gần 0 | Ghi số còn lặp ước tính, cận trên, ai đọc; giải thích 250 và 155 | fixed: đo lại 66–68 thành 91–94 căn; Hỏi-1 ghi 8/22, giới hạn mẫu; đọc bù 62 cặp nối nhờ mã hàng |
| P1 | contract AC-7, evals E8, E9 | Căn S06 nhiều tin cũng vào mục mới nhưng không có phép đo | Mục trống hoặc câu giải thích sai ở căn S06 | Ca S06 hai tin ở E8 và E9 | fixed: AC-7 nêu cả S06; E8, E9 thêm ca |
| P2 | evals E10, E11 | Mốc so là nhánh chính đang đổi | Hàng khác sửa tệp đẩy cloud trước thì E11 đỏ oan | So với gốc nhánh, in sha | fixed: đổi mốc về merge-base |
