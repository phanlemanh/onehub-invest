---
schema_version: 1
feature: Mỗi đường của data-api thuộc đúng một lớp dữ liệu khai ở một bảng trong data-api/src/contract/; đường chưa khai lớp thì đóng (503), bảng in vào /openapi.json (PB12)
slug: data-api-bang-duong-lop
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [api]
status: signed-off
design_doc: docs/superpowers/specs/2026-11-29-data-api-bang-duong-lop-design.md
approved_by: Mạnh
approved_at: 2026-11-29
---

# Acceptance Contract: data-api-bang-duong-lop

## Context

Hàng PB12 của lộ trình (đợt quản lý khách API, ROADMAP §3 mục 65): PB14 sẽ kiểm khoá theo lớp đã thoả thuận (L0 danh mục ·
L1 thị trường tổng hợp · L2 tin rao từng tin · L3 liên hệ người bán), nên cần MỘT bảng «đường → lớp» mà route, `/openapi.json`
và test cùng đọc. Hôm nay mọi khoá đúng gọi được mọi đường và một đường mới thêm vào mặc nhiên mở. Đếm từ `app.routes` của
`main` 6da78b9f6: 16 route xử lý, 4 middleware. L3 là khối trường trong tin (PB18), không vào bảng đường. Phương án: design §2.
Hàng nền API: không ô nào trên màn Invest đổi.

## Criteria

- AC-1: Given `app` của `data-api/src/app.ts` và bảng `ROUTE_LAYERS` của `data-api/src/contract/route-layers.ts`, When liệt
  route xử lý của `app.routes` (phần tử có `handler.length < 2` — quy ước của Hono) thành khoá `"<method> <path>"` và so với
  khoá của bảng theo ma trận hai chiều, Then không route nào thiếu dòng bảng, không dòng bảng nào không có route, mỗi giá trị
  thuộc `L0 | L1 | L2 | none`, lớp từng đường đúng bảng đã duyệt ở Hỏi-1 (viết trước trong test); số ô assert = 16 (số route
  xử lý hôm nay, viết trước trong test).
- AC-2: Given app mà hai lối vào server thật phục vụ (`src/index.ts` và `api/[...route].ts` đều dùng `default` của
  `src/app.ts` — test soát hai lệnh nhập ấy), với một route cấy trong tiến trình test không có trong bảng (`GET /v1/pb12-cay` và
  `ALL /v1/pb12-cay-all/*`, handler đếm số lần chạy), When gọi hai đường cấy, Then cả hai trả 503 với thân đúng
  `{"error":{"code":"ROUTE_LAYER_NOT_DECLARED","message":<chuỗi ghim>}}` và bộ đếm handler bằng 0; khi `src/app.ts` xuất
  `taoApp` (PB10 gộp trước) thì cùng ca chạy thêm trên `taoApp(SOURCE_HIDDEN)`; với `DATA_API_KEYS` đặt và gọi đường cấy bằng khoá
  sai thì trả 401 `UNAUTHORIZED` (thứ tự `auth` → `routeLayer`); đối chứng cùng tệp: mỗi đường trong 16 đường đã khai (mẫu tham
  số điền giá trị viết trước) KHÔNG trả mã `ROUTE_LAYER_NOT_DECLARED`, và `/v1/khong-co` vẫn 404 `NOT_FOUND`.
- AC-3: Given `GET /openapi.json`, When đọc tài liệu, Then mọi path của tài liệu mang `x-data-layer` bằng đúng lớp của dòng
  bảng ứng với nó (khớp đường Hono ↔ OpenAPI không theo tên tham số), mọi dòng bảng có lớp khác `none` có path trong tài liệu,
  gốc tài liệu mang `x-data-layers` mô tả đủ L0, L1, L2, L3; số path soát = số path của tài liệu (12 hôm nay); trong
  `data-api/src/app.ts` không có chuỗi lớp viết tay (`"L0"`…`"L2"`, `"none"` gán cho `x-data-layer`).
