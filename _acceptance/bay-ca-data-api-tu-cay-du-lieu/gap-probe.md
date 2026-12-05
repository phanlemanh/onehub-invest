---
slug: bay-ca-data-api-tu-cay-du-lieu
at: 2026-12-05T08:03:05Z
verdict: findings
p0: 0
p1: 3
p2: 2
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | design | Lưới chặn URL nguồn của PB4 thiếu đối chứng: URL cấy host `.invalid`, không có tin bán cấy nào là đối chứng không ánh xạ, E4 không có đột biến làm lộ URL. | Route lỡ trả URL nguồn; PB4 vẫn xanh, CI báo 65/65. | AC-1 đòi chuỗi URL cấy vắng trong thân trả về và tin không ánh xạ ra `media: null`; E4 thêm đột biến chiều lộ URL. | fixed — host URL cấy riêng của lượt (lưới rút host từ bảng `media` nên host cấy nằm trong tập); một tin bán không có dòng `media`; AC-1 thêm hai vế; đột biến thứ năm «bỏ hai lớp chặn dòng ảnh hỏng» → PB4-AC-2 đỏ (design §3, AC-1, AC-4, E1, E4). |
| P1 | contract | PB20 tìm khoá cấy trong trọn tập mà không khoanh phường cấy, trong khi AC-5, AC-6 chạy trên DB chép máy thu. | Tin cấy không ở trang đầu → đỏ, hoặc lật hơn 100 trang → chạm trần giờ. | AC-3 ghim `area=<phường cấy>` cho đường thường lẫn đường giá tốt. | fixed — mọi phép tìm khoá cấy gọi kèm `area` (route nhận `area` ở cả hai đường, `listings.ts` dòng 278–294); phép so trọn tập sẵn có của PB20-AC-2 giữ nguyên (design §3, AC-3, E3). |
| P1 | evals | Mất phép đo khớp bên viết thật (SQL pipeline) với route đọc: PB20, DRL-PB6 chỉ còn nhắm dòng cấy. | Bên viết đổi nghĩa `duoi_trung_vi_pct`; route trả rỗng mọi căn giá tốt, mọi lượt chấm vẫn xanh. | Sau `npm test` trên DB chép máy thu: giá tốt ≥ 1 tin không hạt `ht62`, khớp số đếm SQL; một toà thật → 200. | fixed — probe `doi-chieu-that.mjs` (E11, khoá `ht62_doi_chieu`) gắn AC-6, chiều đỏ nhân hệ số cột trong giao dịch ROLLBACK; Known limits ghi rõ chỉ đo ở lượt chấm, không trên CI (design §5, AC-6). |
| P2 | contract | Lọc phòng ngủ chỉ có đối chứng dương; đột biến bỏ lọc không làm ca đỏ. | E4 FAIL «bỏ lọc phòng ngủ không làm PB20-AC-1 đỏ». | AC-3 thêm vế âm: bed 0 vắng ở `=2`, bed 2 vắng ở `=0`. | fixed — AC-3, design §3, thông điệp ghim mới ở E3. |
| P2 | evals | E5 chỉ đo dọn trên đường xanh và trên mười bảng liệt tay. | Ca đỏ thật hay `before()` hỏng để sót dòng ở bảng ngoài danh sách; tệp sau đỏ dây chuyền, E5 vẫn xanh. | E5 đếm mọi bảng `public` từ `pg_class`; thêm đường đỏ và `before()` ném lỗi giữa chừng. | fixed — dọn theo tiền tố hạt thay cho danh sách khoá đã chèn; AC-5, E5 thêm hai đường đỏ trên bản sao tệp (design §1). Đếm trước/sau trong E4 không thêm: E4 chạy trên DB dùng một lần của từng lượt, đường đỏ đã do E5 đo. |
