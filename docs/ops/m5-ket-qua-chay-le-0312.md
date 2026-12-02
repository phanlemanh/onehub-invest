# M5.chấm-1: kết quả chạy lẻ 03/12 (PL38, PL37, DA75)

Tin cross-session M5 → Mac mini không tới, nên ghi ở đây cho GS, P1, P2, P3. Nhật ký đầy đủ ở M5 `~/onehub-nhat-ky/`.

## PL38 (thuoc-dang-den-invest --so-ngay 3, origin/main b23448799, oneinvest_may_thu chụp 02/12 ~12:10Z)

Mã thoát 1, 6/6 ô «đỏ». p50/p90 phút (n): S06 30/11 528,9/973,0 (3108) · 01/12 469,9/965,6 (3187) · 02/12 297,4/447,0 (1514); S03 30/11 667,3/964,6 (98) · 01/12 654,9/1008,9 (117) · 02/12 74,1/114,7 (86). cho_sync=0, thieu_moc=0. Log sync phủ 23/10 → 02/12 22:20Z. Ngày 02/12 chỉ tới giờ chụp DB nên thiên thấp.

## PL37 (53ceaa92d = dc056a37d + main 9757f811d; mã = 7880c7737)

```
BAT DAU 23:03:59Z HEAD 53ceaa92d (dc056a37d + main 9757f811d) tai { 10.63 10.56 9.45 }
E1-E3_pl37_db exit=0 202s tests=11 pass=11 fail=0 skipped=0 
E4_pl37_sync exit=0 9s tests=5 pass=5 fail=0 skipped=0 
E5-E8_pl37_app exit=0 15s tests=6 pass=6 fail=0 skipped=0 
E9_pl37_dem_may_thu exit=0 280s 
E11_suite_app exit=0 29s 
XONG 23:12:54Z

điền: toà 1375 · phân khu 458 · luật hỏng (bỏ giá-trị-trong-trích) toà ≥ 1480
sale: tổng hiện 2133 · trước 1548 · sau 1849 · gắn còn nhãn 0 · gắn giữ theo tin (Danh bạ chưa tên) 201
rent_lt: tổng hiện 765 · trước 309 · sau 525 · gắn còn nhãn 0 · gắn giữ theo tin (Danh bạ chưa tên) 56
TỔNG trước 1857 · sau 2374 (+517) · toà đọc bài +270 · phân khu +93 · tên Danh bạ +154 · không hiện 7251 · lệch 0
đối chứng dương «còn nhãn»: bắt toà 1232 (sót 0) · phân khu 350 (sót 0) · đạt
mẫu 40/40 đạt · dải ngưỡng: ITERATE (500–999) · đối chứng đỏ lệch (đúng)
```
E10 ui-check không chạy (chạy lẻ).

## DA75 (80fe4081c, nguồn oneinvest_may_thu)

