# Hồ sơ áp cloud — PB40 ảnh tin chạy thật qua API

Sáu bước, mỗi bước cloud cần **lời riêng của Mạnh gõ ở phiên giữ việc PB40** khi bước đó tới (lời chuyển từ phiên khác không
tính) và đủ năm thứ: lệnh áp, số chạy thử, sao lưu trước, cách lùi, lệnh kiểm sau. Xong mỗi bước: ghi số thật cạnh số chạy
thử ở đây và báo giám sát một tin. Lệnh chạy từ gốc kho (worktree PB40 hoặc `main` sau khi gộp), trên Mac mini.

| Bước | Việc | Trạng thái |
|---|---|---|
| 1 | DDL `media_public` + quyền `sync_swap` trên cloud | đã áp 16/12 03:40:58Z theo lời Mạnh; kiểm sau đạt; lượt sync kế xanh |
| 2 | Thùng ảnh công khai trên Supabase Storage | đã áp 16/12 05:00:12Z theo lời Mạnh; kiểm sau đạt 8/8 |
| 3a | Lô thử đo giá trên bản chép (`--ban-chep --dich thu-muc`, không DB chung, không cloud), Mac mini khoá s4 | lần một 16/12 (0,030 USD, 17,5% vì lỗi AC5); lần hai sau AC5 18/12 01:26Z → 01:35Z (0,018 USD, **75,5%**); trần 1 USD theo lời Mạnh; khoá s4 đã nhả |
| 3b | Lượt đủ `--dich supabase` trên DB chung theo trần đã duyệt — lời này phủ luôn bước 4 | đã áp 18/12 theo lời Mạnh (trần 1,5 USD; lời chạy nốt nhận ô thuê khoảng 77%): 4 khe 06:26Z → 16:17Z, 10.650 tin, 7.823 ảnh công khai, 0,8164 USD; E5 thuê 76,9% · bán 76,6%; tờ ghép đạt |
| 4 | Sync tự chép `media_public` lên cloud trong ≤ 15 phút sau 3b (kiểm sau của 3b) | sync 16:31Z → 16:41Z, leak gate PASS; cloud 7.823 = máy thu 7.823, khoá đúng khuôn, host nguồn 0; **giờ đỏ**: 23,7 phút > 15 (nhịp sync 30 phút) — Mạnh nhận cận khoảng 40 phút là hạn chế đã biết (19/12, sổ dòng 14) |
| 5 | `MEDIA_PUBLIC_BASE_URL` cho project vnre-data-api | đã áp 19/12 00:09:54Z theo lời Mạnh; triển khai lại bản đang chạy, bản mới Ready 00:10:25Z, gắn vnre.io; kiểm bản chạy đạt — API trả ảnh đo ở bước 6 |
| 6 | Đo tỉ lệ tin có ảnh qua `/v1/listings` trên vnre.io | đã đo 19/12 theo lời Mạnh (sổ dòng 17): khoá L0–L2 cấp 03:28Z, đo dưới s4 **ĐẠT** — bán 58/100 tin S03 có ảnh (58,0%) = kỳ vọng 58,0%, thuê 46/104 (44,2%) = kỳ vọng 44,2%; 20/20 webp; host nguồn 0; khoá đã thu hồi, `/v1/me` khoá cũ 401 |

### Lời của Mạnh theo bước — nguyên văn, giờ gõ, giờ áp

Giờ gõ là giờ máy ghi tin của Mạnh trong bản ghi phiên giữ việc PB40 (tệp phiên của worktree này, khoá `timestamp`); giờ áp là giờ
lệnh áp in ra hoặc giờ ghi trong mục số thật của bước. Mọi lời gõ ở phiên PB40, không chuyển từ phiên khác.

| Bước | Nguyên văn lời | Gõ (UTC) | Áp (UTC) |
|---|---|---|---|
| 1 | `/acceptance-gate:approve anh-tin-chay-that-qua-api duyệt` — trả lời Hỏi-1 trên thẻ Cổng Phạm vi (sổ dòng 6: «áp bước 1 (DDL media_public + quyền sync_swap, một giao dịch) lên cloud»), nên phủ cả DDL lẫn quyền `sync_swap` | 16/12 03:39:02Z | 16/12 03:40:58Z |
| 2 | «Duyệt bước 2 PB40: tạo thùng anh-tin công khai, máy lấy khoá ghi qua Management API vào tệp riêng trên Mac mini» | 16/12 05:00:00Z | 16/12 05:00:12Z |
| 3a | «Duyệt bước 3a PB40: lô thử 200 tin S03 bằng Haiku, trần 1 USD» (cùng tin với bước 2); lần hai sau AC5 theo «Theo khuyến nghị, chờ AC5 sửa trước» (sổ dòng 12) | 16/12 05:00:00Z · 07:26:51Z | lần một 16/12; lần hai 18/12 01:26Z |
| 3b | «Duyệt bước 3b PB40: lượt đủ ảnh công khai S03 lên thùng anh-tin, trần 1,5 USD, phủ cả sync chép media_public lên cloud» | 18/12 02:59:43Z | khe 1 18/12 06:26:17Z |
| 3b nốt | «Chạy nốt bước 3b PB40: nhận ô thuê khoảng 77% dưới ngưỡng 79,4%, xét nốt 1.647 tin, trần 1,5 USD giữ nguyên» (sổ dòng 13) | 18/12 15:30:56Z | khe 4 18/12 15:32Z |
| 4 | không lời riêng: lời 3b nói «phủ cả sync chép media_public lên cloud» (Hỏi-2, sổ dòng 9); giờ đỏ được nhận bằng câu 1 của lời bước 5 | 18/12 02:59:43Z | sync 18/12 16:31:13Z |
| 5 | «PB40: câu 1 nhận đồng bộ khoảng 40 phút là hạn chế đã biết; câu 2 (b) chấp nhận ảnh có số điện thoại, ghi hạn chế; câu 3 Duyệt bước 5 PB40: đặt MEDIA_PUBLIC_BASE_URL trên project vnre-data-api và triển khai lại» (sổ dòng 14–16) | 19/12 00:08:00Z | 19/12 00:09:54Z |
| 6 | «Duyệt bước 6 PB40: cấp một khoá nội bộ L0–L2 hạn 7 ngày, đo ảnh qua /v1/listings trên vnre.io, đo xong thu hồi khoá» (sổ dòng 17) | 19/12 03:27:45Z | khoá cấp 19/12 03:28:06Z |

## Bước 1 — DDL `media_public` + quyền `sync_swap`

**Câu áp** là MỘT giao dịch: `BEGIN; SET LOCAL lock_timeout = '5s';` + nguyên văn
`docs/ops/cloud-schema-catchup-2026-12-02-media-public.sql` (sha256 `89c7a263…3657e`) + nguyên văn
`docs/ops/cloud-grant-2026-12-02-media-public-sync-swap.sql` (sha256 `d78decff…21e0`) + `COMMIT;`. Hai tệp là bản AC1 đã ký;
`buoc-1.mjs` đọc chúng lúc chạy và từ chối nếu lệch một byte. Gộp hai tệp vào một giao dịch vì sync cloud chạy mỗi 15 phút
(launchd, `StartInterval 900`) và bước tráo của nó chạy bằng vai `sync_swap`: có bảng mà thiếu quyền thì lượt tráo kế tiếp
hỏng «permission denied» cho cả lượt, không riêng bảng này.

Ảnh hưởng tới đường đang chạy (đo 16/12):
- sync cloud: lượt kế sau áp chép `media_public` (máy thu 0 dòng → cloud 0 dòng), không còn dòng «bỏ qua media_public». Từ đây
  mọi dòng ghi vào `media_public` của DB chung máy thu lên cloud trong ≤ 15 phút — nên không lệnh nào ghi bảng ấy vào DB chung
  trước lời bước 3b (lô thử 3a chạy trên bản chép).
