---
schema_version: 1
feature: Lập trình viên của khách API gọi bản mẫu của VNRE Data API ở một địa chỉ riêng (ví dụ sandbox.vnre.io) bằng khoá thử vnre_test_ và nhận dữ liệu mẫu, chạy trên một project Vercel riêng với DB Postgres riêng dựng từ data-api/db/schema.sql và data-api/seed.sql, DATA_API_ENVIRONMENT=test, không chạm dữ liệu thật
slug: data-api-trien-khai-ban-mau
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [api]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-14
design_doc: docs/superpowers/specs/2026-12-14-data-api-trien-khai-ban-mau-design.md
---

# Acceptance Contract: data-api-trien-khai-ban-mau

## Context

Hàng PB38, đợt `cong-nha-phat-trien-1212`, mốc «MSA-sau». Hỏi-1 của PB31, Mạnh 13/12 09:55Z: «(a) project Vercel riêng + DB
Postgres riêng cho bản mẫu». Đứng trên PB31 (bản `test` chỉ nhận khoá thử, từ chối DB không mang dấu mẫu) và PB36 (tên VNRE,
tiền tố `vnre_`). Hạng T3: hạ tầng cloud mới, tiền, tên miền. Bốn việc cloud — tạo DB, tạo project Vercel, gắn tên miền, cấp
khoá thử thật đầu tiên — mỗi việc cần lời riêng của Mạnh khi tới; vòng chỉ làm phần trong kho và hướng dẫn.

Từ vựng: **bản mẫu** = bản chạy `DATA_API_ENVIRONMENT=test` trên **DB mẫu** (dựng từ `data-api/db/schema.sql` + `data-api/seed.sql`,
có dòng dấu `data_api_dataset = 'test'`); **DB thật** = DB dựng từ `db/migrations` (DB máy thu, Supabase); **khoá thử** =
`vnre_test_` + 43 ký tự; **khoá thật** = `vnre_live_` + 43 ký tự; **tệp kỳ vọng** = `data-api/scripts/ban-mau-ky-vong.json`.

## Criteria

### AC-1: Lệnh dựng DB mẫu trên DB trống
- **Given** một DB trống (lược đồ `public` không có bảng ngoài bảng của phần mở rộng)
- **When** chạy `node data-api/scripts/dung-db-ban-mau.mjs` không cờ, rồi chạy lại với `--ghi`
- **Then** lượt không cờ in kế hoạch, thoát 0, DB vẫn trống; lượt `--ghi` áp `db/schema.sql` rồi `seed.sql` đọc từ đĩa, thoát 0;
  sau đó tập bảng của `public` bằng tập bảng của tệp kỳ vọng, số dòng từng bảng bằng tệp kỳ vọng, dấu là `test`; chạy `--ghi`
  lần nữa thì thoát 0 «đã là DB mẫu», số dòng không đổi; đầu ra không chứa giá trị `DATABASE_URL`, mật khẩu hay tên máy chủ của nó.

### AC-2: Lệnh dựng từ chối DB dữ liệu thật
- **Given** DB lượt dựng từ `db/migrations` (đóng vai DB thật: có bảng, không bảng dấu)
- **When** chạy `dung-db-ban-mau.mjs --ghi` trên nó
- **Then** thoát 3, lời ghim «không phải DB trống hay DB mẫu» kèm số bảng lạ; số bảng và số dòng của DB lượt trước và sau bằng
  nhau; không câu ghi nào tới DB (đếm bằng câu đọc `pg_stat_xact_*` hay so ảnh trước/sau).

### AC-3: Lệnh soát DB mẫu chỉ đọc, đỏ gọi tên ô
- **Given** DB mẫu dựng bằng AC-1
- **When** chạy `node data-api/scripts/kiem-db-ban-mau.mjs`
- **Then** thoát 0 với từng ô ĐẠT; trên bản sao có thêm một bảng lạ, hay dấu đổi thành `live`, hay một bảng dữ liệu thêm một dòng
  → thoát 1 và lời gọi đúng tên bảng hay ô lệch; bốn bảng khách API có dòng (sau khi cấp khoá) không làm đỏ; lệnh chạy trong
  giao dịch chỉ đọc (một câu ghi chèn vào bản phá thử bị Postgres từ chối).

