---
slug: khoa-tin-rieng-tai-khoan-s03
at: 2026-12-30T14:05:35Z
verdict: findings
p0: 2
p1: 10
p2: 3
---

Một lượt, tác tử context sạch, đọc hồ sơ, mã Ops, bộ canh, mã plugin và các phép đo đã ký; không chạy gì. Máy soạn kiểm lại hai điểm P0 trên mã rồi
sửa. Các sửa sau lượt này chưa được soát lại.

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | design, contract AC-5 | Điền khoá trong thân hàm ghi làm đỏ phép đo đã ký | Phải sửa phép đo đã ký mới xanh được | Điền ở nơi gọi, thước tĩnh bắt nơi gọi quên | fixed |
| P0 | contract AC-1, evals E1 | Nhánh bật nhóm cho tài khoản chưa có không bao giờ chạy tới | Bốn ca của phép đo không đo được gì | Đổi thành ghi việc khác khi có tài khoản thiếu khoá | fixed: 15 ca |
| P1 | contract AC-5 | Tệp phép kiểm bị thiếu thì bộ canh vẫn ok | Bộ canh mù mà không ai biết | Dòng ok ghi «KHÔNG KIỂM» kèm cảnh báo | fixed |
| P1 | evals E5 | Biến mới ở dòng ok làm đỏ phép đo thước nguồn | Phép đo đã ký đỏ sau khi gộp | Biến có mặc định rỗng | fixed |
| P1 | evals E5 | Sót phép đo đã ký có chạy bộ canh | Hồi quy lọt qua | Liệt kê đủ năm phép đo và mười một tệp | fixed |
| P1 | contract AC-3 | Cả kênh đang tắt thì mọi tài khoản tắt | Đỏ oan | Xét cả kênh lẫn tài khoản | fixed |
| P1 | evals E3 | Khoá rỗng ở tài khoản đè lên cấp kênh đúng | Tài khoản tự trả lời mà phép kiểm báo có khoá | Xét theo khoá có mặt | fixed |
| P1 | contract AC-4 | Kho bận đúng lần đầu nuốt yêu cầu mới vào mốc | Mất dấu một lần tự trả lời | Cờ lần đầu riêng | fixed |
| P1 | contract AC-4 | Gateway đổi khuôn kho thì phép kiểm mù mãi | Bộ canh báo ok nhiều tháng | Ba nhịp liền thì cảnh báo | fixed |
| P1 | evals E4 | Người cũ nhắn lại sau 60 phút được trả mã mới | Ca ghi chung là không đỏ | Tách hai ca | fixed |
| P1 | design | Mốc chưa xử thì bật lại gateway là đỏ tiếp | Người bật lại thấy tắt mãi | Ghi lệnh xử mốc vào hồ sơ áp | fixed |
| P1 | evals E6 | Lệnh chỉ chạy bộ test, không đo tệp phép đo không đổi | Sửa phép đo mà vẫn xanh | Đo ở E5 | fixed |
| P2 | contract Notes | Bố cục không có danh sách tài khoản không được xét | Bộ canh báo ok trên bố cục ấy | Dòng ok ghi «không xét» | fixed |
| P2 | contract AC-2 | Giá trị sai ở cấp kênh | Ops ghi đè lên cấu hình sai | Thêm ca ở cấp kênh | fixed: 36 ca |
| P2 | evals E7 | Máy khác thoát 3 | Chấm nhầm máy | Ghi rõ chấm trên Mac mini | fixed |
