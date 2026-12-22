# Tờ áp — NG5 danh bạ Người lên cloud

Chạy SAU khi PR gộp, từ checkout chính ở `main`, theo đúng thứ tự dưới. Mỗi bước có năm thứ: lệnh áp, số chạy thử, sao lưu trước,
cách lùi, lệnh kiểm sau. Lệch số thì dừng và báo, không tự sửa cho khớp. Không in tên người, SĐT hay tên nguồn thật ở bước nào — chỉ số
đếm và mã S0x.

| Bước | Việc | Lời cần có |
|---|---|---|
| 1 | Máy thu: migration 177 (view `party_aliases`) | chữ ký Cổng Bằng chứng (áp lên DB máy thu) |
| 2 | Cloud: DDL sáu bảng Người + cột `sale_offers.originating_system_key` + nhãn `ref_lookup` | **lời riêng của Mạnh** — DDL cloud |
| 3 | Cloud: quyền `sync_swap` trên sáu bảng | **lời riêng của Mạnh** — quyền role trên cloud |
| 4 | Máy thu: **bật công tắc** `cloud-sync:danh-ba-nguoi`; lượt sync kế (tự chạy mỗi 15 phút) là lượt đẩy đầu | **lời riêng của Mạnh** — ghi dữ liệu cloud (lượt đẩy đầu) |

Gộp PR không đẩy gì: công tắc mặc định TẮT (không dòng `ops_audit` nào = tắt). Khi tắt, lượt sync bỏ sáu bảng Người trước câu hỏi đầu
tiên tới cloud, in một dòng nêu công tắc, không đòi cloud có bảng. Vì `cloud-sync` tự chạy mỗi 15 phút, chính việc bật công tắc là lượt đẩy
đầu: chỉ bật khi có lời riêng của Mạnh cho bước 4, và khi bước 1, 2, 3 đã kiểm xong. Bật trước bước 2 thì lượt sync bỏ qua sáu bảng, mỗi
bảng một dòng nêu tệp DDL (`BANG_TUY_CHON`); bật trước bước 1 thì bỏ qua `party_aliases`, năm bảng kia lên. Bản app gộp cùng PR này: trước bước 2, `/ops/people` trên cloud vẫn hiện «Chỉ ở máy thu»
(component giữ kiểm `localOnlyTable("parties")`), không lỗi.

**Cỡ và chỗ trống.** Cỡ dự kiến trên cloud, kể cả chỉ mục, ước bằng `pg_total_relation_size` của bảng máy thu nhân tỉ lệ dòng gửi /
dòng máy thu (cột cuối bảng số chạy thử bước 4): khoảng **149 MB** đo 20/12; đo thật trên khuôn cloud ở lượt khô E7: **139,58 MB** (21/12; 20/12 là 125,14). Trước bước 2, đọc chỗ trống của gói
Supabase (Dashboard → Settings → Usage, «Database size» so hạn mức gói) và ghi cạnh số dự kiến.
**Ngưỡng dừng: cỡ dự kiến > nửa chỗ trống thì dừng, hỏi Mạnh** (không áp bước 2).

## Bước 1 — Máy thu: migration 177

**Lệnh áp.**

```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 < db/migrations/177_party_aliases.sql
```

**Số chạy thử.** E1 (`pipeline/tests/danh-ba-nguoi-len-cloud.itest.mjs`) áp tệp hai lần trên DB lượt chép DB máy thu: danh mục lược đồ
và băm nội dung bốn bảng danh bạ không đổi; view ra đúng 7 cột; ma trận 80 ô (5 loại khoá × 4 loại bí danh × S03/S06 × sống/nghỉ)
chỉ giữ ô `pty_` × (`ten`, `tai_khoan_nguon`, `sdt`); tệp lùi đưa danh mục về như trước. Số dòng view trên bản chép: bảng ở bước 4.

**Sao lưu trước.** 177 chỉ tạo một view, không đổi dữ liệu. Ghi lại danh mục view hiện có:

```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -At -c \
  "SELECT count(*) FROM pg_views WHERE schemaname = 'public'" > ~/.oneinvest/ng5-truoc-177.txt
```

