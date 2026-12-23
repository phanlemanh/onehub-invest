---
slug: hop-dong-thu-ban-may-kiem
at: 2026-12-22T02:14:52Z
verdict: findings
p0: 1
p1: 4
p2: 3
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | contract AC-3, Coverage, decisions, hop-dong.mjs | 35 bản tải bù ảnh S03 bị lệnh báo hỏng, hồ sơ không nhắc [s03-tai-bu-khong-kind] | Kiểm một bản tải bù: «thiếu trường bắt buộc 'kind'», thoát 1; mẫu bảy bản không trúng nên phép đo vẫn xanh | Quét trọn kho, đếm riêng nhóm tải bù | fixed: khuôn riêng theo `coverage.loai`; ca (12); E3 quét trọn kho, 35 trên 35 ĐẠT |
| P1 | contract-kho.test.mjs ca (1b), kiem.mjs, AC-6 | Phép báo nguồn mới chưa khai gần như không đỏ | Gỡ hẳn S03 khỏi bảng, nguồn lạ, nguồn đã ngừng thu lại: đều xanh | Năm kho giả kèm sổ giả phải đỏ và gọi đúng tên | fixed: so theo thư mục và ngày cuối; E6 năm chiều đỏ, hai ca không đỏ oan |
| P1 | hop-dong.mjs, evals E5 | S08, S10, S16 không khai trường nội dung nào; S09 thiếu ở năm trên bảy loại | Bộ thu S10 mất trọn nội dung vẫn ĐẠT | So bảng với trường có ở mọi bản ghi thật | fixed: khai theo số đếm trọn kho; E3 so bảng với bản ghi thật, 0 trường bị bỏ khai |
| P1 | kiem.mjs | Chỉ xét trường có mặt, không xét null hay kiểu; số bản ghi thiếu vẫn lọt | Tin S06 với mọi trường null vẫn ĐẠT | Cấy null và sai kiểu vào từng trường | fixed: bảng kiểu; ca (11a), (11b); E5 1.329 ô, lọt 0 |
| P1 | probes/pham-vi.sh | Chấm hai commit ghim cứng, không chấm đầu nhánh | Thêm lệnh ghi sau commit ghim, phép đo vẫn xanh | So mã ở đầu nhánh với commit đã ghim | fixed: đỏ «mã đổi sau commit đã ghim» tới khi vòng vào main |
| P2 | probes/kho.mjs (E7) | Tên thật ghi làm khoá có ngoặc kép thì phép dò tự miễn | Thêm tên thư mục thật làm khoá bảng, AC-7 vẫn đạt | Cấy tên thật có ngoặc kép | fixed: danh sách miễn viết tay; chiều đỏ cấy cả hai kiểu |
| P2 | contract Coverage S16, card-plain | Nói S16 chỉ chứng được trên bản giả là sai với kho | Người duyệt tưởng chưa có dữ liệu thật | Đếm bản ghi cùng loại ở thư mục đời trước | fixed: khuôn S16 đếm từ 107.047 bản ghi thật; Coverage và thẻ sửa theo |
| P2 | decisions d-4 | Câu trích bị cắt, bỏ vế «lỗi logic thu thì trả ZCode» | Người duyệt tưởng luật làn cho LL sửa mọi thứ | Trích đúng vai giữ hợp đồng dữ liệu | fixed: dòng sổ mới thay dòng cũ, nêu đủ cả vế ấy |
