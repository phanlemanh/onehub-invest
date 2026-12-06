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