- Event trigger cloud (đọc mã 16/12): ba chỉ chạy với `CREATE EXTENSION` của pg_cron, pg_net, pg_graphql; một chỉ với
  `DROP EXTENSION`; `pgrst_ddl_watch`, `pgrst_drop_watch` chỉ `NOTIFY pgrst`. Không cái nào chạm `CREATE TABLE` hay `GRANT`;
  `do-truoc` và `ap` kiểm lại, gặp trigger lạ thì dừng.
- data-api vnre.io: không đổi — `soAnh()` trả rỗng khi chưa có `MEDIA_PUBLIC_BASE_URL`, trước khi hỏi bảng.
- PostgREST: `anon`, `authenticated` không có quyền nào trên bảng (REVOKE trong tệp DDL; quyền mặc định của owner `postgres`
  trên cloud vốn không cấp cho hai vai này). Sự kiện `pgrst_ddl_watch` nạp lại lược đồ PostgREST — bình thường.

### 1. Lệnh áp

```bash
node _acceptance/anh-tin-chay-that-qua-api/ap-cloud/buoc-1.mjs ap --da-co-loi-manh
```

Lệnh từ chối khi thiếu cờ lời, tự chụp catalog trước khi áp (mục 3), dừng không áp nếu cloud đã có `media_public` hay có event
trigger lạ, rồi gửi câu áp qua Management API
(token từ `~/.oneinvest/cloud.env`, không in; câu SQL đi trong thân HTTP, không qua argv). Chọn giờ áp ngay sau khi một lượt
sync vừa xong (`tail -1 pipeline/logs/cloud-sync.log` ở checkout chính) để không chen vào bước tráo; `lock_timeout 5s` làm câu
áp tự huỷ thay vì chờ nếu vẫn đụng khoá.

### 2. Số chạy thử

Hai lớp, cả hai không ghi cloud, không chạm DB :5433:

**a) Đo cloud chỉ đọc** — `node …/buoc-1.mjs do-truoc`, giao dịch `BEGIN READ ONLY … ROLLBACK`, 16/12 03:18Z:

| Số | Giá trị |
|---|---|
| Postgres cloud | 17.11 |
| `media_public` | chưa có; tên `media_public`, `media_public_pkey`, `media_public_mot_anh` trống trong schema `public` |
| Vai | `anon`, `authenticated` (không BYPASSRLS), `service_role`, `sync_swap` (BYPASSRLS) đều có |
| Quyền mặc định owner `postgres` trên bảng `public` | `postgres`, `service_role` (không `anon`, `authenticated`) |
| Bảng mẫu cùng đường sync (`property_offers`, `sale_offers`) | owner `postgres`; `sync_swap=ard` |
| Bảng `public` bật RLS | 46 bật / 5 tắt (tắt: `offer_area_band`, `offer_price_rank`, `offer_registry_link`, `registry_buildings`, `spatial_ref_sys`); `media_public` theo tệp đã ký sẽ tắt — đọc và tráo đều bằng vai BYPASSRLS |
| `sale_offers` cloud (ước theo `reltuples`) | 217.048 |
| Thùng Storage | 0 thùng |
| Lượt sync gần nhất | 02:59Z 16/12, `xong`, đường tráo pooler (`sync_swap`) 115,9 s, leak gate PASS, «bỏ qua media_public» |

**b) Chạy thử câu áp trên Postgres 17.11 tạm** — `node …/buoc-1.mjs chay-thu-docker` (container `postgres:17-alpine` riêng,
không mở cổng, xoá sau lượt; dựng lại bốn vai và quyền mặc định như số đo a), 16/12:

```
ĐẠT  trước: chưa có bảng, tên trống
ĐẠT  câu áp chạy hết trong giao dịch ROLLBACK
ĐẠT  sau ROLLBACK: không để lại gì
ĐẠT  áp thật (COMMIT)
ĐẠT  kiểm sau: cột, ràng buộc, quyền, 0 dòng đúng kỳ vọng
ĐẠT  RLS tắt như tệp đã ký
ĐẠT  áp lần hai không lỗi (lặp được)
ĐẠT  sync_swap chèn, đọc, xoá được (đường tráo của sync)
ĐẠT  anon bị từ chối
ĐẠT  authenticated không chèn được
ĐẠT  CHECK mã nguồn chặn tên nguồn thật
ĐẠT  lùi: DROP TABLE xoá sạch
ĐẠT  áp lại sau lùi được
chạy thử: 13/13 ca đạt
```

Lượt đầu cùng ngày đỏ 10/13 vì thước đếm dòng của chính lệnh kiểm (đường XPath sai), sửa thước rồi chạy lại — thước đã từng đỏ
thật. Test thuần `buoc-1.test.mjs`: 5/5 (câu áp nguyên văn, chặn lệch byte, ma trận 8 chỗ phá của bộ so kiểm-sau, event trigger,
đường `ap` với lời gọi giả: thiếu cờ 0 lời gọi, bảng đã có không câu áp, ảnh chụp trước câu áp). Chiều đỏ của ca đường `ap` đã
thấy thật: thay chặn «bảng đã có» bằng `if (false)` thì ca đỏ.

Đo trước lần hai 16/12 03:27Z: vẫn chưa có bảng; event trigger 6, không cái nào chạm CREATE TABLE hay GRANT; ảnh chụp
`~/onehub-backups/cloud/truoc-pb40-buoc1-20261216T032704Z.json`.

### 3. Sao lưu trước

- Bước 1 chỉ TẠO một bảng mới và cấp quyền trên chính bảng đó; không sửa, không xoá dòng hay đối tượng nào đã có — không có dữ
  liệu cũ để mất.
- Ảnh chụp catalog trước khi áp: lệnh `ap` tự ghi `~/onehub-backups/cloud/truoc-pb40-buoc1-ap-<UTC>.json` (bảng, tên trùng, vai,
  cột, ràng buộc, quyền). Bản đo chỉ đọc 16/12: `~/onehub-backups/cloud/truoc-pb40-buoc1-20261216T031839Z.json`.
- Sao lưu của Supabase (đọc chỉ đọc qua Management API 16/12): sao lưu vật lý hằng ngày, giữ 7 bản, bản mới nhất 15/12 20:38Z
  `COMPLETED`; PITR tắt.

### 4. Cách lùi

```bash
node _acceptance/anh-tin-chay-that-qua-api/ap-cloud/buoc-1.mjs lui --da-co-loi-manh
```

= `BEGIN; SET LOCAL lock_timeout = '5s'; DROP TABLE IF EXISTS media_public; COMMIT;` — xoá bảng cùng mọi quyền trên nó. Lượt sync
kế tiếp quay về «bỏ qua media_public» (bảng nằm trong `BANG_TUY_CHON` của `pipeline/sync-cloud.mjs`). Trước bước 4 bảng có 0
dòng nên lùi không mất gì; sau bước 4 lùi mất bản chép trên cloud (chép lại được từ máy thu). Lùi cũng cần lời riêng.

### 5. Lệnh kiểm sau

```bash
node _acceptance/anh-tin-chay-that-qua-api/ap-cloud/buoc-1.mjs kiem-sau
```

Đọc cloud trong giao dịch READ ONLY, thoát 0 và in «kiểm sau: đạt» khi: bảng có đúng 8 cột (`media_key`,
`originating_system_name`, `resource_record_key`, `media_order`, `object_key`, `image_width`, `image_height`, `created_at`, đều
NOT NULL), đúng 8 ràng buộc, `anon`/`authenticated` không quyền, `service_role` đủ bốn quyền, `sync_swap` đúng SELECT, INSERT,
DELETE, 0 dòng. Rồi chờ lượt sync kế tiếp và kiểm nhật ký ở checkout chính:

```bash
grep -E "sync xong|media_public|leak gate|LỖI|Error" ~/dev/onehub-invest/pipeline/logs/cloud-sync.log | tail -5
cat ~/dev/onehub-invest/pipeline/logs/cloud-sync-swap.json
```