### AC-4: Tệp kỳ vọng khớp `schema.sql` + `seed.sql`
- **Given** tệp kỳ vọng trong kho
- **When** test dựng DB trống, áp `schema.sql` + `seed.sql` bằng lệnh AC-1, rồi sinh kỳ vọng bằng `--sinh-ky-vong`
- **Then** kết quả bằng tệp kỳ vọng từng khoá; bản phá thử thêm một dòng vào bản sao `seed.sql` → lệch, lời ghim nêu lệnh sinh lại.

### AC-5: Lệnh kiểm sau triển khai trên bản mẫu chạy thật
- **Given** bản data-api chạy tại máy như trên cloud — `NODE_ENV=production`, `DATA_API_ENVIRONMENT=test`, `DATA_API_AUTH` vắng — trỏ DB mẫu, một khoá thử cấp bằng
  `khoa:tao --thu` đặt vào `VNRE_TEST_KEY`
- **When** chạy `bash data-api/scripts/kiem-ban-mau.sh <url>`
- **Then** sáu ô ĐẠT (`/health` ok · `/docs` có «VNRE Data API», không «onehub» · `/v1/me` 200 `environment: test` · `/v1/markets`
  200, mã thị trường không rỗng và thuộc mã thị trường của `seed.sql` · khoá `vnre_live_` ngẫu nhiên 401 `KEY_ENVIRONMENT_MISMATCH` · không khoá 401),
  thoát 0, đầu ra không chứa khoá; thiếu `VNRE_TEST_KEY` → bốn dòng ĐẠT cho bốn ô không cần khoá, gọi tên hai ô bỏ, thoát 0. Chiều đỏ, mỗi ca thoát 1 và
  gọi tên ô: bản `test` trỏ DB thật (DB lượt) · bản `live` trỏ DB lượt (khoá thử bị từ chối) · bản mở cửa không khoá.

### AC-6: Bản mẫu không có đường tới DB thật
- **Given** bản data-api `DATA_API_ENVIRONMENT=test` trỏ DB lượt dựng từ migration
- **When** gọi `/v1/markets`, `/v1/listings`, `/v1/properties` bằng khoá thử, và quét tĩnh `data-api/src/**`, `data-api/api/**`,
  `data-api/vercel.json` cùng các tệp mới của vòng
- **Then** qua đúng ứng dụng mà lối vào `api/` của Vercel bọc, mọi đường dữ liệu `503 DATASET_MISMATCH` và không câu nào chạm bảng
  dữ liệu (chỉ câu đọc dấu); bản Node khởi động trên DB ấy thì thoát khác 0, không phục vụ; quét tĩnh không thấy chuỗi
  kết nối Postgres, tên máy chủ Supabase hay cổng 5433 — DB chỉ đến từ `DATABASE_URL`; bản phá thử cấy một chuỗi kết nối vào bản sao
  một tệp → quét đỏ gọi tên tệp.

### AC-7: Hướng dẫn phần cloud đủ bước, mỗi bước cloud có lời riêng và cách lùi
- **Given** `docs/ops/ban-mau-data-api.md`
- **When** đọc từng bước
- **Then** có đủ: tạo DB (PostGIS), dựng và soát DB mẫu, tạo project Vercel và biến (`DATABASE_URL`, `DATA_API_ENVIRONMENT=test`,
  `DATA_API_AUTH` vắng), gắn tên miền, kiểm không khoá, cấp khoá thử đầu tiên rồi kiểm đủ; bốn bước cloud mỗi bước mang
  «cần lời riêng của Mạnh» và một cách lùi; mọi lệnh trong hướng dẫn trỏ tệp có thật trong kho; không chứa chuỗi kết nối, khoá hay
  tên máy chủ DB thật; nêu điều kiện `/sync-public` sau PB36 trước khi tạo project. (judgment cho độ đủ và dễ làm theo)

