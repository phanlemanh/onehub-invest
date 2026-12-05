# Tờ áp — GC2 dien-tich-suy-ra-toa-truc

Chạy SAU khi PR gộp, từ checkout chính `~/dev/onehub-invest` ở `main`, trên Mac mini (máy thu). Chữ ký Cổng Bằng chứng phủ các
bước dưới (luật «Chữ ký Cổng Bằng chứng kèm luôn lời áp lên DB máy thu»). Lệch số thì dừng và báo GS, không tự sửa cho khớp. Không
bước nào chạm cloud: hàng này không đổi `sync-cloud` (đồng bộ dải lên cloud là GC3).

## Lệnh áp

1. Migration 154 lên máy thu (thêm cột `value_low`, trigger, một dòng `ref_lookup`; không đổi dữ liệu có sẵn):

   ```bash
   docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 < db/migrations/154_dien_tich_suy_ra_dai.sql
   ```

2. Thử ngược trước khi ghi (chỉ đọc), phải thoát 0:

   ```bash
   node pipeline/scripts/dien-tich-suy-ra.mjs --thu-nguoc
   ```

3. Lượt ghi đầu (một giao dịch), rồi thẻ đối chiếu danh mục:

   ```bash
   node pipeline/scripts/dien-tich-suy-ra.mjs --write
   node pipeline/scripts/dien-tich-suy-ra.mjs --doi-chieu-danh-muc --write
   ```

   Từ lượt nạp S03 kế, bước `buocDienTichSuyRa` của `transform-zalo.mjs` tự giữ dải tươi (sau bước gắn trục).

## Số chạy thử

Đo chỉ đọc trên DB máy thu 02/12 (câu của `pipeline/sql/430_dien_tich_suy_ra.sql` và `sqlThuNguoc`, nhóm ≥ 5 tin có số):

| Ô | Bán | Thuê |
|---|---:|---:|
| Tin nhận dải — trục / toà / phân khu | 1 / 89 / 298 (388) | 1 / 496 / 1.567 (2.064) |
| Thử ngược p10–p90 trúng — cả loại | 1.324/1.495 (88,6 %) | 247/299 (82,6 %) |
| Thử ngược — toà / phân khu | 707/798 · 391/448 | 98/122 · 149/176 |
| Nhóm toà × PN có danh mục lệch dải (thẻ /ops dự kiến; đo lại 03/12 trên bản chép M5 `oneinvest_may_thu`, câu mới đọc `v_unit_thuoc_tinh`, M5.PB) | 25 (gộp hai loại; câu cũ cũng 25) | |

Số lượt áp sẽ khác vì tin trượt theo ngày; so với `--thu-nguoc` và lượt khô (`node pipeline/scripts/dien-tich-suy-ra.mjs`) chạy
cùng giờ, không so với bảng này. Lệch quá 10 % so với lượt khô cùng giờ thì dừng.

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
node pipeline/scripts/dien-tich-suy-ra.mjs --thu-nguoc
(cd pipeline && DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest node vocab.mjs --check-db)   # ref_lookup living_area_source khớp sổ
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -At -c "SELECT rule_id, count(*) FROM field_assertions WHERE retracted_at IS NULL AND rule_id LIKE 'dtsr-%' GROUP BY 1 ORDER BY 1"
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -At -c "SELECT count(*) FROM sale_offers WHERE area_m2 IS NULL AND offer_id IN (SELECT evidence->>'offer_id' FROM field_assertions WHERE retracted_at IS NULL AND rule_id LIKE 'dtsr-%')"
```

- Lượt khô sau ghi in `chèn 0, rút 0`; thử ngược thoát 0; số dòng theo `rule_id` cạnh bảng số chạy thử; dòng cuối bằng số tin có dải
  (area_m2 vẫn trống — dải không vào cột).
- Lượt nạp S03 kế: nhật ký có dòng `dien-tich-suy-ra: chèn …, rút …`, không `JOB WARN [dien-tich-suy-ra]`.