Đạt khi lượt đầu sau giờ áp in «sync xong … leak gate PASS», không còn «bỏ qua media_public», `ket_cuc` là `xong`. Lệch thì
dừng, báo, không tự sửa; lượt sync đỏ vì quyền thì chạy cách lùi ngay.

### Số thật sau áp

Lời: Mạnh gõ `/acceptance-gate:approve anh-tin-chay-that-qua-api duyệt` ở phiên giữ việc, 16/12 03:39:02Z (Hỏi-1 = có). Hỏi-1 trên thẻ
hỏi đúng việc «áp bước 1 (DDL media_public + quyền sync_swap, một giao dịch) lên cloud» (sổ dòng 6), nên lời phủ cả việc cấp quyền
`sync_swap` trên cloud, không riêng DDL. Áp từ nhánh
`claude/pb40-anh-tin-chay-that-qua-api-d8fea3` sau commit duyệt `547c28917`, giữa hai lượt sync (lượt trước xong 03:28:53Z, không
lượt nào đang chạy).

| Mục | Chạy thử (Postgres 17 tạm, 13 ca) | Cloud thật sau áp |
|---|---|---|
| Lệnh áp | một giao dịch, COMMIT | `buoc-1.mjs ap --da-co-loi-manh` thoát 0, 03:40:57Z → 03:40:59Z |
| Sao lưu trước | ảnh chụp danh mục | `~/onehub-backups/cloud/truoc-pb40-buoc1-ap-20261216T034058Z.json` + bản sao lưu vật lý Supabase 15/12 20:38:24Z |
| Bảng, tên trùng | có bảng, 3 tên | có bảng; `media_public`, `media_public_mot_anh`, `media_public_pkey` |
| Cột | 8 | 8, đều NOT NULL |
| Ràng buộc | 8 | 8 (6 CHECK + khoá chính + UNIQUE) |
| RLS | tắt | tắt |
| Quyền | service_role DELETE,INSERT,SELECT,UPDATE · sync_swap DELETE,INSERT,SELECT · anon, authenticated không | y hệt |
| Trigger DDL | không có trigger lạ | 6 trigger cũ, không trigger lạ |
| Số dòng | 0 | 0 |
| `kiem-sau` | đạt | đạt (thoát 0) |

Lượt sync kế (run `20261216034900-f1ca6e`, 03:49:00Z → 03:59:04Z): 27 bảng (trước áp 26), dòng `media_public: 0` thay cho
«bỏ qua media_public», 1.428.904 dòng, leak gate PASS, kết cục `xong` qua pooler. Cảnh báo «swap chậm 119,3 s (ngưỡng 75 s)» có từ
trước áp: hai lượt trước 115,9 s và 114,2 s. `kiem-sau` chạy lại sau lượt này: đạt, 0 dòng.

Bảng trên cloud rỗng là đúng: máy thu chưa có ảnh công khai nào được dựng cho S03; bước 3 sẽ điền.

## Bước 2 — thùng ảnh công khai `anh-tin`

Lệnh: `_acceptance/anh-tin-chay-that-qua-api/ap-cloud/buoc-2.mjs`. Test thuần: `buoc-2.test.mjs` (4 ca, lời gọi giả).

**Thùng.** Tên `anh-tin` trên Supabase Storage của project cloud; `public = true` (đọc ẩn danh qua
`/storage/v1/object/public/anh-tin/<khoá>`); `allowed_mime_types = ["image/webp"]`; `file_size_limit = 524288` (512 KiB — ảnh thu
nhỏ AC1 cạnh dài 480 px, WebP 75, trung bình 15,1 KB ở lượt E8). **Ghi:** `storage.objects` bật RLS, 0 chính sách → anon,
authenticated không ghi được; chỉ khoá `service_role` (vượt RLS) ghi được. Lệnh áp không thêm chính sách nào.

**Đường tạo là API Storage, không phải SQL.** Đo chỉ đọc 16/12 thấy trigger `protect_bucket_control_insert` và
`protect_buckets_delete` trên `storage.buckets`, `protect_objects_delete` trên `storage.objects`: Supabase chặn ghi, xoá thẳng hai
bảng ấy bằng SQL. Tạo và lùi đi qua `POST/DELETE /storage/v1/bucket` bằng khoá `service_role`.

**Khoá ghi.** Lượt dựng bước 3 cần ba biến `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_BUCKET_ANH` (`pipeline/lib/day-anh.mjs`).
Lệnh áp lấy khoá `service_role` qua Management API (token đã có trong `~/.oneinvest/cloud.env`) và ghi thẳng vào tệp riêng
`~/.oneinvest/anh-cong-khai.env`, quyền 600, tạo mới (không ghi đè). Khoá không in, không vào kho, kênh hay chat. Không sửa
`~/.oneinvest/cloud.env` mà sync đang đọc. Lượt dựng nạp tệp này: `set -a; . ~/.oneinvest/anh-cong-khai.env; set +a`.

### 1. Lệnh áp

```bash
node _acceptance/anh-tin-chay-that-qua-api/ap-cloud/buoc-2.mjs ap --da-co-loi-manh
```

Thứ tự: đọc cloud chỉ đọc + ảnh chụp → dừng nếu đã có thùng `anh-tin`, RLS `storage.objects` tắt, hay có chính sách Storage nào →
ghi tệp khoá (bỏ qua nếu tệp đã có) → `POST /storage/v1/bucket`. Thiếu cờ thì thoát 2, không gọi gì.

### 2. Số chạy thử

Theo lời giao của giám sát, chạy thử bước này là đọc chỉ đọc, không ghi thử lên cloud (Storage không có bản dựng tại máy để chạy
ROLLBACK như bước 1).

| Mục | Số đo 16/12 04:04Z (`do-truoc`, giao dịch READ ONLY) |
|---|---|
| Thùng hiện có | 0 |
| Tệp trong Storage | 0 |
| RLS `storage.objects` / `storage.buckets` | bật / bật |
| Chính sách Storage | 0 |
| Quyền bảng của anon trên `storage.objects` | DELETE, INSERT, SELECT, UPDATE (RLS chặn vì 0 chính sách) |
| Trigger Storage | 11, gồm hai trigger chặn ghi và xoá thẳng bằng SQL nói trên |
| Kết luận `do-truoc` | thoát 0: «áp được: chưa có thùng anh-tin, RLS bật, 0 chính sách Storage» |

Test thuần `buoc-2.test.mjs` 4/4: kỳ vọng thùng (9 chỗ phá, mỗi chỗ gọi đúng tên khoá), rào trước áp, tệp khoá, đường lệnh (thiếu
lời → 2 và 0 lời gọi; có thùng hay có chính sách → dừng trước khi lấy khoá; ca dương đúng thứ tự; khoá không lọt ra log). Phá thử
rào «đã có thùng» → 2 ca đỏ; trả nguyên → 4/4.

### 3. Sao lưu trước

Ảnh chụp danh sách thùng, chính sách, trigger Storage: `~/onehub-backups/cloud/truoc-pb40-buoc2-20261216T040411Z.json`; lệnh áp
chụp lại ngay trước khi ghi (`truoc-pb40-buoc2-ap-<UTC>.json`). Không có dữ liệu Storage nào để sao lưu (0 thùng, 0 tệp).

### 4. Cách lùi

```bash
node _acceptance/anh-tin-chay-that-qua-api/ap-cloud/buoc-2.mjs lui --da-co-loi-manh
```

Làm rỗng thùng (`POST /storage/v1/bucket/anh-tin/empty`), xoá thùng (`DELETE /storage/v1/bucket/anh-tin`), xoá tệp khoá. Trước
bước 3b thùng rỗng nên lùi không mất gì. Sau 3b, lùi làm mọi URL ảnh trả 404 (data-api vẫn chạy, chỉ thiếu ảnh) — khi đó lùi bước 5
trước. Lùi cũng cần lời riêng.

