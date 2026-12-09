# data-api có bản deploy chạy được (AH2) — thiết kế

Hàng AH2 (`data-api-co-ban-chay`, T2, nền API, mốc MSA Pha 1 09/12). Không đổi mã `src/`, `api/`, `test/` của data-api.

## 1. Chẩn đoán (đo 07/12 22:57Z và tại máy 08/12)

- Project Vercel của data-api dựng kho công khai từ gốc (gốc kho = thư mục `data-api/`), preset **Hono**, Node 24. Cả ba lần
  triển khai (hai lần 21/10, một lần 07/12 22:57Z commit `2bc4e3f`) đỏ sau ~1 giây, trước bước cài gói:
  `Error: [invalid_function_runtime] Function Runtimes must have a valid version, for example now-php@1.0.0.`
- Gốc: `data-api/vercel.json` khai `functions["api/[...route].ts"].runtime = "@vercel/node@5"`. Khoá `runtime` của
  `functions` chỉ dành cho runtime cộng đồng và đòi phiên bản đủ ba số; runtime Node mặc định không được khai ở đó.
- Cấu hình project đo 07/12 23:00Z (`vercel project inspect onehub-data-api`, `vercel env ls` — chỉ tên):

  | Mục | Giá trị trên project | Bản dựng thử tại máy |
  |---|---|---|
  | Preset | Hono | «Other» + `framework: "hono"` trong vercel.json (mạnh hơn: không dựa preset dashboard) |
  | Node | 24.x | 24.x |
  | Root / Build / Output / Install | `.` / không / không / mặc định | như nhau (không override) |
  | Biến Production | chỉ `DATABASE_URL` | `DATABASE_URL` giả; `DATA_API_AUTH`, `DATA_API_KEYS` vắng; `VERCEL=1` |
  | Biến Preview | không có | — (bản Preview hỏng khi nạp vì thiếu `DATABASE_URL`: Out of scope) |

  Cấu hình này có thể đổi trên dashboard sau hôm nay: AC-6 bước (0) đo lại trước khi đẩy.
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

Lối khác đã xét (đo tại máy 07/12 23:1xZ, bản chép như §3):
- Ghim phiên bản đủ: `@vercel/node@37.0.0` (mới nhất) → `vercel build` đỏ `npm error ERESOLVE` (đòi `@vercel/build-utils`
  15.10.0, CLI mang 14.9.1); `@vercel/node@5.10.2` (bản 5 cuối) → dựng được nhưng VẪN dựng `index.func` từ `src/app` theo
  preset Hono, cộng hàm `api` — không bỏ được luật tự dò, chỉ thêm một builder cũ tải lúc dựng. Không lợi gì về tường minh.
- Bỏ preset (`framework: null`) + rewrite `/(.*) → /api/$1`: `vercel build` đỏ «No Output Directory named "public"»; và
  route zero-config của `api/[...route].ts` chỉ khớp một đoạn (`^/api/([^/]+)$` trong `config.json`), nên `/v1/markets/…`
  không tới được hàm và app thấy tiền tố `/api`. Muốn sống phải thêm thư mục output giả và viết lại đường — tầng tự viết.
- Rủi ro của luật tự dò (một tệp gốc `app|index|server.*` nhập `hono` thắng `src/app`) có thước canh: ô `do-loi-vao` của
  `kiem-vercel-build.mjs` cấy `server.ts` và đòi thước đỏ; `paths` của E1 phủ các tệp gốc đó.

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
