# PB13 — Bốn bảng khách API và role data-api (khach-api-bon-bang-va-quyen)

Hàng PB13 của `docs/plan/lo-trinh.json` (đợt `quan-ly-khach-api-2811`, T3, sáu tiêu chí): «Lược đồ có bốn bảng khách API
(khách, thoả thuận, khoá băm, lượt dùng ngày) và role data-api chỉ ghi được bảng lượt dùng». Bắt khi: áp migration trên DB thử rồi
dựng lại lược đồ mẫu `data-api/db` có bốn bảng rỗng — PB8 vẫn 0 đường 500; role data-api SELECT bảng khoá, INSERT/UPDATE chỉ
`api_usage_daily`. Căn cứ: ROADMAP §3 mục 65 (28/11, câu 1–8), AGENTS.md luật 6 (lời 06:00Z «tài khoản khách API không thuộc
tầng A»). Số migration: **141** (GS giữ chỗ 29/11). Hàng đứng trước PB14 (kiểm khoá từ DB) và PB16 (trang `/ops/api-clients`):
hai hàng ấy viết S1 song song dựa trên tên bảng, cột, role ở §2.

## 1. Vấn đề

Hôm nay khoá API nằm trong biến môi trường `DATA_API_KEYS`, so nguyên văn; không có tên khách, lớp, hạn mức, thu hồi hay đo
dùng. PB14 cần đọc khoá đã băm và lớp đã thoả thuận từ DB; PB15 cần chỗ đếm lượt; PB16 cần chỗ owner cấp, thu hồi, sửa. Chưa
bảng nào tồn tại.

## 2. Phương án — migration `db/migrations/141_khach_api.sql`

Bốn bảng ở schema `public` (cùng chỗ data-api đọc), tên tiếng Anh, không có field RESO tương ứng (đây là mặt điều khiển API,
không phải dữ liệu BĐS — không qua `pipeline/mappings.yaml`).

### `api_clients` — khách

| Cột | Kiểu | Ràng buộc |
|---|---|---|
| `id` | `uuid` | PK, `DEFAULT gen_random_uuid()` |
| `org_name` | `text` | NOT NULL, `length(btrim(org_name)) > 0` |
| `contact_name` | `text` | |
| `contact_email` | `text` | |
| `kind` | `text` | NOT NULL, CHECK `internal`, `partner` |
| `status` | `text` | NOT NULL DEFAULT `active`, CHECK `active`, `disabled` |
| `notes` | `text` | |
| `created_at` | `timestamptz` | NOT NULL DEFAULT `now()` |
| `created_by` | `text` | NOT NULL (email ops người tạo) |

`status = disabled` là chỗ «owner tắt được từng khách» (mục 65 câu 7).

### `api_agreements` — thoả thuận (Hỏi-1: mỗi lần đổi điều khoản một dòng mới; Hỏi-3: lớp và hạn mức ở đây)

| Cột | Kiểu | Ràng buộc |
|---|---|---|
| `id` | `uuid` | PK |
| `client_id` | `uuid` | NOT NULL FK `api_clients(id)` ON DELETE RESTRICT |
| `layers` | `text[]` | NOT NULL, mọi phần tử ∈ {`L0`,`L1`,`L2`,`L3`}, không rỗng, không trùng |
| `daily_call_quota` | `integer` | NOT NULL, `> 0` (mục 65 câu 5: nội bộ 50.000, đối tác 5.000 — PB16 điền) |
| `daily_contact_quota` | `integer` | NOT NULL, `>= 0` (câu 8: nội bộ 20.000, đối tác 2.000) |
| `valid_from` | `timestamptz` | NOT NULL DEFAULT `now()` |
| `valid_to` | `timestamptz` | NULL = đang hiệu lực; `valid_to > valid_from` |
| `document_ref` | `text` | chỗ trỏ văn bản thoả thuận (không chép nội dung) |
| `created_at`, `created_by` | | như trên |

Một chỉ mục duy nhất từng phần: `UNIQUE (client_id) WHERE valid_to IS NULL` — mỗi khách đúng một thoả thuận đang hiệu lực.
Lớp nằm ở thoả thuận (theo khách), khoá thừa hưởng — theo khuyến nghị Hỏi-3. Tắt lớp L2/L3 của một khách = sửa `layers` (dòng
thoả thuận mới); tắt cả khách = `api_clients.status = disabled`.

### `api_keys` — khoá băm

| Cột | Kiểu | Ràng buộc |
|---|---|---|
| `id` | `uuid` | PK |
| `client_id` | `uuid` | NOT NULL FK `api_clients(id)` ON DELETE RESTRICT |
| `key_prefix` | `text` | NOT NULL, 8–16 ký tự đầu của khoá để owner nhận diện (không đủ để dùng) |
| `key_hash` | `text` | NOT NULL UNIQUE, CHECK `^[0-9a-f]{64}$` (SHA-256 hex của khoá đầy đủ — Hỏi-4) |
| `created_at`, `created_by` | | như trên |
| `expires_at` | `timestamptz` | NULL = không hạn (Hỏi-2) |
| `revoked_at` | `timestamptz` | NULL = còn dùng |
| `revoked_by` | `text` | NOT NULL khi `revoked_at` có giá trị |

