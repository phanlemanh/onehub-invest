# Dựng bản mẫu VNRE Data API (`sandbox.vnre.io`) — hướng dẫn từng bước

Hàng PB38 triển khai bản mẫu (`_acceptance/data-api-trien-khai-ban-mau/`). Bản mẫu là một project Vercel riêng, chạy
`DATA_API_ENVIRONMENT=test` trên một DB Postgres riêng dựng từ `data-api/db/schema.sql` + `data-api/seed.sql`. Khách API gọi
nó bằng khoá thử `vnre_test_…` và chỉ nhận dữ liệu mẫu. Bản mẫu không có đường nào tới DB máy thu hay Supabase dữ liệu thật:
DB chỉ đến từ `DATABASE_URL`, và bản `test` trỏ nhầm DB thật thì trả `503 DATASET_MISMATCH` (PB31).

Lựa chọn đã chốt ở Cổng Phạm vi (Mạnh, 14/12/2026): DB Neon gói Free, vùng Singapore, tài khoản riêng tách khỏi Supabase ·
project Vercel `vnre-data-api-sandbox` nối kho công khai `vnre-data-api` nhánh `main`, trong team Vercel hiện có · tên miền
`sandbox.vnre.io` · Mạnh tạo tài khoản và token, phiên Claude chạy lệnh sau từng lời riêng.

**Ai làm gì.** Bốn bước cloud (DB, project Vercel, tên miền, khoá thử đầu tiên) mỗi bước **cần lời riêng của Mạnh** ngay trước
khi làm. Tạo tài khoản, đăng nhập, nhập mật khẩu là việc Mạnh. Các lệnh trong kho thì phiên Claude chạy được, sau lời ấy,
và báo số thật sau mỗi bước.

**Giữ bí mật.** Chuỗi kết nối DB, `LISTING_KEY_SECRET` và khoá thử không dán vào kho, kênh tin, hay chat. Đặt vào biến của
phiên terminal bằng `read -rs` (không hiện chữ, không vào lịch sử lệnh):

```bash
read -rs DATABASE_URL && export DATABASE_URL
```

## Trước khi bắt đầu

1. PR của PB38 đã gộp vào `main`, sau PB36 đổi tên VNRE Data API.
2. Mạnh gọi `/sync-public` để mã PB36 + PB38 lên kho công khai `vnre-data-api`. Thiếu bước này thì project Vercel dựng từ mã
   cũ và trang `/docs` của bản mẫu còn tên cũ.
3. Kiểm kho công khai đã mang tên mới: tệp `package.json` trên nhánh `main` của `vnre-data-api` có `"name": "vnre-data-api"`.

## Bước 1 — Tạo DB Postgres có PostGIS (Neon)

**Cần lời riêng của Mạnh** («tạo DB Neon cho bản mẫu») trước khi làm.

- Mạnh tạo tài khoản Neon riêng (không dùng chung đăng nhập với Supabase), gói **Free** (0 USD; 1 GB; DB ngủ sau 5 phút rảnh,
  lần gọi đầu sau khi ngủ chậm thêm khoảng nửa giây).
- Tạo project `vnre-data-api-sandbox`, vùng **AWS Asia Pacific (Singapore)**, Postgres bản mới nhất Neon cho chọn.
- Ở màn «Connection details» lấy HAI chuỗi kết nối của DB mặc định:
  - chuỗi **trực tiếp** (tắt «Connection pooling») — dùng cho lệnh dựng và soát ở bước 2 và bước 6;
  - chuỗi **pooler** (bật «Connection pooling», tên máy chủ có `-pooler`) — dùng cho biến `DATABASE_URL` của Vercel ở bước 3.
- PostGIS không cần bật tay: `schema.sql` tự chạy `CREATE EXTENSION IF NOT EXISTS postgis`, vai chủ DB của Neon làm được.

Kiểm sau: đặt chuỗi trực tiếp vào `DATABASE_URL` (khối `read -rs` ở trên) rồi chạy thử lệnh dựng — nó chỉ đọc:

```bash
node data-api/scripts/dung-db-ban-mau.mjs
```

Đạt khi in «DB đích: trống — sẽ áp schema.sql rồi seed.sql…» và thoát 0.

**Cách lùi:** xoá project trên Neon (Settings → Delete project). Chưa có gì khác trỏ vào DB này.

## Bước 2 — Dựng và soát DB mẫu

Không phải bước cloud mới: ghi vào DB vừa tạo ở bước 1, nằm trong lời riêng của bước 1.

```bash
node data-api/scripts/dung-db-ban-mau.mjs --ghi
node data-api/scripts/kiem-db-ban-mau.mjs
```

- Lệnh dựng áp `schema.sql` rồi `seed.sql` trong MỘT giao dịch. Rào nội dung: DB có bảng mà không mang dấu mẫu
  (`data_api_dataset = 'test'`) thì lệnh thoát 3 và không ghi gì — trỏ nhầm DB thật là bị chặn. Chạy lại trên DB đã là DB mẫu
  thì in «đã là DB mẫu» và không ghi lại.
- Lệnh soát chạy chỉ đọc: tập bảng thuộc `schema.sql`, dấu là `test`, số dòng từng bảng bằng
  `data-api/scripts/ban-mau-ky-vong.json`. Mọi dòng phải là `ĐẠT …`, thoát 0.

**Cách lùi:** dựng lại từ đầu bằng cách xoá và tạo lại DB mặc định trên Neon (Databases → Delete, rồi tạo lại cùng tên), chạy
lại hai lệnh trên.

## Bước 3 — Tạo project Vercel bản mẫu

