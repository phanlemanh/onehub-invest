# Tờ áp cloud — PB13 khach-api-bon-bang-va-quyen (migration 141)

Áp `db/migrations/141_khach_api.sql` lên Supabase. Phạm vi:
- bốn bảng khách API;
- role nhóm `onehub_data_api` NOLOGIN cùng quyền của nó;
- RLS và policy;
- gỡ quyền `anon` và `authenticated` trên bốn bảng.

Không dữ liệu cũ nào bị đụng: 141 chỉ tạo đối tượng mới. Tờ này đủ năm thứ của chữ ký Cổng Bằng chứng: lệnh áp, số chạy thử, sao lưu trước, cách lùi, lệnh kiểm sau.

**Tờ này KHÔNG phủ.** Mỗi việc dưới đây cần lời riêng của Mạnh (AGENTS.md luật 6, sửa đổi 28/11):
- role LOGIN, mật khẩu, user pooler cho data-api (AH2);
- triển khai data-api: `sync-public` và biến môi trường Vercel;
- cấp khoá thật đầu tiên.

## Lời của Mạnh

Một dòng, phủ cả bước 2 (DDL, quyền role trên cloud) lẫn bước 3c (giao dịch thử ghi trên bốn bảng, luôn tự huỷ):

```text
PB13: cho áp 141 lên cloud theo ap-cloud.md (bốn bảng, role onehub_data_api NOLOGIN và quyền, giao dịch thử đường app tự huỷ), khi sync cloud xanh ổn định.
```

## Điều kiện trước (thiếu một thì không áp)

1. **PR đã vào main.** #662 đã gộp; chạy từ checkout chính `~/dev/onehub-invest` ở `main`. Băm tệp phải bằng bản đã chạy thử:
   `git hash-object db/migrations/141_khach_api.sql` = `4039c913f01000948eaa55a4c1c89d2bec287637`,
   `git hash-object db/migrations/lui/lui-141.sql` = `a491d0815b23659791854eee7e87fd63c0580514`.
2. **Sync cloud xanh ổn định:**
   - `pipeline/logs/cloud-sync.log` có ba dòng `sync xong` liên tiếp, không có `SYNC FAIL` xen giữa;
   - không có phép đo dài nào đang chạy trên cloud.
   Trạng thái lúc soạn (06/12 khoảng 00:35Z): **CHƯA ĐẠT.** Dòng `sync xong` cuối là 05/12 16:17Z. Từ đó mọi lượt đều `SYNC FAIL [swap]` (statement timeout, một lượt `mgmt 524`).
3. **Áp ngay sau một dòng `sync xong`:** 141 đặt `lock_timeout = 15s`. Chờ khoá quá hạn thì cả khối huỷ nguyên vẹn, chạy lại là được.
4. **Thứ tự với các PR:**
   - Áp TRƯỚC khi #709 (PB16) vào main. App Vercel triển khai từ main, và `/ops/api-clients` đọc bốn bảng.
   - Áp TRƯỚC lượt `sync-public` đầu tiên mang PB14. Thiếu bốn bảng thì data-api trả 503 `AUTH_NOT_CONFIGURED` cho mọi đường dữ liệu (`data-api/src/middleware/auth.ts`, mã 42P01).
5. **Management API chạy bằng `postgres`:** bước 1 in `chay_bang = postgres`. Khác thì dừng — chủ bảng sẽ không phải role app.

Mọi bước dưới gọi Management API bằng một lệnh. Khoá đọc từ `~/.oneinvest/cloud.env` và không in ra; thay `$F` bằng tệp của bước:

```bash
node -e 'import("./pipeline/sync-cloud.mjs").then(async (m) => { const fs = await import("node:fs"); const t = fs.readFileSync(process.env.HOME + "/.oneinvest/cloud.env", "utf8").match(/SUPABASE_MGMT_TOKEN=(.*)/)[1].trim(); try { console.log(JSON.stringify(await m.mgmtExec(t)(fs.readFileSync(process.argv[1], "utf8")))); } catch (e) { console.log(String(e.message).slice(0, 300)); process.exitCode = 1; } })' "$F"
```

