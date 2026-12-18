---
slug: ho-so-360-nguoi
at: 2026-12-05T04:02:33Z
verdict: findings
p0: 1
p1: 3
p2: 1
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | design | Dòng sổ d-20261205T035650Z-9 cắt cùng lúc vùng Người liên quan và các cột hạng giá, giá/m², ảnh, số lần đăng lại, tỉ lệ đăng lại, số phòng ngủ, ghi nguồn muc-tieu; câu trích chỉ quyết được việc bỏ Người liên quan, không quyết các cột; giá/m² tính được ngay từ dòng tin. | Mạnh ký Cổng Phạm vi tưởng lộ trình đã loại các cột này; tới đợt mời 15/12 Ops không có giá/m² mà không ai hỏi Mạnh. | Tách d-9: Người liên quan giữ muc-tieu; các cột thành Hỏi-5 chi-nguoi, giá/m² là lối rẻ; dòng mới supersedes d-9. | fixed: d-…-12 (Người liên quan, muc-tieu) và d-…-13 (Hỏi-5, chi-nguoi, khuyên thêm giá/m²), cả hai supersedes d-9; AC-4 thêm cột giá/m²; design mục Hỏi-5 |
| P1 | evals | Dòng NG1 trong test viết tay đúng khuôn bên đọc, không round-trip từ bên ghi NG1; E9 chỉ kiểm tiêu đề vùng; E10 nhận «chưa biết» là đạt. | Bên ghi NG1 thật sinh khoá khác khuôn test giả định; bên đọc hiện «chưa biết» ở điểm, tuần, khoảng giá; E1, E5, E6, E9, E10 vẫn xanh. | E9 đối chứng dương: cột NG1 khác NULL thì vùng không được «chưa biết»; một ca dựng dòng NG1 bằng câu tổng hợp thật của NG1. | fixed: evals đầu tệp ghi E1, E2, E5, E6 dựng dòng NG1 bằng buocTongHopNguoi thật trên tin cấy; E9 vế (b) đối chứng dương + chiều đỏ 2 «HS-AC-9 vùng hoạt động mất số NG1»; AC-9 thêm vế |
| P1 | evals | E4 chỉ so chuỗi href; không phép đo nào thử tin thuê, tin S03, S05 trên trang đích /ops/deals. | Tin thuê S03 hay tin S05 không có trong view /ops/deals đọc; Ops bấm ra «Không tìm thấy căn này»; E4, E10 vẫn xanh. | E9 gọi bên đọc /ops/deals cho mọi tin đang rao trang 1 của cả ba nguồn, in số rỗng theo bán/thuê, ngưỡng 0. | fixed: E9 vế (d), AC-9 thêm vế «mọi tin đang rao ở trang 1 mở được qua bên đọc của /ops/deals» |
| P1 | contract | Coverage và tiền đề Hỏi-2, Hỏi-3 dùng số trước NG0; không bước nào chặn trình cổng khi chưa đếm lại. | Sau NG0 số người gộp, 0 tin, có SĐT của S06 đổi; Mạnh duyệt Hỏi-2, Hỏi-3 trên số cũ. | Coverage ghi mốc đếm muộn hơn lúc NG0 vào main kèm sha; Hỏi-2, Hỏi-3 nêu lại bằng số mới; không trình khi mốc sớm hơn. | fixed: Coverage ghi luật «đếm lại sau NG0, ghi mốc + sha NG0, mốc sớm hơn thì không trình»; GS giữ cổng (phán 05/12: trình sau khi NG0 vào main và đã đếm lại). Thẻ không tự chặn được — deferred: kit chưa có ô mốc đếm. Đã đếm lại 2026-12-17T22:18:46Z sau NG0 (d-20261217T222207Z-16); số mới lộ ca số nằm ở khoá đã gộp, sửa AC-1, AC-7, AC-9 (d-20261217T222207Z-15) |
| P2 | evals | E9 so «số đang rao trên trang = n_offers_active NG1» — trang in chính cột ấy, luôn bằng. | NG1 hiểu «sống» khác danh sách; ô số 57 mà lọc «đang rao» 60 dòng; E9 vẫn xanh. | So n_offers_active NG1 với số dòng danh sách ?tt=dang-rao, ngưỡng lệch 0. | fixed: E9 vế (c) so NG1 active + unknown với danh sách lọc «đang rao» (cùng nghĩa retired_at IS NULL), lệch 0; Notes của hợp đồng định nghĩa «đang rao» |
