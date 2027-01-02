---
slug: s06-thu-so-hong-phai-bao
at: 2026-12-26T22:46:22Z
verdict: findings
p0: 1
p1: 4
p2: 2
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | contract AC-1, AC-2 | Hai tiêu chí mâu thuẫn ở lượt có một hay hai tin | Lượt hai tin đều 500: một tiêu chí đòi hỏng, một tiêu chí đòi xong | Ca 2 trên 2 và 3 trên 3 | fixed: AC-1 chỉ áp từ ba tin; AC-2 nói rõ lượt một hay hai tin thoát 0; E2 thêm ca |
| P1 | contract AC-2, AC-4 | Tin đã rời danh sách và trang 404 không được phân biệt | Ba tin liền bị gỡ làm lượt lành bị báo hỏng | Ca ba tin liền đã rời danh sách | fixed: AC-2 định nghĩa và không cộng, kể cả khi trả 404; E2, E5 thêm ca; Notes ghi log cũ không đếm được 404 |
| P1 | contract Coverage | Thiếu hai ô: bấm nút không ra số, và không tải được trang | Người duyệt tưởng hai ca ấy còn hở | Thêm ô kèm số đếm | fixed: hai ô ấy đã dừng lượt và báo hỏng từ trước vòng (đối chiếu mã 27/12), thêm vào Coverage và E5 |
| P1 | evals E3 | Nạp bù chỉ thử một lượt hỏng | Hỏng hai lượt liền thì số của lượt đầu nằm ngoài DB mãi | Ca dồn hai lượt, và lượt không có tin mới mà DB vẫn hỏng | fixed: AC-3 và E3 thêm ca dồn, bản phá chỉ nạp bản cuối |
| P1 | decisions, contract | Câu trích không quyết được việc chạy tiếp khi nguồn đang hỏng; giá ghi 25 trang mà số nền có lượt 280 [sua-thuoc-gt5-gom-tin#F1] | Người duyệt trên số sai | Đưa thành câu hỏi, ghi trần thật | human-gate1: dòng sổ mới thay dòng cũ, thành câu hỏi trên thẻ; Out of scope ghi 25 tin mỗi lượt, ba lượt mỗi ngày, tối đa 75 trang |
| P2 | evals E1 | Chỉ xét dòng bước, không xét chữ hỏng trong sổ | Sổ xếp sai mà phép đo vẫn xanh | Cho log qua bộ nạp sổ thật | fixed: E1 |
| P2 | evals E4 | Nói không ca nào bị sửa nhưng không so với bản trước vòng | Ca cũ bị nới mà phép đo vẫn xanh | Chạy tệp test lấy từ sha trước vòng | fixed: E4 đổi lệnh |