### 5. Lệnh kiểm sau

```bash
node _acceptance/anh-tin-chay-that-qua-api/ap-cloud/buoc-2.mjs kiem-sau
```

Bảy ca: thùng đúng bốn khoá (public, chỉ webp, trần 512 KiB, rỗng) và Storage vẫn 0 chính sách; tệp khoá quyền 600 đủ ba biến; đẩy
tệp thử bằng **chính bộ đẩy của bước 3** (`taoDich` đích `supabase`); đọc ẩn danh tệp thử 200 `image/webp`; ghi bằng khoá anon bị
từ chối và không để lại tệp; tệp `image/png` bị từ chối kể cả bằng khoá ghi; xoá tệp thử, thùng rỗng lại.

**Rủi ro đã biết:** bộ đẩy của AC1 chỉ gửi `Authorization: Bearer`, không gửi `apikey`. Nếu cổng Supabase đòi `apikey` thì ca đẩy
tệp thử đỏ: dừng, báo, không tự sửa — thêm header vào `pipeline/lib/day-anh.mjs` là việc mã riêng, giám sát xếp thứ tự.

### Số thật sau áp

Lời: Mạnh gõ ở phiên giữ việc, 16/12, nguyên văn «Duyệt bước 2 PB40: tạo thùng anh-tin công khai, máy lấy khoá ghi qua Management API
vào tệp riêng trên Mac mini».

| Mục | Chạy thử (đọc chỉ đọc + test thuần) | Cloud thật sau áp |
|---|---|---|
| Lệnh áp | — | `buoc-2.mjs ap --da-co-loi-manh` thoát 0, 05:00:11Z → 05:00:13Z |
| Sao lưu trước | ảnh chụp 04:04Z: 0 thùng, 0 tệp | `~/onehub-backups/cloud/truoc-pb40-buoc2-ap-20261216T050012Z.json` |
| Tệp khoá | — | `~/.oneinvest/anh-cong-khai.env`, quyền 600, đủ ba biến; khoá không in |
| Thùng | chưa có | `anh-tin`, public, chỉ `image/webp`, trần 524288 byte, rỗng |
| RLS, chính sách Storage | bật, 0 | bật, 0 |
| Đẩy tệp thử bằng bộ đẩy của bước 3 | — | đạt (rủi ro thiếu header `apikey` đã loại) |
| Đọc ẩn danh | — | 200 `image/webp` |
| Ghi bằng khoá anon | — | 400, không để lại tệp |
| Tệp `image/png` bằng khoá ghi | — | 400 |
| Xoá tệp thử | — | xoá 200; đường công khai còn trả bản đệm CDN, hết sau 65 giây |
| `kiem-sau` | test thuần 4/4 | đạt 8/8 (thoát 0, 05:02:55Z) |

Hai sửa lệnh kiểm trong lượt này, không đổi thùng: (1) worktree không có `pipeline/node_modules`, lệnh mượn `sharp` của checkout
chính; (2) lượt đầu đỏ ca «xoá rồi đọc lại» vì đọc ngay sau khi xoá, CDN còn bản đệm (đo tay: 05:01:11Z còn HIT, 05:01:41Z đã 400).
Ca ấy nay đọc lại mỗi 10 giây, tối đa 120 giây, và ghi số giây.

**Phát hiện cho hàng AC3 `xet-lai-anh-roi-tin`:** ảnh đã xoá khỏi thùng còn đọc được qua CDN khoảng một phút, và bộ đẩy đặt
`Cache-Control: max-age=31536000` nên trình duyệt hay bộ đệm phía khách có thể giữ lâu hơn. Gỡ một ảnh lỡ công khai không tức thì.

## Bước 3a — lô thử đo giá (kế hoạch, lời riêng)

| Mục | Kế hoạch |
|---|---|
| Lệnh | `node pipeline/anh-cong-khai.mjs --ban-chep --mau 200 --hat 20261216 --nguon S03 --dich thu-muc --model haiku` |
| Ở đâu | Mac mini, dưới khoá s4 của đợt (xin qua lõi đợt; khoá đang do một hàng khác giữ tới khoảng 06:06Z 16/12, nên chờ lượt) |
| Ghi gì | DB lượt bản chép (`db/db-thu.sh`), thư mục ảnh tại máy. Không DB chung, không thùng, không cloud |
| Cỡ lô | 200 tin S03 có ảnh, hạt mới `20261216` (khác hạt E8 để có mẫu mới) |
| Model | Haiku 5.5 qua Vercel AI Gateway (`anthropic/claude-haiku-5.5`), đúng model của lượt E8 |
| Ước tiền | Giá niêm yết 0,10 USD / triệu token vào, 0,50 USD / triệu token ra. Mỗi lời gọi một ảnh 480 px (khoảng 230 token) + lời hỏi, tối đa 200 token ra → dưới 0,0003 USD mỗi lời gọi. Lượt E8 gọi đúng 1 lời mỗi tin → khoảng 0,05 USD; tệ nhất 3 lời mỗi tin → khoảng 0,15 USD |
| Trần lô thử đề xuất | **1 USD** (gấp khoảng 6 lần mức tệ nhất, phủ phí gateway) |
| Nguồn số thật | Sổ `ai_calls` của DB lượt (`viec = 'cong-anh-cong-khai'`: token vào, ra, độ trễ) × đơn giá `ai_model_prices`; đối chiếu báo cáo Gateway cùng khung giờ. Không chép tay |
| Ra hồ sơ | số tin, số lời gọi, chi phí thật và chi phí mỗi tin, thời gian mỗi lời gọi, tỉ lệ công khai từng ô S03 (bán, thuê ngắn hạn), phân bố lý do loại; đề xuất trần lượt đủ = chi phí mỗi tin × số tin S03 có ảnh chưa xét × 1,25 |

**Cỡ lượt đủ (để hình dung, chưa xin).** Cloud có 14.086 tin S03 (8.023 thuê ngắn hạn, 6.063 bán; đọc chỉ đọc 16/12) — trần trên
của số tin có ảnh. Theo giá trên, lượt đủ khoảng 3,5 USD nếu 1 lời mỗi tin, tối đa khoảng 11 USD nếu 3 lời mỗi tin. Số chính xác
ra từ lô thử.

**Lưu ý về tỉ lệ.** Lượt E8 (05/12) chỉ 21% tin công khai vì 158/200 tin rơi vào `loi_model` (khuôn trả lời của cổng ảnh — hàng AC5
`khuon-tra-loi-cong-anh`, ngoài phạm vi PB40). Chưa sửa AC5 thì lô thử nhiều khả năng ra tỉ lệ tương tự, và tin `loi_model` sẽ bị
gọi lại ở lượt sau (tốn thêm cỡ cùng mức). Lô thử vẫn đáng chạy: rẻ, và cho số giá cùng tỉ lệ hiện tại làm mốc.

### Số thật lô thử 3a

Lời: Mạnh gõ ở phiên giữ việc, 16/12, nguyên văn «Duyệt bước 3a PB40: lô thử 200 tin S03 bằng Haiku, trần 1 USD». Khoá s4 cấp cho
dãy P2 (đơn mang hồ sơ này), nhả sau lượt. Lệnh: `node --env-file=<gốc kho>/.env pipeline/anh-cong-khai.mjs --ban-chep --mau 200
--hat 20261216 --nguon S03 --dich thu-muc --model haiku`, bọc `giu-nhip.mjs`, thoát 0, 06:59:26Z → 07:09:26Z. DB lượt
`oneinvest_suite_act_mau` (bản chép), ảnh ra thư mục tại máy; DB chung, thùng, cloud không đổi.

