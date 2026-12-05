# Tờ áp — DN4 danh-ba-len-cloud

Chạy SAU khi PR gộp, từ checkout chính ở `main`. Thứ tự (GS chốt 05/12): **(1) áp 167 lên máy thu dưới khoá s4 → (2) DDL cloud →
(3) quyền `sync_swap` → (4) lượt sync thật đầu tiên**. Lệch số thì dừng và báo GS, không tự sửa cho khớp. Áp xong báo số thật cạnh số chạy
thử ở mục dưới.

**Điều kiện cloud:** chỉ chạy bước 2–4 khi sync cloud đã xanh ổn định trở lại (cloud thiếu IO, sync đỏ từ 09:11Z 05/12). «Ổn định» = ba
lượt `cloud-sync` liền xanh trong `pipeline/logs/cloud-sync.log`; chưa đủ thì giữ bước 1, chờ.

Lời của Mạnh cho phần cloud:

- **Lời DDL + lượt sync đầu** — đã có (sổ `d-20261205T134006Z-27`): «DN4: tạo 11 bảng danh bạ trên Supabase theo hồ sơ áp — đồng ý»,
  «DN4: chạy lượt sync-cloud thật đầu tiên sau khi áp DDL — đồng ý». Phủ đúng tệp DDL và các bước của tờ này; tệp đổi bảng, cột hay quyền
  thì xin lời mới. Tệp hôm nay có **10 bảng (project_attributes chờ DA15) + 3 chỉ mục đọc**: mười bảng là tập con của 11 bảng đã
  duyệt; ba chỉ mục cần lời riêng (sổ `d-20261205T145023Z-32`) — **đã có** (sổ `d-20261205T232848Z-37`, «DN4: thêm 3 chỉ mục đọc
  trên cloud — đồng ý»).
- **Lời cấp quyền role `sync_swap`** (bước 3) — **đã có** (sổ `d-20261205T232848Z-37`, «DN4: cấp quyền sync_swap (đọc, chèn, xoá) trên
  10 bảng danh bạ — đồng ý»). Bước 2 và bước 3 chạy liền nhau: thiếu bước 3 thì lượt tráo đầu sau bước 2 hỏng «permission denied» cho
  mười bảng (lượt `cloud-sync` của launchd khoảng 40′ một lần tự chép bảng vừa có mặt).

## Lệnh áp

1. Máy thu — migration 167 (một view `v_toa_l4`, không đổi dữ liệu), dưới khoá s4 slug `danh-ba-len-cloud`, nhả ngay sau bước kiểm 1:

```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 < db/migrations/167_v_toa_l4.sql
```

Trước 167, lượt sync bỏ qua cả nhóm bảng cần `v_toa_l4` với một dòng (`CAN_V_TOA_L4`), không gửi toà L4 lên.

2. Cloud — mười bảng + ba chỉ mục, qua Management API (khoá ở `~/.oneinvest/cloud.env`, không in khoá):

```bash
node -e 'import("./pipeline/sync-cloud.mjs").then(async (m) => { const fs = await import("node:fs"); const t = fs.readFileSync(process.env.HOME + "/.oneinvest/cloud.env", "utf8").match(/SUPABASE_MGMT_TOKEN=(.*)/)[1].trim(); await m.mgmtExec(t)(fs.readFileSync("docs/ops/cloud-schema-catchup-2026-12-05-danh-ba.sql", "utf8")); console.log("đã áp"); })'
```

3. Cloud — quyền của role tráo `sync_swap` (lời đã có, sổ `d-20261205T232848Z-37`), ngay sau bước 2, cùng cách gọi với tệp
`docs/ops/cloud-grant-2026-12-05-danh-ba-sync-swap.sql` (in «đã cấp»).

4. Lượt sync thật đầu tiên: chạy tay `node pipeline/sync-cloud.mjs` (hoặc chờ lượt launchd kế). Nhật ký in một dòng mỗi bảng
(`  buildings: <n>` …); số phải bằng số lượt khô `kho-dn4` chạy cùng giờ (lệnh kiểm sau, dòng 2), lệch thì dừng và báo.

## Số chạy thử

E10 (`dn4_kho`) chạy 05/12 14:57:22Z–14:58:00Z trên Mac mini, dưới khoá s4 slug `danh-ba-len-cloud` (giữ 14:57:13Z, nhả 14:58:08Z), trên DB
lượt `oneinvest_suite_dn4k_73345` (`db/db-thu.sh --chay`, chép từ DB máy thu, đã xoá sau lượt). 167 áp trên DB lượt trước lượt khô; lượt
khô nối chỉ đọc, không đường nào tới cloud. Mã ở sha `4d2d28999cc77c04e9392dba8b65ed26addf6d0e`. Nhật ký:
`.acceptance-runs/danh-ba-len-cloud/e10-20261205T145722Z.log`.

