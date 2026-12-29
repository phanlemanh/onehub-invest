---
slug: chuan-dau-ra-cua-nguon
at: 2026-12-23T20:10:38Z
verdict: findings
p0: 3
p1: 2
p2: 0
---

# Phản biện context sạch — BT21 lệnh kiểm chuẩn đầu ra từng nguồn

Một tác tử tươi đọc đúng sáu tệp (thiết kế, hợp đồng, evals, sổ, bài học hồ sơ trước, ô cơ hội), không đọc mã.

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | design, evals E5 E6 | Khuôn ghi trần không chứa được trần «288 bản» của kho đuôi S06 và trần dừng khẩn của S03 | Gộp 60 phút thì kho đuôi không bao giờ vượt trần, chạy gấp ba vẫn đạt; S03 không có dòng trần nên ra «chưa khai chuẩn» | Trường số bản một ngày và số lần dừng khẩn; ca 288 đạt, 289 lệch | fixed: thêm hai trường, kho đuôi đếm bản, E5 E6 E9 thêm ca |
| P0 | design, sổ | Cửa sổ khuôn 24 giờ được ghi là lối duy nhất, trong khi số thời gian trong hồ sơ tự chọi nhau | Bản hỏng 30 giờ trước không được nhắc mà người duyệt không biết | Đo thật một con số; ca bản hỏng 30 giờ | fixed: đo trọn 24 giờ mất 21 giây, bảy ngày ước 170 giây; đổi căn cứ sang thước của mốc; giá của lối chọn ghi ở design và trên thẻ; E2 thêm ca |
| P0 | design, contract, sổ | Dòng cuối đếm nguồn «được phán» trong khi thước mốc đếm nguồn «đạt» | S09 lệch khuôn mà dòng cuối vẫn in 7 trên 7 | In hai số tách nhau | fixed: AC-6 và E6 in hai số, dự kiến 7 được phán và 6 đạt; hai dòng sổ đổi căn cứ |
| P1 | design, evals E4 | S08, S10 so với đúng một lượt trước nên tự xanh lại sau một lượt hỏng | S10 rơi 37 xuống 20 rồi đứng ở 20, tuần sau ra 100% | Chuỗi 37, 20, 20 phải còn lệch | fixed: so với lượt cao nhất trong bốn lượt trước, E4 thêm bốn ca; số bốn nằm trong bảng xin duyệt |
| P1 | evals E5 E10 | Nhật ký bộ canh S03 dựng tay, không lấy từ bên ghi | Bộ canh ghi khác khuôn thì lệnh đếm 0 và báo đạt | Sinh dòng bằng chính lệnh ghi của bộ canh; đối chiếu nhật ký thật | fixed: E5 rút lệnh ghi từ zalo-watchdog.sh, dòng lạ là «không đo được»; E10 đối chiếu nhật ký thật |
