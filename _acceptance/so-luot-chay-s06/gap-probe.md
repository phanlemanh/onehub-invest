---
slug: so-luot-chay-s06
at: 2026-12-21T10:20:03Z
verdict: findings
p0: 2
p1: 5
p2: 7
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | ledger, design, evals | Căn cứ «bộ cảnh báo có sẵn thấy lượt nạp hỏng» trích câu không nói nơi quét lịch; E7 đưa thẳng tệp log cho hàm đọc | Lịch nằm ngoài nơi quét thì bộ nạp hỏng mà không ai được báo | E7 để bộ cảnh báo tự liệt kê log từ lịch đã cài | fixed: đã đọc mã, bộ đẩy quét cả LaunchAgents lẫn pipeline/cron; dòng sổ mới trích đúng câu ấy thay dòng cũ; design §3.6, AC-6, E7 đi trọn từ lịch tới dòng báo, có chiều đỏ |
| P1 | evals, contract | E8 đo «job không đổi» bằng diff của nhánh đang đứng | PR sau sửa scripts/ rồi ghim lại hồ sơ này thì đỏ oan; trên main thì diff rỗng mà vẫn xanh | Ghim hai sha của vòng | fixed: AC-7 tách hai vế; E11 mới chạy trên hai sha ghi trong hồ sơ; E8 không đọc git |
| P1 | design, evals | Khoá dòng và khoá lượt chỉ mịn tới giây | Dòng hỏng cùng giây với dòng xanh bị bỏ; hai lượt cùng giây nhập làm một; cắt log giữa lượt tách lượt làm đôi | Ô cùng giây khác mã, ma trận không sleep, ô cắt giữa lượt | fixed: khoá theo băm dòng và lần xuất hiện, hậu tố khoá lượt, lượt đang mở đọc từ sổ; E5, E6, E9 thêm ô |
| P1 | design, contract | Mã thoát 3 không có đường về 0; --kiem không thể đạt 100% | Một dòng hỏng thành 96 cảnh báo mỗi ngày, lỗi thật chìm | Ô chạy lại lần hai, --kiem trên log có dòng lệch và log đã cắt | fixed: bảng job_step_rejects, chỉ thoát 3 với dòng lỗi mới; --kiem đếm riêng; E4, E7 thêm ô. Không điền lại step_no cho bước khai muộn: E8 đỏ ngay khi tệp bọc thêm bước mà chưa khai |
| P2 | contract | Câu đo chỉ lọc failed nên bỏ sót lượt bị giết | Máy khởi động lại giữa lượt đêm, truy vấn trả 0 dòng | Câu đo trả cả lượt bị cắt | fixed: trạng thái interrupted và open; E6 chạy nguyên văn câu trong Đường đo |
| P0 | design, thẻ | Lượt soát 2: bộ cảnh báo đọc được dòng hỏng nhưng không báo người, vì `JOB_BAT` rỗng tới khi VH5 xong; thẻ lại hứa «sẽ báo người» | Lịch đã cài, bảng chưa áp: lượt nạp hỏng mỗi 15 phút, chỉ nhật ký biết | Chạy lượt cảnh báo ở chế độ thử tới quyết định báo hay không | fixed: bỏ lời hứa ở design, hợp đồng, thẻ; thêm mục ngoài phạm vi và dòng sổ để Mạnh thấy; E7 đo tới dòng WARN và tự đổi vế khi VH5 bật |
| P1 | contract, evals | Lượt soát 2: chưa định nghĩa sha gốc | Nhánh lấy main có ZC29, phép đo đỏ oan vì năm tệp dưới scripts/ | Ô «nhánh lấy main» phải xanh | fixed: sha gốc là điểm chung với main sau lần lấy main cuối; E11 thêm ô |
| P1 | design, evals | Lượt soát 2: lượt mất dòng của một bước ở giữa hiện xanh | Dòng bước 2 mã 137 bị cụt, bốn bước kia xanh, lượt hiện `ok` | Lượt thứ 9 trong ma trận | fixed: `ok` đòi đủ số bước; E6 thêm lượt và chiều đỏ |
| P2 | evals | Lượt soát 2: hai sha có thể cũ sau bản sửa ở lượt chấm | Bản sửa chạm scripts/ mà phép đo vẫn xanh | Ghi lại sau mỗi bản sửa | fixed: E11 đòi ghi lại; đọc lại trước Cổng Bằng chứng |
| P2 | design | Lượt soát 2: bước lạ ở đầu chuỗi bị nối vào lượt trước, mà phép so chuỗi không nằm trong CI | Tệp bọc thêm bước đầu, lượt hôm trước thành hỏng | Phép so chạy trong `npm test` | fixed: dời test thuần vào `pipeline/scripts/`; ghi giới hạn |
| P2 | design | Lượt soát 2: bảng dòng lỗi thiếu số lần xuất hiện | Hai dòng cụt giống hệt nhau: dòng sau không báo, lệnh kiểm đỏ mãi | Ô hai dòng cụt giống nhau | fixed: cùng khoá với bảng chính; E4, E7 thêm ô |
| P2 | design, evals | Lượt soát 2: chưa rõ lệnh kiểm đếm dòng dính và dòng ghi dở ra sao | Dòng dính lọt phép đếm, lệnh in 100% dù thiếu | Ô dòng dính, ô dòng dở | fixed: đếm ở mọi vị trí, trừ dòng cuối chưa xuống dòng; E4 thêm ô |
| P2 | design | Lượt soát 2: mã thoát 2 lặp mỗi 15 phút | Khi VH5 bật job này, issue mở rồi đóng lặp | — | deferred: ghi vào giới hạn, chuyển VH5 |
| P2 | contract | Lượt soát 2: lượt sáng bị giết vẫn là «đang chạy» tới lượt chiều | Hỏi lúc 08:00 thì câu tra trả 0 dòng | Lùi giờ bước cuối quá 2 giờ | fixed: quá 2 giờ thành `incomplete` và vào câu tra; E6 thêm ô |
