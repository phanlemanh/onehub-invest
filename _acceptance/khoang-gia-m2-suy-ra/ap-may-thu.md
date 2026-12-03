# Áp CG16 lên DB máy thu — năm thứ cho lời áp (ROADMAP §3 mục 50)

**Áp chỉ sau chữ ký Cổng Bằng chứng, sau khi PR CG16 gộp, từ `main` (checkout `~/dev/onehub-invest`). Cloud không đổi**: hai bảng
mới không vào `FILL` của `pipeline/sync-cloud.mjs`, không DDL cloud. Lệch số chạy thử thì DỪNG và báo, không tự sửa cho khớp.

## 1. Lệnh áp

Kiểm trước — phải in `t`, không thì DỪNG (thiếu 104, 105 hay 106 thì bước 425 không chạy được):

```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -Atc \
  "SELECT to_regclass('offer_project') IS NOT NULL AND to_regclass('project_area_band') IS NOT NULL AND to_regclass('offer_price_rank') IS NOT NULL"
```

```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 -q \
  < ~/dev/onehub-invest/db/migrations/121_offer_inferred_price_range.sql
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 -q \
  < ~/dev/onehub-invest/db/migrations/121_offer_inferred_price_range.sql   # áp lần hai: phải sạch
cd ~/dev/onehub-invest/pipeline && node xep-hang-gia.mjs   # chấm lại ngay, không chờ lượt đêm
```

121 chỉ tạo hai bảng mới (`CREATE TABLE IF NOT EXISTS`) — không đổi bảng có dữ liệu, áp lại được. Bước chấm in thêm dòng
«khoảng giá suy ra N tin, nhãn M» và «kiểm ngược suy ra: gắn x, đúng y (z%) — nhãn bật/tắt».

## 2. Số chạy thử

`do-may-thu.md` của hồ sơ (lệnh `bash _acceptance/khoang-gia-m2-suy-ra/probes/do-may-thu.sh` trên bản chép): số tin bán S03 đạt
ngưỡng (`dat_nguong`) và lệnh đếm độc lập, số mang nhãn, dòng kiểm ngược (mẫu, gắn, đúng, độ đúng, `bat`), md5 `offer_price_rank`
có/không 425, số «Giá tốt» bán S03, thời gian 425 so 422. Lượt 1 (20/11): 58 · 1480/93/85 (91,4%) bật · md5 bằng nhau · 306.

## 3. Sao lưu trước áp

121 không đổi bảng cũ; sao lưu hai bảng mà bước chấm ghi lại cùng giao dịch, kèm băm:

```bash
mkdir -p ~/dev/onehub-invest/research-local/cg16 && cd ~/dev/onehub-invest/research-local/cg16 && \
docker exec -i -e PGPASSWORD=oneinvest one-invest-db pg_dump -U oneinvest -h localhost -Fc -t offer_price_rank -t project_area_band oneinvest \
  > truoc-121-$(date -u +%Y%m%dT%H%M%SZ).dump && shasum -a 256 truoc-121-*.dump
```

## 4. Cách lùi

```sql
DROP TABLE IF EXISTS offer_inferred_price_range, inferred_label_backtest;
```

Thiếu bảng 121 thì bước chấm tự bỏ 425 với một dòng log (ca `CG16-AC-1 chưa áp 121`), app bỏ lặng khoảng và nhãn suy ra
(ca `CG16-AC-7`). `offer_price_rank`, `project_area_band` không cần khôi phục vì 425 không ghi chúng; nếu cần, `pg_restore --clean`
bản sao lưu ở mục 3.

## 5. Lệnh kiểm sau

```bash
docker exec -i -e PGPASSWORD=oneinvest -e "PGOPTIONS=-c default_transaction_read_only=on" one-invest-db \
  psql -U oneinvest -h localhost -d oneinvest -At <<'SQL'
SELECT 'dat_nguong_ban_s03', count(*) FROM offer_inferred_price_range r JOIN sale_offer_records o ON o.offer_id = r.offer_id
 WHERE r.kind = 'sale' AND o.source = 'S03' AND r.dat_nguong;
SELECT 'nhan_ban_s03', count(*) FROM offer_inferred_price_range r JOIN sale_offer_records o ON o.offer_id = r.offer_id
 WHERE r.nhan = 'gia-tot-suy-ra' AND o.source = 'S03';
SELECT 'dong_theo_kind', kind, count(*) FROM offer_inferred_price_range GROUP BY kind ORDER BY kind;
SELECT 'kiem_nguoc', n_mau, n_gan, n_dung, do_dung_pct, bat FROM inferred_label_backtest ORDER BY at DESC LIMIT 1;
SELECT 'gia_tot_ban_s03', count(*) FROM offer_price_rank r JOIN sale_offer_records o ON o.offer_id = r.offer_id
 WHERE r.kind = 'sale' AND r.nhan = 'gia-tot' AND o.source = 'S03';
SQL
```

So từng số với số chạy thử ở mục 2 (dữ liệu máy thu đổi theo ngày: báo cả hai số cạnh nhau). `bat = true` thì
`nhan_ban_s03 = dat_nguong_ban_s03`, `bat = false` thì `nhan_ban_s03 = 0`; khác thì DỪNG và báo.
