# PB31 khoá thử trên dữ liệu mẫu — thiết kế (data-api-khoa-thu-du-lieu-mau)

Hàng PB31, đợt `cong-nha-phat-trien-1212`, ROADMAP §3 mục 76 câu 3: «đối tác mới nhận khoá trên dữ liệu mẫu
(`data-api/seed.sql`) trước, rồi mới nhận khoá dữ liệu thật». Cổng Đáng của gói PB27–PB31: «build» (Mạnh, phiên U1,
2026-12-12T05:01:05Z). Đứng trên khoá từ DB (PB14), hạn mức (PB15), `/v1/me` (PB28, đã gộp 13/12).

## Vấn đề

Hôm nay data-api có đúng một loại khoá (`ohk_` + 43 ký tự) và một loại bản chạy. Không có cách nào để một bản chạy
nói «tôi chỉ phục vụ dữ liệu mẫu», và không có cách nào để một khoá nói «tôi chỉ dành cho bản mẫu». Đối tác nhận khoá
thử mà khoá ấy lọt vào bản thật là đối tác thấy dữ liệu thật trước khi có thoả thuận.

## Thiết kế

Ba lớp khoá chéo, lớp nào hỏng cũng đóng:

1. **Bản chạy tự khai mình là gì.** Biến `DATA_API_ENVIRONMENT` nhận đúng hai giá trị `test` (bản mẫu) và `live` (bản
   thật). Ở chế độ tra DB (`authMode() === "db"`) mà biến vắng hay giá trị lạ → cấu hình sai: mọi đường dữ liệu 503
   `AUTH_NOT_CONFIGURED`, `/health` 503 `misconfigured`, bản Node không khởi động — đúng khuôn PB3, PB14. Chế độ mở (dev,
   test không khoá) không đòi biến vì không có khoá nào để chặn.
2. **Khoá tự khai loại của nó.** Khoá thử mang tiền tố `ohk_test_` + 43 ký tự base64url (52 ký tự); khoá thật giữ nguyên
   `ohk_` + 43 (47 ký tự) — không khoá thật nào phải đổi. `key_prefix` lưu 16 ký tự đầu cho khoá thử, 12 cho khoá thật
   (CHECK 8–16 của migration 141 đã nhận). `KHUON_KHOA` nhận cả hai khuôn. Lệnh `npm run khoa:tao` thêm cờ `--thu`.
   Auth so tiền tố với biến (1) TRƯỚC khi băm và tra DB: khoá thử ở bản `live`, hay khoá họ `ohk_` không phải thử ở bản
   `test` → 401 `KEY_ENVIRONMENT_MISMATCH` (mã riêng, lời nói rõ phải dùng bản nào), không chạm DB, không tính lượt. Chuỗi
   không mang họ `ohk_` giữ nguyên 401 `UNAUTHORIZED` như cũ.
3. **DB tự khai mình là mẫu.** Bảng một dòng `data_api_dataset (environment text PRIMARY KEY CHECK (environment = 'test'))`
   khai trong `data-api/db/schema.sql`; `data-api/seed.sql` chèn dòng `test`. Bản `test` đòi dòng `test`; bản `live` đòi
   KHÔNG có dòng nào (bảng vắng — lỗi 42P01 — hay rỗng). Lệch → 503 `DATASET_MISMATCH` trước mọi đường dữ liệu và bản Node
   không khởi động. Đọc lỗi khác → 503 `AUTH_UNAVAILABLE` như kho khoá hỏng. Kết quả khớp được đệm suốt đời tiến trình (chỉ
   đệm khi khớp). Lớp này bắt ca biến (1) đúng mà `DATABASE_URL` trỏ nhầm DB. DB thật dựng bằng migration không bao giờ có
   bảng này, nên không cần DDL nào trên cloud.

`/v1/me` thêm trường `environment: "test" | "live"` (đọc từ biến (1) — lớp (2) đã bảo đảm khoá cùng loại). Danh sách khoá
đóng của `Me` đi từ 11 lên 12; sửa test đã ký của PB28 và tài liệu `/openapi.json` cùng lượt.

Thứ tự trong auth (chế độ db): biến (1) → đọc khoá và so tiền tố (2), không chạm DB → bảng dấu (3) → băm, tra DB (PB14).
Lời gọi không khoá, chuỗi lạ và khoá sai loại vì thế trả 401 mà không đọc DB, đúng như trước PB31 kể cả khi DB đang lỗi.
`/openapi.json`, `/docs`, `/health` giữ như cũ (không đòi khoá); `/health` vẫn 503 khi biến (1) sai. Bản Node đọc bảng dấu
một lần lúc khởi động (lệch thì không nghe cổng); bản Vercel đọc ở lời gọi đầu có khoá đúng loại.

### Tài liệu và cấu hình đi kèm

- README: bảng biến môi trường thêm `DATA_API_ENVIRONMENT`; mục Authentication thêm khoá thử, mã `KEY_ENVIRONMENT_MISMATCH`,
  `DATASET_MISMATCH`; mục tự dựng từ kho công khai đặt `DATA_API_ENVIRONMENT=test` và `khoa:tao --thu`.
