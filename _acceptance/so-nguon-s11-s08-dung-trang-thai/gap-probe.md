---
slug: so-nguon-s11-s08-dung-trang-thai
at: 2026-12-21T12:00:04Z
verdict: findings
p0: 0
p1: 4
p2: 1
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | evals E1, E3, E6 | Không phép đo nào kiểm ô lý do và ghi chú trên dòng S08 thật; fixture gõ tay chữ cũ | Chữ thật khác một ký tự thì 179 bỏ qua chữ, mọi phép đo vẫn xanh mà sổ máy thu còn «Chưa thu»; bản lùi trả sai chữ | So trên dòng thật của bản chép, trước và sau, rồi lùi, lệch 0 ô | fixed: thêm E8 trên dòng thật; chụp chữ cũ kèm md5 vào probes/s08-truoc.json, E1 và E6 dùng tệp ấy; bước áp so md5 trước |
| P1 | evals E4 | Có thể xanh vì rỗng: chấm lại sau khi máy thu đã áp thì trước và sau là một; không chạy lại bước đo thì tập đỏ đứng yên | Thẻ S08 đỏ lọt vào báo cáo ngày mà phép đo vẫn xanh | Đặt S08 về trước 179, chạy bước nguồn kho hai phía, thêm đối chứng cho tập đỏ | fixed: E4 đủ ba điều ấy |
| P1 | contract Coverage, evals | Không tiêu chí nào chạy test sổ nguồn dù thiết kế nói nó đỏ sau khi áp | Quên sửa test thì bộ test scripts đỏ ở mọi hồ sơ ngay sau khi áp | Chạy test ấy trên bản chép ở hai trạng thái, thêm chiều đỏ | fixed: thêm AC-8 và E9 |
| P1 | contract Đường đo, sổ quyết định | Ngưỡng Cổng Đáng «reason của S08 khớp lần thu gần nhất» bị đổi mà câu hỏi cho người không nói (cùng dạng [noi-du-an-s06#F1]) | Người duyệt tưởng ngưỡng cũ còn nguyên, tới nghiệm thu lại tranh | Nêu trong câu hỏi, đường đo chép ngưỡng cũ và ghi thay bằng gì | fixed: Hỏi-1 nêu rõ ngưỡng đổi; Đường đo chép ngưỡng gốc |
| P2 | contract AC-3, evals E3, E7 | «Đạt, 0 cảnh báo» phụ thuộc lần thu mới, không chỉ phụ thuộc 179 | Lần thu tới giảm quá 5% thì phép đo đỏ dù 179 đúng | So với trạng thái tính riêng từ hai lần thu cuối | fixed: AC-3, E3, E7 so với trạng thái tính riêng |