## Sao lưu trước

1. **Chụp catalog** (chỉ đọc), `F=_acceptance/khach-api-bon-bang-va-quyen/probes/cloud-141-truoc.sql`:
   - kỳ vọng `bon_bang = 0`, `role = 0`, `chay_bang = postgres`;
   - lưu nguyên dòng vào thư mục nháp của phiên áp;
   - `quyen_khac_md5` là mốc so sau áp.
2. **Chụp lược đồ public** (chỉ đọc, `--schema-only`, khoảng 20 s, không dữ liệu): `bash _acceptance/khach-api-bon-bang-va-quyen/probes/dump-cloud-schema.sh <thư mục nháp>/cloud-schema-truoc.sql`.
   - Chạy ngay sau một dòng `sync xong`, không chồng lượt sync: pg_dump giữ khoá đọc suốt lượt dump.
3. **Không dump dữ liệu:** 141 không sửa, không xoá dòng nào của bảng có sẵn. Chạy thử đo quyền trên 45 bảng cũ không đổi.

## Lệnh áp

2. `F=db/migrations/141_khach_api.sql`. Thành công in `[]`.
   - Lỗi `lock timeout` thì chờ dòng `sync xong` kế rồi chạy lại. 141 idempotent: chạy thử hai lần liên tiếp, bảng quyền không đổi.

## Số chạy thử

Chạy trên Supabase giả lập ở M5, 06/12 00:34Z, nhật ký đầy đủ ở `evidence/thu-141-cloud-sim.txt`, lệnh `probes/thu-141-cloud-sim.sh`:
- image `supabase/postgres` 17.6, cùng role và default privileges;
- PostgREST thật đứng trước `authenticator`;
- lược đồ là pg_dump `--schema-only -n public` chụp cloud 06/12 khoảng 00:27Z (44 bảng, 0 lỗi khôi phục).

Không đo dài trên cloud: lần chụp lược đồ đó là lần chạm cloud duy nhất, 19 s, chỉ đọc. Nó chạy chồng lượt sync 00:23Z (đã đỏ từ 16:17Z hôm trước).

| Đo | Kết quả |
|---|---|
| 141 lần 1, lần 2 | exit 0 (0,07 s mỗi lần); bảng quyền sau lần 1 = sau lần 2 |
| Quyền trên 45 bảng cũ (`quyen_khac_md5`) | trước = sau áp |
| Chủ bảng, RLS, policy | bốn bảng chủ `postgres`, RLS bật, 6 policy; `onehub_data_api` login=false, bypassrls=false |
| `anon`, `authenticated` | `permission denied for table` cả bốn bảng; PostgREST anon 401, authenticated 403 trên `api_clients`, `api_keys`, `api_usage_daily` |
| Đường app (role `postgres`, PB16 Ngoài-10) | `probes/cloud-141-duong-app.sql` chạy trọn khách → thoả thuận → đổi thoả thuận → hạn khoá → tắt khách → thu hồi khoá → lượt dùng: `duong-app-ok role=postgres dem=1/2/1/1`, sau đó 0 dòng |
| Role `onehub_data_api` | đọc được ba bảng khách và lượt dùng; upsert lượt dùng hai lần → `calls=2`; bị từ chối DELETE lượt dùng, INSERT khách, UPDATE khoá, đọc `sale_offers`, `sellers`, `users`, `sessions` |
| `lui-141` trên bảng rỗng | exit 0 (0,07 s); bốn bảng và role mất; bảng quyền toàn public = trước áp |
| `lui-141` khi có dòng | từ chối «không lùi khi có dữ liệu» |
| Áp lại 141 sau lùi | exit 0 |