| Bảng cloud | Payload | Đếm độc lập | Lệch |
|---|---:|---:|---:|
| buildings | 912 | 912 | 0 |
| stacks | 3.471 | 3.471 | 0 |
| units | 96.510 | 96.510 | 0 |
| registry_object_aliases | 104.213 | 104.213 | 0 |
| project_link_rules | 6 | 6 | 0 |
| project_links | 747 | 747 | 0 |
| s08_project_links | 150 | 150 | 0 |
| s10_project_links | 0 | 0 | 0 |
| toa_nut_vung | 912 | 912 | 0 |
| registry_catalog_counts | 346 dòng | tổng n theo nguồn khớp cả năm nguồn (S08 190 · S09 344 · quỹ dự án 40 · quỹ căn 1.294 · căn có giá 1.268) | 0 |

L4 bỏ ra: 25 toà · 15.187 căn · 15.237 bí danh — bằng đúng đếm 04/12. Bí danh người không lên: 98.030. Soát tên nguồn (đếm thô độc lập
trên payload đã che): 0. Lượt trọn 12,6 s; lượt tăng dần 9,7 s, gửi 0 dòng, xoá 0 khoá ở cả mười bảng. Tổng dòng lượt đầu trên cloud
khoảng 207.000 (mười bảng). Số lượt áp sẽ khác vì dữ liệu trôi theo ngày; so với `kho-dn4` chạy cùng giờ, không so với bảng này.

## Sao lưu trước

- Máy thu: migration chỉ tạo một view; ghi lại định nghĩa hiện có (rỗng là đúng — view chưa có):
  `docker exec -i -e PGPASSWORD=oneinvest one-invest-db pg_dump -U oneinvest -h localhost -d oneinvest --schema-only -t v_toa_l4 > <scratchpad>/dn4-truoc.sql`.
- Cloud, trước bước 2: chụp danh sách bảng `public` (`SELECT table_name FROM information_schema.tables WHERE table_schema='public'`) lưu
  ở scratchpad của phiên áp; mười bảng mới phải chưa có (`registry_object_aliases`, `toa_nut_vung` không trùng tên bảng cũ nào).
- Cloud, trước bước 3: chụp quyền hiện có của `sync_swap` (`SELECT table_name, privilege_type FROM information_schema.role_table_grants
  WHERE grantee = 'sync_swap' ORDER BY 1, 2`) cùng chỗ; mười bảng mới phải chưa có dòng nào.

## Cách lùi

- Cloud, chỉ quyền: `REVOKE ALL ON buildings, stacks, units, registry_object_aliases, project_links, s08_project_links, s10_project_links,
  project_link_rules, toa_nut_vung, registry_catalog_counts FROM sync_swap;`
- Cloud, trọn: `DROP TABLE IF EXISTS buildings, stacks, units, registry_object_aliases, project_links, s08_project_links,
  s10_project_links, project_link_rules, toa_nut_vung, registry_catalog_counts;` (không bảng nào tham chiếu, chỉ mục đi theo bảng). Mã
  không cần lùi: `BANG_TUY_CHON` cho lượt sync bỏ qua bảng vắng với một dòng; muốn gỡ hẳn thì PR bỏ các tên khỏi `FILL`. Trang
  `/ops/registry` trên cloud về «chưa có danh bạ» (`cheDoDanhBa` → `vang`).
- Máy thu: `DROP VIEW IF EXISTS v_toa_l4;` — lượt sync kế bỏ qua nhóm bảng cần nó.

## Lệnh kiểm sau

```bash
# 1. máy thu sau bước 1: view có, số toà L4 bằng đếm độc lập (dòng l4_toa)
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -X -A -t -c "SELECT count(*) FROM v_toa_l4"
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -X -A -F ' ' -t -v ON_ERROR_STOP=1 < _acceptance/danh-ba-len-cloud/probes/dem-danh-ba.sql
# 2. trước bước 4: lượt khô cùng giờ (không gọi cloud) — số payload từng bảng, soát tên nguồn 0
DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest node _acceptance/danh-ba-len-cloud/probes/kho-dn4.mjs
# 3. sau bước 4: anon, authenticated không đọc được bảng nào
node pipeline/sync-cloud.mjs --kiem-anon
# 4. sau bước 4 (E11, dn4_cloud): đếm hai phía cùng giờ, chỉ đọc — mười bảng, tổng n theo nguồn, 0 toà L4, 0 bảng stg_* có dòng,
#    nút dự án/phân khu và căn của dự án nhiều căn nhất; dòng cuối in số người phải thấy trên /ops/registry cloud
DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest node _acceptance/danh-ba-len-cloud/probes/cloud-dn4.mjs --cloud
```

Sau bước 3, quyền của `sync_swap` trên mười bảng phải đúng SELECT, INSERT, DELETE, không UPDATE (đọc catalog cloud, cùng cách gọi bước 2,
câu `SELECT table_name, privilege_type FROM information_schema.role_table_grants WHERE grantee = 'sync_swap' AND table_name IN (…mười
tên…) ORDER BY 1, 2` — đúng 30 dòng). Sau bước 4: chạy dòng kiểm 4 (E11, `dn4_cloud`), rồi mở `/ops/registry` cloud bằng ego-browser (phiên ops) và đối chiếu với dòng
«bước tay» nó in; báo số thật cạnh số lượt khô, lệch thì dừng, báo GS.
