# Tờ áp — VT1 gan-tin-len-cloud

Chạy SAU khi PR gộp, từ checkout chính ở `main`. Hai phần: máy thu (theo chữ ký Cổng Bằng chứng) và cloud. Lệch số thì dừng và báo,
không tự sửa cho khớp.

Hai lời riêng của Mạnh cho phần cloud:

- **Lời 1, DDL** — đã có: Mạnh gõ «Cho lời DDL cloud VT1» ở phiên KT.MOC 01/12, GS đối chiếu (sổ quyết định của hồ sơ). Lời này chỉ
  phủ bước 1b, không phủ ghi dữ liệu.
- **Lời 2 (a) ghi dữ liệu hai bảng, (b) cấp SELECT, INSERT, DELETE trên hai bảng cho role `sync_swap`** — ĐÃ CÓ: Mạnh 01/12 17:3xZ «VT1: đồng ý tách khỏi GT9; cho cả (a) và (b).». Cần lời này trước bước 1b: hai bảng có mặt trên cloud thì lượt sync kế (launchd, khoảng 40′) tự
  ghi dữ liệu vào chúng. Vì vậy chỉ chạy 1b khi đã có cả hai lời; 1c cần (b).

## Lệnh áp

1a. Máy thu — migration 148 (hai view, không đổi dữ liệu):

```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 < db/migrations/148_gan_tin_len_cloud.sql
```

1b. Cloud — hai bảng, qua Management API (khoá ở `~/.oneinvest/cloud.env`, không in khoá):

```bash
node -e 'import("./pipeline/sync-cloud.mjs").then(async (m) => { const t = (await import("node:fs")).readFileSync(process.env.HOME + "/.oneinvest/cloud.env", "utf8").match(/SUPABASE_MGMT_TOKEN=(.*)/)[1].trim(); const ex = m.mgmtExec(t); await ex((await import("node:fs")).readFileSync("docs/ops/cloud-schema-catchup-2026-12-01-gan-tin.sql", "utf8")); console.log("đã áp"); })'
```

1c. Cloud — quyền của role tráo `sync_swap` trên hai bảng (**cần lời (b)**: cấp quyền role trên cloud), ngay sau 1b, cùng cách gọi:

```bash
node -e 'import("./pipeline/sync-cloud.mjs").then(async (m) => { const t = (await import("node:fs")).readFileSync(process.env.HOME + "/.oneinvest/cloud.env", "utf8").match(/SUPABASE_MGMT_TOKEN=(.*)/)[1].trim(); const ex = m.mgmtExec(t); await ex((await import("node:fs")).readFileSync("docs/ops/cloud-grant-2026-12-01-gan-tin-sync-swap.sql", "utf8")); console.log("đã cấp"); })'
```

1d. Lượt sync kế (launchd `cloud-sync` hay chạy tay `node pipeline/sync-cloud.mjs`) tự chép hai bảng, không cần lệnh riêng; ghi dữ
liệu theo lời (a). Số dòng dự kiến (đo 01/12, xem «Số chạy thử»): khoảng **25.459** dòng `offer_registry_link` và **937** dòng
`registry_buildings`. Nhật ký lượt (`pipeline/logs/cloud-sync.log`) in một dòng mỗi bảng (`  offer_registry_link: <n>`,
`  registry_buildings: <n>`); lệch quá 5 % so với `--kho-doi-chieu` chạy cùng giờ (lệnh kiểm sau, dòng 1) thì dừng và báo.

Trước 1b, chạy lượt khô trên máy thu (không gọi cloud), số payload phải bằng đếm thẳng:

```bash
node pipeline/scripts/do-gan-tin-cloud.mjs --kho-doi-chieu
```

## Số chạy thử

Đo chỉ đọc trên DB máy thu 01/12 (`node pipeline/scripts/do-gan-tin-cloud.mjs --chi-may-thu --doi-chieu --chua-ap`, 148 chưa áp,
đếm bằng thân view trong tệp migration), tập đếm = tin sống (GT9 chưa có view tin ảnh):

| Ô | Cộng dồn | Loại trừ (mức sâu nhất) |
|---|---:|---:|
| Dự án | 25.459 | 20.221 |
| Phân khu | 1.667 | 1.667 |
| Toà | 3.571 | 2.917 |
| Trục | 654 | 590 |
| Căn | 64 | 64 |
| Xung đột (cờ) | 52 | — |

Dòng `offer_registry_link`: 25.459 · dòng `registry_buildings`: 937 (cả 937 có tên) · mồ côi UPI 0, nút 0 · đọc view gắn ~16 s.
Số lượt áp sẽ khác vì tin trượt theo ngày; so với `--doi-chieu` chạy cùng giờ, không so với bảng này.

## Sao lưu trước

- Máy thu: không cần dump dữ liệu (migration chỉ tạo view); ghi lại định nghĩa hiện có:
  `docker exec -i -e PGPASSWORD=oneinvest one-invest-db pg_dump -U oneinvest -h localhost -d oneinvest --schema-only -t offer_registry_link -t registry_buildings > /tmp/vt1-truoc.sql` (rỗng là đúng — hai view chưa có).
- Cloud: chụp danh sách bảng `public` trước khi áp (`SELECT table_name FROM information_schema.tables WHERE table_schema='public'`),
  lưu ở scratchpad của phiên áp; hai bảng mới phải chưa có.
- Cloud, trước 1c: chụp quyền hiện có của `sync_swap` (`SELECT table_name, privilege_type FROM information_schema.role_table_grants
  WHERE grantee = 'sync_swap' ORDER BY 1, 2`) cùng chỗ; hai bảng mới phải chưa có dòng nào.

## Cách lùi

- Cloud: (chỉ lùi quyền) `REVOKE ALL ON registry_buildings, offer_registry_link FROM sync_swap;` · (lùi trọn) `DROP TABLE IF EXISTS offer_registry_link, registry_buildings;` (không bảng nào tham chiếu), rồi PR bỏ hai tên khỏi `FILL`
  (hay để nguyên: `BANG_TUY_CHON` cho lượt sync bỏ qua bảng vắng).
- Máy thu: `DROP VIEW IF EXISTS offer_registry_link, registry_buildings;`.

## Lệnh kiểm sau

```bash
node pipeline/scripts/do-gan-tin-cloud.mjs --chi-may-thu --doi-chieu      # máy thu: view = ba view gốc, 0 mồ côi
node pipeline/scripts/do-gan-tin-cloud.mjs --hai-phia                    # sau lượt sync kế: cloud = máy thu, năm bảng cấm 0 dòng (E9)
node pipeline/sync-cloud.mjs --kiem-anon                                 # anon/authenticated không đọc được hai bảng
```

Sau 1c, quyền của `sync_swap` trên hai bảng phải đúng SELECT, INSERT, DELETE, không UPDATE (chỉ đọc catalog cloud, cùng cách gọi 1b
với câu `SELECT table_name, privilege_type FROM information_schema.role_table_grants WHERE grantee = 'sync_swap' AND table_name IN
('offer_registry_link', 'registry_buildings') ORDER BY 1, 2` — đúng 6 dòng). Sau 1d, dòng hai bảng trong nhật ký lượt sync cạnh số
dự kiến ở 1d.

Báo số thật cạnh số chạy thử ở trên; `--hai-phia` thoát khác 0 thì dừng, báo GS.
