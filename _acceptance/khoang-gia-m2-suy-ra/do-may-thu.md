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

## Lượt 3 — 2026-11-21 17:37Z, sha 86586f489, `--lap 3`, giữ khoá s4

Bắt đầu khi load 1 phút 3,94 (< 4), không dãy nào khác giữ s4. Tải tăng trong lượt (chính bản chép và ba lượt đo).
uptime trước: 4,03 · 4,34 · 4,82; sau: 5,37 · 4,81 · 4,95.

DB máy thu đã lớn thêm từ 20/11, nên số đếm khác lượt 1–2: 74 nhãn thay vì 58. Lệnh đếm độc lập vẫn khớp cột từng mã.

| Ô | Số |
|---|---:|
| Đạt ngưỡng trước công tắc (cột dat_nguong, bán S03) | 74 |
| Đạt ngưỡng — lệnh đếm độc lập | 74 |
| Mang «Giá tốt · suy ra» (bán S03) | 74 |
| Kiểm ngược: mẫu · gắn · đúng · độ đúng · bat | 1682 · 105 · 99 · 94,3% · true |
| «Giá tốt» bán S03 (offer_price_rank) | 350 |
| Dòng khoảng suy ra · rent_lt / sale | 3886 / 782 |
| md5 offer_price_rank không 425 / có 425 | bằng nhau (ea19a421d40002301bcdec3ba67422b0) |
| Thời gian 425 / 422 · lượt 1 (load 5,84 4,85 4,97) | 1229 ms / 5634 ms = 21,8% |
| Thời gian 425 / 422 · lượt 2 (load 5,61 4,82 4,96) | 1052 ms / 5462 ms = 19,3% |
| Thời gian 425 / 422 · lượt 3 (load 5,80 4,87 4,98) | 1199 ms / 5107 ms = 23,5% |
| **Trung vị 3 lượt** | **21,8% — HỎNG** (trần 20%) |

Tổng các lượt đo: lượt 1 59,9% · lượt 2 22,2% · lượt 3 trung vị 21,8% (21,8 / 19,3 / 23,5). Tuyệt đối 425 ~1,05–1,23 s mỗi lượt.
Kết: trung vị vẫn trên trần. Theo luật trên, bước kế là thử tối ưu rẻ có giữ đầu ra.

Chẩn đoán (EXPLAIN ANALYZE BUFFERS trên bản chép `oneinvest_cg16_do_prof`, đã xoá; cùng điều kiện đo: `enable_nestloop` tắt):
425 chạy 1.035 ms, trong đó JIT tốn 745 ms (inlining 28, optimization 392, emission 322). Tắt vòng lặp lồng làm view 105
(`unnest` lateral bên trong) mang chi phí ước tính ~10^10, vượt mọi ngưỡng JIT. Phần việc thật ~290 ms. Chạy lại với JIT
tắt: 365–401 ms ở tải 6,6.

Sửa ở commit 80f25f7b2. `xep-hang-gia.mjs` tắt JIT riêng cho câu 425 (`set_config('jit','off',true)`), rồi trả lại giá trị cũ.
`khoang-gia-suy-ra-do.mjs` đo 425 trong cùng điều kiện. 422 giữ nguyên như lượt chấm thật. Câu 425 không đổi chữ nào.

## Lượt 3b — 2026-11-21 17:49Z, sha 80f25f7b2 (JIT tắt cho 425), `--lap 3`, giữ khoá s4

Bắt đầu khi load 1 phút 3,53 (< 4), không dãy nào khác giữ s4. uptime sau: 3,09 · 5,03 · 5,53.

| Ô | Số |
|---|---:|
| Đạt ngưỡng trước công tắc · đếm độc lập · mang nhãn (bán S03) | 74 · 74 · 74 — giống lượt 3 |
| Kiểm ngược: mẫu · gắn · đúng · độ đúng · bat | 1682 · 105 · 99 · 94,3% · true — giống lượt 3 |
| «Giá tốt» bán S03 · dòng khoảng rent_lt / sale | 350 · 3886 / 782 — giống lượt 3 |
| md5 offer_price_rank không 425 / có 425 | bằng nhau (ea19a421d40002301bcdec3ba67422b0) — giống lượt 3 |
| Thời gian 425 / 422 · lượt 1 (load 2,92 5,10 5,57) | 315 ms / 4918 ms = 6,4% |
| Thời gian 425 / 422 · lượt 2 (load 2,85 5,04 5,54) | 330 ms / 4932 ms = 6,7% |
| Thời gian 425 / 422 · lượt 3 (load 3,18 5,08 5,55) | 345 ms / 5099 ms = 6,8% |
| **Trung vị 3 lượt** | **6,7% — ĐẠT** (trần 20%) |

Kết: đạt trần 20% mà không nới trần. Đầu ra trùng lượt 3 từng ô: md5 hạng, 74 nhãn, kiểm ngược, số dòng khoảng.
Tổng các lượt đo: 59,9% → 22,2% → 21,8% (trung vị) → 6,7% (trung vị, sau khi tắt JIT).

## Dựng bản chạy cho E8 (S4, giám sát)

Dev :3461 trỏ DB thử chép từ máy thu đã áp 121 và chấm (tên `oneinvest_cg16_do_<…>`, giữ lại không xoá): dựng bằng
`bash db/db-thu.sh oneinvest_cg16_do_e8`, áp `db/migrations/121_offer_inferred_price_range.sql`, chạy
`DATABASE_URL=…/oneinvest_cg16_do_e8 node pipeline/xep-hang-gia.mjs`, rồi `cd app && DATABASE_URL=…/oneinvest_cg16_do_e8 npm run dev -- -p 3461`.

### Bản chạy E8 dựng cho S4 vòng 2 (30/11, N1)

- Bản chép: `bash db/db-thu.sh oneinvest_cg16_do_e8` (chép `oneinvest` 30/11 ~05:05Z), áp `db/migrations/121_offer_inferred_price_range.sql`,
  chạy `DATABASE_URL=…/oneinvest_cg16_do_e8 node pipeline/xep-hang-gia.mjs` → 5.667 dòng khoảng suy ra, 87 nhãn, kiểm ngược 93,8%, `bat = true`.
- Che trước khi chụp, làm trên BẢN CHÉP (không chạm `oneinvest`): `sale_offer_records.seller_name/seller_phone/seller_phone_hash/seller_ref`
  về NULL; `stg_zalo_posts.text` thay bằng một câu cố định, `sender_name` về NULL; `TRUNCATE media` (không ảnh tin). Bộ chụp
  `scripts/ui-capture.sh` chỉ che tầng A (tên nguồn thật), nên SĐT, tên người bán, chữ bài, ảnh tin được bỏ ở dữ liệu.
- Máy chủ: cấu hình `app-3461-cg16-e8` của `.claude/launch.json` trong worktree (`DATABASE_URL` trỏ bản chép, `PGOPTIONS=-c lock_timeout=2000`
  cho bước 10, Turbopack). Worktree có `app/node_modules` cài riêng (`npm ci`) — liên kết sang checkout chính làm Turbopack không thấy
  `next` và bản `--webpack` ra CSS không có lớp tiện ích (vòng 1 chặn vì thế). Đăng nhập bằng tài khoản thử `ops-test@local.test`
  (`.claude/ops-test-account.json`, bản chép có sẵn tài khoản này).
