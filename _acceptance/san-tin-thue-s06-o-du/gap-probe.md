---
slug: san-tin-thue-s06-o-du
at: 2027-01-02T02:52:41Z
verdict: findings
p0: 4
p1: 7
p2: 9
---

Một lượt, tác tử context sạch, chỉ đọc hồ sơ nháp, mã và nhật ký quét; không chạy test, không nối DB. Nó tính lại các số ở design §2, §3 và thấy khớp.

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | evals E5, E8 | Bảy chỗ trong phép đo đã ký sẽ đỏ, hồ sơ chỉ nêu hai | Bộ kiểm chung đỏ sau khi viết mã | Chạy các tệp ca đã ký | fixed: liệt đủ ở design §4, xin duyệt ở Hỏi-2, thêm tệp ca của BT34 vào E6 |
| P0 | evals | Phép so lệnh cũ với lệnh mới của C2 đọc câu đo mới nên không thể xanh | Ghim lại C2 đỏ | Chạy phép đo ấy | fixed: thêm E9 và cách sửa |
| P0 | evals E3 | Đòi số rỗng cả khi lượt quá hạn, trái luật đã ký là giữ số | Làm theo E3 thì phá C2 | Ca quá hạn | fixed: tách ca ở AC-3, E3 |
| P0 | contract AC-1 | Không nói phân biệt bản quét với bản đuôi bằng gì | Bản bị cắt bị bỏ qua, lùi về bản trước và ra đạt | Bản quét ghi chú rỗng | fixed: luật loại trừ ở AC-1, design §4, E1 |
| P1 | contract AC-3 | Lượt sáng hỏng trọn bị che tới 36 giờ | Bị chặn lúc 05:35, 11:00 vẫn đạt | Giờ của lượt trong lý do | accepted: ghi ở Out of scope; cảnh báo job hỏng đã có lo ca này |
| P1 | contract AC-4 | Không nói kết quả của lượt đứt 30/12 | Bốn mục kia vắng số | Phát lại qua DB | fixed: AC-4, E4 |
| P1 | evals E1 | Ca tự gõ ghi chú thì bộ quét đổi khuôn vẫn xanh | Đổi chữ ghi chú | Chạy bộ quét thật với nguồn giả | fixed: E1 |
| P1 | evals E1–E3 | Công cụ tạo bản phá không chép câu đo | Người làm sửa nhầm tệp thật | Cây tạm có pipeline/sql | fixed: ghi ở đầu evals |
| P1 | evals E1–E6 | Không khớp tên ca nào vẫn thoát 0 | Đổi tên ca | Đếm số ca | fixed: rang/chay-ca.mjs |
| P1 | evals E6 | Đuôi tệp không được CI gom | Sau khi gộp không ai canh | npm test của app | fixed: đổi sang .tsx |
| P1 | contract AC-6 | Thiếu một mức thì đường chính nhảy sang tin thuê | Xoá một mức | Ca thiếu mức | fixed: chọn đích danh tin bán |
| P2 | contract, design | Chín ghi chú: lọc mã nguồn, danh sách miễn, lượt tay, mục dở trên mức, khuôn hàng việc, báo cáo sáng, cách đếm ngày, nhìn màn một lần, trần 60 giây | | | fixed hoặc ghi ở Notes, Out of scope; báo cáo sáng sẽ thêm một dòng đỏ khi S06 lệch, đúng ý của hàng |