**Cần lời riêng của Mạnh** («tạo project Vercel bản mẫu») trước khi làm. **Không đụng project `vnre-data-api` đang chạy**:
không đổi biến, tên miền hay cấu hình của nó.

- Trong team Vercel hiện có: Add New → Project → Import kho công khai `vnre-data-api`, nhánh `main`.
- Tên project `vnre-data-api-sandbox`. Root Directory để `.` (gốc kho công khai chính là thư mục `data-api/`). Framework do
  `vercel.json` của kho khai (Hono) — không chỉnh.
- Biến môi trường (Environment Variables), môi trường Production:

  | Biến | Giá trị |
  |---|---|
  | `DATABASE_URL` | chuỗi **pooler** của bước 1 |
  | `DATA_API_ENVIRONMENT` | `test` — tức `DATA_API_ENVIRONMENT=test` |
  | `LISTING_KEY_SECRET` | một giá trị MỚI, khác bản live; sinh bằng lệnh dưới, dán thẳng vào Vercel |
  | `DATA_API_AUTH` | **để vắng** (không tạo biến). Vắng ngoài môi trường mở nghĩa là tra khoá trong DB, như bản live |

  ```bash
  node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
  ```

  Thiếu `LISTING_KEY_SECRET` thì bản chạy trên Vercel không có khoá của `listingKey` và `/v1/listings` trả 503.
- Deploy. Ghi lại địa chỉ `*.vercel.app` mà Vercel cấp.

Kiểm sau (bốn ô không cần khoá):

```bash
bash data-api/scripts/kiem-ban-mau.sh https://<địa chỉ vercel.app của bản mẫu>
```

Đạt khi bốn dòng `ĐẠT` (`/health`, `/docs`, khoá thật bị từ chối, không khoá), một dòng `BỎ QUA /v1/me, /v1/markets`, thoát 0.

**Cách lùi:** xoá project `vnre-data-api-sandbox` (Settings → Delete Project). Project live không bị ảnh hưởng.

## Bước 4 — Gắn tên miền `sandbox.vnre.io`

**Cần lời riêng của Mạnh** («gắn sandbox.vnre.io») trước khi làm. Đối tác sẽ lưu địa chỉ này, nên đổi về sau phải báo lại từng
đối tác.

- Project `vnre-data-api-sandbox` → Settings → Domains → thêm `sandbox.vnre.io`.
- Ở nơi quản lý DNS của `vnre.io`: thêm đúng bản ghi CNAME mà Vercel hiện (tên `sandbox`, giá trị Vercel đưa). Không sửa bản
  ghi nào khác của `vnre.io`.
- Đợi Vercel báo «Valid Configuration» và cấp chứng chỉ HTTPS.

Kiểm sau:

```bash
bash data-api/scripts/kiem-ban-mau.sh https://sandbox.vnre.io
```

Đạt như bước 3: bốn dòng `ĐẠT`, thoát 0.

**Cách lùi:** gỡ `sandbox.vnre.io` khỏi Domains của project và xoá bản ghi CNAME `sandbox`. Địa chỉ `*.vercel.app` vẫn chạy.

## Bước 5 — Kiểm không khoá trên địa chỉ thật

Chưa có khoá thử nào, nên kiểm bốn ô không cần khoá trên địa chỉ cuối cùng, và soát DB cloud lần nữa (chuỗi **trực tiếp**):

```bash
bash data-api/scripts/kiem-ban-mau.sh https://sandbox.vnre.io
node data-api/scripts/kiem-db-ban-mau.mjs
```

Cả hai thoát 0. Một ô `KHÔNG ĐẠT` thì dừng, báo phiên giám sát kèm dòng lỗi; không sửa tay trên cloud.

## Bước 6 — Cấp khoá thử đầu tiên rồi kiểm đủ

**Cần lời riêng của Mạnh** («cấp khoá thử đầu tiên trên bản mẫu») trước khi làm.

- `DATABASE_URL` là chuỗi **trực tiếp** của DB mẫu (không phải Supabase). Lệnh cấp khoá ghi vào bốn bảng khách của DB mẫu:

  ```bash
  cd data-api && npm run khoa:tao -- --org "VNRE noi bo" --kind internal --by <thư điện tử của Mạnh> --thu
  ```

- Khoá `vnre_test_…` in ra MỘT lần; Mạnh cất vào trình quản lý mật khẩu. DB chỉ giữ băm.
- Kiểm đủ sáu ô và soát DB — đây là phép đo AC-8 của hồ sơ (`config:executors.test.pb38_that`), ba biến đặt tay, không ghi
  vào kho:

  ```bash
  read -rs VNRE_TEST_KEY && export VNRE_TEST_KEY
  export VNRE_SANDBOX_URL=https://sandbox.vnre.io
  bash data-api/scripts/kiem-ban-mau.sh "$VNRE_SANDBOX_URL"
  node data-api/scripts/kiem-db-ban-mau.mjs
  ```

  Đạt khi lệnh kiểm in sáu dòng `ĐẠT` và lệnh soát thoát 0. Bốn bảng khách có dòng không làm lệnh soát đỏ.
- Kết quả đưa vào lượt chấm và lượt ký riêng của AC-8 (Hỏi-5): tới lúc đó hàng PB38 chưa xong.

**Cách lùi:** thu hồi khoá trên DB mẫu (chuỗi trực tiếp), thay `<mã khoá>` bằng mã lệnh cấp in ở stderr:

```bash
psql "$DATABASE_URL" -c "UPDATE api_keys SET revoked_at = now(), revoked_by = 'manh' WHERE id = '<mã khoá>'"
```

Khoá bị thu hồi trả 401 ngay sau đệm 30 giây.