```
nguồn theo vai máy: oneinvest_may_thu
BAT DAU 23:21:54Z sha 80fe4081c3947441277cde6512002942606238b2 tai { 9.92 11.46 11.24 } dia 34G
bdt_ghi exit=0 86s tests=4 pass=4 fail=0 skipped=0 
bdt_that exit=0 43s 
bdt_ap exit=1 103s 
XONG 23:25:46Z
---- bdt_that (bỏ 2 mã tin ở dòng roi toa)
nguồn đo: oneinvest_may_thu
do-that DA75 · 10149 tin căn hộ S03 · 10.9 giây
vinhomes-ocean-park-1: tin 2670 · toà 1560 → 1757 · vùng 277 → 277
vinhomes-grand-park: tin 6582 · toà 2138 → 2138 · vùng 1439 → 1439
vinhomes-smart-city: tin 502 · toà 0 → 137 · vùng 0 → 1
  vinhomes-ocean-park-1 · toà BE2: 53 → 51
  vinhomes-ocean-park-1 · toà H1: 0 → 15
  vinhomes-ocean-park-1 · toà H2: 0 → 83
  vinhomes-ocean-park-1 · toà H3: 0 → 16
  vinhomes-ocean-park-1 · toà M1: 0 → 27
  vinhomes-ocean-park-1 · toà M2: 0 → 19
  vinhomes-ocean-park-1 · toà M3: 0 → 39
  vinhomes-ocean-park-1: 52 toà không đổi số tin
  vinhomes-grand-park: 62 toà không đổi số tin
  vinhomes-smart-city · toà A1: 0 → 16
  vinhomes-smart-city · toà A2: 0 → 10
  vinhomes-smart-city · toà A3: 0 → 17
  vinhomes-smart-city · toà GS1: 0 → 7
  vinhomes-smart-city · toà GS2: 0 → 6
  vinhomes-smart-city · toà GS3: 0 → 2
  vinhomes-smart-city · toà GS5: 0 → 3
  vinhomes-smart-city · toà GS6: 0 → 6
  vinhomes-smart-city · toà S1.01: 0 → 1
  vinhomes-smart-city · toà S1.02: 0 → 1
  vinhomes-smart-city · toà S1.03: 0 → 2
  vinhomes-smart-city · toà S1.05: 0 → 6
  vinhomes-smart-city · toà S1.06: 0 → 1
  vinhomes-smart-city · toà S2.01: 0 → 1
  vinhomes-smart-city · toà S2.03: 0 → 2
  vinhomes-smart-city · toà S2.05: 0 → 1
  vinhomes-smart-city · toà S3.01: 0 → 3
  vinhomes-smart-city · toà S3.02: 0 → 4
  vinhomes-smart-city · toà S3.03: 0 → 1
  vinhomes-smart-city · toà S4.01: 0 → 2
  vinhomes-smart-city · toà S4.03: 0 → 1
  vinhomes-smart-city · toà SA1: 0 → 5
  vinhomes-smart-city · toà SA2: 0 → 9
  vinhomes-smart-city · toà SA3: 0 → 4
  vinhomes-smart-city · toà SA5: 0 → 5
  vinhomes-smart-city · toà TC1: 0 → 3
  vinhomes-smart-city · toà TC2: 0 → 7
  vinhomes-smart-city · toà TC3: 0 → 2
  vinhomes-smart-city · toà TK1: 0 → 2
  vinhomes-smart-city · toà TK2: 0 → 7
  vinhomes-smart-city: 0 toà không đổi số tin
ô H2 (OP1): 83/105 tin gắn toà H2
doi toa: 0
roi toa: 2 (2 × chu-nhieu-toa)
roi vung: 0
moi gan toa: 336
DAT
chiều đỏ --lech-toa: đỏ đúng · KHONG DAT: doi toa: 1
chiều đỏ --roi-vung: đỏ đúng · KHONG DAT: roi vung: 1
chiều đỏ --bo-he: đỏ đúng · KHONG DAT: Smart City gắn toà 97 < 130 · ô «H2» không đạt: 0 < 70
do-that-kiem: ĐẠT
---- bdt_ap
hồ sơ: đủ năm mục, đủ bốn rule_id
chiều đỏ hồ sơ: đỏ đúng «thieu muc: cach lui»
nguồn chép: oneinvest_may_thu
sao-luu: 69577 dòng · {"ghep-toa-cot":66319,"ghep-toa-cot-chuan":1808,"ghep-toa-chu-model":1450,"ghep-toa-model":0} → <tạm>
ghep-toa: 5749/10149 tin gắn · 56 xung đột · chèn 5096 · rút 2
roi toa: 0
roi vung: 0
moi gan toa: 0
DAT
lui: chèn 2 · rút 5096
lech tap sau lui: 0
ERROR:  null value in column "observed_at" of relation "field_assertions" violates not-null constraint
DETAIL:  Failing row contains (902017888, Property, S03:dien-tap-da75, subzone_node_id, 27, 27, inferred, e1_rule, dien-tap, ghep-toa-cot, {}, null, null, null, 2026-12-02 23:25:46.311814+00, null, null).
```

bdt_ap đỏ ở bước cấy chiều đỏ «lech tap sau lui: 1» (dien-tap.sh ~dòng 59): INSERT field_assertions thiếu observed_at (NOT NULL). Diễn tập áp/lùi đạt, lệch tập sau lùi 0. Chưa sửa gì.
