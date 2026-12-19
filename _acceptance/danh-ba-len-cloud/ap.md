# Tờ áp — DN4 danh bạ lên cloud

Chạy SAU khi PR gộp, từ checkout chính ở `main`, theo đúng thứ tự dưới. Mỗi bước có năm thứ: lệnh áp, số chạy thử, sao lưu trước,
cách lùi, lệnh kiểm sau. Lệch số thì dừng và báo, không tự sửa cho khớp.

| Bước | Việc | Lời cần có |
|---|---|---|
| 1 | Máy thu: khoá danh bạ + migration 173, 174 | chữ ký Cổng Bằng chứng (áp lên DB máy thu) |
| 2 | Cloud: DDL bốn bảng | **lời riêng của Mạnh** — DDL cloud |
| 3 | Cloud: quyền `sync_swap` trên bốn bảng | **lời riêng của Mạnh** — quyền role trên cloud |
| 4 | Vercel: biến `DANH_BA_HMAC_KEY` cho data-api (bản live, bản mẫu) | **lời riêng của Mạnh** — Mạnh bấm (phiên Claude không giữ đăng nhập Vercel) |
| 5 | Lượt sync thật đầu tiên chở năm bảng chiếu | **lời riêng của Mạnh** — ghi dữ liệu cloud |
| 6 | Deploy data-api (`/sync-public` rồi Vercel dựng từ kho công khai) | **lời riêng của Mạnh** — deploy, `/sync-public` chỉ Mạnh gọi |

Thứ tự là bắt buộc ở hai chỗ:

- **Khoá trước 173** (bước 1): có view 173 mà máy thu chưa có khoá thì `registry_code_hashes.code_hmac` NULL và bước soát bản chiếu
  của `sync-cloud` ném lỗi `ban-chieu` — mọi lượt sync (cả các bảng khác) dừng tới khi có khoá.
- **Bước 4 trước bước 6**: data-api bản mới thiếu `DANH_BA_HMAC_KEY` trả 503 `DIRECTORY_UNAVAILABLE` ở `/v1/properties` (như hôm
  nay) và cả `/v1/projects`. Không tệ hơn hôm nay, nhưng không đạt đích.

Bước 2, 3 làm khi đã có bước 1 hay chưa đều được: trước bước 2, `sync-cloud` bỏ qua bốn bảng với một dòng `bỏ qua` (`BANG_TUY_CHON`).

## Bước 1 — Máy thu: khoá danh bạ + migration 173, 174

**Lệnh áp.** Sinh khoá một lần trên máy thu, cất ở tệp 600 ngoài kho, đặt GUC cho DB rồi áp 173 và 174 (174 thêm mã nguồn của nút dự án, phân khu, trục vào
`registry_code_hashes`; không in khoá ra màn):

```bash
umask 077; test -f ~/.oneinvest/danh-ba.env || printf 'DANH_BA_HMAC_KEY=%s\n' "$(openssl rand -hex 32)" > ~/.oneinvest/danh-ba.env
. ~/.oneinvest/danh-ba.env
# khoá đi qua stdin (printf là lệnh dựng sẵn của shell), không nằm trong dòng lệnh của tiến trình nào
printf "ALTER DATABASE oneinvest SET onehub.danh_ba_khoa = '%s';\n" "$DANH_BA_HMAC_KEY" | \
  docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 -q
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 < db/migrations/173_danh_ba_len_cloud.sql
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 < db/migrations/174_ma_du_an_truc_len_cloud.sql
```

**Số chạy thử.** Đếm 16/12 trên DB máy thu (bảng phủ ca của `contract.md`), số chính xác của lượt chạy thử do lane
`danh-ba-cloud-db.sh dem` (E2, E14) in trên bản chép DB máy thu, ghi vào `evidence-report.md` ở Cổng Bằng chứng:

| View | Dự kiến |
|---|---:|
| `registry_buildings` | 913 (938 active − 25 toà L4) |
| `registry_units` | 310.390 active + 2 gộp |
| `registry_code_hashes` | một dòng mỗi (mã, vật thể) của 913 toà, 310.390 căn, trục của các toà ấy và nút dự án, phân khu (≤ 424.324 mã sống mọi vật thể) |
| `registry_building_names` | ≥ 913 (31 toà có từ hai tên) |
| `registry_building_listing_counts` | 151 toà (5.442 tin gắn toà) |
| trùng mã chữ rõ trong cột chữ | 0 |