| Mục | Kế hoạch | Số thật |
|---|---|---|
| Tin | 200 S03, hạt 20261216 | 200 |
| Lời gọi model | 200–600 | 200 (một lời mỗi tin), 200 trả về không lỗi gọi |
| Token vào / ra | ~1.000–1.500 / ≤200 mỗi lời | tổng 104.379 / 39.415; trung bình 522 / 197 mỗi lời |
| Chi phí (giá niêm yết 0,10 / 0,50 USD mỗi triệu token) | 0,05–0,15 USD, trần 1 USD | **0,030 USD**, tức 0,00015 USD mỗi tin |
| Chi phí theo bảng đơn giá `ai_model_prices` | — | không tính được: bảng không có dòng cho `gateway:anthropic/claude-haiku-5.5` |
| Đối chiếu báo cáo Gateway | có | chưa làm (trang Gateway cần đăng nhập của anh) |
| Thời gian mỗi lời gọi | — | trung vị 2,06 s, phân vị 90 là 2,34 s; cả lượt 8 phút cho 200 lời gọi |
| Công khai | khoảng 21% như E8 | 35/200 = **17,5%** |
| Loại | — | `loi_model` 164, `lo_nguon` 1, `giay_to` 0 |
| Trang soát | — | 200 mục, số mỗi nhóm khớp số in; công khai khớp ba nguồn đếm (35) |

**Gốc của `loi_model` (hàng AC5).** 167/200 câu trả lời chạm đúng trần 200 token ra (`maxOutputTokens: 200` trong
`agent/src/agents/cong-anh.ts`), sát số 164 tin `loi_model`: câu trả lời bị cắt nên sai khuôn. Haiku 5.5 bật suy nghĩ mặc định, và
SDK báo `temperature` không được hỗ trợ, bị bỏ qua. Sổ `ai_calls` không nối lời gọi với tin, nên khớp 167↔164 là theo số đếm, chưa
theo từng dòng. Sửa là việc mã của hàng AC5 `khuon-tra-loi-cong-anh`, ngoài PB40; giám sát xếp thứ tự.

**Đề xuất trần bước 3b.** Chi phí mỗi tin 0,00015 USD × 14.086 tin S03 trên cloud (cận trên của số tin có ảnh chưa xét) × 1,25 =
2,65 USD; đề xuất **trần 3 USD**. Máy khuyên chờ AC5 sửa trước khi chạy 3b: chạy ngay thì khoảng 82% tin rơi `loi_model`, chỉ
khoảng 2.500 tin có ảnh công khai, và lượt sau gọi lại các tin ấy (tốn thêm cỡ 2 USD). Sau khi AC5 sửa, token ra mỗi lời có thể đổi:
chạy lại một lô thử nhỏ để đo lại trước khi xin lời 3b.

### Số thật lô thử 3a lần hai (sau AC5)

