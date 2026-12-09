# Tờ áp — GC2 dien-tich-suy-ra-toa-truc

Chạy SAU khi PR gộp, từ checkout chính `~/dev/onehub-invest` ở `main`, trên Mac mini (máy thu). Chữ ký Cổng Bằng chứng phủ các
bước dưới (luật «Chữ ký Cổng Bằng chứng kèm luôn lời áp lên DB máy thu»). Lệch số thì dừng và báo GS, không tự sửa cho khớp. Không
bước nào chạm cloud: hàng này không đổi `sync-cloud` (đồng bộ dải lên cloud là GC3).

## Lệnh áp

1. Migration 154 lên máy thu (thêm cột `value_low`, trigger, một dòng `ref_lookup`; không đổi dữ liệu có sẵn):

   ```bash
   docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 < db/migrations/154_dien_tich_suy_ra_dai.sql
   ```

2. Thử ngược, lượt khô và đếm tin trước khi ghi (cả ba chỉ đọc):

   ```bash
   node pipeline/scripts/dien-tich-suy-ra.mjs --thu-nguoc
   node pipeline/scripts/dien-tich-suy-ra.mjs
   CHAN="'rent_lt:toa'"   # đúng các ô «ô bị chặn» mà lượt khô vừa in, mỗi ô một chuỗi trong nháy đơn
   { echo "SET default_transaction_read_only = on; WITH d AS ("
     sed -e 's/\$1/5/g' -e "s/\$2::text\[\]/ARRAY[$CHAN]::text[]/" -e 's/;[[:space:]]*$//' pipeline/sql/430_dien_tich_suy_ra.sql
     echo "), p AS (SELECT DISTINCT ON (x) x, kind, muc FROM d, unnest(post_ids) x ORDER BY x, offer_id)"
     echo "SELECT kind, muc, count(*) AS tin, (SELECT count(*) FROM p WHERE p.kind = d.kind AND p.muc = d.muc) AS bai FROM d GROUP BY 1, 2 ORDER BY 1, 2;"
   } | docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -X -v ON_ERROR_STOP=1 -At
   ```

   `--thu-nguoc` thoát 1 khi có ô loại × mức dưới ngưỡng 80 % (mức có ≥ 30 tin thử), và cả khi loại gộp mọi mức dưới ngưỡng.
   Theo luật (A) (GS phán 02/12, `oChan`), ô dưới ngưỡng KHÔNG phát dải: tin của ô đó lùi lên mức kế còn đủ mẫu (toà → phân khu),
   hết mức thì không có dải. Lượt khô in danh sách ô bị chặn. **Lần áp này chấp nhận đúng một ô bị chặn là thuê · toà**
   (`rent_lt:toa`). Vì vậy thoát 1 của `--thu-nguoc` được nhận khi đủ ba điều:
   - mọi dòng dưới ngưỡng chỉ thuộc loại thuê (`rent_lt` cả loại và `rent_lt · toa`);
   - lượt khô in «ô bị chặn: rent_lt:toa …» và không có ô nào khác, không «(cả loại)»;
   - lệnh đếm tin cho mức toà của loại thuê bằng 0.

   Thiếu một điều, hay có ô bán bị chặn, thì dừng và báo GS.

3. Lượt ghi đầu (một giao dịch), rồi thẻ đối chiếu danh mục:

   ```bash
   node pipeline/scripts/dien-tich-suy-ra.mjs --write
   node pipeline/scripts/dien-tich-suy-ra.mjs --doi-chieu-danh-muc --write
   ```

   Từ lượt nạp S03 kế, bước `buocDienTichSuyRa` của `transform-zalo.mjs` tự giữ dải tươi (sau bước gắn trục).

## Số chạy thử

Đo chỉ đọc trên DB máy thu 06/12 18:35Z, sau lượt nạp S03 cùng tối. Dùng câu của `pipeline/sql/430_dien_tich_suy_ra.sql` với ô
`rent_lt:toa` bị chặn, cùng `sqlThuNguoc`, nhóm ≥ 5 tin có số. Câu đo là lệnh đếm của bước 2; trên bản chép M5 04/12 nó cho số khớp
nhật ký E6 cùng ngày.

Đơn vị: **tin** là một tin rao (`offer_id`); **bài** là một bài đăng S03 (`S03:<post>`), mỗi tin có thể có nhiều bài, trung bình
khoảng 11. Phát biểu dải ghi theo bài: số «chèn», «dải sống theo mức» của lượt khô và số dòng theo `rule_id` đều đếm bài.
`--kiem-phat` và lệnh đếm của bước 2 đếm tin.

