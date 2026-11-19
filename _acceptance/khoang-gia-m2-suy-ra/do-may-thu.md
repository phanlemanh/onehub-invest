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

## Lượt 2 — 2026-11-20 ~21:40Z, sha f61d864f8 (425 đọc view 105 qua mảng mã, ép `::text[]`)

Tải máy (uptime, load 1/5/15 phút): trước 10,73 · 7,31 · 6,90; giữa 12,67 · 9,05 · 7,62; sau 10,64 · 9,05 · 7,74. Lượt chấm của
dãy khác đang chạy song song.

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
| Thời gian 425 / 422 | 1231 ms / 5539 ms = 22,2% — **HỎNG** (trần 20%) |

Đối chứng `--doi-chung-diem-giua`: thoát 1 như kỳ vọng — đếm điểm giữa 247 ≠ cột 58 (in mã lệch); thời gian lượt này
1754 ms / 7652 ms = 22,9%.

Kết: số đếm khớp lượt 1 và hồ sơ 19/11. Bước 425 nhanh hơn 3,3 lần (4025 → 1231 ms) nhưng vẫn trên trần 20%. Theo lời
giám sát: vượt trần thì báo giám sát trước khi nới trần hay đổi thiết kế — đã báo, chờ quyết.

## Luật đo lượt 3 — ghi TRƯỚC khi đo (giám sát phán 20/11, sau lượt 2 = 22,2%)

- Chỉ đo khi load 1 phút < 4 và không dãy nào giữ khoá s4 (hoặc lượt ghim của U1 đã xong).
- Lệnh: `bash _acceptance/khoang-gia-m2-suy-ra/probes/do-may-thu.sh --lap 3` — ba lượt liên tiếp 422 rồi 425 trên CÙNG bản chép,
  in uptime từng lượt; phán theo TRUNG VỊ ba tỉ lệ. Không chọn lượt đẹp, không đo thêm để thay lượt xấu.
- Trung vị ≤ 20% → đạt; ghi cả ba lượt cùng hai lượt cũ (59,9%; 22,2%) vào đây.
- Trung vị > 20% → KHÔNG nới trần (ngưỡng đã ký). Thử tối ưu rẻ không đổi thiết kế (chỉ mục, viết lại câu) với điều kiện đầu ra
  không đổi: md5 offer_price_rank và 58 nhãn giữ nguyên. Còn vượt thì thẻ Cổng Bằng chứng mang một dòng riêng cho Mạnh:
  «trần 20% → số đo X%, tuyệt đối ~1,2 s mỗi lượt», Mạnh phê hay bác; không ký lại Cổng Phạm vi vì việc này.

## Dựng bản chạy cho E8 (S4, giám sát)

Dev :3461 trỏ DB thử chép từ máy thu đã áp 121 và chấm (tên `oneinvest_cg16_do_<…>`, giữ lại không xoá): dựng bằng
`bash db/db-thu.sh oneinvest_cg16_do_e8`, áp `db/migrations/121_offer_inferred_price_range.sql`, chạy
`DATABASE_URL=…/oneinvest_cg16_do_e8 node pipeline/xep-hang-gia.mjs`, rồi `cd app && DATABASE_URL=…/oneinvest_cg16_do_e8 npm run dev -- -p 3461`.
