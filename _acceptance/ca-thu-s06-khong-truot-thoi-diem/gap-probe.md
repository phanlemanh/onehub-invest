---
slug: ca-thu-s06-khong-truot-thoi-diem
at: 2026-12-21T19:02:08Z
verdict: findings
p0: 1
p1: 12
p2: 6
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | design | Ca W17-đỏ dựa vào 0,5 giây nên tự nó phụ thuộc máy nhanh chậm | Runner CI nghẽn hơn 0,5 giây, TERM tới sau khi bẫy đã gắn, ca đỏ không thấy lỗi mong đợi và CI đỏ lại vì chính ca mới | Giữ khe bằng dấu hiệu, không bằng giây | đã sửa: hai ca đỏ giữ khe tới khi TERM đã gửi (design mục 6) |
| P1 | contract | Còn đường thứ hai ra «143 !== 130»: bộ thu thoát nhanh hơn một nhịp kiểm | Script đứng yên lâu sau TERM, W8 đỏ cùng chữ dù đã chờ đủ dấu | Ghi rõ bộ thu giả sống bao lâu sau TERM; ca đỏ kiểm dấu sẵn sàng chưa có | đã sửa: bộ thu giả W8 sống thêm 2 giây; phần dư khai ở Notes |
| P1 | evals | Không gì chứng W5, W8 thường ngày dùng bước chờ mới | Để sót bước chờ cũ ở một chỗ, mọi phép đo vẫn xanh | Đếm chỗ gửi TERM | đã sửa: một chỗ gửi TERM duy nhất, E7 đếm |
| P1 | evals | Không biết ba bước đã chạy đủ và đã bị chậm thật | Độ trễ chỉ trúng một nhánh mà vẫn báo đạt | Kiểm tên bước và dấu đã chậm | đã sửa: AC-1, AC-2, E1, E2 |
| P1 | evals | Ép trễ ở script không có chiều đỏ | Chèn trễ sai chỗ mà vẫn xanh | Thêm ca W18-đỏ | đã sửa: AC-2, E2 lên 3 ca |
| P1 | design | Không buộc bẫy TERM đứng trước dấu | Script đảo hai dòng bẫy, dấu ra sớm, lỗi trượt trở lại | Mốc gồm cả hai dòng đúng thứ tự | đã sửa: design mục 2, W18 mất mốc |
| P1 | contract | Chữ của bản không KILL trùng chữ của lỗi trượt khe | Đỏ vì trượt mà vẫn tính là đạt | Tách bằng trạng thái đã hay chưa nhận tín hiệu | đã sửa: AC-3, design mục 4 |
| P1 | design | Ba ca đối chứng W5 không ghim chữ | Lỗi mất mốc hay quá hạn chờ dấu làm ca đối chứng xanh giả | Ghim chữ cả năm, lỗi khung thử là kiểu riêng | đã sửa: AC-3, design mục 3 và 5 |
| P1 | evals | Phép tráo mẫu không có lượt nền chưa tráo | Bản chép thiếu tệp nên đỏ, probe báo đạt | Chưa tráo phải 2/2 xanh; lời đỏ có chữ thật | đã sửa: E4 |
| P1 | design | Tệp pid ra muộn hơn, ca khác có thể đọc hụt | Ca mới trượt thời điểm | Liệt kê chỗ đọc tệp pid | đã soát: chỉ bước dọn đọc, sau khi ca xong; E6 chạy trọn tệp |
| P1 | evals | 20 lượt trên máy rảnh không phân biệt bản cũ với bản sửa | Bản cũ cũng 20/20 xanh | Lặp cả ca ép trễ | đã sửa: mỗi lượt có W17 và W18 ép trễ (E5) |
| P1 | contract | Lỗi ở CI Linux mà không đòi bằng chứng CI | Ca mới bị bỏ qua hay chạy khác trên CI | Đọc nhật ký ci-test của PR | đã sửa: Notes, điều kiện trước khi gộp |
| P1 | evals | E6 không tự đếm ca và ca bị bỏ qua | Xoá hay bỏ qua một ca mà lệnh vẫn thoát 0 | Đếm đúng số ca | đã sửa: E6 đòi 56 ca |
| P2 | evals | W18 mất mốc chỉ thử thiếu, không thử thừa | Hai dòng bẫy, dấu ra sớm | Thêm bản hai dòng | đã sửa: ba bản |
| P2 | evals | Bộ đếm có thể tính ca ngoài mẫu lọc là bị bỏ qua | Đỏ giả tuỳ bản Node | Chỉ xét ca khớp mẫu, in bản Node | đã sửa: E1 |
| P2 | evals | E7 không khai thư mục s06-dung-som | Commit sau chạm hồ sơ ấy mà không ai thấy | Thêm vào paths | đã sửa: E7 |
| P2 | contract | Việc sửa khe thật chưa có mã theo dõi | Lỗi bị quên | Ghi rõ chưa có mã | đã sửa: Out of scope, sổ |
| P2 | contract | Không nói bộ ca thử mù với khe của script | Khe nới rộng mà ca vẫn xanh | Chép cái giá vào Out of scope | đã sửa: Out of scope |
| P2 | contract | «Các tệp khác» không nêu số lượng | Ký mà không biết phần còn lại | Đếm tệp | đã sửa: 16 tệp, chưa soát |
