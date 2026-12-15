# PB14 — data-api kiểm khoá khách từ DB (data-api-kiem-khoa-khach-tu-db)

Hàng PB14 của `docs/plan/lo-trinh.json` (đợt `quan-ly-khach-api-2811`, T3, chín tiêu chí, mốc MSA hạn 09/12): «data-api nhận khoá
của khách từ DB: khoá đã thu hồi hết tác dụng trong 60 giây, khoá thiếu lớp bị chặn ở đúng lớp đó». Bắt khi: khoá đã thu hồi →
401 trong ≤ 60 s; khoá chỉ L0 gọi `/v1/listings` → 403 `LAYER_NOT_GRANTED`; mất bảng khoá → 503 `AUTH_NOT_CONFIGURED` (giữ
fail-closed của PB3); ca chiều đỏ cho từng nhánh. Căn cứ: ROADMAP §3 mục 65 (28/11, câu 1–8), lược đồ PB13
(`db/migrations/141_khach_api.sql`, design `2026-11-29-khach-api-bon-bang-va-quyen-design.md` §2), bảng đường → lớp PB12
(`data-api/src/contract/route-layers.ts`). Đứng trên PB13 (chưa gộp — nhánh cắt từ `feat/khach-api-bon-bang-va-quyen`
＠ef56eeddf), PB12, PB10, PB7 (đã gộp). Không migration mới.

## 1. Vấn đề

`data-api/src/middleware/auth.ts` hôm nay so khoá với chuỗi trong `DATA_API_KEYS`: không tên khách, không lớp, không thu hồi khi
chưa triển khai lại, không chỗ gắn lượt dùng. Mọi khoá đúng gọi được mọi đường, kể cả `/v1/listings` (L2). PB15 (hạn mức), PB18
(liên hệ người bán L3) cần biết khoá nào, khách nào, thoả thuận nào đang gọi. Rào mục 65: tới khi PB14 gộp, không đưa khoá cho bên
ngoài.

## 2. Phương án

### 2.1 Khoá và băm (theo PB13 Hỏi-4: SHA-256 trần của khoá máy sinh 256 bit)

- Khuôn khoá: `ohk_` + 43 ký tự base64url của 32 byte ngẫu nhiên (`crypto.randomBytes(32)`) — 47 ký tự.
- `key_prefix` = 12 ký tự đầu (`ohk_` + 8) — đủ để owner nhận diện, không đủ để dùng (CHECK 8–16 của PB13).
- `key_hash` = `sha256(khoá đầy đủ)` dạng hex thường (CHECK `^[0-9a-f]{64}$`).
- Một mô-đun `data-api/src/lib/khoa-khach.ts` giữ ba hàm `taoKhoa()`, `bamKhoa()`, `tienToKhoa()` — nguồn duy nhất của khuôn. PB16
  (trang Ops) dùng cùng khuôn; test của hàng này tạo khoá bằng chính các hàm ấy (round-trip từ bên viết thật).
- Lệnh `npm run khoa:tao` (`data-api/scripts/tao-khoa.ts`): tạo một khách, một thoả thuận, một khoá trên DB của `DATABASE_URL`, in
  khoá đúng MỘT lần ra stdout. Dùng cho người tự dựng data-api từ kho công khai (không có trang Ops) và cho test. Không chạy trên
  cloud trong hàng này (cấp khoá thật đầu tiên cần lời riêng của Mạnh).

### 2.2 Tra khoá (middleware `auth`, chạy ở mọi lời gọi trừ `/health`, `/openapi.json`)

1. Đọc khoá: `Authorization: Bearer <khoá>` hoặc `X-API-Key: <khoá>` (giữ hai lối PB3). Không có → 401 `UNAUTHORIZED`.
2. Băm, tra MỘT câu theo chỉ mục `api_keys_key_hash_key`:

   ```sql
   SELECT k.id AS key_id, k.client_id, c.kind,
          a.id AS agreement_id, a.layers, a.daily_call_quota, a.daily_contact_quota
     FROM api_keys k
     JOIN api_clients c ON c.id = k.client_id
     LEFT JOIN LATERAL (
       SELECT * FROM api_agreements a
        WHERE a.client_id = k.client_id AND a.valid_from <= now() AND (a.valid_to IS NULL OR a.valid_to > now())
        ORDER BY a.valid_from DESC LIMIT 1) a ON true
    WHERE k.key_hash = $1
      AND k.revoked_at IS NULL
      AND (k.expires_at IS NULL OR k.expires_at > now())
      AND c.status = 'active'
   ```

   Không dòng → 401 `UNAUTHORIZED` với đúng thông điệp hôm nay («Invalid or missing API key») cho mọi lý do: khoá lạ, đã thu hồi,
   quá hạn, khách `disabled`. Không phân biệt lý do trong thân trả về (không cho người dò biết khoá từng có thật).
