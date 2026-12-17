---
feature_slug: data-api-trien-khai-ban-mau
criterion: AC-8
eval: E9
run_id: tc8-20261215T022935Z
cmd: config:executors.test.pb38_that
exit_code: 0
verifier: phiên P1 «PB38 triển khai bản mẫu» (Claude, Mac mini) — chạy đúng lệnh của khoá cấu hình, không qua tác tử con
verified_at: 2026-12-15T02:29:44Z
code_commit: e6915e95acb409e9f54e5617afdb634eb5e41005
sandbox_url: https://sandbox.vnre.io
human_signoff: Mạnh 2026-12-15
---

# Tiêu chí 8 — bản mẫu thật qua lệnh kiểm

Lượt đo và lượt ký riêng của AC-8 (Hỏi-5). Chữ ký Cổng Bằng chứng ngày 2026-12-15 phủ AC-1–AC-7, AC-9, AC-10; tệp này phủ
AC-8. Ô E9 trong `evals.yaml` giữ `status: not-run` vì làn ghim lại không có ba biến đặt tay; số đo của nó ở đây.

## Lệnh và biến

`config:executors.test.pb38_that`, chạy từ gốc kho ở commit `e6915e95a` (main sau khi gộp PR #773; mã lệnh kiểm trùng bản đã
đẩy sang kho công khai `vnre-data-api` ở commit `2aca8a988`):

```
test -n "$VNRE_TEST_KEY" && test -n "$DATABASE_URL" && bash data-api/scripts/kiem-ban-mau.sh "$VNRE_SANDBOX_URL" && node data-api/scripts/kiem-db-ban-mau.mjs
```

- `VNRE_SANDBOX_URL` = `https://sandbox.vnre.io`
- `VNRE_TEST_KEY` = khoá thử đầu tiên (`vnre_test_`, 53 ký tự), đọc từ tệp riêng trên máy thu, không ghi vào kho
- `DATABASE_URL` = chuỗi kết nối trực tiếp (không qua bộ gộp) của DB mẫu trên Neon, đọc từ cùng tệp riêng, không ghi vào kho

## Kết quả — thoát 0, bắt đầu 2026-12-15T02:29:35Z, kết thúc 2026-12-15T02:29:44Z

Lệnh kiểm sau triển khai (đủ sáu ô):

```
ĐẠT /health: 200 ok
ĐẠT /docs: 200, tên VNRE Data API
ĐẠT /v1/me: 200, environment test
ĐẠT /v1/markets: 200, 3 thị trường mẫu
ĐẠT khoá thật bị từ chối: 401 KEY_ENVIRONMENT_MISMATCH
ĐẠT không khoá: 401 UNAUTHORIZED
```

Lệnh soát DB cloud so với tệp kỳ vọng:

```
ĐẠT tập bảng: 41 bảng
ĐẠT dấu data_api_dataset: test
ĐẠT số dòng — 37/37 bảng so số dòng; bảng có dòng:
  areas 15 · asset_nodes 1 · buildings 1 · data_api_dataset 1 · field_assertions 4 · listings 60 · market_asset_stats 12
  nights 1800 · offer_price_rank 20 · properties 20 · property_offers 20 · registry_aliases 2 · sale_offers 27
  source_registry 4 · units 1
  22 bảng còn lại: ĐẠT 0 dòng (tên không chép vào đây — vài tên bảng mang tên nguồn)
```

Bốn bảng khách API không so số dòng (thiết kế, mục 2): sau khi cấp khoá chúng có dòng của khách thử đầu tiên.

Chiều đỏ, cùng lệnh, cùng phiên: bỏ `VNRE_TEST_KEY` → thoát 1; bỏ `DATABASE_URL` → thoát 1.

## Bốn bước cloud và lời riêng

Giờ của từng lời: không ghi được (phiên không có dấu giờ của tin nhắn); thứ tự đúng như dưới.

| Bước | Lời của Mạnh ở phiên P1 | Đã làm |
|---|---|---|
| 1. DB | «Cho tạo DB Neon cho bản mẫu» · «Dùng tổ chức Launch» · «Tôi đã thanh toán xong hãy tạo tiếp» | Neon `vnre-data-api-sandbox` (Neon ID `tiny-snow-93293162`), vùng `aws-ap-southeast-1`, Postgres 18, tạo qua tích hợp Neon của Vercel; tắt Managed Better Auth và Realtime; dựng bằng `dung-db-ban-mau.mjs --ghi` (41 bảng) |
| — `/sync-public` | gọi `/sync-public`, rồi «Chỉ đẩy data-api» | `vnre-data-api` main `fa1740ad9` → `2aca8a988` «VNRE Data API 0.2.0 — 2026-12-15», cây = `data-api/` của `e6915e95a`, đẩy không ép; kho app không đẩy |
| 2. Project Vercel | «Cho tạo project Vercel bản mẫu» | `vnre-data-api-sandbox` (`prj_5Xte3cITtzlO4lhTW5aadri5kvKB`), nối `phanlemanh/vnre-data-api` nhánh `main`, preset Hono, Node 24.x; biến production: `DATABASE_URL` (bộ gộp, bí mật), `DATA_API_ENVIRONMENT=test`, `PUBLIC_URL=https://sandbox.vnre.io`, `LISTING_KEY_SECRET` (ngẫu nhiên, riêng bản mẫu, bí mật); `DATA_API_AUTH` vắng |
| 3. Tên miền | «Cho gắn sandbox.vnre.io» | gắn vào project bản mẫu, Vercel tự xác minh (DNS `vnre.io` ở Vercel); HTTPS `*.vnre.io` Let's Encrypt |
| 4. Khoá thử đầu tiên | «Cho cấp khoá thử đầu tiên trên bản mẫu» | `npm run khoa:tao -- --org "VNRE — khoá thử bản mẫu đầu tiên" --kind internal --by "Mạnh" --thu` trên DB mẫu; khách `21405023-787a-4492-909f-14624f9142fc`, khoá `c3611379-f59c-4fcc-a8e7-0d7affb23eb5` |

Lệch so với lời ở Cổng Phạm vi (ghi sổ quyết định cùng commit):

- Hỏi-1 chọn «Neon gói Free, tài khoản riêng». Tài khoản Neon Mạnh đăng nhập là tổ chức gói Launch do Vercel quản lý, có sẵn
  project của sản phẩm khác; Mạnh chọn «Dùng tổ chức Launch» (trả theo mức dùng, hoá đơn Vercel).
- Hỏi-2 ghi hai biến (`DATABASE_URL`, `DATA_API_ENVIRONMENT`). Thêm `LISTING_KEY_SECRET` vì thiếu nó trên Vercel thì
  `/v1/listings` trả 503 (`data-api/src/lib/listing-key.ts`), và `PUBLIC_URL` để `/openapi.json` ghi máy chủ bản mẫu.

## Cách lùi

- Khoá thử: thu hồi khoá `c3611379-…` trên DB mẫu (đặt `revoked_at`), hay bỏ cả DB.
- Tên miền: gỡ `sandbox.vnre.io` khỏi project bản mẫu.
- Project: xoá project Vercel `vnre-data-api-sandbox` — project `vnre-data-api` đang chạy không đổi.
- DB: xoá tài nguyên `vnre-data-api-sandbox` ở mục Storage của Vercel (Neon `tiny-snow-93293162`).