### AC-8: Địa chỉ bản mẫu thật qua lệnh kiểm (sau các lời riêng)
- **Given** bốn bước cloud đã làm theo hướng dẫn, mỗi bước có lời riêng
- **When** chạy `kiem-db-ban-mau.mjs` trên DB cloud và `kiem-ban-mau.sh https://<địa chỉ bản mẫu>` với khoá thử đầu tiên
- **Then** cả hai thoát 0 (địa chỉ, khoá và DB đọc từ biến `VNRE_SANDBOX_URL`, `VNRE_TEST_KEY`, `DATABASE_URL` đặt tay, không ghi vào
  kho; thiếu biến thì thoát khác 0, không tính là đạt): `/health` ok, `/v1/*` trả dữ liệu mẫu với khoá `vnre_test_`, khoá `vnre_live_` bị từ chối, `/docs` mang tên
  VNRE, DB cloud chỉ có bảng và dòng của `schema.sql` + `seed.sql`. Hàng PB38 chỉ xong khi ô này xanh; chữ ký Cổng
  Bằng chứng của vòng không phủ ô này (Hỏi-5).

### AC-9: Phạm vi nhánh
- **Given** diff của nhánh so với điểm cắt từ main
- **When** liệt tệp đổi
- **Then** chỉ bốn tệp mới dưới `data-api/scripts/` (`dung-db-ban-mau.mjs`, `kiem-db-ban-mau.mjs`, `ban-mau-ky-vong.json`,
  `kiem-ban-mau.sh`), `data-api/test/ban-mau*`, `docs/ops/ban-mau-data-api.md`, hồ sơ, tài
  liệu thiết kế, `_acceptance/config.yaml` và tệp sinh của lộ trình; không đổi `data-api/src/**`, `data-api/api/**`, `vercel.json`,
  `db/schema.sql`, `seed.sql`, `README.md`.

### AC-10: Lệnh dựng và lệnh soát chạy thật khi gọi qua đường tắt
- **Given** DB mẫu dựng bằng AC-1 và một thư mục tạm có đường tắt (symlink) trỏ thư mục `data-api/scripts/`
- **When** chạy `node <đường tắt>/kiem-db-ban-mau.mjs` và `node <đường tắt>/dung-db-ban-mau.mjs` (không cờ)
- **Then** lệnh soát in từng ô ĐẠT và thoát 0 như khi chạy qua đường thật; lệnh dựng in kế hoạch như khi chạy qua đường thật;
  không lệnh nào thoát 0 với đầu ra rỗng. Chiều đỏ: bản sao lệnh mang rào cũ (so `import.meta.url` với đường chưa giải đường tắt)
  chạy qua đường tắt thì in rỗng, và ca đo đỏ gọi tên lệnh.

## Coverage

Quét hình thái preset test-matrix, chân sản phẩm `[SUY-TỪ-REPO: data-api/src/middleware/auth.ts]` (rào PB31),
`[SUY-TỪ-REPO: data-api/db/schema.sql]` + `[SUY-TỪ-REPO: data-api/seed.sql]` (DB mẫu), `[SUY-TỪ-REPO: data-api/scripts/kiem-ban-chay.sh]`
(kiểm bản chạy); chân ngành `[NGÀNH: Stripe test mode — môi trường thử tách khoá và dữ liệu]`.

- Thế DB đích của lệnh dựng: trống · đã là DB mẫu · DB thật (có bảng, không dấu) (AC-1, AC-2). Ca «có bảng và có dấu `live`» không tồn
  tại: bảng dấu chỉ có ở lược đồ mẫu. Thước CE: luật rào một vế.
