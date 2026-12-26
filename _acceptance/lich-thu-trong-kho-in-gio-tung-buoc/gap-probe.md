---
slug: lich-thu-trong-kho-in-gio-tung-buoc
at: 2026-12-24T05:08:24Z
verdict: findings
p0: 0
p1: 4
p2: 1
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | contract AC-4, evals E5 | Lượt chết trước khi xong bước đầu không để lại dòng ghim, mà AC-4 hứa «incomplete» cho mọi lượt đứt | Lượt thu S01 bị giết sau 40 phút, sổ trống, người đọc tưởng lịch chưa chạy | Chạy tệp bọc thật, dừng giữa chừng, nạp đúng log ấy | fixed: thêm E8 nạp dòng ghim của năm tệp bọc thật ở 51 cảnh; AC-4 viết lại; giới hạn khai ở Out of scope |
| P1 | contract AC-4, decisions | Lượt dừng sớm mà lành chưa có trạng thái; căn cứ «một lối» của lượt hết thị trường không đứng | Lượt lành bị sổ báo dở, phép đo sau gộp trượt | Bảng cảnh dừng sớm và trạng thái | fixed: bảng «Khi sổ không khớp mã thoát», E8 ghim từng cảnh; dòng sổ thay bằng dòng nói rõ đánh đổi |
| P1 | contract Context | «Phần lớn nhịp không có việc» trái với số của chính hồ sơ | Người duyệt chấp nhận đánh đổi trên tiền đề sai | Đếm nhiều ngày | fixed: 200–222 nhịp nạp, 66–88 nhịp trống mỗi ngày; nói luôn số lượt sổ nhận thêm |
| P1 | contract AC-1, evals E1 | Cảnh «bị dừng» chỉ có ở thu đuôi S06 | S02 bị dừng giữa lúc thu để lại khoá hay tiến trình con khác bản cũ | Số cảnh theo từng lịch, tổng khớp | fixed: thêm cảnh bị dừng cho bốn lịch kia, 47 thành 51; bảng ghi số cảnh từng lịch |
| P2 | evals E4, decisions | Vế «lịch đang cài» không đo trong bộ thử thuần; bỏ S16 không có dòng sổ | Danh sách trong kho lệch với lịch đang cài mà E4 vẫn xanh | Chạy `--phu` trên máy thu trước cổng | fixed: số đo trên máy thu ghi ở Notes; thêm dòng sổ bỏ S16 |
