# data-api có bản deploy chạy được (AH2) — thiết kế

Hàng AH2 (`data-api-co-ban-chay`, T2, nền API, mốc MSA Pha 1 09/12). Không đổi mã `src/`, `api/`, `test/` của data-api.

## 1. Chẩn đoán (đo 07/12 22:57Z và tại máy 08/12)

- Project Vercel của data-api dựng kho công khai từ gốc (gốc kho = thư mục `data-api/`), preset **Hono**, Node 24. Cả ba lần
  triển khai (hai lần 21/10, một lần 07/12 22:57Z commit `2bc4e3f`) đỏ sau ~1 giây, trước bước cài gói:
  `Error: [invalid_function_runtime] Function Runtimes must have a valid version, for example now-php@1.0.0.`
- Gốc: `data-api/vercel.json` khai `functions["api/[...route].ts"].runtime = "@vercel/node@5"`. Khoá `runtime` của
  `functions` chỉ dành cho runtime cộng đồng và đòi phiên bản đủ ba số; runtime Node mặc định không được khai ở đó.
- Tái hiện tại máy: `vercel build` trên bản chép `data-api/` với cấu hình dự án ghi tay → cùng thông điệp.

## 2. Phương án

Bỏ khối `functions`, ghim `"framework": "hono"` trong `vercel.json`.

- Bộ dựng Hono của Vercel (`@vercel/hono`) chọn lối vào là tệp ĐẦU TIÊN trong `app, index, server, src/app, src/index,
  src/server` có nhập `hono`; ở data-api đó là `src/app.ts` (default export là app Hono). `src/index.ts` (máy chủ Node,
  `process.exit` khi cấu hình sai) chỉ nhập `@hono/node-server` nên không bị chọn. Bản dựng tại máy: một hàm
  `index.func` (handler `src/app.js`) sau route bắt mọi đường `/(.*) → /` — `/health`, `/openapi.json`, `/v1/*` phục vụ ở
  gốc tên miền.
- Ghim `framework` trong `vercel.json` để kho công khai tự đứng: không phụ thuộc preset đặt tay trên dashboard. Đo: bỏ
  ghim + preset «Other» → dựng hỏng («No Output Directory named "public"»), không có lối vào Hono.
- `api/[...route].ts` giữ nguyên (test PB12 `bang-duong-lop.test.ts` soát lệnh nhập của nó). Trên Vercel nó thành hàm thứ
  hai chỉ nhận `/api/<một đoạn>`; app Hono không có đường `/api/*` nên trả 404 `NOT_FOUND` như mọi đường lạ.

Lối khác đã xét:
- Ghim phiên bản đủ (`@vercel/node@5.x.y`): runtime mặc định khai trong `functions` vẫn là đường không chính thức, và
  preset Hono vẫn dựng thêm lối vào `src/app` — giữ hai lối vào cùng app mà không lợi gì.
- Bỏ preset (`framework: null`) + rewrite `/(.*) → /api/[...route]`: thêm một tầng chuyển đường tự viết; preset Hono của
  chính Vercel đã làm việc đó.

## 3. Kiểm

- `data-api/scripts/kiem-vercel-build.mjs` (công khai, chỉ đọc cây nguồn): `vercel build` trong bản chép tạm với preset
  «Other», soát lối vào + route, nạp hàm đã dựng trong tiến trình với môi trường như production (`VERCEL=1`, không
  `DATA_API_AUTH`, `DATABASE_URL` giả — pool nạp lười, `/health` và 401 không chạm DB), chạy `kiem-ban-chay.sh` lên nó; ba ô
  đỏ đối chứng (khối runtime cũ · bỏ ghim framework · lệnh kiểm đỏ khi `/health` 503 và khi đường dữ liệu không 401).
- `data-api/scripts/kiem-ban-chay.sh <url>`: hai lời gọi GET — dùng lại nguyên văn sau triển khai thật và sau khi lùi.
- Lệnh lùi: `vercel rollback <bản Ready trước> --yes` rồi `kiem-ban-chay.sh`; `vercel promote` để gỡ lùi. Ghi ở README.

## 4. Ranh giới

Vòng này không triển khai, không đẩy kho công khai, không chạy `sync-public`, không đổi biến môi trường Vercel, không tạo
bảng hay khoá trên cloud. Ba thứ chỉ đo được trên cloud (bản production Ready + kiểm, lùi đã chạy thử, khoá khách thật) là
tiêu chí chờ cổng: GS đẩy sau khi PR gộp, khoá thật cần lời riêng của Mạnh (ROADMAP §3 mục 65).
