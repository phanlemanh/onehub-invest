---
schema_version: 1
feature: Khoá thử chỉ gọi được bản data-api chạy trên dữ liệu mẫu, khoá dữ liệu thật không gọi được bản mẫu
slug: data-api-khoa-thu-du-lieu-mau
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [api]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-13
design_doc: docs/superpowers/specs/2026-12-13-data-api-khoa-thu-du-lieu-mau-design.md
---

# Acceptance Contract: data-api-khoa-thu-du-lieu-mau

## Context

Hàng PB31, đợt `cong-nha-phat-trien-1212` (ROADMAP §3 mục 76 câu 3, Mạnh 12/12: «đối tác mới nhận khoá trên dữ liệu mẫu
(`data-api/seed.sql`) trước, rồi mới nhận khoá dữ liệu thật»). Cổng Đáng của gói PB27–PB31: «build» (Mạnh, phiên U1,
05:01:05Z 12/12) — ghi ở sổ, không ô cơ hội. Đứng trên khoá từ DB (PB14), hạn mức (PB15), `/v1/me` (PB28). Hạng T3 vì đổi luật
kiểm khoá (`data-api/src/middleware/**`). Chưa phủ: nơi chạy bản mẫu (Hỏi-1), DDL hay quyền trên cloud, đặt biến và triển khai
trên Vercel, cấp khoá thử thật đầu tiên — mỗi việc cần lời riêng của Mạnh.

Từ vựng: **bản mẫu** = bản chạy có `DATA_API_ENVIRONMENT=test` trên DB dựng từ `data-api/db/schema.sql` + `data-api/seed.sql`;
**bản thật** = `DATA_API_ENVIRONMENT=live` trên DB dựng từ `db/migrations`; **khoá thử** = `ohk_test_` + 43 ký tự; **khoá thật**
= `ohk_` + 43 ký tự (khuôn PB14, không đổi).

## Criteria

### AC-1 — khoá thử gọi bản mẫu được phục vụ dữ liệu mẫu
Given bản mẫu chạy chế độ tra DB trên DB dựng từ `schema.sql` + `seed.sql`, và một khoá thử tạo bằng `khoa:tao --thu` với lớp
L0–L3,
When gọi `GET /v1/markets` và `GET /v1/listings` bằng khoá thử,
Then cả hai trả 200 với dữ liệu của `seed.sql` (mã thị trường, tin mẫu), lượt dùng của khách tăng đúng 2.

### AC-2 — khoá thật gọi bản mẫu bị chặn bằng mã riêng
Given bản mẫu như AC-1, và một khoá thật (`ohk_` + 43) có dòng hợp lệ trong `api_keys` của chính DB mẫu,
When gọi `GET /v1/markets` bằng khoá thật qua `Authorization: Bearer` và qua `X-API-Key`,
Then cả hai trả 401 `{"error":{"code":"KEY_ENVIRONMENT_MISMATCH",…}}` (mã HTTP theo Hỏi-3; khuyến nghị 401) với lời nói
khoá thật chỉ dùng cho bản thật; không câu tra khoá nào chạy, không dòng `api_usage_daily` nào sinh.

### AC-3 — khoá thử gọi bản thật bị chặn bằng mã riêng
Given bản thật chạy chế độ tra DB trên DB lượt dựng từ migration, và một khoá thử có dòng hợp lệ trong `api_keys` của DB thật
(tạo nhầm),
When gọi `GET /v1/markets` và `GET /v1/me` bằng khoá thử,
Then cả hai trả 401 `KEY_ENVIRONMENT_MISMATCH` (mã HTTP theo Hỏi-3) với lời nói khoá thử chỉ dùng cho bản mẫu; không câu
tra khoá nào chạy, không lượt nào được đếm.

### AC-4 — khoá thật gọi bản thật không đổi hành vi
Given bản thật như AC-3, và các khoá thật của PB14 (còn dùng, thu hồi, hết hạn, khách tắt, khoá lạ, không khoá),
When chạy lại ma trận khoá × đường của PB14 và ca hạn mức của PB15,
Then mọi mã trả về và số lượt đếm bằng đúng kết quả trước PB31; chuỗi không mang họ `ohk_` vẫn 401 `UNAUTHORIZED`; khi DB
đang lỗi, lời gọi không khoá và chuỗi lạ vẫn 401 `UNAUTHORIZED`, khoá sai loại vẫn 401 `KEY_ENVIRONMENT_MISMATCH` (không đọc DB).