- Chế độ lệnh dựng: chạy thử · `--ghi` · `--sinh-ky-vong` (AC-1, AC-4).
- Ô soát DB: tập bảng · dấu · số dòng bảng seed · bảng không seed = 0 · bốn bảng khách bỏ qua · chỉ đọc (AC-3).
- Ô kiểm sau triển khai: sáu ô × có/không khoá thử × bản mẫu đúng / bản `test` trỏ DB thật / bản live / bản mở (AC-5, AC-8).
- Đường tới DB thật: lúc chạy (AC-6, rào PB31) · trong mã (AC-6, quét tĩnh) · trong tài liệu (AC-7).
- Bước cloud: DB · project Vercel · tên miền · khoá thử đầu tiên × lời riêng × cách lùi (AC-7, AC-8).
- Đường gọi lệnh: đường thật · đường tắt (AC-10; thêm ở Cổng Bằng chứng vòng 1, Ngoài-1).
- Ranh với PB37 và bản live (AC-9).
- Số trên DB máy thu: không đọc — vòng không chạm dữ liệu thật; mọi ô dựng trên cụm dùng một lần.

## Đường đo

- Ngưỡng «Địa chỉ bản mẫu trả /health ok, /v1/* dữ liệu mẫu với khoá thử, khoá thật bị từ chối, /docs tên VNRE»: số từ
  `kiem-ban-mau.sh https://<địa chỉ bản mẫu>` — AC-5 bảo đảm lệnh, AC-8 đo trên địa chỉ thật.
- Ngưỡng «DB bản mẫu chỉ có bảng và dòng từ schema.sql + seed.sql»: số từ `kiem-db-ban-mau.mjs` trên DB cloud — AC-3, AC-4 bảo đảm lệnh,
  AC-8 đo trên DB thật của bản mẫu.
- Ngưỡng «không có đường nào tới DB máy thu hay Supabase»: AC-6.

## Out of scope

- Đổi README hay trang `/docs` để ghi địa chỉ bản mẫu cho khách (hàng sau, khi tên miền đã có; README đang thuộc PB37).
- Cấp khoá thử từ trang Ops `/ops/api-clients` (hàng riêng, chờ chốt nơi chạy bản mẫu).
- Dữ liệu mẫu nhiều hơn `seed.sql`; làm mới dữ liệu mẫu định kỳ.
- Theo dõi, cảnh báo, hạn mức riêng cho bản mẫu.
- Đổi biến môi trường hay cấu hình của project Vercel `vnre-data-api` đang chạy.

## Notes

- Chữ ký Cổng Bằng chứng của vòng chỉ phủ AC-1–AC-7, AC-9 (phần trong kho). AC-8 đo trên địa chỉ thật sau bốn lời riêng, bằng lượt
  chấm và lượt ký riêng; tới lúc đó hàng PB38 chưa xong (Hỏi-5).

- Lệnh, khoá và DB mẫu đều nằm trong kho công khai qua `/sync-public`: tệp mới không chứa tên nguồn thật, máy chủ hay khoá thật.

- Known limits — chọn ở Cổng Bằng chứng 2026-12-14:
  - Ngoài-2: ô /v1/markets của lệnh kiểm sau triển khai chưa có ca đỏ cho danh sách thị trường trống hay có mã lạ.
  - Ngoài-3: phép thử chống lộ thông tin kết nối của lệnh dựng mới đối chứng đỏ cho mật khẩu, chưa cho tên máy chủ.
  - Ngoài-4: bộ đếm câu dữ liệu của AC-6 đối chứng bằng tổng ba đường, chưa chứng minh thấy được từng đường riêng.
  - Ngoài-5: tính chỉ đọc của lệnh soát đo trên hàm mở kết nối, chưa đo qua chính lệnh.

- Known limits — chọn ở Cổng Bằng chứng 2026-12-15:
  - Ngoài-1: phép đo khoá cũ của hồ sơ đổi tên VNRE (PB36) có thể xanh nhờ con số cloud đã lưu trong kho, không kiểm số ấy cũ hay mới.
  - Ngoài-2: lệnh dựng và lệnh soát DB mẫu từng im lặng thoát 0 khi chạy qua đường tắt — đã sửa ở AC-10, E12 xanh; ghi để giữ dấu.
  - Ngoài-3–Ngoài-6: bốn giới hạn chọn ngày 14/12 ở trên (khi đó là Ngoài-2–Ngoài-5), giữ nguyên.