**Hai điều chạy thử chỉ ra, ghi để người áp không bất ngờ:**
- **`postgres` không đóng vai `onehub_data_api` được** (`pg_has_role(...,'SET') = false`). PG17 không cho người tạo role quyền SET mặc định.
  - Lệnh kiểm sau trên cloud vì vậy đo quyền của role bằng catalog (`has_table_privilege`), không bằng `SET ROLE`.
  - Phép đo hành vi bằng `SET ROLE` đã làm trên giả lập bằng `supabase_admin`.
  - Role LOGIN của AH2 sẽ là thành viên `onehub_data_api` nên không vướng chỗ này.
- **`service_role` có toàn quyền trên bốn bảng** theo default privileges của cloud (PostgREST service_role GET `/api_keys` = 200).
  - Đúng như mọi bảng khác. Khoá service chỉ ở máy thu; `api_keys` chỉ giữ băm SHA-256.
  - 141 không gỡ quyền này: lượt sync dùng service_role.

## Lệnh kiểm sau

3a. `F=_acceptance/khach-api-bon-bang-va-quyen/probes/cloud-141-kiem-sau.sql`, kỳ vọng một dòng:
- `chu_bang` = `api_agreements=postgres/rls=true api_clients=postgres/rls=true api_keys=postgres/rls=true api_usage_daily=postgres/rls=true`
- `policy` = 6 · `role_login_bypass` = `false/false` · `so_dong` = 0
- `ma_tran` = `anon.*=----` và `authenticated.*=----` trên cả bốn bảng; `onehub_data_api.api_agreements=S---`,
  `onehub_data_api.api_clients=S---`, `onehub_data_api.api_keys=S---`, `onehub_data_api.api_usage_daily=SIU-`
- `quyen_khac_md5` = giá trị cùng tên chụp ở «Sao lưu trước» bước 1

3b. `node pipeline/sync-cloud.mjs --kiem-anon` → `kiem-anon: sạch`.

3c. **Đường app bằng role thật** (PB16 Ngoài-10). `F=_acceptance/khach-api-bon-bang-va-quyen/probes/cloud-141-duong-app.sql`.
- Lệnh PHẢI thoát 1, chữ in có `duong-app-ok role=postgres dem=1/2/1/1`.
- Giao dịch tự huỷ bằng `RAISE EXCEPTION`, không dòng nào ở lại. Chạy lại 3a: `so_dong` vẫn 0.
- Chữ khác (`permission denied`, `relation … does not exist`) là đường app hỏng: dừng, báo GS.

3d. Lượt sync kế in `sync xong`, không dòng `lệch schema` mới nào nhắc bốn bảng. Bốn bảng không nằm trong `CLOUD_ALLOW`, sync không chép chúng.

3e. Sau khi #709 (PB16) triển khai lên app cloud: mở `/ops/api-clients` trên cloud bằng ego-browser, trong phiên Ops của Mạnh ở ego lite.
- Trang hiện trạng thái trống «chưa có khách», không lỗi 500.
- Chụp màn: che email đăng nhập ở thanh bên.

Báo số thật cạnh số chạy thử ở trên; lệch thì dừng và báo GS, không tự sửa cho khớp.

## Cách lùi

- **Bốn bảng còn rỗng:** `F=db/migrations/lui/lui-141.sql`.
  - Bỏ bốn bảng và hàm kiểm lớp; bỏ role nếu không còn phụ thuộc.
  - Chạy thử: bảng quyền toàn public về đúng trước áp.
  - Kiểm lại bằng `cloud-141-truoc.sql`: `bon_bang = 0`, `role = 0`, `quyen_khac_md5` như trước áp.
- **Đã có khách, khoá trên cloud:** `lui-141` từ chối. Xoá dữ liệu cần lời riêng của Mạnh (AGENTS.md «Vẫn cần lời riêng»).
  - Cách chặn tạm, không xoá: tắt từng khách (`status = disabled`) trên `/ops/api-clients`.
  - Hoặc thu hồi khoá (`revoked_at`).
