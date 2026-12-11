# Tờ áp — DA13 trang-du-an-invest

Chạy SAU khi PR gộp, từ checkout chính ở `main`. Hai phần: máy thu (theo chữ ký Cổng Bằng chứng) và cloud. Lệch số thì dừng và báo,
không tự sửa cho khớp.

Phần cloud cần lời riêng của Mạnh — ĐÃ CÓ 2026-12-11 04:26Z, nguyên văn ở dòng gõ cuối mục dưới (sổ `decisions.jsonl`, loại `approach`, stage `gate2`):

- **Lời 1, DDL cloud** — tạo bảng `project_public_profiles` (bước 1b).
- **Lời 2 (a) ghi dữ liệu bảng, (b) cấp SELECT, INSERT, DELETE cho role `sync_swap`** (bước 1c, 1d). Bảng có mặt trên cloud thì
  lượt sync kế (launchd, khoảng 40′) tự ghi vào nó, nên chỉ chạy 1b khi đã có cả hai lời.

Trang dự án trên cloud hiện 404 cho tới khi bảng có dòng: bộ nạp gặp bảng vắng trả «không có dự án», không lỗi 500.

### Gói xin lời Mạnh (trình cùng Cổng Bằng chứng; chưa chạy gì trên cloud)

| Lời | Việc trên cloud | Câu chạy (nguyên văn trong tệp) | Lùi | Kiểm sau |
|---|---|---|---|---|
| 1 | Tạo bảng `project_public_profiles` (20 cột), một chỉ mục theo thị trường, bật RLS, `REVOKE ALL … FROM anon, authenticated` | `docs/ops/cloud-schema-catchup-2026-12-05-trang-du-an.sql` (bước 1b) | `DROP TABLE IF EXISTS project_public_profiles;` — không bảng nào tham chiếu; trang về 404 | danh sách bảng `public` có thêm đúng bảng này; `sync-cloud.mjs --kiem-anon` sạch |
| 2a | Lượt sync (~40′) ghi dữ liệu bảng: khoảng 417 dòng (chạy thử 05/12); lượt tăng dần (HT10) chỉ gửi dòng đổi theo khoá `project_node_id`, lượt trọn nạp lại hết | không câu riêng — `pipeline/sync-cloud.mjs` (bước 1d, sau Task 3 thêm bảng vào `FILL`) | lùi máy thu (`DROP VIEW`) rồi lượt sync kế bỏ bảng; hay lùi lời 1 | nhật ký sync in `project_public_profiles: <n>`, lệch ≤ 5 % so với máy thu cùng giờ; `do-cloud.mjs` |
| 2b | Cấp `SELECT, INSERT, DELETE` (không UPDATE) cho role `sync_swap` | `docs/ops/cloud-grant-2026-12-05-trang-du-an-sync-swap.sql` (bước 1c) | `REVOKE ALL ON project_public_profiles FROM sync_swap;` | `role_table_grants` của `sync_swap` trên bảng đúng 3 dòng |

Nội dung dòng là thông tin dự án công khai theo mục 38 (tên, phường, chủ đầu tư, pháp lý, quy mô, trạng thái bán và bàn giao, số
toà, giá chủ đầu tư thấp nhất, cao nhất, quỹ căn còn). Không có tên nguồn thật; mã `S0x` chỉ nằm trong `eligibility_basis`. Bảng
không mở cho `anon`, `authenticated`: app Invest đọc bằng role `postgres` qua pooler như `sale_offers`.

Câu riêng E15 (không cần để gộp): người dùng Invest không đăng nhập có cần đọc thẳng bảng này không (ví dụ qua API Supabase)?
Khuyến nghị: không — trang dự án đọc qua máy chủ app, mở `anon` là thêm một đường đọc không cần thiết. Nếu có thì cần DDL quyền riêng.

Dòng gõ (một dòng, sửa ô nào anh nghĩ khác):

```text
DA13 cloud: lời 1 cho · lời 2a cho · lời 2b cho · E15 không mở anon
```

## Lệnh áp

1a. Máy thu — migration 164 (một view, không đổi dữ liệu):

```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 < db/migrations/164_project_public_profiles.sql
```

1b. Cloud — bảng, qua Management API (khoá ở `~/.oneinvest/cloud.env`, không in khoá):