AC5 `khuon-tra-loi-cong-anh` (#787) và AC6 `doc-json-khoa-khong-nhay` (#791) đã gộp; nhánh lấy main bằng merge (44df159e8). Lô chạy
lại theo lời 3a (trần 1 USD) và lời «Theo khuyến nghị, chờ AC5 sửa trước» (khuyến nghị kèm: sửa xong chạy lại một lô thử nhỏ). Khoá s4
cấp cho P2 lúc 01:26:44Z, nhả sau lượt. Lệnh như lần một, hạt mới `20261218`; nhật ký
`~/.local/share/onehub/cham/pb40-3a2-20261218T012644Z.log`. Cửa sổ lượt ở `luot-3a.json`; trần đã ký ở `tran.json`.

| Mục | Lần một (16/12, trần ra 200) | Lần hai (18/12, sau AC5) |
|---|---|---|
| Tin | 200 | 200 |
| Lời gọi model | 200 | 226 (225 tin cần ảnh thứ hai, thứ ba; 1 ảnh dùng lại theo nội dung) |
| Token vào / ra | 104.379 / 39.415 | 130.922 / 9.827; trung bình ra 43, tối đa 102, 0 lời chạm trần 1024 |
| Chi phí (giá niêm yết) | 0,030 USD | **0,018 USD** — `buoc-3.mjs chi-phi` thoát 0 (đọc sổ `ai_calls` của DB lượt) |
| Chi phí mỗi tin | 0,00015 USD | **0,00009 USD** |
| Thời gian mỗi lời gọi | trung vị 2,06 s | trung vị 1,30 s, phân vị 90 là 1,68 s; cả lượt 6,5 phút |
| Công khai | 35/200 = 17,5% | **151/200 = 75,5%** |
| Theo ô S03 | — | thuê (`rent_lt`) 92/113 = **81,4%** · bán (`sale`) 59/87 = **67,8%** |
| Loại (theo tin) | `loi_model` 164, `lo_nguon` 1 | `lo_nguon` 46, `giay_to` 2, `qua_nho` 1, `loi_model` 0; 7 tin hết ba ảnh |
| Model gắn (theo ảnh) | giay_to 0 · lo_nguon 1 | giay_to 4 · lo_nguon 72 |
| Trang soát | 200 mục, khớp | 200 mục, số mỗi nhóm khớp số in; công khai khớp ba nguồn đếm (151) |

Ghi chú nhãn: ô thuê của S03 là `rent_lt` (thuê dài hạn, `CONTEXT.md`). Chữ «thuê ngắn hạn» ở AC-4 và trong các báo cáo trước của
phiên này là nhầm nhãn; số không đổi. Lệnh đo đếm 225 lời gọi ở lần chạy đầu vì giờ cuối cửa sổ bị cắt phần lẻ của giây (lời gọi cuối
01:35:08.070); `luot-3a.json` đã đặt giờ cuối 01:35:09Z, lượt chấm chạy lại.

### Năm thứ của bước 3a (điền sau S4 vòng 2, theo đúng những gì đã xảy ra)

| Thứ | Bước 3a |
|---|---|
| Lệnh áp | `node --env-file=<gốc kho>/.env pipeline/anh-cong-khai.mjs --ban-chep --mau 200 --hat <hạt> --nguon S03 --dich thu-muc --model haiku`, bọc `giu-nhip.mjs`, dưới khoá s4 (hai lần ở trên) |
| Số chạy thử | chính lô thử là phép chạy thử của bước 3b; số kế hoạch cạnh số thật ở hai bảng trên |
| Sao lưu trước | **không có, vì** lô thử không ghi vào chỗ nào cần giữ: nó ghi DB lượt bản chép (`db/db-thu.sh`, lần một `oneinvest_suite_act_mau`) và thư mục ảnh tại máy dưới `~/onehub-anh-cong-khai/`; DB chung máy thu, thùng `anh-tin` và cloud không bị chạm, nên không có trạng thái nào phải chụp trước |
| Cách lùi | không có dữ liệu chung để lùi. Dọn được: xoá thư mục ảnh của lô thử dưới `~/onehub-anh-cong-khai/` (lần một `mau-3a-20261216/`); DB lượt bản chép giữ theo lệ của kho (không xoá DB `suite_mau`). Tiền model đã chi (0,030 + 0,018 USD) không lùi được |
| Lệnh kiểm sau | `node _acceptance/anh-tin-chay-that-qua-api/ap-cloud/buoc-3.mjs chi-phi` (E11; lần hai thoát 0, 0,018 USD ≤ trần 1 USD) và trang soát 200 mục (số mỗi nhóm khớp số in, công khai khớp ba nguồn đếm). Không có lệnh riêng kiểm «DB chung, thùng, cloud không đổi»; bằng chứng gián tiếp là bản sao lưu trước 3b (18/12 06:26Z): `media_public` máy thu 0 dòng, `media_anh_kiem` 0 dòng, thùng 0 tệp — sau cả hai lô thử |

## Bước 3b — lượt đủ ảnh công khai S03 (lời này phủ luôn bước 4)

**Tin chưa xét trên DB chung** (đọc chỉ đọc 18/12 dưới s4): 10.484 tin S03 sống có ảnh, chưa có ảnh công khai — thuê 5.877, bán 4.607.

**Trần.** Công thức AC-4: 0,00009 USD × 10.484 × 1,25 = **1,18 USD**. Đề xuất **trần 1,5 USD**: lệnh dừng TRƯỚC khi lô kế có thể vượt
trần, nên trần sát công thức dễ cắt lượt ở vài lô cuối nếu mẫu lệch; phần dư 0,3 USD là đệm, không phải ước. Ước thật: khoảng 0,95 USD.

**Thời gian.** 6,5 phút cho 200 tin → khoảng **5,7 giờ** cho 10.484 tin (mỗi lời gọi chạy một tiến trình con của runner agent).

**Chia khe (giám sát chốt 18/12).** Nhiều khe, mỗi khe `--toi-da-lo 6` (3.000 tin, khoảng 1,6 giờ); mỗi khe xin s4 riêng, nhả ngay khi
xong để bước áp của hàng khác chen vào; giữa hai khe, hàng xin s4 trống thì xin khe kế luôn. Khe sau tự nối từ con trỏ trong
`luot-3b.json` (cùng `run_id`, cửa sổ tiền tính từ giờ đầu khe một). **Rào ổ:** ổ colima chứa DB máy thu còn khoảng 20 GB (đo 18/12:
`df` trong container `one-invest-db`, 20,9 GB trống). Trước mỗi lô lệnh đọc chỗ trống và ghi vào `luot-3b.json` (`o_trong_gb`); dưới
8 GB, hay không đọc được, thì dừng ở ranh giới lô (thoát 4), không bắt đầu lô mới.

### 1. Lệnh áp

```bash
set -a; . ~/.oneinvest/anh-cong-khai.env; set +a
DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest \
  node <gói dieu-phoi>/scripts/giu-nhip.mjs -- \
  node --env-file=<gốc kho>/.env _acceptance/anh-tin-chay-that-qua-api/ap-cloud/buoc-3.mjs chay --da-co-loi-manh --lo 500 [--toi-da-lo 6]
```

Mac mini, dưới khoá s4. Trước khi chạy, máy ghi dòng trần 3b vào `tran.json` với lời nguyên văn của Mạnh; thiếu dòng ấy lệnh thoát 2
không chạm gì. Lệnh gọi đúng hàm dựng của AC1 (`dungAnhCongKhai`, nguồn S03, đích `supabase`, model haiku) theo lô 500 tin, mỗi lô
một giao dịch; sau mỗi lô đọc tiền thật từ `ai_calls` của DB chung từ giờ đầu lượt và dừng khi lô kế có thể vượt trần (thoát 3) hay
đã vượt (thoát 1); ổ dưới 8 GB → thoát 4. Lô lỗi → lùi giao dịch của lô, con trỏ không đi, thoát 1. Rào trước: thiếu lời, DATABASE_URL không phải
`oneinvest`, thiếu khoá Gateway → thoát 2.

### 2. Số chạy thử

Lô thử lần hai ở trên: cùng hàm dựng, cùng model, cùng nguồn, trên bản chép DB máy thu, chỉ khác đích (`thu-muc` thay `supabase`) và
cỡ lô. Đích `supabase` đã chạy thật ở kiểm sau bước 2 (đẩy tệp thử bằng chính bộ đẩy này, đạt). Test thuần `buoc-3.test.mjs` 10/10
(trần, quyết dừng, theo lô, nối tiếp, lô lỗi, đo chi phí, tờ ghép, rào ổ); phá thử rào «dừng trước trần» → 2 ca đỏ, rào ổ → 1 ca đỏ; trả nguyên → xanh.

### 3. Sao lưu trước

```bash
docker exec -e PGPASSWORD=oneinvest one-invest-db pg_dump -U oneinvest -h localhost -d oneinvest -Fc -t media_public -t media_anh_kiem > ~/onehub-backups/maythu/truoc-pb40-3b-<UTC>.dump
node _acceptance/anh-tin-chay-that-qua-api/ap-cloud/buoc-2.mjs do-truoc   # ảnh chụp thùng: kỳ vọng 0 tệp
```

### 4. Cách lùi (cần lời riêng — xoá dữ liệu)

Dừng giữa lượt: ngắt tiến trình; lô đang chạy lùi giao dịch, các lô đã xong giữ nguyên. Lùi trọn: (a) khôi phục hai bảng trên DB chung
từ bản sao lưu (`pg_restore --clean -t media_public -t media_anh_kiem`); (b) làm rỗng thùng (`POST /storage/v1/bucket/anh-tin/empty`,
đường của `buoc-2.mjs lui` mà không xoá thùng) — trước 3b thùng rỗng nên làm rỗng là lùi trọn; (c) lượt sync kế chép bảng đã khôi phục
lên cloud. Ảnh đã xoá còn đọc được qua CDN khoảng một phút (đo ở bước 2). Bước 5 chưa làm thì data-api chưa trả URL ảnh nào.

### 5. Lệnh kiểm sau

| Kiểm | Lệnh | Đạt khi |
|---|---|---|
| E5 — ảnh công khai máy thu | `node pipeline/scripts/do-anh-cong-khai.mjs` (dưới s4) | thoát 0; chuỗi mang host nguồn 0; `object_key` đúng khuôn bằng số dòng; thuê ≥ 79,4%, bán ≥ 65,8% (lô thử − 2 điểm) — lệch thì dừng, báo, không tự sửa |
| E11 — chi phí | `node _acceptance/anh-tin-chay-that-qua-api/ap-cloud/buoc-3.mjs chi-phi` | thoát 0; chi phí 3a và 3b ≤ trần đã ký |
| AC-5 — tờ ghép | `node _acceptance/anh-tin-chay-that-qua-api/ap-cloud/buoc-3.mjs to-ghep --hat 20261218` | 30 ảnh công khai lấy theo hạt: 0 giấy tờ, hợp đồng, 0 ảnh lộ tên nguồn |
| E6 — bước 4, sync | `node _acceptance/anh-tin-chay-that-qua-api/ap-cloud/buoc-4.mjs kiem-sau` (sau lượt sync đầu tiên bắt đầu sau lượt đủ) | sync xong ≤ 15 phút sau lượt đủ, leak gate PASS; số dòng cloud = máy thu (tin sống); khoá đúng khuôn; 0 ô mang host nguồn (host đọc lúc chạy, không in). Test thuần `buoc-4.test.mjs` 3/3, phá thử rào host → 2 đỏ |

### Số thật sau áp

**Dừng sau khe 3 (18/12), chờ lời Mạnh** — ô thuê dưới ngưỡng, đúng câu «lệch thì dừng, báo, không tự sửa»; giám sát chọn dừng, không
xin khe 4. Thẻ: `the-buoc-3b-lech.html`.

| Mục | Số thật | Số chạy thử (lô thử sau AC5) |
|---|---|---|
| Sao lưu trước | `truoc-pb40-3b-20261218T062616Z.dump`: `media_public` 0, `media_anh_kiem` 0; thùng 0 tệp | — |
| Khe 1 · 2 · 3 | 06:26–08:01Z · 08:10–09:39Z · 09:40–11:01Z, mỗi khe 6 lô × 500 tin, mã 0 | 200 tin, 8 phút 25 giây |
| Tin đã đi qua | 9.000 (18 lô); 0 lỗi model, 0 lỗi đẩy | 200; 0 lỗi model |
| Có ảnh công khai (máy thu = thùng) | 6.601 dòng, khoá đúng khuôn 6.601, chuỗi mang host nguồn 0 | 151 |
| E5 ô thuê (công khai / đã xét) | 3.687 / 4.805 = **76,7%** — dưới ngưỡng 79,4% | 92 / 113 = 81,4% (95%: 73,3–87,5%) |
| E5 ô bán | 2.914 / 3.811 = 76,5% — đạt ngưỡng 65,8% | 59 / 87 = 67,8% (95%: 57,4–76,7%) |
| Ảnh loại (thuê · bán) | lộ dấu nguồn 1.769 · 1.320; giấy tờ 29 · 246; quá nhỏ 1 · 26 | lộ dấu nguồn 72 ảnh |
| E11 chi phí 3b | 8.728 lời gọi · 0,7009 USD ≤ trần 1,5 (thoát 0) | 226 lời gọi · 0,0180 USD |
| Ổ DB còn trống | 51,4 GB ở lô cuối (sàn 8 GB) | — |
| Còn lại sau con trỏ | 1.647 tin (thuê 924, bán 723); ước 0,14 USD, khoảng 55 phút | — |

Đạt ngưỡng ô thuê cần 862/924 tin thuê còn lại ra ảnh (93%) — chạy nốt không gỡ được lệch.

**Chạy nốt (18/12, lời Mạnh «Chạy nốt bước 3b PB40: nhận ô thuê khoảng 77% dưới ngưỡng 79,4%, xét nốt 1.647 tin, trần 1,5 USD giữ
nguyên»; sổ quyết định dòng 13).** Khe 4 15:32Z → 16:17Z: 4 lô (500, 500, 500, 150 tin), 1.222 công khai, 0 lỗi, «hết tin».

| Kiểm sau trọn lượt | Số thật | Đạt |
|---|---|---|
| E5 (16:18Z, dưới s4, thoát 0) | thuê 4.366 / 5.678 = 76,9%; bán 3.457 / 4.512 = 76,6%; `media_public` 7.823 dòng, khoá đúng khuôn 7.823, host nguồn 0 | bán đạt; thuê dưới 79,4%, Mạnh đã nhận |
| E11 chi phí (thoát 0) | 3b: 10.160 lời gọi · 0,8164 USD ≤ 1,5; 3a: 226 · 0,0180 ≤ 1 | đạt |
| AC-5 tờ ghép `--hat 20261218` (30 ảnh, tải 30/30 `200 image/webp` từ thùng công khai) | 0 giấy tờ, hợp đồng; 0 ảnh lộ tên nguồn; 1 ảnh in sẵn SĐT người bán (tầng C, nhưng không qua nút «Xem số») | đạt — điểm SĐT trình Mạnh ở Cổng Bằng chứng |
| E6 bước 4 `buoc-4.mjs kiem-sau` (thoát 1) | sync 20261218163113 bắt đầu 16:31:13Z, xong 16:41:36Z, leak gate PASS; cloud 7.823 = máy thu 7.823; soát 71 host nguồn: 0 | dữ liệu đạt; **giờ đỏ 23,7 phút > 15** — nhịp sync launchd 30 phút, mỗi lượt khoảng 10 phút, nên trần 15 phút chỉ đạt khi lượt đủ xong ngay trước một lượt sync |
Lần khởi khe 1 đầu (06:24Z) dừng ở bước sao lưu (`pg_dump` qua socket bị từ chối xác thực peer), không lô nào chạy; sửa sang TCP như
`scripts/migrate-export.sh`.

## Bước 4 — sync chép `media_public` lên cloud (gộp vào lời 3b)

Bước 4 không có lệnh áp riêng: sau bước 1, sync theo lịch launchd tự chép mọi dòng `media_public` lên cloud, nên lời 3b phủ nó (Hỏi-2,
sổ dòng 9). Năm thứ:

| Thứ | Nội dung |
|---|---|
| Lệnh áp | không có — sync launchd hiện có (mỗi 30 phút, mỗi lượt khoảng 10 phút) chép sau lượt 3b; PB40 không sửa mã sync (làn DN4) |
| Số chạy thử | kỳ vọng: cloud = máy thu 7.823 dòng thuộc tin sống, khoá đúng khuôn, 0 host nguồn, leak gate PASS, ≤ 15 phút sau giờ cuối 3b |
| Sao lưu trước | bản dump máy thu `truoc-pb40-3b-20261218T062616Z.dump` (bảng rỗng trước 3b); cloud chỉ thêm dòng, chép lại được từ máy thu |
| Cách lùi | xoá dòng `media_public` trên máy thu, lượt sync kế xoá theo; cần lời riêng (xoá dữ liệu) — xem bước 3b mục 4 |
| Lệnh kiểm sau | `node _acceptance/anh-tin-chay-that-qua-api/ap-cloud/buoc-4.mjs kiem-sau` — số thật ở bảng số thật bước 3b (dòng E6): dữ liệu đạt, giờ đỏ 23,7 phút; Mạnh nhận cận khoảng 40 phút là hạn chế (sổ dòng 14) |

Chiều đỏ với host THẬT (AC-6, AC-8 — phát hiện S4 vòng 1): `DATABASE_URL=<DB máy thu> node _acceptance/anh-tin-chay-that-qua-api/ap-cloud/buoc-4.mjs cay-thu`,
chỉ đọc (một giao dịch READ ONLY), dưới khoá s4, 19/12 05:55Z. Host đọc lúc chạy từ `media.media_url` máy thu, không viết tay, không
in và không ghi ra tệp nào (tên miền nguồn là tầng A); lệnh chỉ in số: 71 host thật, 144 chuỗi dò (host và nhãn riêng) · 7.823 dòng
`media_public` thật: báo nhầm bước 4 = 0, bước 6 = 0 · cấy 574 chỗ (mỗi host vào bốn cột và vào mediaUrl, mỗi nhãn vào hai cột chữ
và vào tên tệp ảnh), bắt 574. Lệnh cần DB máy thu nên không chạy trong làn chấm M5; làn chạy chiều đỏ của nó bằng máy thu giả (E14).

## Bước 5 — số thật sau áp (19/12)

Lời Mạnh ở phiên PB40 (sổ quyết định dòng 14–16): «PB40: câu 1 nhận đồng bộ khoảng 40 phút là hạn chế đã biết; câu 2 (b) chấp nhận
ảnh có số điện thoại, ghi hạn chế; câu 3 Duyệt bước 5 PB40: đặt MEDIA_PUBLIC_BASE_URL trên project vnre-data-api và triển khai lại».
Thẻ: `the-buoc-4-5.html`.

Chạy thử cạnh số thật (chạy thử là điều thẻ `the-buoc-4-5.html` và mục kế hoạch hứa trước khi áp):

| Mục | Chạy thử | Thật |
|---|---|---|
| Biến trước khi đặt | 4 tên, chưa có `MEDIA_PUBLIC_BASE_URL` | 4 tên, chưa có |
| Biến sau khi đặt | 5 tên, có `MEDIA_PUBLIC_BASE_URL` (Production) | 5 tên, có |
| Mã chạy | dựng lại đúng bản 0.2.0 đang gắn vnre.io, không mã mới | bản mới Ready 00:10:25Z, dựng từ cùng mã 0.2.0 |
| `kiem-ban-chay.sh` | thoát 0: `/health` 200 version 0.2.0, đường dữ liệu không khoá 401 | thoát 0; `/v1/listings` không khoá cũng 401 |
| Giá trị qua `goc()` | chấp nhận | chấp nhận; URL dựng cùng host |

| Mục | Số thật |
|---|---|
| Trước khi đặt | ảnh chụp tên biến production (không giá trị) `~/onehub-backups/cloud/truoc-pb40-buoc5-20261219T000920Z.json`: 4 tên, chưa có `MEDIA_PUBLIC_BASE_URL`; bản gắn vnre.io dựng 15/12 02:49Z từ kho công khai `2aca8a988f0a` (VNRE Data API 0.2.0), đã có `soAnh` đọc `media_public` |
| Giá trị | gốc https của thùng `anh-tin` (`…/storage/v1/object/public/anh-tin/`), qua luật `goc()` (https, không query, kết thúc `/`); URL dựng cùng host; ảnh mẫu của tờ ghép mang đúng gốc này, trả `200 image/webp` |
| Lệnh áp | `vercel env add MEDIA_PUBLIC_BASE_URL production --project vnre-data-api` (giá trị qua stdin) lúc 00:09:54Z → `vercel redeploy <bản gắn vnre.io> --target production` — dựng lại đúng mã đang chạy, không mã mới |
| Sau áp | danh sách biến 5 tên, có `MEDIA_PUBLIC_BASE_URL` (Production); bản mới Ready 00:10:25Z, gắn vnre.io và www.vnre.io |
| Kiểm bản chạy | `bash data-api/scripts/kiem-ban-chay.sh https://vnre.io 0.2.0`: `/health` 200 version 0.2.0 · `/v1/markets` không khoá 401 (thoát 0); `/v1/listings` không khoá 401 |
| Cách lùi | `vercel rollback <bản dựng 15/12>` (không dựng lại), hoặc `vercel env rm MEDIA_PUBLIC_BASE_URL production --project vnre-data-api` rồi triển khai lại; không đụng dữ liệu |
| Chưa đo | API trả `media` khác null bằng khoá thật — AC-8, bước 6, cần lời riêng |

### Tờ ghép E12 — căn cứ cho người chấm

`evidence/mau-anh-cong-khai.png` là tờ ghép 30 ảnh công khai của lượt đủ (hạt `20261218`), chụp lại 19/12; dòng kết luận soát sẵn của
tờ đã bỏ trước khi chụp để người chấm tự đếm. Ô 25 in sẵn số điện thoại người bán ở dải trên cùng: dải ấy đã phủ đen trên ảnh chứng
(theo lệ che ảnh chứng trên kho công khai). Số điện thoại người bán trên tin rao là tầng C (AGENTS.md luật 6, sửa đổi 23/10), và Mạnh
đã chấp nhận ảnh thu nhỏ có in số người bán đi ra API là hạn chế đã biết (lời bước 5 câu 2 (b), sổ dòng 15) — đây không phải giấy tờ
cũng không phải tên nguồn. Theo luật 6, «tên nguồn» là tên hay tên miền, logo của trang rao (tầng A); tên dự án do chủ đầu tư công bố
(vd chữ in trên ảnh quảng cáo căn) là thông tin công khai (luật 5, sửa đổi 08/11), nhãn chất lượng ảnh như «HD» và chữ quảng cáo của
người đăng không phải tên nguồn.

Hạn chế đã biết ghi ở bước này (Mạnh nhận 19/12): đồng bộ ảnh lên cloud chậm tới khoảng 40 phút; khoảng 3,3% ảnh công khai (95%:
1,3–8,3%, mẫu 4/120) in sẵn số điện thoại người bán và đi cho mọi lớp khoá, ngoài hạn mức liên hệ.

## Bước 6 — đo ảnh qua API bằng khoá thật (kế hoạch, lời riêng)

Lời cần: «Duyệt bước 6 PB40: cấp một khoá nội bộ L0–L2 hạn 7 ngày, đo ảnh qua /v1/listings trên vnre.io, đo xong thu hồi khoá».
Lệnh: `ap-cloud/buoc-6.mjs` (test thuần `buoc-6.test.mjs`, 7/7; phá thử ba chốt — host nguồn, lệch kỳ vọng, ảnh không webp — đều đỏ).

| Thứ | Nội dung |
|---|---|
| Lệnh áp (ghi cloud) | `node _acceptance/anh-tin-chay-that-qua-api/ap-cloud/buoc-6.mjs cap-khoa --da-co-loi-manh --by <thư điện tử Mạnh>` — gọi `data-api/scripts/tao-khoa.ts` của checkout chính qua pooler phiên: một khách nội bộ, thoả thuận L0,L1,L2, trần 200 lời gọi/ngày, 0 tin có liên hệ, hết hạn sau 7 ngày. Khoá thô từ stdout vào `~/.oneinvest/pb40-do-api.key` (600), không in; mã khách, thoả thuận, khoá ghi vào `luot-6.json` |
| Lệnh đo (chỉ đọc, dưới s4) | `node …/buoc-6.mjs do` — 1 lời gọi `/v1/me` + 8 trang × 200 tin mỗi ô (sale, rent_lt), vị trí rải theo hạt `pb40-buoc6` trên tổng tin hiển thị đọc từ cloud = 17 lời gọi API; kỳ vọng tính trên CÙNG các tin S03 ấy (dòng `media_public` trên cloud); soát mediaUrl theo gốc thùng và host nguồn đọc lúc chạy từ máy thu; 20 URL mẫu phải 200 `image/webp`. Số ghi vào `luot-6.json` |
| Số chạy thử | Cloud 19/12: bán 91.572 tin hiển thị, S03 6.477, có ảnh 3.391 (52,4%); thuê 137.197, S03 8.443, có ảnh 4.233 (50,1%). Mẫu 1.600 tin mỗi ô dự kiến ~113 S03 / ~59 có ảnh (bán), ~98 / ~49 (thuê). Đạt: > 0 tin có ảnh, lệch API − kỳ vọng ≤ 5 điểm mỗi ô, 0 URL sai gốc hay mang host nguồn, tin không phải S03 không có ảnh, 20/20 webp |
| Sao lưu trước | Không có dữ liệu bị sửa: cấp khoá chỉ thêm ba dòng; `luot-6.json` giữ mã để thu hồi |
| Cách lùi | `node …/buoc-6.mjs thu-hoi --da-co-loi-manh` — `revoked_at` cho khoá, khách `disabled`, xoá tệp khoá; quên thì khoá tự hết hạn sau 7 ngày. Đo đỏ → lùi ảnh trên vnre.io theo cách lùi của bước 5 |
| Lệnh kiểm sau | `luot-6.json` có `do.loi = 0` và `thu_hoi.thu_hoi = true`; `/v1/me` bằng khoá đã thu hồi trả 401 |

Lối khác (không ghi cloud): Mạnh tự đặt khoá nội bộ đang có vào biến `VNRE_API_KEY` rồi chạy `do`; khoá ấy có L3 nên phản hồi chở liên
hệ người bán vào bộ nhớ lượt đo (lệnh không in, không lưu). Máy khuyên khoá mới L0–L2.

### Bước 6 — số thật (19/12, lời Mạnh sổ dòng 17)

| Thứ | Chạy thử (dự kiến) | Thật |
|---|---|---|
| Khoá | nội bộ L0–L2, 200 gọi/ngày, 0 liên hệ, hạn 7 ngày | cấp 03:28:06Z, đọc lại cloud: `internal`, L0,L1,L2, 200, 0, hết hạn 26/12 03:28Z, họ `vnre_live`; khoá thô chỉ ở tệp 600, không in |
| `/v1/me` | môi trường live | live, lớp L0,L1,L2 |
| Bán, 1.600 tin | ~113 S03, ~59 có ảnh (52,4%) | 100 S03, **58 có ảnh qua API (58,0%)**, kỳ vọng cloud 58 (58,0%), thiếu 0, thừa 0 |
| Thuê, 1.600 tin | ~98 S03, ~49 có ảnh (50,1%) | 104 S03, **46 có ảnh qua API (44,2%)**, kỳ vọng cloud 46 (44,2%), thiếu 0, thừa 0 |
| URL ảnh | mọi URL đúng gốc thùng, 0 host nguồn, 20/20 webp | 0 lỗi gốc, 0 host nguồn (soát 144 chuỗi từ máy thu), tin không phải S03 có ảnh 0, 20/20 trả 200 `image/webp` |
| Lời gọi API | 17 | 17 |
| Thu hồi | `revoked_at`, khách disabled, xoá tệp | đạt; tệp khoá đã xoá; `/v1/me` bằng khoá cũ trả 401 |

Chi tiết từng ô ở `luot-6.json`. Khoá s4 giữ 03:28Z → nhả ngay sau lượt đo. Ba dòng khách, thoả thuận, khoá còn trên cloud ở trạng thái
tắt (không xoá).