Không cột nào giữ khoá thô. Thu hồi = điền `revoked_at`, không xoá dòng (lượt dùng cũ vẫn trỏ được).

### `api_usage_daily` — lượt dùng theo ngày

| Cột | Kiểu | Ràng buộc |
|---|---|---|
| `key_id` | `uuid` | NOT NULL FK `api_keys(id)` ON DELETE RESTRICT |
| `day` | `date` | NOT NULL (ngày theo giờ Việt Nam — PB15 chốt cách tính) |
| `calls` | `integer` | NOT NULL DEFAULT 0, `>= 0` |
| `contact_listings` | `integer` | NOT NULL DEFAULT 0, `>= 0` (tin có liên hệ, câu 8 — PB18) |
| `updated_at` | `timestamptz` | NOT NULL DEFAULT `now()` |

PK `(key_id, day)` — PB15 ghi bằng `INSERT … ON CONFLICT (key_id, day) DO UPDATE`.

### Role `onehub_data_api`

- `NOLOGIN` (vai nhóm). Cấp quyền đăng nhập, mật khẩu, user pooler trên cloud là việc triển khai (AH2), cần lời riêng.
- `GRANT SELECT ON api_clients, api_agreements, api_keys`; `GRANT SELECT, INSERT, UPDATE ON api_usage_daily`. SELECT trên bảng lượt
  dùng là bắt buộc để `ON CONFLICT DO UPDATE SET calls = api_usage_daily.calls + 1` chạy (Postgres đòi quyền đọc cột trong biểu
  thức). Không DELETE, không TRUNCATE ở đâu; không INSERT/UPDATE bảng nào khác của `public`.
- Quyền đọc các bảng dữ liệu mà route data-api đọc (areas, sale_offers, …) KHÔNG cấp ở hàng này: data-api hôm nay đăng nhập bằng
  user chủ bảng; chuyển sang role riêng cùng lúc với PB14/AH2, khi danh sách bảng của route đã khoá (PB12 đã có bảng đường).

### Khoá hàng (RLS) và Supabase (cùng lệ 037)

Mỗi bảng `ENABLE ROW LEVEL SECURITY` ở MỌI DB (không chỉ Supabase), kèm policy chỉ cho `onehub_data_api`:
`CREATE POLICY p_data_api ON <bảng> FOR SELECT TO onehub_data_api USING (true)` cho ba bảng đọc, và trên `api_usage_daily` thêm
policy `FOR INSERT … WITH CHECK (true)`, `FOR UPDATE … USING (true) WITH CHECK (true)`. Không policy cho role nào khác → anon,
authenticated (nếu có) bị từ chối mọi dòng; chủ bảng (user đăng nhập của app, data-api hôm nay) vẫn đọc ghi vì không FORCE.
Thiếu policy thì role `onehub_data_api` đọc ra 0 dòng — đúng lỗi mà AC-3 đo bằng lời gọi thật.
Khi DB có role `anon`/`authenticated` (Supabase) thì thêm `REVOKE ALL ON <bảng> FROM anon, authenticated`; DB không có (máy thu,
DB thử) thì bỏ qua. Lý do: Supabase cấp anon/authenticated quyền trên bảng mới ở public (037 đo 23/10); bảng khoá băm không được
phơi qua PostgREST dù một giây.

### Không sync, không tầng A

Bảng sống trên cloud (mục 65 câu 1). Ở máy thu bảng có nhưng rỗng; `pipeline/sync-cloud.mjs` chỉ đẩy bảng trong `CLOUD_ALLOW` nên
không đẩy bốn bảng này — không sửa sync-cloud. Không đánh dấu tầng A (luật 6 sửa đổi 28/11).

### Lược đồ mẫu `data-api/db/schema.sql`

Thêm cùng bốn bảng (cột, ràng buộc, chỉ mục giống hệt — AC-5 so tập `pg_constraint`, `pg_get_indexdef`) ở khúc cuối, không có role và không có khối Supabase (bản công khai). `seed.sql`
không chèn dòng nào vào bốn bảng.

### Lùi

`db/migrations/lui/lui-141.sql`: `DROP TABLE … api_usage_daily, api_keys, api_agreements, api_clients` theo thứ tự FK (policy và
quyền đi theo bảng). Role có phạm vi cả cụm :5433 (dùng chung với các DB thử khác): `REVOKE` trong database đang lùi, rồi `DROP
ROLE onehub_data_api` CHỈ khi role không còn quyền hay đối tượng ở database nào khác — còn thì in một dòng «role còn dùng ở <db>»
và dừng không lỗi. Chỉ chạy trên DB máy thu hay DB thử khi bảng rỗng.