| Ô | Bán | Thuê |
|---|---:|---:|
| Tin nhận dải — trục / toà / phân khu | 1 / 113 / 295 (409) | 1 / 0 / 2.211 (2.212) |
| Bài nhận dải — trục / toà / phân khu | 1 / 989 / 3.207 (4.197) | 1 / 0 / 25.695 (25.696) |
| Thử ngược p10–p90 trúng — cả loại | 1.532/1.771 (86,5 %) | 285/361 (78,9 %) |
| Thử ngược — trục / toà / phân khu | 273/305 · 834/975 · 425/491 | 0/1 · 130/170 (76,5 %, bị chặn) · 155/190 |
| Nhóm toà × PN có danh mục lệch dải (thẻ /ops dự kiến; đo lại 03/12 trên bản chép M5 `oneinvest_may_thu`, câu mới đọc `v_unit_thuoc_tinh`, M5.PB) | 25 (gộp hai loại; câu cũ cũng 25) | |

Tổng: 2.621 tin, 29.893 bài. Lượt khô 16:18Z cùng ngày in 29.874 bài (lệch 19 bài vì có lượt nạp S03 chen giữa).

Do ô thuê · toà bị chặn, 460 trong 484 tin thuê lẽ ra nhận dải mức toà lùi lên phân khu, 24 tin không có dải vì toà không thuộc
phân khu nào. Tỉ lệ trúng của 460 tin lùi này chưa đo: thử ngược đo tin ở đúng mức của nó, xem Ngoài-3 (hợp đồng mới, 05/12).

Bảng này thay bảng 02/12. Bảng cũ đo khi ô thuê · toà còn đạt ngưỡng (98/122): thuê 1 / 496 / 1.567 tin, bán 1 / 89 / 298 tin,
tổng 2.452 tin. Lời ký Cổng Bằng chứng 05/12 dựa trên bảng cũ; lần áp theo bảng này cần lời riêng của Mạnh.

Số lượt áp sẽ khác vì tin trượt theo ngày. **Ngưỡng dừng so cùng đơn vị tin**: tổng tin của lệnh đếm bước 2 lệch quá 10 % so với
2.621, hay một ô loại × mức lệch quá 10 % so với bảng này (ô dưới 30 tin thì lệch quá 10 tin), thì dừng và báo GS. Số bài của lượt
khô chỉ dùng để đối chiếu với dòng `rule_id` sau ghi, không dùng làm ngưỡng.

## Sao lưu trước

- `docker exec -i -e PGPASSWORD=oneinvest one-invest-db pg_dump -U oneinvest -h localhost -d oneinvest --schema-only -t field_assertions > /tmp/gc2-truoc.sql`
  (định nghĩa bảng và trigger trước 154).
- Đếm trước: `SELECT count(*) FROM field_assertions WHERE rule_id LIKE 'dtsr-%'` (phải 0) và
  `SELECT count(*) FROM review_queue WHERE item_id LIKE 'dtsr-danh-muc:%'` (phải 0) — ghi vào báo cáo áp.

## Cách lùi

- Lùi dữ liệu và lược đồ: `docker exec -i … psql … < _acceptance/dien-tich-suy-ra-toa-truc/lui/lui-154.sql` (rút mọi phát biểu
  `dtsr-*`, bỏ trigger, cột `value_low`, dòng `ref_lookup`). Thẻ /ops `dtsr-danh-muc:*` để nguyên (người duyệt từ chối là xong).
- Lùi mã: revert PR — bước trong lượt nạp mất theo; phát biểu đã ghi vẫn sống tới khi chạy tệp lùi.

## Lệnh kiểm sau

```bash
node pipeline/scripts/dien-tich-suy-ra.mjs            # khô: chèn 0, rút 0 ngay sau lượt ghi
node pipeline/scripts/dien-tich-suy-ra.mjs --kiem-phat     # thoát 0: không ô đang phát nào bị chặn; in tin theo ô
(cd pipeline && DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest node vocab.mjs --check-db)   # ref_lookup living_area_source khớp sổ
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -At -c "SELECT rule_id, count(*) FROM field_assertions WHERE retracted_at IS NULL AND rule_id LIKE 'dtsr-%' GROUP BY 1 ORDER BY 1"
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -At -c "SELECT count(*) FROM sale_offers WHERE area_m2 IS NULL AND offer_id IN (SELECT evidence->>'offer_id' FROM field_assertions WHERE retracted_at IS NULL AND rule_id LIKE 'dtsr-%')"
```

- Lượt khô sau ghi in `chèn 0, rút 0` và cùng ô bị chặn như trước ghi; `--kiem-phat` thoát 0, số tin theo ô cạnh dòng «Tin nhận dải»
  của bảng số chạy thử; số dòng theo `rule_id` (bài) cạnh dòng «Bài nhận dải»; dòng cuối bằng tổng tin có dải (area_m2 vẫn trống —
  dải không vào cột).
- Lượt nạp S03 kế: nhật ký có dòng `dien-tich-suy-ra: chèn …, rút …`, không `JOB WARN [dien-tich-suy-ra]`.

## Kết quả áp 09/12

Áp phần bán, theo lời Mạnh tại phiên P2 ngày 09/12: «GC2 áp phần bán». Lời 08/12 chỉ phủ ô thuê · toà bị chặn; thử ngược 08/12
cho thuê · phân khu 79,7 %, nên phần thuê cần lời mới và Mạnh chọn chỉ áp bán. GS phán lối (a) 09/12: nhận số hiện tại làm số áp.

