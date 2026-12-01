# CG11 gia-tot-cap-toa — hồ sơ áp lên DB máy thu (Cổng Bằng chứng)

Áp SAU khi PR gộp, từ checkout chính ở `main`, theo lời ký Cổng Bằng chứng. Năm thứ:

## 1. Lệnh áp

```bash
cd ~/dev/onehub-invest
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 < db/migrations/147_offer_price_rank_toa.sql
cd pipeline && DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest node xep-hang-gia.mjs
cd .. && node pipeline/refresh-data-flow.mjs pipeline/sql/600_data_flow.sql
```

Lượt đêm kế tự chạy bước 424 (xep-hang-gia) và ô mốc (refresh-data-flow) — hai lệnh cuối chỉ để có số ngay.

## 2. Số chạy thử

Trên bản chép DB máy thu (`bash pipeline/scripts/gia-tot-toa-db.sh do`, lượt S4): điền ô 1, ô 2, tỉ lệ, bảng đếm từ
`.acceptance-runs/gia-tot-cap-toa/do-may-thu.md` của lượt chấm — CHỜ lượt S4.

## 3. Sao lưu trước

```bash
docker exec -e PGPASSWORD=oneinvest one-invest-db pg_dump -U oneinvest -h localhost -d oneinvest -Fc -t offer_price_rank -t dq_check_results > ~/backups/cg11-truoc-147-$(date +%Y%m%dT%H%M).dump
```

Bảng mới không có dữ liệu cũ; sao lưu hai bảng mà lượt chấm và lượt mốc ghi lại.

## 4. Cách lùi

```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -c "DROP TABLE IF EXISTS offer_price_rank_toa;"
```

Không bảng thì xep-hang-gia in «chưa áp 147 — bỏ hạng cấp toà», ô mốc về 0 (bộ thay dòng `hangToaKhiCoBang`), màn không có khối toà.
`offer_price_rank` không đổi qua bước áp nên không cần khôi phục.

## 5. Lệnh kiểm sau

```bash
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -Atc "SELECT cap, count(*) FILTER (WHERE hang_pct IS NOT NULL), count(*) FROM offer_price_rank_toa GROUP BY 1 ORDER BY 1"
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -Atc "SELECT detail::jsonb->>'building_ranked' FROM dq_check_results WHERE check_name = 's03-moc-ngay' ORDER BY id DESC LIMIT 1"
```

So số thật với số chạy thử ở mục 2; lệch quá 5% thì dừng và báo, không tự sửa cho khớp.
