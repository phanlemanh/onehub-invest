---
slug: s01-quet-them-giua-tuan
at: 2026-12-29T05:09:00Z
verdict: findings
p0: 1
p1: 5
p2: 6
---

Một lượt, tác tử context sạch, đọc hồ sơ và mã, thử hàm thật cùng một nguyên mẫu tệp bọc với lệnh giả; không gọi nguồn, không chạm DB. Máy soạn kiểm lại trên mã
rồi mới sửa; riêng P0 đã chạy lại bằng hàm thật trước và sau khi sửa. Các sửa sau lượt này chưa được soát lại.

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | contract AC-4, evals E4 | Lệnh kiểm chuẩn coi lượt thứ Tư là lượt tuần | Chủ nhật hỏng mà dấu mất, vì thứ Tư lành xoá hoặc che nó | So dấu với cùng lịch không có lượt thứ Tư | fixed: tách loại riêng trong ban-thu.mjs, viết lại AC-4, E4; thêm E6 |
| P1 | contract AC-5, evals E5 | Một ca có sẵn trong bộ kiểm pipeline chạy tệp bọc với ngày thật | CI đỏ mọi thứ Tư từ ngày bắt đầu, và ngủ thật | Chạy trọn tệp ca ấy với hai đồng hồ giả | fixed: thêm vào phạm vi và E5 |
| P1 | contract | Đổi điều ZC36 đã ký mà không nói | Lần chấm lại ZC36 đỏ | Probe trước sau của ZC36 | fixed: nêu ở Notes, thành câu hỏi trên thẻ |
| P1 | contract AC-3, evals E3 | Sổ lượt chạy vẫn ghi lành khi lượt báo hỏng | 0 thẻ, thoát 1, mà dòng JOB STEP mã 0 | Đòi mã của JOB STEP | fixed: xét trong hàm bước, E3 có bản phá riêng |
| P1 | evals E5 | Lọc tên ca bỏ sót một ca chạy tệp này | Ca thư viện vắng đỏ mà phép đo xanh | Chạy trọn tệp | fixed |
| P1 | contract AC-3, Coverage | Gộp trang trống hẳn với trang có khung mà 0 thẻ | Hứa chữ «0 thẻ» ở ca không có chữ ấy | Tách hai dạng | fixed; số lần thật đổi từ «không biết» thành 0 |
| P2 | contract Coverage | Lượt bù khi đã sang thứ Năm mất im lặng | Máy ngủ qua nửa đêm | Đếm ba tuần | accepted: máy thu không ngủ; ghi ở Coverage |
| P2 | contract Coverage | Đứt giữa chừng thì mất hết trang đã quét | Trang 9 quá giờ | Ca đứt ở trang 9 | fixed |
| P2 | contract AC-1, evals E1 | «Số căn» có hai cách hiểu; căn mới không có lệnh đo | In 270 thay cho 241 | Hai số khác nhau trong ca giả | fixed: chốt số không trùng, thêm do-can-moi.mjs |
| P2 | design | Không cấm hai lời gọi bước thu | Sổ lượt chạy đếm hai bước | Ca SLM-AC-7 sẵn có | fixed |
| P2 | design | Nhãn Ops và chú thích sai vào thứ Tư | Người xem tưởng chỉ một trang | — | chú thích: fixed; nhãn Ops: ngoài phạm vi |
| P2 | design, evals E1 | Bẫy bash 3.2 khi biến đứng cạnh chữ Việt | Chạy tay từ terminal thì hỏng | Ca với locale UTF-8 | fixed |