### AC-5 — bản không khai rõ là mẫu hay thật thì đóng
Given chế độ tra DB và `DATA_API_ENVIRONMENT` vắng, rỗng hoặc là một giá trị khác `test`/`live`,
When gọi một đường dữ liệu, `/health`, và khởi động bản Node,
Then đường dữ liệu 503 `AUTH_NOT_CONFIGURED`, `/health` 503 `"status":"misconfigured"`, bản Node thoát mã khác 0 không nghe cổng;
lời lỗi gọi tên biến, không in giá trị. Chế độ mở (development/test không khoá) không đòi biến.

### AC-6 — bản trỏ nhầm DB thì đóng
Given bản mẫu (`test`) trỏ vào DB không có dòng `test` của `data_api_dataset` (DB thật), hoặc bản thật (`live`) trỏ vào DB mẫu
(có dòng `test`),
When gọi một đường dữ liệu bằng khoá đúng loại của bản, và khởi động bản Node,
Then đường dữ liệu 503 `{"error":{"code":"DATASET_MISMATCH",…}}`, không dòng dữ liệu nào trả về, bản Node thoát mã khác 0; đọc
bảng dấu lỗi vì lý do khác (mất kết nối) → 503 `AUTH_UNAVAILABLE`, không đệm kết quả lỗi.

### AC-7 — `/v1/me` nói khoá là thử hay thật
Given khoá thử gọi bản mẫu, và khoá thật gọi bản thật,
When gọi `GET /v1/me`,
Then `data.environment` lần lượt là `"test"` và `"live"`; mọi trường khác của `/v1/me` giữ đúng giá trị PB28; danh sách khoá của
`data` là đúng 12 khoá (11 của PB28 + `environment`).

### AC-8 — lệnh tạo khoá sinh khoá thử đúng khuôn
Given `npm run khoa:tao` chạy trên một DB thử,
When chạy có cờ `--thu` và không có cờ,
Then có cờ in đúng một khoá khớp `^ohk_test_[A-Za-z0-9_-]{43}$`, `api_keys.key_prefix` là 16 ký tự đầu của khoá; không cờ in khoá
khớp `^ohk_[A-Za-z0-9_-]{43}$` (không mang `test_`), `key_prefix` 12 ký tự; khoá không xuất hiện ở stderr hay ở DB dạng thô.

### AC-9 — tài liệu khai đủ, test cũ xanh
Given bộ dựng `/openapi.json` (`data-api/src/contract/openapi.ts`) và `data-api/README.md`,
When đọc tài liệu và chạy mọi test data-api,
Then `/openapi.json` mô tả hai loại khoá, hai mã lỗi `KEY_ENVIRONMENT_MISMATCH` (401) và `DATASET_MISMATCH` (503), trường
`environment` của `Me`; README khai `DATA_API_ENVIRONMENT` và cách tự dựng bản mẫu (`DATA_API_ENVIRONMENT=test`,
`khoa:tao --thu`); `data-api/docker-compose.yml` đặt `DATA_API_ENVIRONMENT: test`; mọi test data-api xanh — test đã ký chỉ được
thêm `DATA_API_ENVIRONMENT=live` cạnh chỗ đặt `DATA_API_AUTH`, và test PB28 chỉ thêm trường `environment`.

## Coverage

Quét hình thái preset test-matrix, chân sản phẩm `[SUY-TỪ-REPO: data-api/src/middleware/auth.ts]` (chế độ xác thực, năm trạng
thái khoá), `[SUY-TỪ-REPO: db/migrations/141_khach_api.sql]` (bốn bảng khách API), `[SUY-TỪ-REPO: data-api/db/schema.sql]` +
`[SUY-TỪ-REPO: data-api/seed.sql]` (DB mẫu); chân ngành `[NGÀNH: Stripe API keys sk_test_/sk_live_]` (khoá mang chế độ trong
tiền tố, gọi sai chế độ bị từ chối bằng lỗi riêng).

