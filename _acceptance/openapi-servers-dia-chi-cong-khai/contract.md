---
schema_version: 1
feature: /openapi.json của data-api đủ để sinh trang tra cứu — servers đọc PUBLIC_URL, mọi tham số được khai, hai lối xác thực, mỗi đường dữ liệu khai 401, 403, 429
slug: openapi-servers-dia-chi-cong-khai
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [api]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-12
design_doc: docs/superpowers/specs/2026-12-12-openapi-servers-dia-chi-cong-khai-design.md
---

# Acceptance Contract: openapi-servers-dia-chi-cong-khai

## Context

Hàng PB27, đợt `cong-nha-phat-trien-1212` (ROADMAP §3 mục 76, Mạnh 12/12). Trang Tra cứu API (PB29) sinh từ `/openapi.json`;
hiện tệp in `servers` localhost, không khai tham số, không khai cách xác thực, không khai lỗi 401/403/429. Câu giao GS mở rộng
12/12. Hàng nền của mốc tài liệu: chỉ đổi bản mô tả, không đổi hành vi xác thực, lớp hay hạn mức.

## Criteria

### AC-1 — servers đọc PUBLIC_URL hợp lệ
Given `PUBLIC_URL` là một địa chỉ https hợp lệ (ma trận viết trước: `https://vnre.io`, `https://vnre.io/`, `https://vnre.io///`,
`  https://vnre.io  `, `https://vnre.io/api/`),
When đọc `/openapi.json` (hàm dựng tài liệu và app thật đang phục vụ),
Then `servers` có đúng một phần tử, `url` bằng chuỗi ấy sau khi cắt khoảng trắng và bỏ gạch chéo cuối (`https://vnre.io`,
`https://vnre.io/api`), không chứa `localhost`.

### AC-2 — PUBLIC_URL trống hay xấu không in địa chỉ sai ở bản chạy thật
Given `PUBLIC_URL` trống, vắng, hoặc xấu (ma trận viết trước: `http://vnre.io`, `ftp://vnre.io`, `vnre.io`, `https://u:p@vnre.io`,
`https://vnre.io/?a=1`, `https://vnre.io/#x`, `https://`),
When đọc `/openapi.json` với `NODE_ENV` là `development` hay `test`, rồi với `production` và với `NODE_ENV` vắng,
Then dev/test in `servers` `http://localhost:<PORT>` (PORT vắng → 3001); production và vắng KHÔNG có khoá `servers` (Hỏi-1).

### AC-3 — mọi tham số truy vấn được khai
Given ma trận viết trước path → tham số truy vấn (`/v1/markets`: country, limit · `/v1/listings`: kind, market, area,
bedroomsTotal, minBelowMedianPct, project, limit, offset · `/v1/price-stats`: area, market · `/v1/properties`: project, limit,
offset · `/v1/properties/lookup`: project, building, unitNumber),
When đọc `/openapi.json` và quét mọi tệp dưới `data-api/src/routes/` tìm lời đọc tham số (`query(…)`, `queries(…)`), ghép theo từng handler,
Then mỗi ô có đúng một tham số `in: query` cùng tên và có `schema`; `kind` khai `enum` đúng ba giá trị của `KIND`; ba tham số của
lookup `required: true`; một tên handler đọc mà path của nó không khai → đỏ, thông điệp gọi tên đường và tham số; lời đọc cả đối tượng tham số (`query()` không đối số) → đỏ, gọi tên tệp.

### AC-4 — tham số đường dẫn được khai
Given mọi path có đoạn `{x}`,
When đọc `/openapi.json`,
Then mỗi `{x}` có đúng một tham số `in: path`, `required: true`, cùng tên; không path nào khai tham số đường dẫn không có trong khuôn.

### AC-5 — hai lối xác thực được khai
Given mã nhận `Authorization: Bearer <khoá>` hoặc `X-API-Key`,
When đọc `/openapi.json`,
Then `components.securitySchemes` có `bearerAuth` (`type: http`, `scheme: bearer`) và `apiKeyAuth` (`type: apiKey`, `in: header`,
`name: X-API-Key`); `security` toàn cục là `[{bearerAuth: []}, {apiKeyAuth: []}]`; `/health` ghi `security: []`.

### AC-6 — mỗi đường dữ liệu khai 401, 403, 429
Given các path có `x-data-layer` khác `none`,
When đọc `/openapi.json`,
Then mỗi path ấy khai phản hồi 401, 403, 429 trỏ `components.responses` (`Unauthorized`, `LayerNotGranted`, `RateLimited`) dùng
chung schema `Error` (`error.code`, `error.message`); `RateLimited` khai ba header `Retry-After`, `X-RateLimit-Limit`,
`X-RateLimit-Remaining`; phản hồi đã khai trước (200, 404, 503) giữ nguyên; path lớp `none` không bị đòi.