**Sao lưu trước.** 173, 174 chỉ tạo và thay view, không đổi dữ liệu. Ghi lại định nghĩa `registry_buildings` (bản 148) trước khi thay:

```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db pg_dump -U oneinvest -h localhost -d oneinvest --schema-only -t registry_buildings > ~/.oneinvest/dn4-truoc-173.sql
```

**Cách lùi.** Chỉ lùi 174 (giữ 173): áp lại `db/migrations/173_danh_ba_len_cloud.sql` — 173 cũng chỉ `CREATE OR REPLACE VIEW`,
cùng bốn cột, nên `registry_code_hashes` về bản chỉ có mã toà và căn. Lùi cả hai:

```sql
DROP VIEW IF EXISTS registry_building_listing_counts, registry_code_hashes, registry_units, registry_building_names;
-- rồi áp lại khối registry_buildings của db/migrations/148_gan_tin_len_cloud.sql (hay ~/.oneinvest/dn4-truoc-173.sql)
DROP VIEW IF EXISTS v_toa_l4;
ALTER DATABASE oneinvest RESET onehub.danh_ba_khoa;
```

**Lệnh kiểm sau.**

```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -At -c \
  "SELECT (SELECT count(*) FROM registry_buildings), (SELECT count(*) FROM registry_units WHERE status = 'active'),
          (SELECT count(*) FROM registry_code_hashes WHERE code_hmac IS NULL),
          (SELECT count(*) FROM registry_code_hashes WHERE object_key LIKE 'node:%'),
          (SELECT count(*) FROM (SELECT 1 FROM registry_code_hashes GROUP BY code_hmac, object_key HAVING count(*) > 1) t)"
```

Năm số: hai số đầu bằng dòng `registry_buildings` và `registry_units` của bảng trên (lệch quá 1 % thì dừng); số thứ ba = 0 (khoá đã
có mặt); số thứ tư > 0 (174 đã áp: có mã của nút dự án, phân khu); số thứ năm = 0 (không khoá chính trùng — bảng cloud sẽ từ chối).

## Bước 2 — Cloud: DDL bốn bảng (lời riêng của Mạnh)

**Lệnh áp** (Management API, khoá ở `~/.oneinvest/cloud.env`, không in khoá):

```bash
node -e 'import("./pipeline/sync-cloud.mjs").then(async (m) => { const fs = await import("node:fs"); const t = fs.readFileSync(process.env.HOME + "/.oneinvest/cloud.env", "utf8").match(/SUPABASE_MGMT_TOKEN=(.*)/)[1].trim(); await m.mgmtExec(t)(fs.readFileSync("docs/ops/cloud-schema-catchup-2026-12-16-danh-ba-api.sql", "utf8")); console.log("đã áp"); })'
```

**Số chạy thử.** Tệp DDL đã chạy hai lần liền trên lược đồ thử (E5, `pipeline/tests/danh-ba-len-cloud-ddl.itest.mjs`): cột bốn bảng
khớp đúng view 173, không khoá ngoại, anon/authenticated không đọc được, tám câu route dùng chỉ mục.

**Sao lưu trước.** Bốn bảng mới chưa có trên cloud — chụp danh sách bảng `public` (`SELECT table_name FROM
information_schema.tables WHERE table_schema = 'public' ORDER BY 1`) cùng cách gọi, lưu ở scratchpad của phiên áp; bốn tên
`registry_building_names`, `registry_units`, `registry_code_hashes`, `registry_building_listing_counts` phải vắng.

**Cách lùi.**

```sql
DROP TABLE IF EXISTS registry_building_names, registry_units, registry_code_hashes, registry_building_listing_counts;
DROP INDEX IF EXISTS registry_buildings_region_idx;
```

Không bảng nào tham chiếu bốn bảng này. `registry_buildings` có từ VT1, tệp DDL không tạo nó — không xoá; chỉ gỡ chỉ mục
`registry_buildings_region_idx` mà tệp DDL thêm vào nó. Sau khi xoá, lượt sync bỏ
qua bốn bảng (`BANG_TUY_CHON`).

**Lệnh kiểm sau.**

```bash
node pipeline/sync-cloud.mjs --kiem-anon      # anon/authenticated không đọc được bảng nào mới
```

## Bước 3 — Cloud: quyền `sync_swap` (lời riêng của Mạnh)

**Lệnh áp:** như bước 2, tệp `docs/ops/cloud-grant-2026-12-16-danh-ba-api-sync-swap.sql` (SELECT, INSERT, DELETE trên bốn bảng,
khi role có mặt).