- AC-4: Given bản chép `data-api/` ở thư mục tạm (không ghi cây nguồn), When chạy cùng tệp test ở tám ô — (goc) không đổi;
  (bo-dong) xoá dòng `GET /v1/coverage` khỏi bảng; (thua) thêm dòng `GET /v1/khong-mount`; (doi-lop) đổi `GET /v1/listings` từ L2
  sang L0; (bo-chot) middleware cho mọi route qua; (bo-gan) `src/app.ts` thôi gắn middleware lớp vào app; (dao-thu-tu) middleware
  lớp gắn trước `auth`; (bo-in) `/openapi.json` thôi in `x-data-layer` — Then goc xanh; bo-dong: PB12-AC-1 đỏ «PB12 đường chưa khai
  lớp: GET /v1/coverage» và đối chứng AC-2 đỏ «PB12 đường đã khai bị đóng: GET /v1/coverage»; thua: PB12-AC-1 đỏ «PB12 bảng có
  đường không mount: GET /v1/khong-mount»; doi-lop: PB12-AC-1 đỏ «PB12 lớp sai: GET /v1/listings L0 ≠ L2» và PB12-AC-3 đỏ «PB12
  openapi lớp sai: /v1/listings»; bo-chot và bo-gan: PB12-AC-2 đỏ «PB12 đường lạ không đóng: <đường cấy>» ở cả hai đường cấy;
  dao-thu-tu: PB12-AC-2 đỏ «PB12 khoá sai không bị chặn trước bảng lớp: <đường cấy>»; bo-in: PB12-AC-3 đỏ «PB12 openapi thiếu lớp:
  <path>» ở đủ 12 path.
- AC-5: Given cây sau hàng, When chạy mọi test data-api (`test/*.test.ts`, DB thử), Then mọi ca xanh — gồm rào S02 (HT20),
  đường cấm đọc, PB3 (`auth` đóng mặc định: khoá thiếu → 503 `AUTH_NOT_CONFIGURED`, khoá sai → 401 trước khi chạm bảng lớp),
  và 16 đường đã khai trả cùng mã như ở `main` 6da78b9f6 (đo trong test PB12 bằng bảng mã viết trước).
- AC-6: Given cây sau hàng, When soát, Then (a) mọi tệp đổi nằm trong `data-api/**`, `_acceptance/data-api-bang-duong-lop/**`,
  khoá `executors.*.dapi_bdl*` của `_acceptance/config.yaml`, `PRODUCT-MAP.md`, `LO-TRINH.html`, design doc; (b) chuỗi lớp
  (`L0`…`L3` làm giá trị lớp) chỉ khai trong `data-api/src/contract/route-layers.ts` — không tệp `src/` nào khác gán lớp;
  (c) `data-api/README.md` và `data-api/CLAUDE.md` ghi bảng lớp và mã đóng `ROUTE_LAYER_NOT_DECLARED`; (d) `npm run typecheck`
  của data-api thoát 0.

## Coverage

- Bỏ quét hình thái: không gian là 16 route xử lý × 4 giá trị lớp đếm từ `app.routes`, cộng 7 ô chiều đỏ — liệt trọn ở bảng
  phủ ca design §3 (sổ: `bỏ coverage-scan`).
- Trục A — route xử lý: 14 GET + 2 ALL [AC-1, AC-2, AC-5]
- Trục B — lớp: L0 · L1 · L2 · none (L3 ở mức trường, PB18) [AC-1, AC-3]
- Trục C — mặt đọc bảng: middleware đóng · `/openapi.json` · test [AC-2, AC-3]
- Trục D — chiều đỏ: bỏ dòng · dòng thừa · đổi lớp · bỏ chốt · bỏ gắn · đảo thứ tự · bỏ in [AC-4]
- Trục E — không lan: mã 16 đường, `auth` PB3, test data-api cũ [AC-5]

## Out of scope

- Kiểm khoá theo lớp (khoá nào được lớp nào) — PB14, cần bảng khách của PB13.
- Gắn L3 ở mức trường `listAgent` — PB18.
- Cập nhật `docs/ROADMAP.md` §2, §4: GS làm ở lượt gộp (M5 chỉ sửa vùng của mình; tệp ngoài vùng chỉ khi lời giao khai).
- Route Next `app/src/app/api/v1/**` (API của cổng Invest, không phải data-api); triển khai data-api, `sync-public`.

## Notes

- Nhánh `fix/data-api-bang-duong-lop` do GS đẩy trên origin ＠6da78b9f6 (29/11).
- Đụng PB10 ở `data-api/src/app.ts` (design §4): nhánh gộp sau giải xung đột, số route không đổi.
- Known limits — chọn ở Cổng Bằng chứng 2026-11-30:
  - Ngoài-1: bộ gác lớp nhận ra handler bằng số tham số của hàm, nên một nhóm đường có xử lý lỗi riêng mà quên khai lớp vẫn mở thay vì bị đóng; hôm nay chưa đường nào viết kiểu đó.
  - Ngoài-2: thông báo lỗi 503 gửi khách API ghi đường dẫn tệp nội bộ `data-api/src/...`, đường này không có ở bản công khai.
  - Ngoài-3: cùng gốc với Ngoài-1 — handler viết kiểu `(c, next)` mà chưa khai lớp vẫn được phục vụ, test AC-1 không thấy.
  - Ngoài-4: bộ quét đường chồng chỉ là lưới phụ, có thể sót một kiểu chồng hiếm và không đỏ riêng được trên app thật.
