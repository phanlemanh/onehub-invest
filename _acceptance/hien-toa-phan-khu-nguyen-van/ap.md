# Áp PL37 — hai cột toà, phân khu theo tin đăng

Hồ sơ áp theo luật «chữ ký Cổng Bằng chứng kèm lời áp» (AGENTS.md). Phần máy thu áp sau khi PR gộp, từ `main`. **Phần cloud
(DDL Supabase và lượt sync đầu mang hai cột) chỉ chạy sau lời riêng của Mạnh** — chữ ký Cổng Bằng chứng không phủ phần này.

## Lệnh áp

Máy thu (từ checkout chính ở `main`):

```bash
docker exec -i -e PGPASSWORD=oneinvest -e PGOPTIONS='-c lock_timeout=5s' one-invest-db psql -h 127.0.0.1 -U oneinvest -d oneinvest -X -v ON_ERROR_STOP=1 < db/migrations/159_nguyen_van_theo_tin.sql
node -e 'import("./pipeline/lib/nguyen-van-theo-tin-ghi.mjs").then(async (m) => { const pg = (await import("./app/node_modules/pg/lib/index.js")).default; const c = new pg.Client({ connectionString: "postgres://oneinvest:oneinvest@localhost:5433/oneinvest" }); await c.connect(); console.log(await m.buocNguyenVan(c)); await c.end(); })'
```

**Thứ tự khoá.** Câu đọc (600_data_flow của cloud-sync, trang Ops) khoá view `sale_offers` rồi tới bảng `sale_offer_records`. Gói 159
vào một giao dịch thì nó giữ bảng (ACCESS EXCLUSIVE) rồi chờ view — ngược thứ tự, 40P01; M5 gặp ba lần ngày 02/12. Vì vậy:

- Không thêm `-1` hay BEGIN/COMMIT: psql chạy từng câu một giao dịch, câu nào xong là nhả khoá, không giữ bảng trong lúc chờ view.
- `lock_timeout=5s`: không lấy được khoá thì câu ấy dừng và psql thoát khác 0. Chạy lại cả tệp (`IF NOT EXISTS`, `CREATE OR REPLACE`);
  dừng giữa chừng chỉ để lại cột trống, view cũ vẫn đọc được.
- Áp lúc không có lượt nạp S03 hay cloud-sync; kiểm trước:
  `pgrep -fl 'zalo-import-daily|chotot-daily|sync-cloud|cloud-sync'` phải rỗng.

Cloud (sau lời riêng của Mạnh), qua Management API, một lời gọi:

```sql
ALTER TABLE public.sale_offers ADD COLUMN IF NOT EXISTS building_name_post text;
ALTER TABLE public.sale_offers ADD COLUMN IF NOT EXISTS subdivision_name_post text;
```

Rồi lượt sync thường (`pipeline/sync-cloud.mjs`) tự gửi hai cột (cột chung giữa máy thu và cloud).

## Số chạy thử

Điền từ probe E9 (`probes/do-may-thu.mts`) trên bản chép M5 trước khi ký: số tin được điền toà, phân khu; số tin hiện toà hoặc
phân khu trước và sau.

## Sao lưu trước

Máy thu: `docker exec -e PGPASSWORD=oneinvest one-invest-db pg_dump -h 127.0.0.1 -U oneinvest -d oneinvest -t sale_offer_records -Fc > ~/onehub-backup/pl37-truoc-<giờ>.dump`.
Cloud: hai cột mới, không dữ liệu cũ bị đổi — ghi `SELECT count(*) FROM public.sale_offers` trước khi áp.

## Cách lùi

Máy thu: dựng lại view `sale_offers` đúng thân của migration 079, rồi
`ALTER TABLE sale_offer_records DROP COLUMN IF EXISTS building_name_post, DROP COLUMN IF EXISTS subdivision_name_post;`.
Cloud: `ALTER TABLE public.sale_offers DROP COLUMN IF EXISTS building_name_post, DROP COLUMN IF EXISTS subdivision_name_post;`
(app dò cột, vắng cột thì trang như trước — AC-7).

## Lệnh kiểm sau

Máy thu: `SELECT count(*) FILTER (WHERE building_name_post IS NOT NULL), count(*) FILTER (WHERE subdivision_name_post IS NOT NULL) FROM sale_offers WHERE source = 'S03';`
so với số chạy thử; lệch thì dừng và báo. Cloud: cùng câu đếm sau lượt sync, so với máy thu.