- Loại khoá: khoá thử · khoá thật · chuỗi không họ `ohk_` · không khoá (AC-1–AC-4). Thước CE: tiền tố của `KHUON_KHOA` sau PB31.
- Bản chạy: `test` · `live` · vắng · rỗng · giá trị lạ · chế độ mở (AC-1–AC-5). Thước CE: `authMode` + biến mới.
- DB: DB mẫu có dấu · DB thật không bảng dấu · bảng dấu đọc lỗi (AC-6). Thước CE: ba kết cục câu đọc bảng dấu.
- Ô chéo (khoá × bản): thử×mẫu 200 (AC-1) · thật×mẫu 401 (AC-2) · thử×thật 401 (AC-3) · thật×thật như cũ (AC-4).
- Đường: đường dữ liệu · `/v1/me` (AC-3, AC-7) · `/health` (AC-5) · `/openapi.json`, `/docs` không đổi (AC-9).
- Lối gửi khoá: Bearer · X-API-Key (AC-2).
- Lượt dùng: lời gọi bị chặn vì sai loại không được đếm (AC-2, AC-3).
- Bên viết khoá: lệnh `khoa:tao` có và không có `--thu` (AC-8).
- Số trên DB máy thu (2026-12-12T23:22:36Z, chỉ đọc): `api_clients` 0, `api_agreements` 0, `api_keys` 0 (tiền tố `ohk_test` 0),
  `api_usage_daily` 0, bảng `data_api_dataset` không có — mọi ô dựng trên DB thử bằng bên viết thật.

## Out of scope

- Nơi chạy bản mẫu, dựng DB mẫu trên cloud, project hay tên miền Vercel cho bản mẫu (Hỏi-1 chọn hướng; làm là lời riêng).
- Đặt `DATA_API_ENVIRONMENT=live` trên bản thật ở Vercel và triển khai — bắt buộc trước lần triển khai kế (xem Notes), lời riêng.
- Cấp khoá thử từ trang Khách API trên Ops (PB32), cấp khoá thử thật đầu tiên cho đối tác.
- Migration mới hay DDL trên cloud: thiết kế không cần (bảng dấu chỉ ở lược đồ mẫu).
- Hạn mức hay lớp riêng cho khoá thử: khoá thử theo thoả thuận của khách như khoá thật.
- Trang tài liệu `/docs` nói về bản mẫu (PB30 tài liệu tham chiếu chính sách).

## Notes

- Bản thật đang chạy trên Vercel chưa có `DATA_API_ENVIRONMENT`. Mã data-api chỉ tới Vercel qua `/sync-public` (chỉ anh gọi),
  nên gộp PB31 vào `main` không triển khai gì; lượt `/sync-public` kế phải đi sau khi đặt `DATA_API_ENVIRONMENT=live` trên
  Vercel Production (Hỏi-4), không thì mọi đường dữ liệu 503 (đóng mặc định, đúng AC-5).
- 13/12: `DATA_API_ENVIRONMENT=live` ĐÃ đặt trên Vercel Production (phiên giám sát làm theo lời Mạnh qua Vercel CLI); vế «đặt biến»
  của dòng trên và của mục Out of scope đã xong. Lượt `/sync-public` hay triển khai data-api kế vẫn cần lời riêng của Mạnh.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-13:
  - Ngoài-1: Trang Khách API trên Ops còn sinh khoá theo khuôn cũ, chưa cấp được khoá thử (PB36 ôm bản chép khuôn khoá).
  - Ngoài-2: Tài liệu /openapi.json khai lỗi 503 DATASET_MISMATCH nhưng chưa gắn vào đường gọi nào.
  - Ngoài-3: Ai chạy bản Docker mẫu từ trước PB31 rồi cập nhật thì dịch vụ API tắt khi khởi động, phải dựng lại dữ liệu mẫu.
  - Ngoài-4: Mục Authentication của README còn dạy tạo khoá thật để gọi bản Docker mẫu, nên lời gọi bị 401.
  - Ngoài-6: Bài kiểm tài liệu chỉ kiểm mô tả lỗi 503 có mặt, không kiểm nó được gắn vào đường gọi.