**Số chạy thử.** Tệp nhỏ, cùng khuôn VT1 (`docs/ops/cloud-grant-2026-12-01-gan-tin-sync-swap.sql`, đã áp 01/12).

**Sao lưu trước.** Chụp quyền hiện có: `SELECT table_name, privilege_type FROM information_schema.role_table_grants WHERE grantee =
'sync_swap' ORDER BY 1, 2` — bốn bảng mới phải chưa có dòng nào.

**Cách lùi.** `REVOKE ALL ON registry_building_names, registry_units, registry_code_hashes, registry_building_listing_counts FROM sync_swap;`

**Lệnh kiểm sau.** Cùng câu ở «Sao lưu trước», lọc bốn bảng: đúng 12 dòng (bốn bảng × SELECT, INSERT, DELETE), không UPDATE.

## Bước 4 — Vercel: `DANH_BA_HMAC_KEY` (lời riêng của Mạnh, Mạnh bấm)

**Lệnh áp.** Trên máy thu in khoá ra bộ nhớ tạm (không ra màn): `. ~/.oneinvest/danh-ba.env && printf %s "$DANH_BA_HMAC_KEY" | pbcopy`.
Trong Vercel: project `vnre-data-api` → Settings → Environment Variables → thêm `DANH_BA_HMAC_KEY` (Production), dán. Bản mẫu
`vnre-data-api-sandbox` cũng cần biến này, đặt ĐÚNG khoá mẫu công khai `vnre-sample-directory-key` (README data-api; lược đồ mẫu
`data-api/db/schema.sql` băm mã mẫu bằng chuỗi này khi DB không có GUC khoá) — KHÔNG dùng khoá máy thu. Giá trị khác thì bản mẫu
vẫn 200 nhưng tra căn luôn rỗng (S4 vòng 2). Xoá bộ nhớ tạm sau khi dán: `printf '' | pbcopy`.

**Số chạy thử.** Biến chỉ có hiệu lực ở lần deploy kế (bước 6). Trên máy, test `DN4-AC-5/khoa-vang` (E6) và `DN4-AC-10/do-503`
(E12) cho thấy thiếu biến thì hai đường danh bạ trả 503, có biến thì 200.

**Sao lưu trước.** Ghi tên các biến hiện có của hai project (chỉ tên, không giá trị) vào ghi chú phiên áp; `DANH_BA_HMAC_KEY` phải vắng.

**Cách lùi.** Xoá biến ở hai project rồi Redeploy — hai đường danh bạ về 503 như hôm nay. Đổi khoá (lộ khoá): sinh khoá mới ở máy thu
(xoá `~/.oneinvest/danh-ba.env`, chạy lại khối lệnh bước 1 phần khoá), chạy một lượt sync, dán khoá mới vào Vercel, Redeploy.

**Lệnh kiểm sau.** Sau bước 6 (lệnh kiểm của bước 6).

## Bước 5 — Lượt sync thật đầu tiên (lời riêng của Mạnh)

**Lệnh áp.** Lượt `cloud-sync` kế của launchd (khoảng 40′) tự chép năm bảng chiếu; chạy tay thì `node pipeline/sync-cloud.mjs`.
Trước đó chạy khô trên máy thu (không gọi cloud) để thấy bước soát bản chiếu qua: lane `danh-ba-cloud-db.sh dem` đã chạy cùng bước
soát trên bản chép.

**Soát mã dự án trần trước lượt này** (Mạnh chốt ở Cổng Bằng chứng 16/12: AC-2 ghi Known limits, đếm trước sync thật). Bước soát
bản chiếu của `sync-cloud` và phép đếm E14 so chữ rõ với mã nguồn còn tiền tố `du_an/`, nên bỏ sót mã dự án viết trần. Chạy câu
chỉ đọc dưới trên DB máy thu sau bước 1; mọi dòng phải ra 0. Khác 0 → không chạy lượt sync, báo Mạnh (không in giá trị).

```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 <<'SQL'
WITH m AS MATERIALIZED (SELECT DISTINCT upper(btrim(regexp_replace(value, '^du_an/', '', 'i'))) AS ma FROM registry_aliases
  WHERE kind = 'ma_nguon' AND retired_at IS NULL AND value ~* '^du_an/')
SELECT 'registry_buildings.building_name' AS cot, count(*) AS n FROM registry_buildings v JOIN m ON m.ma = upper(btrim(v.building_name))
UNION ALL SELECT 'registry_building_names.name', count(*) FROM registry_building_names v JOIN m ON m.ma = upper(btrim(v.name))
UNION ALL SELECT 'registry_units.floor', count(*) FROM registry_units v JOIN m ON m.ma = upper(btrim(v.floor));
SQL
```