### Hỏi-3 — lớp và hạn mức gắn khách hay gắn khoá? (chỉ người có)

Khuyến nghị: **ở thoả thuận theo khách**, khoá thừa hưởng; mỗi khách một bộ điều khoản, PB16 sửa một chỗ. Lối khác: **ở từng
khoá** — khoá thử và khoá thật của cùng khách khác lớp được, nhưng đổi thoả thuận phải sửa từng khoá. AC đổi theo lối khác:
`layers`, hai cột hạn mức chuyển sang `api_keys`; AC-1 số cột đổi (agreements 7, keys 12), AC-2 các ô `layers`/hạn mức chuyển
bảng.

### Hỏi-4 — băm khoá thế nào? (chỉ người có)

Khuyến nghị: **SHA-256 trần** của khoá máy sinh 256 bit ngẫu nhiên — không đoán ngược được từ băm, tra bằng chỉ mục, không thêm
bí mật trên data-api. Lối khác: **HMAC-SHA256 có pepper** bí mật phía máy chủ — lộ DB vẫn không so được khoá khi pepper còn kín,
đổi lại một bí mật phải giữ, xoay; **tra `key_prefix` rồi so băm chậm** (bcrypt/argon2) — mỗi lời gọi chậm, PB14 phải cache. AC
đổi theo lối khác: CHECK của `key_hash` đổi khuôn (HMAC vẫn 64 hex; băm chậm theo khuôn của thuật toán), ô AC-2 tương ứng.

### Hỏi-1 — thoả thuận: mỗi lần đổi là một dòng mới hay sửa tại chỗ? (chỉ người có)

Khuyến nghị: **mỗi lần đổi điều khoản là một dòng mới** (`valid_from`/`valid_to`), dòng cũ đóng lại. Biết được ngày X khách được
những lớp nào, hạn mức bao nhiêu — đối chiếu lượt dùng cũ với đúng điều khoản lúc đó. Lối khác: **một dòng mỗi khách, sửa tại
chỗ**, lịch sử chỉ trong `ops_audit` của PB16 — đơn giản hơn cho PB14/PB16, nhưng điều khoản cũ chỉ đọc được qua nhật ký. Đổi
sau khi đã có khách thật thì phải chuyển dữ liệu.

### Hỏi-2 — khoá có hạn dùng? (chỉ người có)

Khuyến nghị: **cột `expires_at` cho phép trống** — owner đặt hạn cho khoá thử, khoá nội bộ để trống; PB14 coi khoá quá hạn như
khoá đã thu hồi. Lối khác: **không có hạn**, chỉ thu hồi tay — bớt một cột, nhưng khoá đối tác thử quên thu hồi sẽ sống mãi.

## 3. Bảng phủ ca (đếm từ mã và DB thật)

| Chiều | Giá trị | Số | Ai đọc phía sau |
|---|---|---|---|
| Bảng | api_clients · api_agreements · api_keys · api_usage_daily | 4 | PB14, PB15, PB16 |
| Ràng buộc CHECK/UNIQUE/FK viết trước | xem §2 (kind, status, layers, quota, key_hash, revoked_by, valid_to, PK usage, partial unique) | ≥ 12 | PB16 (lỗi khi owner nhập sai) |
| Quyền role `onehub_data_api` | SELECT 3 bảng · SELECT/INSERT/UPDATE usage · không DELETE/TRUNCATE · không ghi bảng khác | ma trận 4 bảng × 6 quyền + bảng khác | PB14, PB15 |
| Nơi áp | DB thử dựng từ migration (`db/db-thu.sh`) · lược đồ mẫu `data-api/db/schema.sql` trên DB rỗng | 2 | CI, người dùng repo công khai |
| RLS + Supabase | RLS bật + policy chỉ cho role ở mọi DB; có `anon` → thêm REVOKE (đo trong giao dịch ROLLBACK, có default privileges kiểu Supabase làm đối chứng dương); không có → bỏ qua | 2 | cloud (áp cần lời riêng) |
| Không lan | PB8: mọi đường /openapi.json trên lược đồ mẫu 0 đường 500; check-idempotent hai lần | — | AC-5 |
| Chiều đỏ | bỏ CHECK key_hash · cấp DELETE · thiếu bảng ở lược đồ mẫu · bỏ PK ở lược đồ mẫu · bỏ policy · bỏ REVOKE · thêm cột khoá thô | 7 | probe AC-6 |

Ngoài phạm vi, vì: áp lên Supabase (DDL, quyền role) — cần lời riêng của Mạnh; quyền đọc bảng dữ liệu cho role — PB14/AH2; đọc
khoá trong data-api — PB14; hạn mức — PB15; trang Ops — PB16.

## 4. Đặc tả UX

Bỏ: hàng lược đồ, không màn nào đổi (sổ: `bỏ đặc-tả-UX`).