**Cách lùi.** Áp tệp lùi (một dòng `DROP VIEW IF EXISTS party_aliases;`):

```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 < db/migrations/lui/177_party_aliases.sql
```

**Lệnh kiểm sau.**

```bash
docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d oneinvest -At -c \
  "SELECT (SELECT count(*) FROM pg_views WHERE schemaname = 'public'),
          (SELECT count(*) FROM party_aliases),
          (SELECT count(*) FROM registry_aliases WHERE object_key LIKE 'pty\_%' AND kind IN ('ten', 'tai_khoan_nguon', 'sdt')),
          (SELECT count(*) FROM party_aliases WHERE object_key NOT LIKE 'pty\_%' OR kind NOT IN ('ten', 'tai_khoan_nguon', 'sdt'))"
```

Bốn số: số view bằng số đã ghi cộng 1; số dòng view (thứ hai) bằng đúng số đếm từ bảng khung cùng câu hỏi (thứ ba), lệch một dòng cũng dừng;
số thứ tư = 0. Đừng so với bảng ở bước 4: bảng ấy đếm mọi dòng `registry_aliases` hoặc chỉ dòng gửi, không phải số dòng của view.

## Bước 2 — Cloud: DDL sáu bảng (lời riêng của Mạnh)

> **Sửa 23/12:** không dùng lệnh `node -e` và `--kiem-anon` dưới đây. Dùng `ap-cloud.mjs` theo bảng ở `xin-loi-cloud.md`, mục «Đổi so với bản 22/12»: lệnh ấy
> không nạp `sync-cloud.mjs`, và để cột của `sale_offers` sang bước 4.

**Lệnh áp** — tệp `docs/ops/cloud-schema-catchup-2026-12-20-danh-ba-nguoi.sql` (`DDL_NGUOI`) qua Management API, khoá ở
`~/.oneinvest/cloud.env`, không in khoá:

```bash
node -e 'import("./pipeline/sync-cloud.mjs").then(async (m) => { const fs = await import("node:fs"); const t = fs.readFileSync(process.env.HOME + "/.oneinvest/cloud.env", "utf8").match(/SUPABASE_MGMT_TOKEN=(.*)/)[1].trim(); await m.mgmtExec(t)(fs.readFileSync(m.DDL_NGUOI, "utf8")); console.log("đã áp"); })'
```

**Số chạy thử.** E5 (`pipeline/tests/danh-ba-nguoi-ddl.itest.mjs`) áp tệp hai lần liền trên lược đồ thử giả cloud: cột sáu bảng bằng
đúng `CLOUD_ALLOW`, kiểu như máy thu, khoá chính như máy thu, không khoá ngoại, anon/authenticated không đọc được, năm câu đọc đi qua
chỉ mục, mọi nhãn `ref_lookup` mà `people*.ts` đọc có mặt, áp lại không nhân nhãn và không tạo quan hệ mới.

**Sao lưu trước.** Sáu bảng chưa có trên cloud. Chụp cùng cách gọi, lưu ở scratchpad của phiên áp:

```sql
SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_name IN
  ('parties', 'party_aliases', 'party_roles', 'party_contacts', 'party_activity_stats', 'party_activity_weeks');   -- phải rỗng
SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'sale_offers'
  AND column_name = 'originating_system_key';                                                                      -- phải rỗng
SELECT lookup_name, count(*) FROM ref_lookup WHERE lookup_name IN ('registry_status', 'alias_kind', 'assertion_method',
  'evidence_tier', 'registry_event_kind', 'contact_kind') GROUP BY 1 ORDER BY 1;                                   -- ghi lại
```

**Cách lùi.** Dòng đầu tệp DDL:

```sql
DROP TABLE IF EXISTS parties, party_aliases, party_roles, party_contacts, party_activity_stats, party_activity_weeks;
DROP INDEX IF EXISTS sale_offers_nguon_khoa_idx;
ALTER TABLE sale_offers DROP COLUMN IF EXISTS originating_system_key;
```