- **Lùi riêng quyền:** `REVOKE ALL ON api_clients, api_agreements, api_keys, api_usage_daily FROM onehub_data_api;`. Data-api hiện vẫn đăng nhập bằng `postgres`, nên lùi quyền không làm gãy đường nào đang chạy.

## Quy trình cấp khoá thật đầu tiên (sau tờ này, mỗi bước một lời riêng)

1. **Triển khai data-api** mang PB14 và PB15 — Mạnh tự gõ `/sync-public`. Trước lượt đó, trên Vercel `onehub-data-api`:
   - bỏ biến `DATA_API_KEYS`: còn đặt thì data-api tự khai «misconfigured», mọi đường 503;
   - `DATA_API_AUTH` để trống hoặc `db`;
   - `DATABASE_URL` giữ như hiện tại (role `postgres`) tới AH2.
   Sau triển khai: `/health` 200, gọi không khoá → 401.
2. **Cấp khoá**, sau khi #709 đã triển khai và 3e xanh. Người có vai Ops admin làm trên `/ops/api-clients` ở cloud:
   - Thêm khách (tên tổ chức, loại `partner` hay `internal`).
   - Ghi thoả thuận: lớp và hai hạn mức theo văn bản đã ký với khách; ghi số văn bản vào `document_ref`.
   - Cấp khoá. Khoá đầy đủ hiện **một lần**; trang chỉ giữ tiền tố và băm.
3. **Giao khoá** cho khách qua kênh riêng của Mạnh với khách — không qua chat, GitHub hay kênh tin.
   - Khách gọi thử một đường L0; `api_usage_daily` có một dòng cho khoá đó.
4. **AH2** (role LOGIN thành viên `onehub_data_api`, user pooler, đổi `DATABASE_URL` của data-api) là việc riêng. Sau AH2 thì đo lại 3a và đường data-api bằng chính user đó.

## Kết quả áp thật — 06/12 (GS áp, MSA ghi theo báo của GS)

Lời của Mạnh gõ ở phiên MSA lúc 2026-12-06T09:17Z, nguyên văn dòng ở mục «Lời của Mạnh», GS nhận và áp. Áp từ main 7180644e2,
băm `141_khach_api.sql` và `lui-141.sql` khớp tờ. Số thật cạnh số chạy thử: **khớp hết**.

| Bước | Số thật | Chạy thử / kỳ vọng |
|---|---|---|
| Điều kiện sync | `sync xong` 09:28:02Z, áp ngay sau | ba dòng `sync xong` liên tiếp |
| 1 chụp catalog trước | `bang_public` 45 · `bon_bang` 0 · `role` 0 · `quyen_khac_md5` 4aede3e29f39a684f35d9b1bcef880df · `chay_bang` postgres | `bon_bang` 0, `role` 0, `chay_bang` postgres |
| 1 chụp lược đồ | 44 bảng, dump 12 s | khoảng 20 s, 44 bảng |
| 2 áp 141 | 09:28:23Z, in `[]`, khoảng 1 s | `[]` |
| 3a kiểm sau | chủ `postgres`, RLS true ×4 · policy 6 · login/bypass false/false · `anon`, `authenticated` `----` ×4 · `onehub_data_api` `S---` ×3 + `api_usage_daily` `SIU-` · `quyen_khac_md5` = trước · `so_dong` 0 | như mục «Lệnh kiểm sau» 3a |
| 3b `--kiem-anon` | sạch | sạch |
| 3c đường app | thoát 1 «duong-app-ok role=postgres dem=1/2/1/1», chạy lại 3a `so_dong` vẫn 0 | thoát 1, cùng chữ, 0 dòng ở lại |
| 3d sync kế | `sync xong` 09:57:27Z, leak gate PASS, 0 dòng lệch schema nhắc `api_*` | `sync xong`, không lệch schema về bốn bảng |
| 3e `/ops/api-clients` cloud | chưa làm — chờ production Vercel triển khai bản sau #719 (build đỏ từ #709) | trạng thái trống «chưa có khách», không 500 |
