# PB12 — Bảng đường → lớp dữ liệu của data-api (data-api-bang-duong-lop)

Hàng PB12 của `docs/plan/lo-trinh.json` (đợt `quan-ly-khach-api-2811`, T2, sáu tiêu chí): «Mỗi đường của data-api thuộc đúng
một lớp dữ liệu khai ở một chỗ; đường chưa khai lớp thì đóng». Bắt khi: mọi đường đang mount có lớp trong bảng ở
`data-api/src/contract/`, bảng in vào `/openapi.json`, cấy một đường không khai thì test đỏ. Căn cứ: ROADMAP §3 mục 65
(Quản lý khách API, 28/11), đường găng `(PB12 → PB13 → PB14)`.

## 1. Vấn đề

Hôm nay mọi khoá đúng trong `DATA_API_KEYS` gọi được mọi đường, kể cả `/v1/listings` (tin rao từng tin). PB14 sẽ kiểm khoá
theo lớp đã thoả thuận (L0 danh mục · L1 thị trường tổng hợp · L2 tin rao từng tin · L3 liên hệ người bán). Muốn kiểm được thì
phải có MỘT bảng «đường → lớp» mà route, `/openapi.json` và test cùng đọc. Không có bảng, PB14 phải tự suy lớp từ tiền tố URL,
và một đường mới thêm vào sẽ mặc nhiên mở cho mọi khoá (fail-open) — đúng lớp lỗi PB10 vừa đóng cho sổ nguồn ẩn.

## 2. Phương án

- **Bảng ở một chỗ:** `data-api/src/contract/route-layers.ts` xuất `ROUTE_LAYERS`: khoá `"<METHOD> <đường Hono>"` (đúng chuỗi
  `method` + `path` của `app.routes`), giá trị một trong `L0 | L1 | L2 | none`. `none` = đường không mang dữ liệu
  (`/health`, `/openapi.json`, ba đường đã gỡ trả 410). Kiểu `DataLayer` và mô tả từng lớp cũng ở tệp này.
- **L3 không vào bảng đường:** L3 là khối trường `listAgent` NẰM TRONG tin rao (ROADMAP mục 65 câu 6: «tin mang khối
  `listAgent` … khi khoá có L3»), không phải một đường. PB18 gắn L3 ở mức trường; bảng PB12 ghi chú điều đó.
- **Đóng đường chưa khai:** middleware `routeLayer` (gắn sau `auth`, trước mọi route) tìm route xử lý đã khớp bằng
  `c.req.matchedRoutes` — route xử lý là phần tử có `handler.length < 2` (quy ước của chính Hono để tách middleware
  khỏi handler, `hono/dist/types/request.d.ts`). Hono chạy route xử lý khớp ĐẦU TIÊN theo thứ tự đăng ký, nên lớp ghi vào ngữ
  cảnh là lớp của route ấy; và lời gọi đóng khi BẤT KỲ route xử lý nào khớp nó chưa khai lớp — đường tĩnh mới cạnh `/:tham-số`
  không mượn lớp của đường kia, dù đăng ký trước hay sau (PB12 vòng 3, sửa finding vòng 2 «lấy route khớp cuối»). Có lời gọi
  khớp route xử lý chưa khai → 503
  `{"error":{"code":"ROUTE_LAYER_NOT_DECLARED","message":<chuỗi ghim>}}`, handler không chạy. Không khớp route nào → đi tiếp
  tới `notFound` (404) như cũ. Lớp tìm được ghi vào ngữ cảnh (`c.set("dataLayer", …)`) để PB14 đọc, PB12 không kiểm khoá.
- **In vào `/openapi.json`:** mỗi path của tài liệu mang `x-data-layer` đọc từ bảng (khớp đường Hono ↔ OpenAPI không theo tên
  tham số: `:upi` ↔ `{universalPropertyId}`); gốc tài liệu mang `x-data-layers` = mô tả bốn lớp L0–L3. Không path nào của
  tài liệu được viết lớp tay.
- **Không đổi hành vi đường đã khai:** mã và thân của 16 đường hôm nay giữ nguyên; thứ tự `auth` → `routeLayer` giữ 401/503
  của PB3 như cũ.

### Hỏi-1 — lớp của từng đường (chỉ người có)

Khuyến nghị (cột «Lớp»), đếm từ `app.routes` của `main` 6da78b9f6 (16 route xử lý, 4 middleware):