### AC-7 — bản mô tả hợp lệ OpenAPI 3.1
Given bản `/openapi.json` ở cả ba nhánh `servers` (PUBLIC_URL hợp lệ · dev/test · production không servers),
When kiểm bằng bộ kiểm OAS 3.1 chính thức (`@seriousme/openapi-schema-validator`),
Then cả ba hợp lệ; bản chép bị phá (khoá `openapi` sai bản, phản hồi mang mã không phải số) → không hợp lệ.

### AC-8 — không đổi hành vi xác thực, lớp, hạn mức
Given nhánh so với `origin/main`,
When liệt tệp đổi,
Then không tệp nào dưới `data-api/src/middleware/`, `data-api/src/routes/`, `data-api/src/db/` đổi; tệp đổi trong `data-api/` chỉ
thuộc `src/app.ts`, `src/contract/openapi.ts`, `test/openapi-tai-lieu.test.ts`, `README.md`, `package.json`, `package-lock.json`.

### AC-9 — README và lộ trình khớp mã
Given dòng `PUBLIC_URL` của bảng biến môi trường trong `data-api/README.md` và hàng PB27 trong `docs/plan/lo-trinh.json`,
When đọc hai tệp,
Then dòng README nói đủ ba điều: chỉ nhận https, bỏ gạch chéo cuối, trống hay xấu thì dev/test in localhost còn bản chạy thật bỏ
`servers`; `cau_giao` của PB27 là câu giao mở rộng (nêu servers, tham số, xác thực, 401/403/429).

## Coverage

Quét hình thái (preset test-matrix), ba trục:
- Trục khối tài liệu: servers · tham số truy vấn · tham số đường dẫn · xác thực · phản hồi lỗi · hợp lệ toàn tệp
  [thước CE: câu giao GS 12/12 + bốn chỗ thiếu đo trên mã 7fd8fd3ff]
- Trục môi trường × PUBLIC_URL: development · test · production · vắng NODE_ENV × hợp lệ · trống · xấu (7 dạng)
  [thước CE: README bảng biến môi trường + `authMode` của `src/middleware/auth.ts`]
- Trục đường: 12 path của tài liệu chia theo lớp L0 · L1 · L2 · none [thước CE: `src/contract/route-layers.ts`]

Core: AC-1 tới AC-7 phủ trục khối × môi trường; AC-8 giữ hành vi; AC-9 giữ tài liệu kèm. Later: phản hồi 400 và schema 200 đầy
đủ cho mọi đường; header `X-RateLimit-*` trên 200. Never: `docs/api/openapi.yaml` (bản ngoài data-api, sổ data-api-bang-duong-lop
d-20261129T073627Z-14 đã để ngoài).

## Out of scope

- Đặt `PUBLIC_URL=https://vnre.io` trên Vercel, triển khai, `/sync-public` — lời riêng của Mạnh sau gộp (ROADMAP §3 mục 76).
- `docs/api/openapi.yaml` (bản tài liệu cũ ngoài data-api) giữ nguyên.
- Phản hồi 400 và schema thân 200 đầy đủ cho mọi đường; header hạn mức trên phản hồi 200.
- Đường `/v1/me` (PB28) và trang tài liệu (PB29, PB30).

## Notes

- Đo bằng test thuần, không DB: `/openapi.json` được `auth` phục vụ trước mọi tra khoá, không chạm pool.
- Lượt chấm chạy trên M5 (Mac mini không chạy test chạm DB khi không giữ s4); suite data-api toàn bộ chạm DB.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-12:
  - Ngoài-1: Tài liệu /v1/properties ghi mỗi trang tối đa 200 toà, trong khi API chỉ trả tối đa 100.
  - Ngoài-2: Tài liệu /v1/listings chưa nói lọc theo dự án hay theo mức dưới giá giữa sẽ chỉ trả các căn giá tốt.
  - Ngoài-4: Cùng lỗi trần 200/100 của /v1/properties, do lượt soát thứ hai ghi lại.
  - Ngoài-5: Cùng lỗi lọc theo dự án ngầm trả căn giá tốt của /v1/listings, do lượt soát thứ hai ghi lại.
  - Ngoài-6: Phép kiểm README chỉ dò từ khoá, nên xoá mất câu giải thích địa chỉ công khai sau này vẫn có thể báo đạt.
