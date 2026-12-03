# Thiết kế: view offer_unit tính bước gom một lần (offer-unit-gom-mot-lan)

## 1. Vấn đề
Trang Dòng chảy dữ liệu và dòng số mốc S03 lấy số từ câu `pipeline/sql/600_data_flow.sql`. Từ ON26 (01/12) câu này đọc view
`offer_unit` hai lần (`gan_can_link`, `truc_link`). Trong view, CTE `gom` chỉ được nhắc một lần nên PostgreSQL gộp nó vào câu ngoài.
Bộ lập kế hoạch ước CTE `toa` có 1 dòng (thật 3.698) nên chọn nested loop và chạy lại phép gom 3.698 lần. Kế hoạch đo trên M5
(`_acceptance/so-so-tren-man-theo-ngay/do-m5-0312/do-tach-600-ke-hoach.txt`, nhánh cham/sm1-do-tach-600 @ eab4fc075bc84dca44b0030bde07165b9d35332c, không có trong cây này): `gan_can_link` 8,98 giây,
`truc_link` 8,81 giây. Hệ quả: 600 từ 9,1 (ON25) lên 25,3–25,8 giây trên M5; phần số mốc cộng 7–8 giây; hồ sơ SM1 đỏ ở AC-9 và PR
#664 kẹt.

## 2. Cách làm (GS chọn A, 03/12)
Migration `db/migrations/160_offer_unit_gom_mot_lan.sql`: `CREATE OR REPLACE VIEW offer_unit` giống hệt 138, chỉ đổi `gom AS (` thành
`gom AS MATERIALIZED (`. Không đổi cột, kiểu, điều kiện. Chốt ở đầu tệp: chưa có `offer_unit`, hoặc view chưa có `can_pb` (mới áp 131), thì dừng với «160: cần áp 138 trước». Chỉ chạy trên máy thu;
view không lên cloud (`pipeline/sync-cloud.mjs` dùng `offer_registry_link`, view 148, đọc `offer_unit`).

Số thử của M5.CG7 (GS chuyển 03/12; chưa thấy tệp nguồn): ON26 25,3 → 11,8 giây, GT8 25,7 → 11,8 giây, phần số mốc 0,2 giây (2%),
`offer_unit` 3.698 dòng trùng hai chiều, đối chứng có bắt, gom lặp 3.698 → 1. Chưa so kết quả cuối của 600. Một bước khác vẫn lặp
3.698 lần.

## 3. Bảng phủ ca (chiều × giá trị)
| Chiều | Giá trị | Phủ ở | Ai đọc phía sau |
|---|---|---|---|
| Loại tin gắn | toà, trục, căn, xung đột toà khác, hai trục | AC-1 | 600, view 148, hai script đo |
| Căn lấy từ | mã trong phát biểu, tra theo tầng, nhiều căn (trống) | AC-1 | 600 (Gắn căn) |
| Đường đọc | 600 (hai lần), 148, ops-data-flow của app qua `facts` | AC-2, AC-4 | trang Ops, cloud |
| Dữ liệu | bản chép máy thu (3.698 tin gắn toà), DB trống | AC-1, AC-3 | — |
| Áp | lần đầu, chạy lại, thiếu 138, lùi | AC-5 | máy thu |
Ô bỏ: cloud (view không lên cloud); đo trên Mac mini lúc bận (nhiễu đo).

## 4. Đã cân nhắc, không làm
- B: 600 đọc view một lần. Cũng hết lần tính thứ hai nhưng không sửa gốc, và phải sửa bốn ca ON26 ghim đúng chữ. Làm khi A chưa đủ.
- Đổi ngưỡng 45 giây, 2 giây, 20%: không cần nếu A đạt; ngoài phạm vi.
- `ANALYZE` hay thống kê mở rộng: bộ lập kế hoạch ước sai vì CTE, thống kê không giúp được chắc chắn.

## 5. Rủi ro
- MATERIALIZED đổi kế hoạch chứ không đổi nghĩa, nhưng hợp đồng vẫn so kết quả (AC-1, AC-2).
- Bước còn lặp 3.698 lần: nêu trong hồ sơ, không sửa; nếu AC-3 đạt thì không cản.
