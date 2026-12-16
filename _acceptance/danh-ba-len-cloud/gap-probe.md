---
slug: danh-ba-len-cloud
at: 2026-12-16T03:45:00Z
verdict: findings
p0: 1
p1: 3
p2: 1
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | design | Dòng sổ d-5 ghi «một lối» cho việc đếm tin theo toà qua offer_registry_link, trong khi còn lối sống: view chiếu số đếm từ offer_building đúng khuôn VT1, giữ luật PB6 đã ký. | Đối tác nhận số khác bản PB6 đã ký (5.445 so 5.442) mà Cổng Phạm vi không được hỏi. | Dòng sổ thay d-5, AC-9 theo lựa chọn. | fixed: dòng sổ mới (supersedes d-5) giữ luật PB6, thêm view registry_building_listing_counts; AC-9, E10, design đổi theo |
| P1 | evals | E11 so với SQL cùng phiên viết, không so với route PB6 cũ (writer thật). | View và SQL cùng đọc nhầm thứ tự tên toà, E11 vẫn xanh. | So route mới với route PB6 cũ trên cùng mẫu, danh sách lệch khai trước. | fixed: AC-6 và E11 so với route PB6 cũ chép từ origin/main, lệch được phép khai trước (173 toà nút vùng, 25 toà L4), có chiều đỏ đảo thứ tự S09/S08 |
| P1 | evals | Không eval quét dữ liệu thật tìm mã nguồn ở chữ rõ trong cột được phép. | Tên toà S16 trùng mã nguồn lên cloud ở chữ rõ; route 400 khi khách nhập đúng tên toà API trả. | Đối chiếu mọi cột text bốn view với 424.324 mã trên bản chép; ca sync cấy mã vào building_name. | fixed: AC-2 thêm vế dữ liệu thật + ca cấy mã; E14 mới (dn4_dem), E3 thêm ca cấy mã có đối chứng |
| P1 | contract | Người đọc Invest của registry_buildings không có eval, lọc L4 đổi đầu vào của trang dự án. | Dự án chỉ có toà L4 mất hết toà trên trang Invest. | Eval app hoặc ghi ngoài phạm vi. | deferred: đếm 16/12 — 4 dự án bớt một phần toà, 0 dự án mất hết; trang chỉ liệt tên toà; dòng sổ revisit, bảng phủ ca ghi ô riêng |
| P2 | design | Băm trơn của mã ngắn dò ngược được; lối băm có khoá không có trong Hỏi-1. | Mạnh duyệt «băm» tưởng giữ lời «mã căn đăng nhập không lên cloud». | Hỏi-1 nêu rõ, thêm lối HMAC. | fixed: dòng sổ mới (supersedes d-6) khuyến nghị HMAC, băm trơn thành lối khác có giá; design, AC-7, E7 đổi theo |