**Số chạy thử.** Bảng ở bước 1. Nhật ký lượt (`pipeline/logs/cloud-sync.log`) in một dòng mỗi bảng; số dòng mỗi bảng chiếu phải bằng
lệnh kiểm sau của bước 1 chạy cùng giờ (lệch quá 1 % thì dừng, báo GS).

**Sao lưu trước.** Bốn bảng cloud mới rỗng (bước 2). `registry_buildings` cloud hiện có 938 dòng (bản VT1) — lượt này thay bằng 913:
chụp số dòng trước (`SELECT count(*) FROM registry_buildings` qua Management API). Bản VT1 dựng lại được bằng cách lùi dưới.

**Cách lùi.** Cloud: `TRUNCATE registry_building_names, registry_units, registry_code_hashes, registry_building_listing_counts;`
(lượt kế chép lại nếu không lùi bước 1). Muốn dừng hẳn: lùi bước 1 trên máy thu (lượt sync kế bỏ qua bốn view vắng, và
`registry_buildings` về bản 148 — 938 toà).

**Lệnh kiểm sau.**

```bash
node pipeline/sync-cloud.mjs --kiem-anon
```

Cùng Management API: `SELECT count(*) FROM registry_code_hashes WHERE code_hmac !~ '^[0-9a-f]{64}$'` = 0; `SELECT count(*) FROM
stg_s08_inventory` (và mọi bảng `stg_*`) = 0 dòng hay không có bảng (leakGate).

## Bước 6 — Deploy data-api (lời riêng của Mạnh)

**Lệnh áp.** Mạnh gọi `/sync-public` (đẩy `data-api/` sang kho công khai `vnre-data-api`); Vercel dựng hai project từ nhánh `main`
của kho công khai.

**Số chạy thử.** Test trên máy (E6, E7, E10, E15, E16) chạy route trên DB chỉ có bảng chiếu; E12 chạy lệnh đo dưới đây trên một bản
data-api thật dựng từ `src/index.ts`. Đích sau deploy: `/v1/properties` 503 → 200; `/v1/projects` chưa có → 200, 564 dự án;
913 toà; tra căn mẫu ra 1.

**Sao lưu trước.** Ghi mã deployment đang chạy của `vnre-data-api` (Vercel → Deployments, dòng «Current») vào ghi chú phiên áp.

**Cách lùi.** Vercel → Deployments → deployment đã ghi → «Promote to Production» (Instant Rollback). Kho công khai không cần lùi.

**Lệnh kiểm sau** (khoá API thử của chính Mạnh trong biến `VNRE_KHOA_DO`, không in; `DATABASE_URL` là chuỗi đọc cloud, chỉ đọc):

```bash
node pipeline/scripts/do-danh-ba-cloud.mjs --base https://vnre.io --mau-du-an '<tên một dự án có toà>' \
  --mau-can '<dự án>|<toà>|<số căn đã biết>' --dem-db
bash data-api/scripts/kiem-ban-mau.sh https://sandbox.vnre.io
# Bản mẫu tra được căn mẫu của seed.sql (khoá thử của Mạnh trong VNRE_TEST_KEY, không in): phải ra "total":1.
curl -sS -H "Authorization: Bearer $VNRE_TEST_KEY" \
  'https://sandbox.vnre.io/v1/properties/lookup?project=PB8%20D%E1%BB%B1%20%C3%A1n%20m%E1%BA%ABu&building=PB8%20To%C3%A0%20A&unitNumber=A-1205'
```

Đạt khi: `du-an-tong 200 564` (±1 %), bốn dòng `200`, dòng `so du_an=… toa=913 can=310390` (±1 %), lệnh thoát 0; bản mẫu bốn dòng
`ĐẠT` và lời gọi tra căn mẫu trả `"total":1` (ra `"total":0` → biến bản mẫu ở bước 4 không phải khoá mẫu công khai). Gặp 503 thì lệnh in `DIRECTORY_UNAVAILABLE` và thoát 1 — xem lại bước 4 (biến) và bước 2 (bảng). Báo số thật cạnh số chạy
thử ở trên.