- `data-api/docker-compose.yml` (bản tự dựng bằng lược đồ mẫu) đặt `DATA_API_ENVIRONMENT: test`.
- `/openapi.json`: mô tả xác thực nói hai loại khoá; hai mã lỗi mới; trường `environment` của `Me`.
- Chín tệp test đã ký đặt `DATA_API_AUTH` sẽ đặt thêm `DATA_API_ENVIRONMENT=live` ở cùng chỗ — không đổi ca nào khác.

### Hệ quả khi triển khai (không thuộc hàng này)

Bản thật đang chạy trên Vercel không có biến (1). data-api lên Vercel từ kho công khai, và chỉ lệnh `/sync-public` (chỉ
anh gọi — CLAUDE.md) đẩy mã sang đó; gộp PB31 vào `main` của kho này vì thế không triển khai gì. Lượt `/sync-public` kế mang
PB31 PHẢI đi sau khi `DATA_API_ENVIRONMENT=live` đã đặt trên Vercel Production, không thì mọi đường dữ liệu 503 (Hỏi-4).

## Phương án đã loại

- **Cột `environment` trên `api_keys` hay `api_clients`** — cần migration mới và DDL trên cloud (lời riêng), và khoá nhìn
  vào không biết là thử hay thật; tiền tố mang cùng thông tin mà không đổi lược đồ thật (khuôn `sk_test_` của Stripe).
- **Vắng biến (1) thì coi là `live`** — trái `bat_khi` của hàng («bản không khai rõ là mẫu hay thật thì đóng»).
- **Chỉ dựa vào hai DB tách rời (khoá thật không có trong DB mẫu thì tự 401)** — đúng khi mọi thứ đặt đúng, nhưng không có
  mã lỗi riêng và không bắt ca khoá thử được tạo nhầm trên DB thật hay bản mẫu trỏ nhầm DB thật.

## Câu chỉ anh trả lời

- **Hỏi-2 — không ô cơ hội:** khuyến nghị coi lời Cổng Đáng «build» của gói PB27–PB31 phủ PB31, như anh đã duyệt cho PB28.
- **Hỏi-3 — mã cho khoá sai loại:** khuyến nghị **401** `KEY_ENVIRONMENT_MISMATCH` (khoá không dùng được ở bản này, khuôn
  Stripe). Lối khác 403: thư viện gọi dễ lẫn với `LAYER_NOT_GRANTED` (cũng 403) và thử lại với lớp khác. Mã công bố qua
  `/openapi.json` — đổi sau là đổi phá vỡ.
- **Hỏi-4 — thứ tự đặt biến và đẩy kho công khai:** khuyến nghị giữ đóng mặc định; anh đặt `DATA_API_ENVIRONMENT=live` trên
  Vercel Production trước lượt `/sync-public` kế. Lối khác: vắng biến trên Vercel Production thì coi là `live` — trái câu
  «bản không khai rõ thì đóng» của hàng.

### Hỏi-1: bản mẫu chạy ở đâu

Mã không phụ thuộc câu này — bản nào cũng chỉ cần `DATA_API_ENVIRONMENT` và `DATABASE_URL`. Câu này quyết việc triển khai
sau hàng (lời riêng) và chữ trên trang tài liệu.

- **(a) Khuyến nghị: project Vercel riêng (vd `sandbox.vnre.io`) + DB Postgres riêng dựng từ `schema.sql` + `seed.sql`.**
  Tách hẳn: khoá, biến, nhật ký, hạn mức của bản mẫu không chung chỗ nào với bản thật. Giá: thêm một project Vercel và một
  DB nhỏ (gói miễn phí của Supabase hay Neon đủ cho 17 dòng mẫu); hai chỗ đặt biến.
- **(b) Chung project Vercel, bản mẫu là môi trường Preview có biến riêng.** Giá: địa chỉ Preview đổi theo nhánh, phải gắn
  tên miền riêng cho Preview; đặt nhầm phạm vi biến là bản mẫu đọc DB thật — lớp (3) sẽ đóng nó, nhưng sự cố lộ ra ở khách.
- **(c) Chưa dựng bản mẫu công khai; đối tác tự chạy `docker compose` từ kho công khai.** Giá: đối tác phải tự dựng
  Postgres; câu 3 của mục 76 («nhận khoá trên dữ liệu mẫu») thành «tự dựng», không cần khoá thử do OneHub cấp.

## Bảng phủ ca (đếm từ DB máy thu, 2026-12-12T23:22:36Z, chỉ đọc)

| Chiều | Giá trị | Số trên DB máy thu | Ai đọc đầu ra phía sau |
|---|---|---|---|
| Khách API | `api_clients` | 0 | auth (PB14), `/v1/me` |
| Thoả thuận | `api_agreements` | 0 | auth, layerGrant, quota |
| Khoá | `api_keys` · trong đó tiền tố `ohk_test` | 0 · 0 | auth |
| Lượt dùng | `api_usage_daily` | 0 | quota, `/v1/me` |
| Dấu DB mẫu | bảng `data_api_dataset` | không có (0 bảng) | auth (lớp 3) |
| Dữ liệu mẫu | dòng chèn của `seed.sql` | 17 câu INSERT, 13 bảng, 0 dòng khách API | mọi đường dữ liệu ở bản mẫu |

DB máy thu không có khoá nào, nên mọi ô (khoá × bản × DB) dựng trên DB thử bằng bên viết thật (`taoKhachVaKhoa`, lệnh
`khoa:tao`), DB mẫu dựng từ chính `schema.sql` + `seed.sql`, DB «thật» là DB lượt dựng từ migration.