3. Có dòng → gắn vào ngữ cảnh `apiKey = { keyId, clientId, kind, agreementId, layers, dailyCallQuota, dailyContactQuota }` cho
   PB15, PB18. Thoả thuận vắng (chưa hiệu lực, đã đóng) → `layers = []`: khoá vẫn là khoá thật nhưng không lớp nào → 403 ở mọi
   đường có lớp.

### 2.3 Bộ nhớ đệm và 60 giây

- Đệm theo `key_hash` trong tiến trình, hạn `KHOA_DEM_MS = 30_000` (30 s), tối đa 1.000 mục (đầy thì bỏ mục cũ nhất). Đệm cả
  «có» lẫn «không có». Lỗi DB không đệm.
- Khoá thu hồi (điền `revoked_at`), khách tắt, thoả thuận đổi: có hiệu lực ở lời gọi đầu tiên sau khi mục đệm hết hạn — chậm nhất
  30 s, dưới trần 60 s của bắt-khi. Vercel chạy nhiều bản: mỗi bản đệm riêng, cùng trần 30 s.
- Hằng là một nguồn: test đọc hằng và đòi `≤ 60_000`; ca đồng hồ thật đo từ lúc ghi `revoked_at` tới lời gọi 401 đầu tiên.

### 2.4 Lớp (middleware mới `layerGrant`, gắn SAU `routeLayer`)

