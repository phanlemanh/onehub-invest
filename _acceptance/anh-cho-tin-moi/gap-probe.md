---
slug: anh-cho-tin-moi
at: 2026-12-29T08:09:58Z
verdict: findings
p0: 1
p1: 12
p2: 3
---

Một lượt, tác tử context sạch, đọc hồ sơ, mã dựng ảnh, đồng bộ, API và các hồ sơ đã ký liên quan; không chạy test, không DB. Máy soạn đếm lại các số bị nghi trên bản chép ở M5 trước khi
sửa. Các sửa sau lượt này chưa được soát lại.

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | contract AC-6, thiết kế | Điều kiện gửi ảnh nằm ở lượt đồng bộ đang chạy theo lịch, không qua công tắc | Gộp xong là gỡ ảnh trên API khi chưa có lời Mạnh | E7, E11: công tắc tắt thì tập dòng gửi đi không đổi | fixed: đặt sau công tắc, AC-6 |
| P1 | contract AC-5, AC-6 | So theo khoá thì rơi ảnh đúng khi khoá đổi | 200 dòng đúng bị gỡ khỏi cloud | E7: dòng đổi khoá còn ở cloud | fixed: so theo nội dung |
| P1 | contract AC-7 | Trần 200 tệp mỗi lượt tự khoá ở đợt đầu, mà 96 lượt một ngày thì không chặn được | Lượt nào cũng đỏ, hoặc xoá hàng loạt | Đếm tệp mồ côi thật: 510 | fixed: trần theo ngày, đợt đầu người mở |
| P1 | contract | Không nói phép đo đã ký nào sẽ gãy | Gộp xong tám phép đo đỏ | Bảng hồ sơ đã ký | fixed: bảng ở hợp đồng và thiết kế §9; chưa chạy thử các ca |
| P1 | evals E1 | API chỉ nhận gốc https | Phép đo luôn đỏ, hoặc phải nới API | Thùng giả HTTPS | fixed |
| P1 | contract AC-4 | Gộp lỗi mạng với trả sai khuôn | Mạng hỏng 45 phút là mất ảnh vĩnh viễn | E4: hỏng bốn lượt rồi lành | fixed |
| P1 | contract AC-8 | Không đo việc hỏi lại ảnh bị loại theo câu hỏi cũ | Đổi câu hỏi mà không có tác dụng | E14 | fixed: AC-12 |
| P1 | contract AC-7 | Thiếu ba cửa của lệnh xoá đã ký ở HT69 | Xoá tệp cloud còn dùng | E8: ba chiều đỏ | fixed |
| P1 | thiết kế §5 | Chưa khai sổ chờ gỡ và liên kết nội dung với tệp | Đẩy tệp thứ hai cho cùng ảnh | E5: cùng tên tệp | fixed |
| P1 | contract, lộ trình | Số nền sai tập và đếm cả ảnh của tin khác | Tưởng 60 tin đã có ảnh, thật ra 4 | probes/dem-dung-tin.mjs, đếm lại 29/12 | fixed: 2 trên 1.497 |
| P1 | contract AC-8 | Không nói mức lọt còn có thể, không có lối gỡ ngay một ảnh | Ảnh giấy tờ lọt vẫn mở được cả tuần | E14 | fixed: mẫu 300, nêu 1,5% trên thẻ, AC-12 |
| P1 | contract AC-10 | Giờ lên cloud không có nguồn số | Thước lấy giờ ghi ở máy thu, báo sớm hơn thật | E12: chiều đỏ tính sớm | fixed: cột giờ ghi sau đồng bộ |
| P1 | contract AC-9 | Lệnh không khoá vào S03 | Ảnh S06 tự lên trước cổng AC9 | E11: cấy tin S06 | fixed |
| P2 | probes | Bỏ sót ảnh của bài chỉ có ảnh ghép vào tin | Đếm sai số tin mang ảnh lạ | Dùng đúng luật ghép của bước nạp | fixed: 416 thành 372 |
| P2 | contract AC-9 | Cảnh báo kêu suốt đợt bù; lịch mới chưa vào sổ lượt chạy | Người trực quen tay bỏ qua | E11 | fixed |
| P2 | thiết kế, evals E4 | Hai số không có câu đếm; trần 10 phút không đo giờ kết thúc | Lượt kéo dài khi model treo | E4: kết thúc trong 12 phút | fixed |