```bash
node -e 'import("./pipeline/sync-cloud.mjs").then(async (m) => { const t = (await import("node:fs")).readFileSync(process.env.HOME + "/.oneinvest/cloud.env", "utf8").match(/SUPABASE_MGMT_TOKEN=(.*)/)[1].trim(); const ex = m.mgmtExec(t); await ex((await import("node:fs")).readFileSync("docs/ops/cloud-schema-catchup-2026-12-05-trang-du-an.sql", "utf8")); console.log("đã áp"); })'
```

1c. Cloud — quyền của role tráo `sync_swap` (**cần lời 2 (b)**), ngay sau 1b, cùng cách gọi với tệp
`docs/ops/cloud-grant-2026-12-05-trang-du-an-sync-swap.sql`.

1d. Lượt sync kế (launchd `cloud-sync` hay chạy tay `node pipeline/sync-cloud.mjs`) tự chép bảng, ghi dữ liệu theo lời 2 (a). Nhật
ký lượt (`pipeline/logs/cloud-sync.log`) in `  project_public_profiles: <n>`; lệch quá 5 % so với số máy thu đo cùng giờ (lệnh kiểm
sau, dòng 1) thì dừng và báo.

## Số chạy thử

Đo chỉ đọc trên DB máy thu 05/12 (164 chưa áp, đếm bằng thân view trong tệp migration, `default_transaction_read_only=on`, ~25 s):

| Ô | Số |
|---|---:|
| Dự án đạt (dòng view) | 417 |
| — trong đó căn cứ vế (a) ngoài S06 | 101 |
| Huy hiệu «Đang mở bán» | 84 |
| Huy hiệu «Đã bàn giao» | 0 |
| Có chủ đầu tư | 58 |
| Có giá CĐT · có quỹ căn | 91 · 91 |
| Có toà | 15 |
| `project_node_id` khác nhau | 417 |

Số lượt áp sẽ khác vì tin và quỹ trượt theo ngày; so với lệnh kiểm sau chạy cùng giờ, không so với bảng này.

## Sao lưu trước

- Máy thu: migration chỉ tạo view; ghi lại định nghĩa hiện có
  `docker exec -i -e PGPASSWORD=oneinvest one-invest-db pg_dump -U oneinvest -h localhost -d oneinvest --schema-only -t project_public_profiles > /tmp/da13-truoc.sql`
  (rỗng là đúng — view chưa có).
- Cloud: chụp danh sách bảng `public` trước khi áp (`SELECT table_name FROM information_schema.tables WHERE table_schema='public'`),
  lưu ở scratchpad của phiên áp; bảng mới phải chưa có.
- Cloud, trước 1c: chụp quyền hiện có của `sync_swap` (`SELECT table_name, privilege_type FROM information_schema.role_table_grants
  WHERE grantee = 'sync_swap' ORDER BY 1, 2`) cùng chỗ.

## Cách lùi

- Cloud: (chỉ lùi quyền) `REVOKE ALL ON project_public_profiles FROM sync_swap;` · (lùi trọn) `DROP TABLE IF EXISTS project_public_profiles;`
  (không bảng nào tham chiếu), rồi PR bỏ tên khỏi `FILL` (hay để nguyên: `BANG_TUY_CHON` cho lượt sync bỏ qua bảng vắng). Trang dự
  án trở lại 404.
- Máy thu: `DROP VIEW IF EXISTS project_public_profiles;`.

## Lệnh kiểm sau

```bash
cd app && node --import tsx ../_acceptance/trang-du-an-invest/probes/do-may-thu.mts   # máy thu: số dự án đạt + tin mỗi dự án qua bộ nạp thật = câu đếm độc lập
DA13_INVEST_URL=<miền Invest> DA13_SUPABASE_REF=<ref> DA13_SO_MAY_THU=<số dòng view cùng giờ> SUPABASE_ACCESS_TOKEN=<khoá mgmt, không in> \
  node _acceptance/trang-du-an-invest/probes/do-cloud.mjs                           # sau lượt sync kế: cloud = máy thu; ba trang thật đúng tổng tin
node pipeline/sync-cloud.mjs --kiem-anon                                           # anon/authenticated không đọc được bảng mới
```

Sau 1c, quyền của `sync_swap` trên bảng phải đúng SELECT, INSERT, DELETE, không UPDATE (đúng 3 dòng ở
`information_schema.role_table_grants`). Báo số thật cạnh số chạy thử ở trên; lệnh nào thoát khác 0 thì dừng, báo GS.