Nhãn `ref_lookup` thêm mới (so số đã ghi ở «Sao lưu trước») để lại — vô hại, không bảng nào khác đọc chúng. Sau khi xoá, lượt sync bỏ qua
sáu bảng (`BANG_TUY_CHON`); `sale_offers` lên như trước (sync chỉ gửi cột cloud có).

**Lệnh kiểm sau.**

```bash
node pipeline/sync-cloud.mjs --kiem-anon      # anon/authenticated không đọc được bảng nào mới
```

Cùng Management API: sáu bảng có mặt, `sale_offers.originating_system_key` có mặt, đếm nhãn sáu tên = 24 dòng.

## Bước 3 — Cloud: quyền `sync_swap` (lời riêng của Mạnh)

**Lệnh áp:** như bước 2, tệp `docs/ops/cloud-grant-2026-12-20-danh-ba-nguoi-sync-swap.sql` (SELECT, INSERT, DELETE trên sáu bảng, khi
role có mặt).

**Số chạy thử.** E5 áp tệp hai lần liền không lỗi; cùng khuôn DN4 (`docs/ops/cloud-grant-2026-12-16-danh-ba-api-sync-swap.sql`).

**Sao lưu trước.** `SELECT table_name, privilege_type FROM information_schema.role_table_grants WHERE grantee = 'sync_swap' AND
table_name IN ('parties', 'party_aliases', 'party_roles', 'party_contacts', 'party_activity_stats', 'party_activity_weeks')` — phải rỗng.

**Cách lùi.** `REVOKE ALL ON parties, party_aliases, party_roles, party_contacts, party_activity_stats, party_activity_weeks FROM sync_swap;`

**Lệnh kiểm sau.** Cùng câu ở «Sao lưu trước»: đúng 18 dòng (sáu bảng × SELECT, INSERT, DELETE), không UPDATE.

## Bước 4 — Lượt sync thật đầu tiên (lời riêng của Mạnh)

**Lệnh áp.** Chạy khô trước (E7, không gọi cloud), trên một DB thử chép từ DB máy thu: lệnh đổi ba dòng rồi khôi phục nên từ chối DB
`oneinvest`. Chạy ở M5 trên bản chép mới đẩy, hoặc ở máy thu khi đang giữ khoá `s4`:

```bash
bash db/db-thu.sh oneinvest_suite_ng5k --chay node pipeline/scripts/do-danh-ba-nguoi-cloud.mjs --kho
```

Đích: số dòng gửi mỗi bảng bằng đếm thẳng, 0 tên nguồn, 0 cột cấm, 0 dòng còn mã tin ảnh (lệnh này đo như thể công tắc đã bật). Rồi bật công
tắc ở máy thu, ghi rõ lời Mạnh vào lý do; lượt `cloud-sync` kế của launchd tự chép sáu bảng:

```bash
node pipeline/sync-cloud.mjs --cong-tac-nguoi bat --ly-do "Mạnh cho đẩy lượt đầu, <giờ và lời nguyên văn>"
```

Người và dòng nguồn S03 mặc định ở lại máy thu, chỉ lên khi chứng được một nguồn ngoài tin đọc từ ảnh (ADR-0018 mục 6); dòng lên thì bằng chứng
đã gỡ mã tin, mã bài ảnh. Nhật ký lượt in số dòng ở lại theo bảng. Bộ soát trước khi gửi dừng lượt nếu còn sót một dòng, một mã tin ảnh ở bất kỳ
cột nào, hoặc có cột, khoá JSON chưa khai trong `COT_SOAT_NGUOI`.

**Số chạy thử.** Đếm trên bản chép DB máy thu ở M5 (DB lượt `db/db-thu.sh`, 20/12), sau khi áp 177:

| Bảng | Dòng gửi | Dòng máy thu | `pg_total_relation_size` máy thu | Cỡ cloud ước (theo tỉ lệ dòng) |
|---|---:|---:|---:|---:|
| `parties` | 62.622 | 62.622 | 8,6 MB | 8,6 MB |
| `party_aliases` (máy thu: `registry_aliases`, mọi dòng) | 108.021 | 534.768 | 138,8 MB | 28,1 MB |
| `party_roles` | 210.141 | 210.141 | 73,2 MB | 73,2 MB |
| `party_contacts` | 880 | 880 | 0,6 MB | 0,6 MB |
| `party_activity_stats` | 46.733 | 46.733 | 23,9 MB | 23,9 MB |
| `party_activity_weeks` | 80.870 | 80.870 | 14,3 MB | 14,3 MB |
| **Cộng** | **509.267** | | | **≈ 148,7 MB** |

Bí danh gửi theo loại × nguồn: `ten` S03 1.459 · S05 32 · S06 45.147; `tai_khoan_nguon` S05 16 · S06 44.622 (S03 1.237 dòng ở lại máy);
`sdt` S03 839 · S05 21 · S06 15.885. Liên hệ: 880 dòng, đều `sdt` (bản chép chưa có dòng `chat_profile`).

Liên hệ gửi chỉ loại `sdt`; bí danh gửi không có `tai_khoan_nguon` của S03, không có `sdt_bam`.

**Lượt khô E7** (`do-danh-ba-nguoi-cloud.mjs --kho`, M5 khe 3, commit d4c541d, 20/12, nhật ký kết thúc 16:41Z, bản chép DB máy thu):

- Dòng gửi bằng đếm thẳng ở cả sáu bảng: `parties` 62.622 · `party_aliases` 108.021 · `party_roles` 210.141 · `party_contacts` 880 ·
  `party_activity_stats` 46.733 · `party_activity_weeks` 80.870. Người theo nguồn × trạng thái: S03 2.072 đang dùng · 6 đã gộp; S05 37;
  S06 44.624 đang dùng · 15.883 đã gộp. Bí danh theo loại: `ten` 46.638 · `tai_khoan_nguon` 44.638 · `sdt` 16.745; `tai_khoan_nguon`
  S03 máy thu 1.237 → lên cloud 0.
- Payload sáu bảng 148,94 MB, 101 mẻ; tên nguồn thô còn 0; cột hay khoá json cấm 0. Pha đọc, che, soát 10,1 giây (trần 60).
- Lượt tăng dần ngay sau lượt trọn: gửi 0, xoá 0. Ca đổi ba dòng (một người thành đã gộp, một liên hệ nghỉ, một vai rút): gửi 2, xoá 1
  khoá; sau khôi phục: 0.
- Cỡ trên khuôn cloud (bảng dựng bằng tệp DDL, nạp payload, `pg_total_relation_size` kể cả chỉ mục): **125,14 MB** — `parties` 10,16 ·
  `party_aliases` 24,77 · `party_roles` 52,27 · `party_contacts` 0,45 · `party_activity_stats` 23,17 · `party_activity_weeks` 14,32.
  Số này thay số ước theo tỉ lệ dòng (148,7 MB) cho ngưỡng dừng của bước 2.

**Lượt khô E7 sau AC-9 (luật mặc định ở lại), AC-10, AC-11** (M5 khe 2, 21/12 13:56Z, bản chép DB máy thu của ngày ấy; số này thay số 20/12 ở trên khi so với lượt thật):

| Bảng | Dòng gửi = đếm thẳng | Ở lại máy thu (không có nguồn ngoài tin ảnh) | Cỡ trên khuôn cloud |
|---|---:|---:|---:|
| `parties` | 69.014 | 88 | 11,16 MB |
| `party_aliases` | 118.236 | 327 | 27,01 MB |
| `party_roles` | 235.411 | 1.051 | 58,16 MB |
| `party_contacts` | 952 | 48 | 0,48 MB |
| `party_activity_stats` | 50.804 | 88 | 26,82 MB |
| `party_activity_weeks` | 90.100 | 54 | 15,95 MB |