- `routeLayer` (PB12) đã đặt `dataLayer` của đường xử lý. `layerGrant`: `dataLayer ∈ {L0, L1, L2}` mà không nằm trong
  `apiKey.layers` → 403 `LAYER_NOT_GRANTED` («This API key's agreement does not include data layer <L>»), handler không chạy, không
  truy vấn dữ liệu. `dataLayer = none` (sức khoẻ, tài liệu, đường đã gỡ 410) → không xét lớp.
- L3 không phải lớp của đường (PB12) — PB18 đọc `apiKey.layers` ở mức trường. Khoá chỉ có L3 → 403 ở mọi đường có lớp.

### 2.5 Kho khoá hỏng → đóng (giữ PB3)

- Lỗi `42P01` (bảng không có) hay `42703` (cột không có) khi tra → 503 `AUTH_NOT_CONFIGURED` («API key store is not set up: refusing
  to serve data»). Lỗi khác (DB không tới, hết thời gian) → 503 `AUTH_UNAVAILABLE`. Không bao giờ 200, không handler nào chạy;
  thông điệp không mang chữ SQL, tên bảng của pg (cùng luật PB6 AC-10).

### 2.6 Chế độ mở cho dev/test và số phận `DATA_API_KEYS`

- Bỏ hẳn đường so chuỗi `DATA_API_KEYS` (lộ trình PB14: «Thay so chuỗi DATA_API_KEYS bằng khoá băm + thoả thuận»). Biến mới
  `DATA_API_AUTH` ∈ {vắng, `db`, `off`}. «Môi trường mở» giữ đúng định nghĩa PB3: `NODE_ENV` là `development` hay `test` và không
  có `VERCEL`.
  - vắng: môi trường mở → không xác thực (như PB3 «dev/test không khoá»); nơi khác → tra DB.
  - `db`: tra DB ở mọi nơi (test của hàng này dùng để đo đường DB dưới `NODE_ENV=test`).
  - `off`: không xác thực, chỉ ở môi trường mở; nơi khác → cấu hình sai.
- Cấu hình sai (`off` ngoài môi trường mở, giá trị lạ, hoặc `DATA_API_KEYS` còn khác rỗng — biến cũ không còn tác dụng, đặt nó là
  dấu người vận hành tưởng nó còn chạy) → mọi đường dữ liệu 503 `AUTH_NOT_CONFIGURED` với thông điệp gọi tên biến, `/health` 503
  `misconfigured`, 0 truy vấn DB, bản Node không khởi động. Bản Node còn kiểm kho khoá lúc khởi động (`SELECT 1 FROM api_keys
  LIMIT 0` khi chế độ là tra DB): thiếu bảng → không khởi động. Đây là ba lời hứa của PB3, đổi vật kích hoạt từ «danh sách khoá
  rỗng» sang «cấu hình sai hay kho khoá vắng».
- Vì vắng-ở-môi-trường-mở vẫn là mở, mọi test data-api và probe của hồ sơ đã ký đang `delete process.env.DATA_API_KEYS` dưới
  `NODE_ENV=test` chạy như cũ, không sửa (năm probe trong `_acceptance/*/probes` không được chạm). Ca cũ còn ĐẶT `DATA_API_KEYS`
  phải đổi: `test/auth-dong.test.ts` (PB3 — ma trận viết lại theo biến mới, hợp đồng PB3 được thay ở mục này),
  `test/bang-duong-lop.test.ts` (một ca PB12 dùng khoá env → dùng khoá DB), `test/listing-reso.test.ts` (ca khởi động thiếu
  `LISTING_KEY_SECRET` → đặt `DATA_API_AUTH=db` thay `DATA_API_KEYS`).
- README, `.env.example`, `docker-compose.yml`, `data-api/CLAUDE.md`: bỏ `DATA_API_KEYS`, thêm `DATA_API_AUTH` và lệnh
  `npm run khoa:tao`.

### 2.7 Không làm ở hàng này

- Đếm lượt, 429, header hạn mức (PB15) — hàng này chỉ gắn `dailyCallQuota`, `dailyContactQuota` vào ngữ cảnh.
- Khối `listAgent` (PB18), trang Ops (PB16).
- Đổi user đăng nhập DB của data-api sang role `onehub_data_api` (AH2) — data-api vẫn đăng nhập bằng user chủ bảng.
- Áp 141 lên cloud, triển khai, cấp khoá thật — cần lời riêng của Mạnh.

## 3. Bảng phủ ca

Số đếm: bản chép DB máy thu trên M5 (`oneinvest_may_thu`, 02/12 10:47 VN) — `api_keys`, `api_clients` chưa có (`to_regclass`
rỗng, 141 chưa áp lên máy thu), role `onehub_data_api` 0, `sale_offers` 166.555 dòng; bảng đường từ `route-layers.ts`.

| Chiều | Giá trị | Số | Ai đọc phía sau |
|---|---|---|---|
| Đường × lớp | none 5 (`/health`, `/openapi.json`, insights 410, deals 410, asset-stats 410) · L0 7 · L1 2 · L2 2 | 16 | khách API, PB18 |
| Lớp của thoả thuận | {L0} · {L0,L1} · {L0,L1,L2} · {L2} · {L3} · {} (không thoả thuận hiệu lực) | 6 | khách API |
| Trạng thái khoá | hợp lệ · lạ · thu hồi · quá hạn · hạn tương lai · khách disabled | 6 | khách API, PB16 (thu hồi, tắt) |
| Thoả thuận | một dòng mở · đã đóng (`valid_to` quá khứ) · chưa hiệu lực (`valid_from` tương lai) · đóng tương lai + dòng mới | 4 | PB16 (sửa thoả thuận) |
| Lối mang khoá | Bearer · X-API-Key · vắng · `Bearer ` rỗng · tiền tố sai | 5 | khách API |
| Kho khoá | đủ bảng · thiếu `api_keys` · DB không tới | 3 | vận hành (503) |
| NODE_ENV | development · test · production · vắng | 4 | vận hành, người tự dựng |
| VERCEL | vắng · 1 | 2 | vận hành |
| `DATA_API_AUTH` | vắng · db · off · lạ | 4 | vận hành, test |
| `DATA_API_KEYS` | vắng · có (bị từ chối) | 2 | người tự dựng bản cũ |
| Đệm | trong hạn (≤ 30 s) · sau hạn · đầy 1.000 mục | 3 | khách API (thu hồi ≤ 60 s) |

Bốn chiều môi trường nhân thành 4 × 2 × 4 × 2 = 64 ô (AC-6); test chạy tuần tự (`--test-concurrency=1`) vì AC-5 (a) đổi tên
`api_keys` trên DB của lượt (đổi lại trong `finally`) và ô khởi động AC-6 dùng một database rỗng riêng trong cùng cụm.
| Dữ liệu dòng (L2) | `sale_offers` máy thu 166.555 — đường L2 chỉ chạy handler khi lớp được trao | — | khách API |

Ngoài phạm vi, vì: hạn mức (PB15), trường L3 (PB18), trang Ops (PB16), role đăng nhập (AH2), cloud (lời riêng).

## 4. Đặc tả UX

Bỏ: hàng API không có màn (sổ: `bỏ đặc-tả-UX`).
