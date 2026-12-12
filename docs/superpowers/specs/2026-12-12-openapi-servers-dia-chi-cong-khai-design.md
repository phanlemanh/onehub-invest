# PB27 — `/openapi.json` của data-api đủ để sinh trang tra cứu

Hàng PB27, đợt `cong-nha-phat-trien-1212` (ROADMAP §3 mục 76). Câu giao GS mở rộng 12/12: «/openapi.json của data-api đủ để
sinh trang tra cứu: servers đọc PUBLIC_URL, mọi tham số truy vấn được khai, securitySchemes Bearer và X-API-Key, mỗi đường dữ
liệu khai phản hồi 401, 403, 429». Trang Tra cứu API (PB29, dãy K2) sinh từ tệp này bằng Scalar hoặc Redoc.

## Hiện trạng (đo trên mã 7fd8fd3ff)

- `data-api/src/app.ts` dựng `servers: [{ url: "http://localhost:${PORT}" }]`; README khai `PUBLIC_URL` mà mã không đọc.
- Tham số truy vấn chỉ nằm trong câu `summary` (vd `/v1/listings`); không path nào có `parameters`. Path có `{id}`,
  `{listingKey}`, `{universalPropertyId}`, `{unitKey}` cũng không khai tham số đường dẫn.
- Không có `components.securitySchemes` hay `security`. Mã thật nhận hai lối: `Authorization: Bearer <khoá>`, nếu không thì
  `X-API-Key` (`src/middleware/auth.ts`, `docKhoa`).
- Mỗi đường chỉ khai 200 (và 404, 503 ở vài đường). Mã thật trả 401 UNAUTHORIZED (auth), 403 LAYER_NOT_GRANTED (layer-grant),
  429 kèm `Retry-After`, `X-RateLimit-Limit`, `X-RateLimit-Remaining` (quota).

## Cách làm

Tách phần dựng tài liệu khỏi `app.ts` sang `data-api/src/contract/openapi.ts` (cùng chỗ với `route-layers.ts`, `listing.ts`,
`property.ts` — các tệp hợp đồng đã sinh một phần tài liệu). `app.ts` chỉ gọi `taoTaiLieuOpenapi(process.env)`. Không đổi
middleware nào: `auth`, `routeLayer`, `layerGrant`, `quota` giữ nguyên từng byte.

1. **servers** — hàm thuần `serversTu(env)`:
   - `PUBLIC_URL` sau khi cắt khoảng trắng phân tích được bằng `new URL`, giao thức `https:`, không có tài khoản hay mật khẩu,
     không có `?` hay `#` → `servers: [{ url }]` với `url` là chuỗi ấy bỏ mọi gạch chéo cuối (đường con như `/api` giữ nguyên).
   - Trống hoặc xấu: `NODE_ENV` là `development` hay `test` → `http://localhost:${PORT ?? 3001}` như cũ; môi trường khác → bỏ
     hẳn khoá `servers` (OpenAPI 3.1 hiểu là `/`, trang tra cứu cùng nguồn gọi đúng). Đây là Hỏi-1 trên thẻ.
2. **parameters** — bảng `THAM_SO` trong `openapi.ts`, mỗi path một danh sách: tên, `in`, `required`, `schema` (kiểu, `enum`
   cho `kind`, số nguyên không âm cho `limit`/`offset`/`bedroomsTotal`, chuỗi số cho `project` của listings) và một câu mô tả.
   Tham số đường dẫn sinh từ khuôn path (`{x}` → `in: path, required: true`).
3. **security** — `components.securitySchemes`: `bearerAuth` (`type: http`, `scheme: bearer`) và `apiKeyAuth` (`type: apiKey`,
   `in: header`, `name: X-API-Key`); `security` toàn cục `[{ bearerAuth: [] }, { apiKeyAuth: [] }]` (một trong hai); `/health`
   ghi `security: []`.
4. **responses** — `components.responses`: `Unauthorized` (401), `LayerNotGranted` (403), `RateLimited` (429, khai ba header),
   cùng schema `Error` (`{ error: { code, message } }`). Mọi path có `x-data-layer` khác `none` gắn ba phản hồi này bằng `$ref`,
   giữ nguyên phản hồi đã khai.

## Đo

Một tệp test THUẦN `data-api/test/openapi-tai-lieu.test.ts` gọi `app.request("/openapi.json")` (auth bỏ qua đường này trước khi
chạm DB) và hàm `serversTu` với ma trận môi trường viết trước. Mỗi phép kiểm là một hàm trả danh sách lệch có thông điệp ghim
`PB27 <mục>: …`; mỗi hàm có cặp hai chiều trên cùng bản tài liệu: bản thật → rỗng, bản chép bị phá một chỗ → đúng thông điệp.
Bộ kiểm OpenAPI 3.1 chính thức: devDependency `@seriousme/openapi-schema-validator` (MIT, bản 2.12.0, kiểm theo JSON Schema
chính thức của OAS 3.1). Ranh giới diff (không đổi hành vi) đo bằng một script chỉ đọc `git diff`.

## Không làm

Đặt `PUBLIC_URL` trên Vercel, triển khai, `/sync-public` (lời riêng của Mạnh sau gộp) · `docs/api/openapi.yaml` (bản tài liệu
cũ ngoài data-api) · schema 200 đầy đủ cho mọi đường, phản hồi 400 · `/v1/me` (PB28).

## Đặc tả UX

Bỏ: hàng không chạm giao diện (sổ quyết định, dòng `bỏ đặc-tả-UX`).