| Đường | Lớp khuyến nghị | Vì sao |
|---|---|---|
| `GET /health` | none | không dữ liệu; `auth` đã miễn khoá |
| `GET /openapi.json` | none | tài liệu tĩnh («carry no data», `auth.ts`) |
| `GET /v1/markets/:id/insights` | none | 410 GONE (HT20) |
| `ALL /v1/deals/*` | none | 410 GONE |
| `ALL /v1/asset-stats/*` | none | 410 GONE |
| `GET /v1/markets` | L0 | danh mục thị trường (id, tên, số tin) |
| `GET /v1/markets/:id` | L0 | một mục danh mục |
| `GET /v1/markets/:id/submarkets` | L0 | danh mục khu con |
| `GET /v1/properties` | L0 | danh bạ nhà: toà của dự án |
| `GET /v1/properties/lookup` | L0 | danh bạ nhà: tra một căn khách đã biết |
| `GET /v1/properties/:upi` | L0 | danh bạ nhà: một toà |
| `GET /v1/properties/:upi/units/:unitKey` | L0 | danh bạ nhà: một căn |
| `GET /v1/price-stats` | L1 | thống kê giá theo khu — số tổng hợp |
| `GET /v1/coverage` | L1 | độ phủ dữ liệu — số tổng hợp |
| `GET /v1/listings` | L2 | tin rao từng tin |
| `GET /v1/listings/:listingKey` | L2 | một tin rao |

Lối khác (mỗi lối nêu đủ đường đổi và số đếm; số ô assert của AC-1 vẫn là 16, giá trị theo lối người chọn):

| Lối | Đường đổi lớp | Đếm sau | Giá nếu chọn |
|---|---|---|---|
| A (khuyến nghị) | — | L0 7 · L1 2 · L2 2 · none 5 | — |
| B — markets là số tổng hợp | `GET /v1/markets`, `/v1/markets/:id`, `/v1/markets/:id/submarkets` → L1 | L0 4 · L1 5 · L2 2 · none 5 | khoá chỉ có L0 không liệt được thị trường để tra danh bạ nhà theo khu |
| C — căn riêng lẻ không là danh mục | `GET /v1/properties/lookup`, `/v1/properties/:upi/units/:unitKey` → L2 | L0 5 · L1 2 · L2 4 · none 5 | khoá L0 chỉ thấy toà, không tra được căn; thông tin dự án vẫn công khai (luật 5 sửa đổi 08/11) |

B và C chọn được cùng lúc (L0 2 · L1 5 · L2 4 · none 5). Đổi lớp sau này là sửa một dòng bảng, `/openapi.json` và test tự theo.

## 3. Bảng phủ ca (đếm từ mã thật, `app.routes` của 6da78b9f6)

| Chiều | Giá trị | Số | Ai đọc phía sau |
|---|---|---|---|
| Route xử lý đang mount | 16 (14 GET, 2 ALL) | 16 | PB14 (kiểm khoá theo lớp), `/openapi.json` (khách API) |
| Middleware (`handler.length ≥ 2`) | logger, cors, auth (`ALL /*`), properties `use` (`ALL /v1/properties/*`) | 4 | không vào bảng |
| Lớp | L0 7 · L1 2 · L2 2 · none 5 (theo Hỏi-1) | 16 | PB14, PB18 (L3 ở mức trường) |
| Path trong `/openapi.json` | 12 hôm nay (thiếu ba đường 410) | 12 | khách API |
| Chiều đỏ | bỏ một dòng · thêm dòng không mount · đổi lớp một đường · chốt cho qua · bỏ gắn middleware · đảo thứ tự với auth · bỏ in lớp | 7 | probe AC-4 |
| Không lan | 16 đường đã khai giữ mã; test data-api cũ xanh | — | AC-5 |

Ngoài phạm vi, vì: kiểm khoá theo lớp (PB14 — cần bảng khách, PB13); gắn L3 ở mức trường (PB18); route Next
`app/src/app/api/v1/**` (API của cổng Invest, không phải data-api).

## 4. Đụng PB10

Hai lối vào server (`src/index.ts`, `api/[...route].ts`) đều dùng `default` của `src/app.ts`; AC-2 đo đúng app ấy và, khi `taoApp` có
mặt, cả `taoApp(SOURCE_HIDDEN)`.


PB10 (`fix/data-api-nguon-an-dong-khi-so-rong`, chờ chấm) đổi `data-api/src/app.ts` (thêm `taoApp(dsNguonAn)`) và đoạn
`/openapi.json` của `/v1/listings`. Nhánh gộp sau giải xung đột: bảng PB12 không đổi số route (`taoApp` dựng cùng 16 route).
PB12 viết middleware và hàm in lớp sao cho gắn được vào cả `app` mặc định lẫn `taoApp` (một hàm `ganLopDuong(app)`).

## 5. Đặc tả UX

Bỏ: hàng nền API, không màn nào đổi (sổ: `bỏ đặc-tả-UX`).
