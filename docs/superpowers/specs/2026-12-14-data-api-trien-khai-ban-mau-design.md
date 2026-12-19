# PB38 triển khai bản mẫu — thiết kế

Hàng PB38 (`docs/plan/lo-trinh.json`), đợt `cong-nha-phat-trien-1212`, hạng T3. Hồ sơ `_acceptance/data-api-trien-khai-ban-mau/`.
Đứng trên PB31 (khoá thử chỉ chạy ở bản `DATA_API_ENVIRONMENT=test`, đã gộp #767) và PB36 (tên VNRE Data API, tiền tố `vnre_`).

## Mục tiêu

Lập trình viên của khách API gọi bản mẫu ở một địa chỉ riêng (đề xuất `sandbox.vnre.io`) bằng khoá `vnre_test_…` và nhận dữ
liệu mẫu. Bản mẫu là một project Vercel riêng, trỏ một DB Postgres riêng dựng từ `data-api/db/schema.sql` + `data-api/seed.sql`,
đặt `DATA_API_ENVIRONMENT=test`, không có đường nào tới DB máy thu hay Supabase dữ liệu thật.

## Cái đã có (không làm lại)

- PB31 ở `data-api/src/middleware/auth.ts`: bản `test` chỉ nhận khoá thử; khoá `vnre_live_…` bị từ chối `401
  KEY_ENVIRONMENT_MISMATCH` TRƯỚC khi tra DB; bản `test` trỏ DB không mang dòng dấu `data_api_dataset = 'test'` thì mọi đường dữ
  liệu `503 DATASET_MISMATCH` và bản Node không khởi động. DB dựng từ migration (DB máy thu, Supabase) không có bảng dấu.
- `vercel.json` + `api/` đã dựng được trên Vercel (preset Hono); `scripts/kiem-vercel-build.mjs` dựng thử tại máy;
  `scripts/kiem-ban-chay.sh` kiểm `/health` và `401` không khoá; `npm run khoa:tao -- … --thu` cấp khoá thử.
- Project Vercel `vnre-data-api` dựng từ kho công khai `phanlemanh/vnre-data-api` (gốc kho = thư mục `data-api/`, đẩy bằng
  `/sync-public` — lệnh chỉ Mạnh gọi).

## Phần trong kho (vòng này làm)

Mọi tệp đều MỚI; không sửa `src/`, `vercel.json`, `api/`, `db/schema.sql`, `seed.sql`, `README.md` (ranh với PB37 đang đổi
chuỗi mã nhà ở các tệp ấy; không đổi biến hay cấu hình của project live).

1. **`data-api/scripts/dung-db-ban-mau.mjs`** — dựng DB mẫu trên `DATABASE_URL`. Mặc định CHẠY THỬ: in DB đích đang ở thế nào và
   sẽ làm gì, không ghi. `--ghi` mới áp `db/schema.sql` rồi `seed.sql` (đọc từ đĩa, một giao dịch). Rào nội dung, một luật:
   chỉ ghi khi lược đồ `public` không có bảng nào ngoài bảng của phần mở rộng (PostGIS `spatial_ref_sys`). DB đã mang dấu `test`
   → «đã là DB mẫu», thoát 0, không ghi lại. Còn lại (DB có bảng mà không có dấu — mọi DB dữ liệu thật) → thoát 3, không câu ghi
   nào, lời ghim gọi tên số bảng lạ. Không in `DATABASE_URL`.
2. **`data-api/scripts/kiem-db-ban-mau.mjs`** — soát CHỈ ĐỌC (`SET SESSION CHARACTERISTICS AS TRANSACTION READ ONLY`): bảng
   trong `public` là tập con của bảng `schema.sql` (cộng bảng của phần mở rộng); dấu `data_api_dataset` = `test`; mỗi bảng dữ liệu
   có đúng số dòng của tệp kỳ vọng; bảng dữ liệu không có trong seed thì 0 dòng; bốn bảng khách API (`api_clients`,
   `api_agreements`, `api_keys`, `api_usage_daily`) không so số dòng (cấp khoá và gọi API ghi vào đó). Đỏ thì in đúng ô lệch.
3. **`data-api/scripts/ban-mau-ky-vong.json`** — tệp kỳ vọng máy sinh: danh sách bảng của `schema.sql`, số dòng từng bảng sau
   khi áp `seed.sql`, mã thị trường mẫu. Sinh bằng `dung-db-ban-mau.mjs --sinh-ky-vong` trên một DB trống thật (đường viết thật,
   không đếm câu INSERT bằng tay). Test đỏ khi `schema.sql`/`seed.sql` đổi mà tệp kỳ vọng chưa sinh lại, lời ghim nêu lệnh sinh.
4. **`data-api/scripts/kiem-ban-mau.sh <url>`** — lệnh kiểm sau triển khai; khoá thử đọc từ biến `VNRE_TEST_KEY` (không qua đối
   số, không in ra). Sáu ô: `/health` 200 `ok`; `/docs` chứa «VNRE Data API» và không chứa «onehub»; `/v1/me` khoá thử → 200
   `environment: test`; `/v1/markets` khoá thử → 200, mọi mã thị trường thuộc danh sách mã thị trường `seed.sql` của tệp kỳ vọng và không rỗng; một khoá
   `vnre_live_` dựng ngẫu nhiên → 401 `KEY_ENVIRONMENT_MISMATCH`; không khoá → 401. Thiếu `VNRE_TEST_KEY` → chỉ chạy ô 1, 2, 5,
   6 (bốn dòng ĐẠT) và gọi tên hai ô bỏ (`/v1/me`, `/v1/markets`) (dùng được trước khi cấp khoá thử đầu tiên).
5. **`data-api/test/ban-mau.test.ts`** — trên cụm dùng một lần của `db/db-thu.sh --chay-trong` (DB lượt dựng từ migration đóng
   vai DB thật, như PB31): dựng DB mẫu bằng lệnh 1, soát bằng lệnh 2, chạy bản data-api tại máy trên DB mẫu rồi chạy lệnh 4;
   mỗi phép đo có chiều đỏ trên cùng fixture.
6. **`docs/ops/ban-mau-data-api.md`** — hướng dẫn từng bước cho phần cloud, mỗi bước cloud ghi «cần lời riêng của Mạnh», lệnh
   kiểm sau, cách lùi.

## Phần cloud (KHÔNG làm trong vòng; mỗi bước một lời riêng)

1. Tạo DB Postgres có PostGIS (nhà cung cấp và gói: Hỏi-1). 2. Dựng DB mẫu bằng lệnh 1, soát bằng lệnh 2. 3. Tạo project
Vercel bản mẫu, đặt `DATABASE_URL` (DB mẫu) và `DATA_API_ENVIRONMENT=test`, để `DATA_API_AUTH` vắng như bản live (vắng ngoài môi trường mở = tra khoá DB) (Hỏi-2). 4. Gắn tên miền
(Hỏi-3). 5. Kiểm bằng lệnh 4 không khoá. 6. Cấp khoá thử thật đầu tiên bằng `khoa:tao --thu` trên DB mẫu, chạy lệnh 4 đủ sáu ô.
```mermaid
flowchart LR
  G[PR PB38 gộp main<br/>sau PB36] --> S[Mạnh /sync-public]
  S --> B1{{lời riêng 1}} --> D[Tạo DB PostGIS] --> D2[dựng + soát DB mẫu]
  D2 --> B2{{lời riêng 2}} --> V[Project Vercel<br/>biến test]
  V --> B3{{lời riêng 3}} --> N[Gắn sandbox.vnre.io] --> K1[kiem-ban-mau.sh<br/>4 ô không khoá]
  K1 --> B4{{lời riêng 4}} --> T[Khoá thử đầu tiên] --> K2[kiem-ban-mau.sh 6 ô<br/>+ kiem-db = AC-8] --> X[Ký AC-8 · PB38 xong]
```

Điều kiện trước bước 3: mã PB36 đã lên kho công khai qua `/sync-public`, không thì `/docs` của bản mẫu còn tên cũ.

## Lựa chọn đã quyết (căn cứ ở sổ quyết định)

- Không thêm `vercel.json` riêng cho bản mẫu: Vercel đọc cấu hình ở gốc kho; bản mẫu khác bản live chỉ ở biến môi trường.
- Rào «DB thật» bằng NỘI DUNG DB (có bảng mà không dấu → từ chối), không bằng danh sách máy chủ cấm: danh sách tên máy chủ
  phải ghi tên máy chủ thật vào kho công khai và chặn luôn lối Supabase của Hỏi-1.
- «Không có đường tới DB thật» chứng ở hai lớp: rào PB31 lúc chạy (đo lại trên bản mẫu trỏ DB lượt, qua đúng ứng dụng mà lối vào `api/` của Vercel bọc — trả 503 từng lời gọi — và qua bản Node — từ chối khởi động) và quét tĩnh mã chạy của
  data-api (`src/`, `api/`, `vercel.json`, tệp mới của vòng) không chứa chuỗi kết nối hay máy chủ DB — DB chỉ đến từ `DATABASE_URL`.
- Hàng chỉ XONG khi địa chỉ thật qua lệnh 4 và DB cloud qua lệnh 2 (AC-8) — luật «hàng xong khi số trên màn đổi». Chữ ký Cổng Bằng chứng
  của vòng chỉ phủ phần trong kho; AC-8 đo sau triển khai và cần lượt ký riêng (Hỏi-5).

## Ngoài phạm vi

Đổi README hay trang `/docs` để ghi địa chỉ bản mẫu (sau khi tên miền có, hàng riêng); cấp khoá thử từ trang Ops (chờ hàng
riêng); bảng điều khiển khách; dữ liệu mẫu nhiều hơn `seed.sql`; theo dõi, cảnh báo cho bản mẫu.