Cỡ sáu bảng 139,58 MB; payload 164,68 MB, 111 mẻ; tên nguồn thô 0, cột hay khoá cấm 0, dòng còn mã tin ảnh 0 (dò 12.064 mã); đọc, che, soát 13,1 giây (trần 60); lượt tăng dần
ngay sau gửi 0, ca đổi ba dòng gửi 2 và xoá 1, sau khôi phục 0. Dòng ở lại đếm bằng SQL viết riêng, khớp payload từng bảng.

**Bước soát rò rỉ sau tráo** (trần 45 giây, giữ nguyên). Trước vòng này, 200 lượt sync xong gần nhất trong `cloud-sync.log` (16/12 19:35Z tới
21/12 05:19Z): ngắn nhất 28,0 giây, giữa 30,4, p90 33,1, p95 34,2, dài nhất 42,7; cả nhật ký có hai lượt đỏ vì quá trần (07/12, 18/12). Sau khi
gộp câu hỏi, đo một lần trên cloud thật lúc 21/12 07:07Z (chỉ đọc): 10 lời gọi, 8,3 giây, 0 vi phạm. Sau gộp, số thật đọc từ mục `gate` của dòng
«sync xong» trong `cloud-sync.log`, không chạy thêm lượt đọc nào. Khi cloud có sáu bảng Người thì thêm hai lời gọi cho dòng cấm và khoá
json; `--hai-phia` ở «Lệnh kiểm sau» in lại số lời gọi và số giây.

**Sao lưu trước.** Sáu bảng cloud rỗng (bước 2). Chụp số dòng `sale_offers` cloud trước lượt (cột mới chỉ thêm giá trị, không đổi số dòng).

**Cách lùi.** Tắt công tắc trước, để lượt kế không chép lại; tắt chỉ dừng gửi, dòng đã lên vẫn nằm ở cloud:

```bash
node pipeline/sync-cloud.mjs --cong-tac-nguoi tat --ly-do "lùi NG5: <lý do>"
```

Rồi xoá dòng ở cloud bằng `TRUNCATE parties, party_aliases, party_roles, party_contacts, party_activity_stats, party_activity_weeks;` (lời
riêng của Mạnh: xoá dữ liệu cloud).

**Lệnh kiểm sau.**

```bash
node pipeline/sync-cloud.mjs --kiem-anon
node pipeline/scripts/do-danh-ba-nguoi-cloud.mjs --hai-phia     # E9: đếm hai phía cùng giờ, leakGate 0, số giây bước soát
```

Đích: đếm người theo nguồn × trạng thái, bí danh theo loại, vai, liên hệ ở hai phía lệch không quá số dòng mới giữa hai lần đọc;
`leakGate` 0 vi phạm (gồm vế NG5: không cột cấm, không liên hệ khác `sdt`, không mã tài khoản S03, không bí danh ngoài ba loại như `sdt_bam`, không khoá json cấm).

## Hạn chế đã biết (chép vào Known limits của báo cáo bằng chứng)

- Trên cloud, trang danh bạ Người (NG3) không hiện nhãn «SĐT băm» và số bí danh mỗi người không gồm bí danh SĐT băm. Đây là hệ quả
  của Hỏi-1 (`sdt_bam` không lên cloud), không phải lỗi. Ở máy thu trang vẫn hiện như trước vòng: `people-nguon.ts` cộng các dòng
  bí danh Người ngoài ba loại từ bảng khung vào view 177, chỉ khi không ở cloud (GS phán lối a, 20/12). Bộ soát đường cloud đỏ khi
  bảng `party_aliases` trên cloud có một dòng ngoài ba loại.
- Số đếm trong `party_activity_stats`, `party_activity_weeks` của người còn tin khác vẫn tính cả tin đọc từ ảnh (ADR-0018 mục 6: tin ảnh vẫn
  tính vào số). Người, bí danh, vai, liên hệ nguồn S03 mà không truy được nguồn ngoài tin ảnh thì ở lại máy thu, kể cả khi nguồn thật là tin chữ
  đã đổi số hay đổi tên, nên hồ sơ ở cloud có thể ít người và ít dòng hơn máy thu.
- Tắt công tắc không xoá dòng đã lên cloud; trang trên cloud khi ấy hiện dữ liệu của lượt sync cuối.
