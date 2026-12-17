# Kết quả áp GC2 diện tích suy ra (phần bán) — 09/12

Hồ sơ: `_acceptance/dien-tich-suy-ra-toa-truc/` (tờ áp `ap.md`, cách lùi `lui/lui-154.sql`). Báo cáo đặt ở đây, không trong hồ sơ,
theo phán GS 09/12: hồ sơ đã gộp, chạm nó buộc ghim lại cả hồ sơ chỉ để ghi kết quả áp.

Áp phần bán, theo lời Mạnh tại phiên P2 ngày 09/12: «GC2 áp phần bán». Lời 08/12 chỉ phủ ô thuê · toà bị chặn; thử ngược 08/12
cho thuê · phân khu 79,7 %, nên phần thuê cần lời mới và Mạnh chọn chỉ áp bán. GS phán lối (a) 09/12: nhận số hiện tại làm số áp.

- Máy thu, checkout chính ở `main` `0bf3413fc220505ba515a10dc7a4583cc7d2b42e`. Migration 154 áp 08/12 (giữ nguyên).
- Sao lưu trước: `/tmp/gc2-truoc.sql` và `~/onehub-backups/db/gc2-truoc-20261208T1451Z.sql` (cùng băm, đầu `4f15bd3debc5924c`).
- Khoá s4: 00:36Z–00:39Z (đếm, thử ngược, lượt khô) và 00:40Z–00:41Z (ghi, đối chiếu danh mục, kiểm sau), ngày 09/12.

## Dải đã có trước bước áp có người

Đếm trước 09/12 00:36Z: `field_assertions` `dtsr-*` = 4.696 dòng (tờ áp đòi 0); `review_queue` `dtsr-danh-muc:*` = 0. Các dòng do lượt
nạp S03 ghi (`buocDienTichSuyRa` trong `transform-zalo.mjs`, `changed_by` và `run_id` trống): lượt đầu 08/12 15:04Z, rồi các lượt
17:03Z, 23:16Z, 09/12 00:34Z. Mỗi lượt tự tính ô bị chặn từ thử ngược của chính nó, nên không dải thuê nào đang sống: một bài thuê
mức trục ghi 15:04Z, rút 23:16Z. Đã rút ở các lượt ấy: 214 bài phân khu và 6 bài toà của loại bán (tin trượt nhóm).

## Thử ngược và ô bị chặn (09/12 00:36Z)

| Ô | Trúng p10–p90 |
|---|---:|
| bán · trục / toà / phân khu | 329/369 (89,2 %) · 909/1.067 (85,2 %) · 473/540 (87,6 %) |
| thuê · trục / toà / phân khu | 0/2 · 145/185 (78,4 %) · 164/205 (80,0 %) |
| thuê cả loại | 309/392 (78,8 %) |

Ô bị chặn: `rent_lt:toa`, `rent_lt:truc` (cả loại), `rent_lt:phan_khu` (cả loại) — trọn loại thuê. Không ô bán nào bị chặn.

## Số thật cạnh số chạy thử

| Ô | Chạy thử 06/12 | Thật 09/12 |
|---|---:|---:|
| Tin nhận dải bán — trục / toà / phân khu | 1 / 113 / 295 (409) | 1 / 118 / 327 (446) |
| Bài nhận dải bán — trục / toà / phân khu | 1 / 989 / 3.207 (4.197) | 1 / 1.144 / 3.330 (4.475) |
| Tin nhận dải thuê | 1 / 0 / 2.211 (2.212) | 0 (trọn loại bị chặn) |
| Thẻ /ops `dtsr-danh-muc:*` (nhóm toà × PN lệch dải) | 25 | 28 |

**Vượt ngưỡng dừng 10 %:** bán · phân khu 327 so 295 tin (+10,8 %). Tổng tin 446 so 2.621 vì phần thuê không áp theo lời 09/12. Lệch
bán giải thích bằng tin trượt 2,5 ngày (lượt nạp S03 từ 06/12 18:35Z tới 09/12); GS phán nhận số này làm số áp (lối a), vì lùi 154
xoá luôn phần Mạnh đã cho. Mạnh không chấp nhận thì lùi bằng `lui/lui-154.sql` (mục «Cách lùi» của tờ áp).

## Lệnh đã chạy và kiểm sau (09/12 00:40Z–00:41Z)

- `--write`: chèn 0, rút 0 (lượt nạp đã ghi trước). `--doi-chieu-danh-muc --write`: 28 nhóm lệch dải, thẻ mới 28.
- Lượt khô sau ghi: chèn 0, rút 0, cùng ô bị chặn; dải sống trục 1, toà 1.144, phân khu 3.330 bài.
- `--kiem-phat` thoát 0: phát bán · phân khu 327, toà 118, trục 1 tin; «mọi ô đang phát đạt ngưỡng».
- `vocab.mjs --check-db`: 32 cột · 156 lookup khớp sổ.
- Dòng theo `rule_id` (bài): `dtsr-phan-khu` 3.330, `dtsr-toa` 1.144, `dtsr-truc` 1. Tin có dải mà `area_m2` trống: 446. Dải thuê đang
  sống: 0.

## Giới hạn

- Gộp `main` cộng áp migration 154 là áp: lượt nạp S03 tự ghi dải trước bước áp có người, nên ngưỡng dừng của tờ áp không chặn được
  lượt ghi đầu. Hàng sau có bước ghi trong lượt nạp phải coi việc áp migration là lúc dữ liệu đổi, và đặt ngưỡng dừng trước đó.
- Thuê chưa có dải; đo lại khi GC4/GC5 đổi nhóm. Tỉ lệ trúng của tin lùi từ toà lên phân khu vẫn chưa đo (Ngoài-3).
