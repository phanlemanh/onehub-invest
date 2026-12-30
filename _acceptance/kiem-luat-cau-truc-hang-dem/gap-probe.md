---
slug: kiem-luat-cau-truc-hang-dem
at: 2026-12-30T02:06:55Z
verdict: findings
p0: 3
p1: 11
p2: 1
---

Một lượt, tác tử ngữ cảnh sạch.
Người soát chỉ đọc hồ sơ, bảng luật, migration và mã; không chạy câu đếm nào. Bản câu đếm sau khi sửa chưa có người thứ hai đọc.

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | dem-so.sql | L2, L3, L5, L6 chỉ ra danh sách; L7 cộng hai nguồn thì đếm trùng; L8 không có cột đếm nút chưa qua thẻ. | 470 nút đã qua thẻ có thể bị đọc thành số của L8, trong khi số đúng là 0. | E1 | fixed: mỗi luật ra đúng một dòng `so`, kèm số vật đã xét |
| P0 | decisions.jsonl, Hỏi-1 | Trích sai bảng luật; nói bảy kiểm đỏ trong khi L2, L3 chỉ đỏ khi có gốc mới; không nêu chỗ khai «đã biết» của báo cáo sáng. | Người duyệt chọn trên một cái giá sai. | AC-4, E4 | fixed: viết lại câu hỏi, năm kiểm đỏ thay vì bảy; AC-4 viết cho cả hai lối |
| P0 | thiết kế §5, AC-6 | Mỗi câu 60 giây mà cả bước chỉ 120 giây, ghi ở cuối. | Hai câu quá giờ là tiến trình bị dừng trước khi ghi, mất cả sáu luật đã đếm, lặp lại cả ngày. | AC-6, E6 | fixed: ngân sách chung 100 giây, ghi luật đã xong, tối đa ba lần thử mỗi ngày |
| P1 | thiết kế §4 | Vi phạm mới không có đường thành «đã biết». | Kiểm đỏ nhiều tuần, vi phạm mới kế tiếp không đổi màu. | Hỏi-1 | accepted: nêu giá này trong Hỏi-1 và ngoài phạm vi; con số mới vẫn đổi |
| P1 | thiết kế §4, L7 L8 | Khoá sống theo tin. | Tin cuối hết hạn rồi có tin mới cùng cặp thì kiểm đỏ dù cây không đổi. | AC-4, E4 | fixed: phải vắng bảy đêm đo được mới coi là hết |
| P1 | AC-2, L7 | Bộ chặn của DB không cho trỏ sai loại, trừ nút loại toà, mà nút ấy đã phạm L1. | Hai kiểm cùng tăng, trái câu «bảy kiểm kia không đổi». | AC-2, E2 | fixed: khai trước ca chồng; ca L7 cấy bằng đổi loại nút |
| P1 | Đường đo | Đếm dòng thì tám dòng «không đo được» cũng ra 8. | Thước đạt mà không đo được gì. | Đường đo, E10b | fixed: chỉ đếm dòng khác skip |
| P1 | AC-6 | Nguồn rỗng hay đổi mã giá trị. | L4, L7 ra 0 và hiện «đạt». | AC-6, E6 | fixed: không có vật để xét là «không đo được» |
| P1 | AC-3 | «Tin đã gỡ» chưa định nghĩa. | Mã và câu đếm lọc khác nhau. | E1, E3 | fixed: tin không còn trong sale_offers |
| P1 | dem-so.sql, L5 | Câu đếm không bỏ dấu, thiết kế thì có. | «Hải Âu» và «Hai Au» lệch giữa hai bên. | E1 | fixed: câu đếm bỏ dấu |
| P1 | L3 | «CT2» vừa là không vi phạm vừa là điều kiện đỏ; TMDV là mở rộng luật chưa khai. | Số gốc ra 7 thay vì 4. | AC-3, E3 | fixed: chỉ tính hậu tố; phần còn lại hiện kèm; thêm một dòng sổ |
| P1 | L2 | Chưa rõ trùng tên y hệt và hai dự án khác tỉnh. | Hai người viết ra hai số. | E1 | fixed: trùng tên tính là một cặp; khác tỉnh vẫn tính, xem danh sách rồi chốt trước khi trình |
| P1 | thiết kế §4, đêm đầu | Sai sinh sau 02/12 thành «cũ». | L8 có vi phạm ở đêm đầu mà hiện vàng. | AC-4, E4 | fixed: L8 và phần nút nghỉ bắt đầu rỗng; hồ sơ áp liệt chỗ tăng so với 02/12 |
| P1 | dem-so.sql, L4 | Chọn dòng mới nhất không ổn định; dòng trống che dòng có khai. | Hai lượt ra hai tập toà, sinh vi phạm mới giả. | E1 | fixed: chỉ lấy dòng có khai, thêm khoá xếp |
| P2 | AC-5, khoá, L4 | Ghi sai nhịp chạy; chưa nói băm gì; L4 chỉ đọc S16. | Đổi tên nút thành vi phạm mới. | E4, Out of scope | fixed: sửa nhịp, băm id, khai L4 chỉ đọc S16 |

## Soát lại phần sửa

Tác tử ngữ cảnh sạch thứ hai, 30/12 chiều, chỉ đọc. Mười lăm mục trên: 9 đã sửa đúng, 6 sửa thiếu (2, 5, 7, 8, 12, 13), 0 sửa sai. Thêm năm lỗi P1, đều đã sửa:

| Lỗi | Xử lý |
|---|---|
| AC-4 cho lối kia của Hỏi-1 bắt cả L2, L3 đỏ, trái câu hỏi nói năm kiểm | AC-4 và E4 liệt từng luật theo đúng chữ bảng luật |
| Luật bảy đêm không có chỗ lưu, và hai câu cho hai màu khác nhau | Lưu số đêm vắng; màu chỉ xét khoá có mặt đêm nay; chỉ áp cho khoá cũ của L7 |
| Lần thu S16 mới bỏ khai thì L4 đứng mãi ở số cũ | Dự án mà lần thu mới nhất không dòng nào khai thì «không đo được»; thêm ca vào E6 |
| Câu «danh bạ đã đổi, 25 lên 41» chưa có căn cứ | Đã đo: câu ấy sai. 0 trong 41 toà tạo sau 02/12, view cũ hôm nay vẫn ra 25; khác vì cách đếm |
| L2 chưa có định nghĩa đủ để hai người ra cùng một số | Ghi cách chuẩn hoá ở thiết kế §3; cặp trùng y hệt tính cả tên một từ |

Các lỗi P2 về câu đếm đã sửa trước khi chạy. Phần sửa của lượt này chưa có người thứ ba đọc; câu đếm thì đã chạy, 0 lỗi.