- Máy thu, checkout chính ở `main` `0bf3413fc220505ba515a10dc7a4583cc7d2b42e`. Migration 154 áp 08/12 (giữ nguyên).
- Sao lưu trước: `/tmp/gc2-truoc.sql` và `~/onehub-backups/db/gc2-truoc-20261208T1451Z.sql` (cùng băm, đầu `4f15bd3debc5924c`).
- Khoá s4: 00:36Z–00:39Z (đếm, thử ngược, lượt khô) và 00:40Z–00:41Z (ghi, đối chiếu danh mục, kiểm sau), ngày 09/12.

### Dải đã có trước bước áp có người

Đếm trước 09/12 00:36Z: `field_assertions` `dtsr-*` = 4.696 dòng (tờ áp đòi 0); `review_queue` `dtsr-danh-muc:*` = 0. Các dòng do lượt
nạp S03 ghi (`buocDienTichSuyRa` trong `transform-zalo.mjs`, `changed_by` và `run_id` trống): lượt đầu 08/12 15:04Z, rồi các lượt
17:03Z, 23:16Z, 09/12 00:34Z. Mỗi lượt tự tính ô bị chặn từ thử ngược của chính nó, nên không dải thuê nào đang sống: một bài thuê
mức trục ghi 15:04Z, rút 23:16Z. Đã rút ở các lượt ấy: 214 bài phân khu và 6 bài toà của loại bán (tin trượt nhóm).

### Thử ngược và ô bị chặn (09/12 00:36Z)

| Ô | Trúng p10–p90 |
|---|---:|
| bán · trục / toà / phân khu | 329/369 (89,2 %) · 909/1.067 (85,2 %) · 473/540 (87,6 %) |
| thuê · trục / toà / phân khu | 0/2 · 145/185 (78,4 %) · 164/205 (80,0 %) |
| thuê cả loại | 309/392 (78,8 %) |

Ô bị chặn: `rent_lt:toa`, `rent_lt:truc` (cả loại), `rent_lt:phan_khu` (cả loại) — trọn loại thuê. Không ô bán nào bị chặn.

### Số thật cạnh số chạy thử

| Ô | Chạy thử 06/12 | Thật 09/12 |
|---|---:|---:|
| Tin nhận dải bán — trục / toà / phân khu | 1 / 113 / 295 (409) | 1 / 118 / 327 (446) |
| Bài nhận dải bán — trục / toà / phân khu | 1 / 989 / 3.207 (4.197) | 1 / 1.144 / 3.330 (4.475) |
| Tin nhận dải thuê | 1 / 0 / 2.211 (2.212) | 0 (trọn loại bị chặn) |
| Thẻ /ops `dtsr-danh-muc:*` (nhóm toà × PN lệch dải) | 25 | 28 |

**Vượt ngưỡng dừng 10 %:** bán · phân khu 327 so 295 tin (+10,8 %). Tổng tin 446 so 2.621 vì phần thuê không áp theo lời 09/12. Lệch
bán giải thích bằng tin trượt 2,5 ngày (lượt nạp S03 từ 06/12 18:35Z tới 09/12); GS phán nhận số này làm số áp (lối a), vì lùi 154
xoá luôn phần Mạnh đã cho. Mạnh không chấp nhận thì lùi bằng `lui/lui-154.sql` (mục «Cách lùi»).

### Lệnh đã chạy và kiểm sau (09/12 00:40Z–00:41Z)

- `--write`: chèn 0, rút 0 (lượt nạp đã ghi trước). `--doi-chieu-danh-muc --write`: 28 nhóm lệch dải, thẻ mới 28.
- Lượt khô sau ghi: chèn 0, rút 0, cùng ô bị chặn; dải sống trục 1, toà 1.144, phân khu 3.330 bài.
- `--kiem-phat` thoát 0: phát bán · phân khu 327, toà 118, trục 1 tin; «mọi ô đang phát đạt ngưỡng».
- `vocab.mjs --check-db`: 32 cột · 156 lookup khớp sổ.
- Dòng theo `rule_id` (bài): `dtsr-phan-khu` 3.330, `dtsr-toa` 1.144, `dtsr-truc` 1. Tin có dải mà `area_m2` trống: 446. Dải thuê đang
  sống: 0.

### Giới hạn

- Gộp `main` cộng áp migration 154 là áp: lượt nạp S03 tự ghi dải trước bước áp có người, nên ngưỡng dừng của tờ áp không chặn được
  lượt ghi đầu. Hàng sau có bước ghi trong lượt nạp phải coi việc áp migration là lúc dữ liệu đổi, và đặt ngưỡng dừng trước đó.
- Thuê chưa có dải; đo lại khi GC4/GC5 đổi nhóm. Tỉ lệ trúng của tin lùi từ toà lên phân khu vẫn chưa đo (Ngoài-3).
