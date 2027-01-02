---
slug: che-ten-nguon-trong-chu-bai
at: 2026-12-25T14:06:26Z
verdict: findings
p0: 2
p1: 15
p2: 11
---

Một lượt, tác tử ngữ cảnh sạch, chỉ đọc năm tệp hồ sơ, không đọc mã nguồn. Các sửa sau lượt này chưa được soát lại.

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | evals E1; contract AC-3 | E1 đòi 9/9 ô hiện mã, trong khi AC-3 đòi ô nháp để trống | Làm đúng AC-3 thì E1 đỏ | Tách kỳ vọng ô nháp | fixed: E1 đòi 23/23 ô hiện mã và 1/1 ô nháp trống, bảng kỳ vọng viết trước |
| P0 | evals E1, E2, E3 | «Trước vòng» ghim ở một commit cũ, trong khi hàng khác còn đổi cùng trang | Thay đổi của HT102 làm phép đo đỏ dù HT95 đúng | Bản trước là cây đang chấm, chỉ tắt che | fixed: mọi phép so dùng «cây không che»; ghi ở đầu evals và Notes |
| P1 | contract Notes | Nhánh «giữ nguyên» chưa nói phép đo nào đổi | Rút hai AC mà E1, E9, E10 vẫn đòi che | Ghi sẵn nhánh | fixed: Notes liệt AC, E rút và số ô còn 10; ảnh Gắn nhãn tách thành E13 |
| P1 | design câu cho Mạnh | Không nói từ thường cũng bị đổi, chưa có số bài | Mạnh chọn mà không biết quy mô | Đếm trên bản chép | fixed: đếm ở M5, bảng câu hỏi có số bài và giới hạn này |
| P1 | design câu cho Mạnh; decisions d-5 | Không nêu giá của ô nháp để trống | Người gắn tưởng máy không đọc được | Đếm số ô, nêu giá | fixed một phần: nêu giá, đếm được 0 trong 6.383 ô; không thêm câu báo trên màn vì hôm nay không có ca nào |
| P1 | contract AC-4; evals E6 | Mã S0x vẫn lưu được với căn cứ khác «Chữ bài» | Mã thành nhãn mà không phép đo nào nói | Chốt chặn hay chấp nhận | accepted: ghi ở Known limits và bảng câu hỏi; E6 thêm ca này với kỳ vọng 200 |
| P1 | design mục 2; contract AC-3; evals E5 | Hai cách viết của cùng nguồn ra cùng mã, ô lệch thành khớp | Bảng so ở lượt hai nói sai | So trên giá trị gốc | accepted: ghi ở Known limits; 0 nhãn và 0 ô nháp mang tên nguồn, đổi bảng so thì phải thêm trường dữ liệu; E5 đo dấu khớp và lệch ở ca thường |
| P1 | contract AC-1, AC-2 | «Chữ khác giống hệt» trái với «che xong mới cắt» | Bài dài hiện thêm chữ ở cuối, E1 đỏ oan | Nêu ngoại lệ | fixed: AC-1 trỏ AC-2; E4 so tuyệt đối với 600 ký tự đầu của bài đã che |
| P1 | evals E1; Coverage | Một hàng gộp nhiều trường, chỉ một tên giả | Một trường ở lượt hai còn lọt mà lệnh vẫn đạt | Mỗi trường một tên giả | fixed: 24 ô liệt tên ở Coverage |
| P1 | evals E7 | Không đòi ô có mã | Trả trống vẫn xanh | Đòi đúng chuỗi kỳ vọng | fixed: 20/20 ô bằng chuỗi có mã, bản sao trả rỗng phải đỏ |
| P1 | contract AC-5; evals E7 | Câu «Chỉ biết phường» không được đo | Trang nói sai | So câu này | fixed: E7 so câu này; ca thiếu bảng sổ ghi ở Known limits |
| P1 | evals E9, E10 | Khối lỗi chỉ đo ở mức hàm | Trình duyệt nuốt lỗi, hiện danh sách trống | Đo trên trang thật | fixed: thêm E14 trên trang; E9 đòi API không trả 200. Không phải sửa route: hàm ném lỗi thì route tự trả lỗi |
| P1 | evals E6 | Không ai bấm Lưu trên trang thật | Biểu mẫu gửi khác bản test tự dựng | Bấm Lưu rồi đọc DB | fixed: thêm E12 |
| P1 | decisions d-6, d-8; contract AC-8 | Nói chữ lên cloud đã qua bộ che, trong khi tên nhóm được miễn | Mạnh tưởng cloud sạch | Nêu số và nơi nhận | fixed: dòng sổ mới thay d-6, d-8; tiêu đề ghi «Ở máy thu»; 0 trong 92 tên nhóm mang tên nguồn; chuyển HT104 |
| P1 | decisions d-7 | Hai trang bị bỏ ngoài mà thẻ chưa nói | Mạnh tưởng luật 6 đã trọn | Nêu ở cổng | fixed: dòng sổ mới ghi HT104; nêu trong tin kèm thẻ |
| P1 | contract AC-6 | Cả hồ sơ chờ một hàng chưa vào main | Ba trang xong mà không chấm được | Ghi lối tách | fixed: Notes ghi lối chuyển AC-6 sang HT104 và số ô còn 23 |
| P1 | decisions d-4 | Ghi «một lối ra» cho cả hai trang | Mạnh không biết có lối nhẹ hơn ở Dòng chảy dữ liệu | Nêu lối ấy | fixed: thiết kế ghi lối báo lỗi riêng ô chữ và lý do không chọn |
| P2 | evals paths | Thiếu bộ che và vài tệp | Sửa bộ che mà bằng chứng vẫn được coi là mới | Đối chiếu paths | fixed: mọi E dùng chung danh sách tệp, có bộ che và sổ tên |
| P2 | evals E4 | Cho qua mẩu 1–2 ký tự; ca không vắt mốc bị đếm chung | Còn sót hai ký tự vẫn đạt | So tuyệt đối | fixed: so tuyệt đối; tách 16 ca vắt mốc và 5 ca đối chứng |
| P2 | evals E1–E3 | Chung lệnh nên một phép trượt kéo cả nhóm | Không biết phép nào trượt | Dòng kết quả riêng | fixed: mỗi phép một dòng, trượt vẫn in đủ các dòng khác; mã thoát vẫn chung |
| P2 | evals E3 | Không có chiều đỏ, không ghim cỡ dữ liệu | Sổ vài tên thì luôn nhanh | Ghim cỡ, cấy trễ | fixed: 42 tên, bài 1.500 ký tự, 1.000 căn, 92 nhóm; bản sao chèn trễ phải bị bắt |
| P2 | evals E8, E2 | Mẫu nhật ký và bản tin viết tay | Dữ liệu thật khác khuôn | Sinh bằng bên ghi | fixed: E2 dùng chính lệnh dựng bản tin; E8 lấy khuôn từ hàm ghi |
| P2 | evals E1 | Vai dưới Vận hành không có đối chứng | Đăng nhập hỏng cũng ra 0 chữ bài | Đòi dấu riêng của vai | fixed |
| P2 | contract AC-3, AC-6 | Hai nhóm trùng tên sau che ở ô chọn nhóm và bảng Thu thập | Lặp hoặc mất dòng | Đo ở cả ba nơi | fixed: E1 đo ba nơi và lỗi console |
| P2 | evals E10 | Thiếu ảnh lượt hai, bảng trường hợp, khối lỗi | Màn vỡ mà không ảnh nào thấy | Thêm ảnh | fixed: tách E10, E13, E14 |
| P2 | decisions d-10 | Không có bài mẫu cho Mạnh xem | Chọn mà chưa thấy | Kèm một ví dụ | fixed: tin kèm thẻ có một câu mẫu trước và sau khi che, tên giả |
| P2 | contract AC-3, AC-7 | Thiếu nhãn hai lớp | Một lớp xanh cũng qua | Gắn nhãn | fixed |
| P2 | design bảng phủ ca | Chưa chứng đã liệt đủ ô chữ | Ô ngoài danh sách vẫn lộ | Cấy tên giả vào mọi cột chữ | fixed: E1 cấy mọi cột chữ rồi soát cả trang |
