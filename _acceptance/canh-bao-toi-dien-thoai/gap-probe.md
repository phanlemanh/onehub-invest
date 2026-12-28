---
slug: canh-bao-toi-dien-thoai
at: 2026-12-28T03:02:02Z
verdict: findings
p0: 0
p1: 12
p2: 2
---

Một lượt, tác tử context sạch, chỉ đọc thiết kế, hợp đồng, phép đo, sổ quyết định và bài học của các hồ sơ trước; không đọc mã, không gọi mạng. Máy soạn đối chiếu mã
hiện có và tài liệu GitHub ở các điểm cần. Các sửa sau lượt này chưa được soát lại.

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | design, evals E3 | Dòng giờ hỏng thêm vào mọi issue S03 mà E3 đòi giống bản cũ | Mã đúng vẫn đỏ, hoặc phép so mù | Ghi khác biệt duy nhất được phép | fixed: AC-3, E3, thiết kế |
| P1 | evals E3 | Chỉ thử từng ô rời, không thử nhịp nhắc | Sinh thêm bình luận mà 39 ô vẫn xanh | Chạy bộ đẩy cũ và mới trên cùng chuỗi 13 giờ | fixed |
| P1 | contract AC-4, evals E4 | Tên không gán được chỉ lộ ở lượt mở, lượt nhắc vẫn xanh | Nhắc một tên không ai nhận | Hỏi GitHub tên ấy trước khi gọi; ma trận mở và nhắc | fixed |
| P1 | contract AC-4 | Lượt đỏ không báo cho ai mà hồ sơ không nói | Người duyệt tưởng gọi hỏng thì có người biết | Nói thẳng ở phần không làm | fixed: thử lại điện thoại sau mỗi lần đổi người nhận |
| P1 | evals E5 | Lúc thử thật thì bộ đẩy còn là bản cũ, phép đo chỉ thử bản mới | Bản cũ đóng nhầm issue thử | Chạy ba lượt bản cũ | fixed: đọc mã 28/12 cũng thấy bản cũ bỏ qua khoá này |
| P1 | design, sổ, contract | Nói hai kiểu về rủi ro khi đẩy và về lời cho phép | Duyệt phạm vi bị hiểu là cho đẩy | Một câu riêng, chép y nguyên ở mọi nơi | fixed |
| P1 | evals E6 | Đòi lời xác nhận có sẵn trong khi thiết kế để tới Cổng Bằng chứng | Phép đo luôn đỏ trước cổng | Lấy lời ngay sau lượt thử | fixed: khoá máy ở cả hai lượt |
| P1 | contract AC-7, evals E8 | Thiếu quyền thông báo của hệ điều hành và chế độ ngủ | Thử ban ngày đạt, ban đêm vẫn im | Kiểm năm chỗ thay vì ba | fixed: ghi giới hạn ở Out of scope |
| P1 | contract AC-2, AC-6 | Không có ca issue bị đóng tay | Lấy giờ đóng tay làm giờ hồi | Thêm kịch bản và ô đo | fixed |
| P1 | contract AC-1, AC-2 | Issue mở sẵn chưa gán ai: hai tiêu chí nói khác nhau | Không rõ gọi bằng cách nào | Gán chỉ lúc tạo, còn lại nhắc tên | fixed: ghi trước cú rung ở lượt đầu |
| P1 | evals | Mẫu trả lời gán và 👍 chưa thể chụp từ GitHub thật | Test xanh mà lệnh thật không ra số | Ghi rõ mẫu viết tay, thay sau lượt thử | fixed |
| P1 | contract Context | Không nói đường gọi còn chưa chắc | Người duyệt tưởng chắc chắn sẽ rung | Thêm một dòng ở Context | fixed |
| P2 | contract Coverage | Không liệt đủ 11 loại; không nêu phần của S02, S16 | Người duyệt không biết loại nào vắng | Liệt đủ, nêu số | fixed |
| P2 | contract AC-6 | Chưa định nghĩa người nhận khi đã đổi cấu hình; mẫu lấy từ kho riêng | Số cũ thành «chưa ai biết»; lộ chữ kho riêng | Lấy người được gọi trên chính issue; lọc mẫu | fixed |
