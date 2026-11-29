# Bảng phủ ca — DV5 phuong-khong-trai-du-an

Đếm trên DB máy thu (chỉ đọc), 2026-11-29 22:4xZ, mọi tin S03 trong view `sale_offers` (10.139 tin, đều `active`).
Lệnh đếm: `_acceptance/phuong-khong-trai-du-an/probes/dem-phu-ca.sql` (chạy bằng `psql -At -F '|'`, phiên chỉ đọc).

«G» = khu vực đang ở cột `area_id` của tin, trước luật DV5 (giá trị nguồn ghi, hoặc `goc` khi cột mang nhãn `nguon = du-an`).
«Tỉnh của dự án» = tập tỉnh mà các mã vùng (`asset_nodes.area_ids`) của dự án gốc trỏ tới (phường → tỉnh cha; tỉnh → chính nó).

| Dự án của tin | Quan hệ G ↔ dự án | Nguồn G | Phường kế thừa | Số tin | Hành vi DV5 | Ai đọc phía sau |
|---|---|---|---|---|---|---|
| một dự án | cùng phường kế thừa | nhãn `du-an` (DA9) | 1 | 9.490 | giữ | ô Định vị, giá theo phường (300/400), sync cloud |
| một dự án | cùng phường | chữ bài | 1 | 42 | giữ | như trên |
| một dự án | khác phường, cùng tỉnh | chữ bài | 1 | 43 | giữ (Hỏi-3: ngoài phạm vi) | như trên |
| một dự án | **khác tỉnh** | chữ bài | 1 | **20** | **cột = phường kế thừa, nhãn lý do (Hỏi-1)** | như trên + kiểm `s03-phuong-trai-du-an` |
| một dự án | **khác tỉnh** | tỉnh nhóm | 0 | **8** | **cột = tỉnh của dự án (Hỏi-2), nhãn lý do** | như trên + kiểm |
| một dự án | cùng tỉnh | tỉnh nhóm | 2 | 4 | giữ (luật 102: hai phường kế thừa thì giữ G) | như trên |
| một dự án | G trống | trống | 0 | 2 | giữ trống | như trên |
| một dự án | G trống | trống | 2 | 1 | giữ trống | như trên |
| không dự án | — | chữ bài | 0 | 12 | giữ | như trên |
| không dự án | — | tỉnh nhóm | 0 | 94 | giữ | như trên |
| không dự án | — | trống | 0 | 423 | giữ | như trên |
| xung đột | — | — | — | 0 | giữ (không xét) | — |
| dự án không khai vùng | — | — | — | 0 | giữ (không xét) | — |
| dự án nhiều tỉnh, G ngoài mọi tỉnh | khác tỉnh | — | 0 | 0 | cột trống, nhãn lý do (Hỏi-2) | kiểm |
| dự án nhiều tỉnh, G trong một tỉnh của dự án | cùng tỉnh | — | — | 0 | giữ (không đổi oan) | — |

Tổng: 10.139. Ô 0 tin vẫn có ca trong test (fixture), vì luật phải đúng khi dữ liệu đổi. Danh bạ hôm nay: 0 / 490 dự án có mã vùng trải hai tỉnh — hai ca «dự án nhiều tỉnh» chỉ có trong test.

Áp lại lần hai (migration 143 áp lần hai, phân xử lần hai trên dữ liệu không đổi): 0 tin đổi — AC-4, AC-7.

Ngoài phạm vi, vì:
- Nguồn khác S03 (S05, S06): DV5 là hàng S03; S05/S06 không có chữ bài nêu phường kiểu nhóm (bộ phân xử vẫn chạy chung cho mọi
  nguồn, nên test phủ một tin S06 khác tỉnh để chứng luật KHÔNG đụng nguồn khác — xem AC-3).
- Khác phường cùng tỉnh (43 tin): Hỏi-3.
