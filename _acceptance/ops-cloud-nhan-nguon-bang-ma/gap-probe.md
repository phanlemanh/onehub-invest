---
slug: ops-cloud-nhan-nguon-bang-ma
at: 2027-01-01T14:34:59Z
verdict: findings
p0: 0
p1: 4
p2: 1
---

# Phản biện ngữ cảnh sạch

Người đọc: một tác tử con chỉ đọc sáu tệp (thiết kế, hợp đồng, phép đo, sổ quyết định, ô cơ hội, bài học hồ sơ trước). Giờ ở đầu tệp là lúc ghi tệp này.

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | contract AC-7, E7 | Không nói tên nguồn nằm trong tên nhóm S03 tính thế nào; khung Ops chung và bước quét bản cũ chưa ghi | Mã đúng mà lượt đo trên dữ liệu thật vẫn đỏ, hoặc 0 chỗ chỉ vì bộ quét không đọc được script | Luật miễn ghi trước, đếm riêng; đối chứng trên bản main có sha | fixed: AC-7 và E7 miễn đúng giá trị tên nhóm theo luật 6, tính cả thanh bên, thêm bước đối chứng trên bản main |
| P1 | contract Coverage, AC-4, E2, E4 | Khối không có hàng trong dữ liệu giả chưa được đo ở dữ liệu máy chủ gửi xuống; tệp không khai use client lọt lưới | Một khối nhận nguyên hàng DB có trường mang tên mà mọi phép đo tự động vẫn xanh | Ma trận khối có hàng; đi theo chuỗi import | fixed: AC-2 đòi mọi khối có hàng đủ cột, E4 đi theo chuỗi import |
| P1 | decisions, contract Out of scope, design | Phần tên trong tệp JavaScript tả nhẹ hơn thật | Người duyệt tưởng trang Nguồn đã hết tên mà trình duyệt vẫn tải tệp có tên | Đếm tệp trang cloud thật sự nạp | fixed: đo lại ra 29 chỗ trong tệp trang Nguồn nạp ngay; đưa vào vòng bằng AC-8 và E9; phần còn lại thành Hỏi-1 |
| P1 | E6 | Bản chụp ghim một commit cũ và đặt thường trực | CI đỏ vì không có commit ấy, hoặc mọi PR đổi chữ ba trang sau này đều đỏ | Tách phép so một lần khỏi phần thường trực | fixed: E6 so bản chụp một lần cho hồ sơ, E6b thường trực chỉ giữ quan hệ trường và cột |
| P2 | design, E6, E8 | Ba script đọc id cột cũ không có phép đo; số ca bộ cũ và JSON API chỉ nằm trong lời | Script báo xanh trên tập rỗng, hoặc một ca cũ bị bỏ mà không ai biết | Đếm ô đọc được, đếm ca so với main | fixed: E7 chạy ba script và đòi số ô khác 0, E8 đếm ca, E6b so trọn tập tên trường |
