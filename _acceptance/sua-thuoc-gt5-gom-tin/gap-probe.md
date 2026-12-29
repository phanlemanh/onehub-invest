---
slug: sua-thuoc-gt5-gom-tin
at: 2026-12-24T00:27:00Z
verdict: findings
p0: 1
p1: 3
p2: 1
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | sổ, dòng 4 | Bỏ việc chạy trên mã GT17 mà căn cứ trích không quyết điều đó | Hàng xong xanh trên main, tới buổi áp thước đỏ trên mã GT17 nên GT5 vẫn không bật được | AC-2, E4 | fixed: chạy trọn bảy thước trên cả main và mã GT17, ghi sha đủ 40 ký tự; dòng sổ mới thay dòng 4, hai dòng căn cứ yếu cũng thay |
| P1 | AC-1, E1 | Nói «giống hệt» trong khi bản làm hỏng thứ hai khác một dòng import | Phép so bỏ qua chỗ lệch mà người duyệt tưởng giống từng byte | E1 | fixed: bản thứ nhất so từng byte; bản thứ hai bỏ đúng một dòng khai và in phần chênh; thêm chiều đỏ |
| P1 | Notes, E3 | Vế «công tắc tắt thì như cũ» trên main so mã với chính nó | Lỗi đã lọt vào main nằm ở cả hai phía nên thước in 0 lệch | AC-3, E5 | fixed: thước in sha hai phía và tự nói vế ấy không có giá trị chứng; đo thêm với mã main trước khi gộp GT5 |
| P1 | AC-2, E5, E7 | Không ghi giờ của bản chép DB, không có số chạy thử | Dữ liệu mới làm số lệch báo cáo đã ký, hoặc còn quá ít tin để đo mà vẫn xanh | E3, E4 | fixed: in giờ dựng và mốc dữ liệu trước và sau; chạy thử trước khi trình thẻ; sàn 80% cho danh sách đóng băng; ghim dòng kết của từng thước |
| P2 | E1, E10 | Sha viết tắt; phép soát phạm vi không in tệp; `paths` hẹp hơn lời hứa | Nhánh đổi sha thì đo nhầm mã | E1, E6 | fixed một phần: sha đủ 40 ký tự, thiếu commit thì thoát 2 kèm sha, in điểm rẽ và danh sách tệp. `paths` của E6 giữ hẹp: mở ra mọi thư mục sản phẩm thì mỗi PR khác vào main sẽ làm cũ bằng chứng và buộc chạy lại khoảng ba giờ M5; bù lại, lệnh soát được chạy lại ngay trước khi mở PR |
