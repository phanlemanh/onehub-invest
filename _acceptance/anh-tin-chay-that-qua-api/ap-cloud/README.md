# Hồ sơ áp cloud — PB40 ảnh tin chạy thật qua API

Sáu bước, mỗi bước cloud cần **lời riêng của Mạnh gõ ở phiên giữ việc PB40** khi bước đó tới (lời chuyển từ phiên khác không
tính) và đủ năm thứ: lệnh áp, số chạy thử, sao lưu trước, cách lùi, lệnh kiểm sau. Xong mỗi bước: ghi số thật cạnh số chạy
thử ở đây và báo giám sát một tin. Lệnh chạy từ gốc kho (worktree PB40 hoặc `main` sau khi gộp), trên Mac mini.

| Bước | Việc | Trạng thái |
|---|---|---|
| 1 | DDL `media_public` + quyền `sync_swap` trên cloud | đã áp 16/12 03:40:58Z theo lời Mạnh; kiểm sau đạt; lượt sync kế xanh |
| 2 | Thùng ảnh công khai trên Supabase Storage | chưa tới |
| 3a | Lô thử đo giá trên bản chép (`--ban-chep --dich thu-muc`, không DB chung, không cloud), Mac mini khoá s4 | chưa tới |
| 3b | Lượt đủ `--dich supabase` trên DB chung theo trần đã duyệt — lời này phủ luôn bước 4 | chưa tới |
| 4 | Sync tự chép `media_public` lên cloud trong ≤ 15 phút sau 3b (kiểm sau của 3b) | chưa tới |
| 5 | `MEDIA_PUBLIC_BASE_URL` cho project vnre-data-api | chưa tới |
| 6 | Đo tỉ lệ tin có ảnh qua `/v1/listings` trên vnre.io | chưa tới |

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

Lời: Mạnh gõ `/acceptance-gate:approve anh-tin-chay-that-qua-api duyệt` ở phiên giữ việc, 16/12 (Hỏi-1 = có). Áp từ nhánh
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

## Bước 2–6

Chưa tới. Mỗi bước thêm mục năm thứ ở đây trước khi trình lời riêng. Ràng buộc đã biết cho bước 3: chạy trên Mac mini dưới khoá
s4 của đợt, lô thử nhỏ đo giá trước khi đặt trần; số tham chiếu lượt E8 của AC1 (200 tin S03, 05/12): công khai 42/200 = 21,0%,
loại `loi_model` 158 — khuôn trả lời của cổng ảnh (hàng AC5 `khuon-tra-loi-cong-anh`, chưa mở).
