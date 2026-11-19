# Đo CG16 trên bản chép DB máy thu (AC-4, E4)

Lệnh: `bash _acceptance/khoang-gia-m2-suy-ra/probes/do-may-thu.sh` (DB thử `oneinvest_cg16_do_*` chép bằng `db/db-thu.sh`, xoá khi
xong; không ghi `oneinvest`). Đối chứng: `… do-may-thu.sh --doi-chung-diem-giua` phải thoát khác 0 và in hai số.

## Lượt 1 — 2026-11-20, S3 (sha 668c6e281, câu 425 bản đầu)

| Ô | Số |
|---|---:|
| Đạt ngưỡng trước công tắc (cột dat_nguong, bán S03) | 58 |
| Đạt ngưỡng — lệnh đếm độc lập | 58 (không mã lệch) |
| Mang «Giá tốt · suy ra» (bán S03) | 58 |
| Kiểm ngược: mẫu · gắn · đúng · độ đúng · bat | 1480 · 93 · 85 · 91,4% · true |
| Nhánh bat=false | không chạy lượt này |
| «Giá tốt» bán S03 (offer_price_rank) | 306 |
| Dòng khoảng suy ra · rent_lt / sale | 3604 / 725 |
| md5 offer_price_rank không 425 / có 425 | bằng nhau (2d35fba1ecaae496c3095504701f074d) |
| Thời gian 425 / 422 | 4025 ms / 6721 ms = 59,9% — **HỎNG** (trần 20%) |

Kết: thoát 1 vì thời gian. Số đếm khớp hồ sơ 19/11 (58; 1480/93/85; 306).

Chẩn đoán (EXPLAIN ANALYZE trên bản chép giữ lại `oneinvest_cg16_do_prof`): view `offer_project` (105) bị đọc trọn hai lần
(~1,9 s mỗi lần). Sửa ở commit Task 4: mẫu kiểm ngược lấy dự án từ `offer_price_rank.nut` của hạng cấp dự án, tập vào đọc view
105 qua mảng mã tin (`= ANY(…)`, điều kiện đẩy xuống trong view). Đo tay trên bản chép: đọc view theo mảng 4.404 mã ~1–650 ms
thay vì 1,3 s đọc trọn.

## Lượt 2 — CHƯA CHẠY

Chờ giám sát gỡ lệnh tạm dừng DB (18:30Z 20/11). Chạy lại cả lệnh chính lẫn đối chứng `--doi-chung-diem-giua`, chép đầu ra vào đây.

## Dựng bản chạy cho E8 (S4, giám sát)

Dev :3461 trỏ DB thử chép từ máy thu đã áp 121 và chấm (tên `oneinvest_cg16_do_<…>`, giữ lại không xoá): dựng bằng
`bash db/db-thu.sh oneinvest_cg16_do_e8`, áp `db/migrations/121_offer_inferred_price_range.sql`, chạy
`DATABASE_URL=…/oneinvest_cg16_do_e8 node pipeline/xep-hang-gia.mjs`, rồi `cd app && DATABASE_URL=…/oneinvest_cg16_do_e8 npm run dev -- -p 3461`.
