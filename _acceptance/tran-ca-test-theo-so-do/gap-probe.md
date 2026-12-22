---
slug: tran-ca-test-theo-so-do
at: 2026-12-22T14:20:58Z
verdict: findings
p0: 0
p1: 4
p2: 1
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | evals E4, contract AC-4 | Phép so chỉ xét lời gọi assert và tên ca; chiều đỏ dùng config.yaml nằm trong vùng bị loại | Ai đó thu hẹp tập bài đọc hay thêm return sớm mà giữ nguyên assert thì vẫn xanh | So trọn tệp sau khi bỏ chú thích và giá trị trần | fixed: E4 so từng dòng, năm chiều đỏ, ghi đủ đường dẫn _acceptance/config.yaml |
| P1 | contract AC-5, Coverage; evals E3, E5 | Không phép đo nào cho ca chạy giữa trần cũ và trần mới; ngưỡng 75% đá luật cộng 25%; bỏ sót trần của lệnh bọc ngoài | Người ký tưởng đã chứng minh cảnh máy bận; ca chạy 78% trần thì đỏ oan | Cảnh giữa hai trần trên bản sao; ngưỡng 80%; bảng trần bọc ngoài | fixed: AC-3, E3, E5 về 80%, mục «Trần bọc ngoài», giới hạn của AC-5 ghi ở Notes |
| P1 | design, sổ quyết định | Giá ghi cho một ca, không phải cả lượt; không nói trần mới dùng được bao lâu | Người duyệt chọn nới trước, rút ngắn sau mà không biết vài tuần nữa lại chạm trần | Giá cả lượt; ước theo số bài | fixed: 30 và 45 phút; ước bốn tuần với KDM, ghi rõ là ước tính |
| P1 | design (bảng quét), Out of scope | Câu «không ca nào khác còn trên 70%» mạnh hơn số đo | Ca không có nhật ký chạm trần ngay sau khi vừa báo là hết | Tách số ca chưa có nhật ký; nêu nguyên nhân từng ca bị loại | fixed: 51, 175, 211 ca; ba ca bị loại đều ghi lần sửa nguyên nhân |
| P2 | evals E3, sổ quyết định | Lượt con giả không có tiến trình cháu; phần không cắt phía máy chủ thiếu dòng sổ | Cháu còn sống giữ khoá mà phép đo vẫn xanh | Đếm cả con lẫn cháu, kèm đối chứng dương | fixed: E3 thêm tiến trình cháu; sổ thêm một dòng |
