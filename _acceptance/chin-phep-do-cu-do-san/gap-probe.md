---
slug: chin-phep-do-cu-do-san
at: 2026-12-27T18:52:56Z
verdict: findings
p0: 1
p1: 4
p2: 1
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | contract, evals | Phép E4 của hồ sơ HT46 cũng so nhánh với main mà không có trong bảng | Chấm lại sáu hồ sơ ở nhánh này thì E4 đỏ, tiêu chí cuối không thể đạt | Chạy E4 ở một nhánh khác main | fixed: thêm phép 10 vào bảng, AC-1, AC-2, E1, E2, Hỏi-1; soát lại mọi phép so với main trong sáu hồ sơ thì thấy thêm s01 E10, thêm thành phép 11 |
| P1 | contract, evals | Câu mới về lịch hứa rộng hơn điều đo được; phép 5 không có bước nào chạm lịch | Phép khác trong lượt chấm cài lịch mà phép 3 và 5 vẫn xanh | Đổi lịch giả giữa hai phép | fixed: thu hẹp về bước cài thử của phép 3, bỏ câu ở phép 5; bỏ đòi hỏi máy phải có lịch khác |
| P1 | contract | Ba tiêu chí đã ký sẽ được đo theo nghĩa mới mà người duyệt không được báo | Báo cáo ghi đạt trong khi lời tiêu chí nói «không có lịch» | Đọc tiêu chí cạnh phép đo | fixed: nêu ở Notes, ở Hỏi-2 và Hỏi-3; Notes của từng hồ sơ sẽ ghi kèm mã quyết định |
| P1 | evals | Ca đột biến của phép 4 đòi đỏ ở dòng không thể đỏ với bản script cũ | Ca đỏ oan, hoặc luật «không nạp lại» mất đột biến | Nhật ký hai lượt M5 cũ | fixed: đột biến sửa thẳng script hôm nay, nêu đúng dòng phải đỏ |
| P1 | contract | Không nói năm phép phạm vi trở thành phép soát lịch sử | Người duyệt tưởng chúng còn canh hàng về sau | Sửa bộ nạp ở commit mới rồi chạy phép 5 | fixed: nói thẳng ở Context, kèm phần nào của mỗi phép còn đọc mã hôm nay |
| P2 | design | Thiếu điều kiện để dữ liệu mẫu và bản dựng tạm chạy được | Mất một lượt chấm vì lỗi khung | Số bản thu, trường vùng, node_modules | fixed: ghi vào thiết kế §3; bỏ đòi hỏi bắt dòng trùng khỏi phép đã ký |
