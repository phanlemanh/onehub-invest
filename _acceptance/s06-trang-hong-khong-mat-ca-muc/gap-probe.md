---
slug: s06-trang-hong-khong-mat-ca-muc
at: 2026-12-30T01:41:00Z
verdict: findings
p0: 2
p1: 4
p2: 3
---

Một lượt, tác tử context sạch, đọc hồ sơ nháp, mã và các bên đọc phía sau; không chạy test, không gọi nguồn. Máy soạn kiểm lại từng điểm trên mã rồi mới sửa. Phần
sửa sau lượt này đã được một tác tử khác soát lần hai trên mã (bảng thứ hai).

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | contract AC-5, bộ quét | Tách ghi chú manifest theo vùng làm phần chạy bóng S06 không nhận ra lượt hằng ngày | Mọi lượt thành «bỏ sót» dù không trang nào hỏng | Bản thu thật qua hàm quyết định của chạy bóng phải ra «run» | fixed: giữ ghi chú cộng dồn; thêm vào AC-5, E5 và một bản phá |
| P0 | evals | Dòng nhật ký «… ads» đổi chữ làm đỏ hai bộ ca của phần chạy bóng | CI đỏ, không phép đo nào của hồ sơ thấy | Chạy hai bộ ca ấy | fixed: giữ nguyên dòng, thêm E8, E9 |
| P1 | bộ quét | Nối phần tin hỏng vào dòng «… ads» làm chạy bóng đếm thiếu mục | Có tin hỏng rồi bị 429: phân loại sai | Đếm đủ 8 mục từ nhật ký | fixed: in ở dòng riêng, thêm bản phá |
| P1 | contract AC-1, AC-2 | Trần 60 chỉ đủ hai tin căn hộ hỏng | Ba tin hỏng thì lượt nào cũng báo hỏng | Ca ba tin căn hộ trên bộ quét thật | fixed: trần 120, AC-1 ghi rõ giới hạn |
| P1 | contract AC-3 | Vùng không thu được tin nào thì không có manifest để ghi dở | Bốn mục đều lỗi từ trang đầu | Ca cả lượt bị từ chối | fixed: nói rõ ở AC-3 và Notes |
| P1 | contract AC-3 | Mục bị 429 cắt ngang không được ghi là dở | Bản thu dở mang failed 0 | Ca 429 giữa mục | fixed: tính vào counts.failed, không thêm ghi chú |
| P2 | contract Notes | Chưa thử cỡ trang 5 và 1 với nguồn thật | Nguồn ép cỡ tối thiểu thì không bỏ đúng một tin | Hai lời gọi thật | fixed: nguồn nhận cả hai cỡ; phần chưa thử ghi ở Notes |
| P2 | contract AC-2 | Trần không kể thử lại khi lỗi mạng | Thêm tối đa hai lời gọi mỗi mục gặp lỗi | Câu chữ | fixed: ghi rõ trong AC-2 |
| P2 | contract Notes | Dở nhiều ngày thì lỗi khác chìm trong cùng cảnh báo | Bước nạp hỏng cùng lúc | Đọc phần cảnh báo: chỉ phân xanh, đỏ | accepted: ghi ở Notes |

## Lượt soát hai, trên mã sau khi sửa (30/12, 08:55)

Không có P0.

| Sev | Chỗ | Thiếu gì | Xử lý |
|---|---|---|---|
| P1 | phép đo đã ký của sổ nhóm thu | Tệp test mới nhắc bảng nhóm mà chưa khai trong danh sách đóng của phép đo ấy | fixed: khai thêm một dòng, thêm E10 |
| P2 | chia nhỏ trang | Trang con trả thiếu tin thì bỏ nốt phần còn lại mà vẫn báo trọn | fixed: chỉ dừng khi hết tin, thêm ca và bản phá |
| P2 | lời lỗi | Nêu số trang con thay cho trang của mục | fixed |
| P2 | ca kiểm | Ba nhánh chia trang chưa ca nào canh | fixed: hai ca mới, bốn bản phá mới |
| P2 | lời báo dở | Số tin chưa đọc đếm cả vị trí sau cuối danh sách | fixed: ghi «tối đa N vị trí» |
