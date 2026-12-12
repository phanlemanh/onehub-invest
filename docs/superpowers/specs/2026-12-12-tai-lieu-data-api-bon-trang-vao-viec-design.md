# PB29 tài liệu bốn trang vào việc — thiết kế

Hàng PB29 (đợt `cong-nha-phat-trien-1212`, ROADMAP §3 mục 76, luật 9 «Mặt thứ ba», `docs/architecture/portals.md` «Mặt 3»).
Hồ sơ: `_acceptance/tai-lieu-data-api-bon-trang-vao-viec/`.

## Mục tiêu

Lập trình viên của khách API mở `/docs` của data-api, đọc Tổng quan, Bắt đầu nhanh, Xác thực và Tra cứu API, rồi gọi được
lời gọi đầu tiên bằng khoá của mình. Năm trang còn lại của đợt 1 là PB30.

## Cách phục vụ

- Bốn đường `GET /docs`, `/docs/quickstart`, `/docs/authentication`, `/docs/reference` do chính app Hono của data-api trả,
  đăng ký **trước** `auth`, `routeLayer`, `layerGrant`, `quota` trong `data-api/src/app.ts` (sau `logger`, `cors`). Handler trả
  HTML ngay, không gọi `next()`, nên không middleware khoá, lớp, hạn mức nào chạy và không câu DB nào chạm. Không sửa tệp nào
  trong `data-api/src/middleware/**` (đường T3 của kho).
- Nội dung trang nằm trong mã: ba trang viết tay ở `data-api/src/docs/pages.ts`, khung chung và trang Tra cứu ở
  `data-api/src/docs/khung.ts` (chuỗi HTML tĩnh). Không đọc tệp đĩa lúc
  phục vụ, nên bản Node cục bộ và bản Vercel (`api/[...route].ts` → `src/app.ts`) trả cùng một trang.
- Bốn dòng `none` trong `data-api/src/contract/route-layers.ts` (bảng đường → lớp vẫn đủ mọi route). `/openapi.json` không thêm
  đường `/docs` — tài liệu không phải API.
- Khung chung: tiêu đề «OneHub Data API — Tài liệu», thanh điều hướng bốn mục, mục đang xem đánh dấu `aria-current="page"`,
  chân trang có phiên bản `API_VERSION`. CSS nội tuyến nhỏ, không phụ thuộc gói giao diện nào của `app/`.
- Địa chỉ gốc trong ví dụ = gốc của chính lời gọi tới trang (`new URL(c.req.url).origin`): chạy cục bộ ra
  `http://localhost:3001`, trên `vnre.io` ra `https://vnre.io`. Không dựng cứng tên miền (DNS chưa phân giải lúc chốt) và
  không đọc `PUBLIC_URL` (hàng PB27).

## Bốn trang

| Trang | Đường | Nội dung |
|---|---|---|
| Tổng quan | `/docs` | API phục vụ gì (thị trường, tin rao theo RESO DD 2.1, thống kê giá, danh bạ nhà); bốn lớp dữ liệu L0–L3 đọc từ `DATA_LAYERS`; địa chỉ gốc; phiên bản; dẫn tới ba trang kia |
| Bắt đầu nhanh | `/docs/quickstart` | Ba bước: nhận khoá (owner cấp; liên hệ để nhận — chưa hứa khoá thử tự lấy, PB31/PB32), gọi `GET /health` không khoá, gọi `GET /v1/markets` với `Authorization: Bearer YOUR_API_KEY` (khối lệnh gắn `data-step="first-call"`); kết quả mẫu chỉ gồm khoá có trong thân thật; lỗi thường gặp |
| Xác thực | `/docs/authentication` | Hai lối đưa khoá (`Authorization: Bearer`, `X-API-Key`); khoá tiền tố `ohk_`; giữ khoá bí mật; bảng mã lỗi 401 `UNAUTHORIZED`, 403 `LAYER_NOT_GRANTED`, 429 `DAILY_QUOTA_EXCEEDED` + `Retry-After`, 503 `AUTH_NOT_CONFIGURED` — chữ mã đọc từ hằng trong mã |
| Tra cứu API | `/docs/reference` | Bộ dựng tài liệu (chốt ở Cổng Phạm vi: Scalar khuyến nghị) nạp `/openapi.json` của cùng gốc; phiên bản bộ dựng ghim; tắt điều khiển thử gọi (PB34) |

Ví dụ khoá luôn là chỗ giữ `YOUR_API_KEY`, không bao giờ một khoá đúng khuôn. Nguồn chỉ gọi bằng mã `S0x`; không nhắc ngày
sinh, giới tính, mã tài khoản nhắn tin, tin S02, S08.

## Đo

- Test thuần `data-api/test/docs.test.ts` (không DB: `DATABASE_URL` trỏ cổng chết, `DATA_API_AUTH=db`): bốn trang 200 HTML,
  điều hướng đủ bốn liên kết, không cần khoá, khoá sai vẫn 200, không đầu `X-RateLimit-*`, gốc ví dụ theo gốc lời gọi (hai
  gốc → hai chuỗi), mã lỗi trên trang Xác thực khớp hằng, trang Tra cứu nạp `/openapi.json` cùng gốc với phiên bản bộ dựng ghim,
  không thẻ script nào khác; quét chữ cấm. Mỗi ca có chiều đỏ trên cùng khuôn (gỡ thứ tự đăng ký → 401; đổi hằng mã → đỏ).
- Script `scripts/data-api-docs-bat-dau-nhanh.sh` (PostGIS dùng một lần như `scripts/data-api-ten-nguon-db.sh`): áp
  `db/schema.sql` + `seed.sql`, tạo khoá bằng `npm run khoa:tao`, chạy data-api ở `DATA_API_AUTH=db`, rút lệnh `curl` của bước
  ba trên trang Bắt đầu nhanh, thay `YOUR_API_KEY` bằng khoá thử → 200; cùng lệnh không khoá → 401.
- Quét tên nguồn thật: đọc `source_registry` của DB máy (chỉ in số đếm, không in tên), quét chữ bốn trang đã dựng. Chạy ở M5.
- Bộ test data-api đầy đủ (`executors.test.dapi_khoa_toan`) giữ xanh — các đường `/v1` không đổi.
- `ui-check`: mở bản chạy cục bộ, trang Tra cứu liệt đủ số đường của `/openapi.json`; chụp bốn trang.

## Ngoài phạm vi

Năm trang PB30; triển khai Vercel, `PUBLIC_URL`, DNS, `/sync-public`, cấp khoá thật (lời riêng của Mạnh); thử gọi trên trang,
SDK (đợt 3, PB34); bảng điều khiển có đăng nhập (PB33).
