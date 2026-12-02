# Áp PL37 — hai cột toà, phân khu theo tin đăng

Hồ sơ áp theo luật «chữ ký Cổng Bằng chứng kèm lời áp» (AGENTS.md). Phần máy thu áp sau khi PR gộp, từ `main`. **Phần cloud
(DDL Supabase và lượt sync đầu mang hai cột) chỉ chạy sau lời riêng của Mạnh** — chữ ký Cổng Bằng chứng không phủ phần này.

## Lệnh áp

Máy thu (từ checkout chính ở `main`):

```bash
docker exec -i one-invest-db psql -U oneinvest -d oneinvest -v ON_ERROR_STOP=1 < db/migrations/159_nguyen_van_theo_tin.sql
node -e 'import("./pipeline/lib/nguyen-van-theo-tin-ghi.mjs").then(async (m) => { const pg = (await import("./app/node_modules/pg/lib/index.js")).default; const c = new pg.Client({ connectionString: "postgres://oneinvest:oneinvest@localhost:5433/oneinvest" }); await c.connect(); console.log(await m.buocNguyenVan(c)); await c.end(); })'
```

Không thêm `-1` hay BEGIN/COMMIT quanh tệp 159: gộp một giao dịch thì khoá bảng gốc rồi tới view, ngược thứ tự với câu đọc view
(600_data_flow của cloud-sync) và có thể deadlock 40P01 — đã gặp ba lần trên M5 02/12. Áp lúc không có lượt nạp hay cloud-sync.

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

Máy thu: `docker exec one-invest-db pg_dump -U oneinvest -d oneinvest -t sale_offer_records -Fc > ~/onehub-backup/pl37-truoc-<giờ>.dump`.
Cloud: hai cột mới, không dữ liệu cũ bị đổi — ghi `SELECT count(*) FROM public.sale_offers` trước khi áp.

## Cách lùi

Máy thu: dựng lại view `sale_offers` đúng thân của migration 079, rồi
`ALTER TABLE sale_offer_records DROP COLUMN IF EXISTS building_name_post, DROP COLUMN IF EXISTS subdivision_name_post;`.
Cloud: `ALTER TABLE public.sale_offers DROP COLUMN IF EXISTS building_name_post, DROP COLUMN IF EXISTS subdivision_name_post;`
(app dò cột, vắng cột thì trang như trước — AC-7).

## Lệnh kiểm sau

Máy thu: `SELECT count(*) FILTER (WHERE building_name_post IS NOT NULL), count(*) FILTER (WHERE subdivision_name_post IS NOT NULL) FROM sale_offers WHERE source = 'S03';`
so với số chạy thử; lệch thì dừng và báo. Cloud: cùng câu đếm sau lượt sync, so với máy thu.
