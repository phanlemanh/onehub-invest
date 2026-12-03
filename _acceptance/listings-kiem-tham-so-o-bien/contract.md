---
schema_version: 1
feature: /v1/listings của data-api kiểm tham số ở biên — bedroomsTotal, minBelowMedianPct, limit, offset sai hay rỗng trả 400 có lời thay vì 500 hay âm thầm thành 0 (PB20)
slug: listings-kiem-tham-so-o-bien
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [api]
status: signed-off
design_doc: docs/superpowers/specs/2026-11-29-listings-kiem-tham-so-o-bien-design.md
approved_by: Mạnh
approved_at: 2026-11-29
---

# Acceptance Contract: listings-kiem-tham-so-o-bien

## Context

Hàng PB20 (nạp bù 29/11 — Ngoài-5 + Ngoài-8 của PB7 `data-api-tin-hien-thi`). Đo trên `main` 8ea4a9a78 (design §1):
`bedroomsTotal=abc` · `2.5` · `99999999999` · `Infinity` ra 500 `INTERNAL_ERROR`; `bedroomsTotal=` lặng lẽ lọc căn 0 phòng
ngủ; `minBelowMedianPct=` lặng lẽ thành ngưỡng 0; `1e1`, `0x2` được đọc thành số; `limit=`, `offset=abc` lặng lẽ về mặc
định. Phương án: design §2 (kiểm ở đầu handler bằng biểu thức viết trước, trước mọi truy vấn). Hàng nền API: không ô nào
trên màn Invest đổi.

## Criteria

- AC-1: Given DB thử (`db/db-thu.sh`) và app của `data-api/src/app.ts`, When gọi `GET /v1/listings` với mười một giá trị
  `bedroomsTotal` viết trước (`2` · `0` · `abc` · `2.5` · `-1` · rỗng · `%20` · `1e1` · `0x2` · `99999999999` · `Infinity`) trên
  hai đường (thường `kind=sale` · căn giá tốt `kind=sale&minBelowMedianPct=10`), Then 22 ô đúng bảng viết trước: `2`, `0` →
  200 và mọi phần tử trả về có `bedroomsTotal` bằng giá trị gửi, với đối chứng dương ghim số phần tử ≥ 1 ở `2` cả hai đường
  và `0` đường thường; chín giá trị còn lại → 400 thân đúng
  `{"error":{"code":"BAD_REQUEST","message":"bedroomsTotal phải là số nguyên không âm"}}`; không ô nào 500; ca gom mọi ô lệch
  rồi fail một lần; số ô assert = 22.
- AC-2: Given cùng DB, When gọi với chín giá trị `minBelowMedianPct` viết trước (`10` · `-5` · `60` · rỗng · `%20` · `abc` ·
  `1e1` · `0x10` · `Infinity`) ở hai ngữ cảnh (`kind=sale` không `bedroomsTotal` · `kind=sale&bedroomsTotal=2`), Then 18 ô:
  `10`, `-5`, `60` → 200, `10` ra ≥ 1 phần tử ở ngữ cảnh không `bedroomsTotal`; theo Hỏi-2 (giữ kẹp) `-5` cùng tập
  `listingKey` với `0` và `60` cùng tập với `50`, hai tập so đều ≥ 1 phần tử ở ngữ cảnh không `bedroomsTotal`; sáu giá trị
  còn lại → 400 thân đúng `{"error":{"code":"BAD_REQUEST","message":"minBelowMedianPct phải là số"}}`; số ô assert = 18.
- AC-3: Given cùng DB, When gọi `kind=sale` với bảy giá trị viết trước cho mỗi tham số `limit` và `offset` (`10` · `0` · `500` ·
  rỗng · `abc` · `-1` · `1.5`), Then 14 ô: `10` → 200 đúng giá trị trong `meta`; `limit=0` → `meta.limit = 50` và `offset=0` →
  `meta.offset = 0` (như hôm nay); `limit=500` → `meta.limit = 200` (kẹp giữ theo Hỏi-2), `offset=500` → `meta.offset = 500`;
  bốn giá trị còn lại → 400 thân đúng `{"error":{"code":"BAD_REQUEST","message":"limit phải là số nguyên không âm"}}` /
  `… "offset phải là số nguyên không âm"`; số ô assert = 14.
- AC-4: Given bản chép `data-api/` ở thư mục tạm (không ghi cây nguồn), When chạy tệp test của hàng ở năm ô — (goc) không
  đổi; (bo-bed) bỏ kiểm `bedroomsTotal`; (min-cu) kiểm `minBelowMedianPct` trả về `Number.isFinite`; (bo-trang) bỏ kiểm
  `limit`/`offset`; (bo-loc-bed) bỏ điều kiện lọc `t.bedrooms` khỏi câu truy vấn — Then goc xanh; bo-bed: PB20-AC-1 đỏ «PB20 ô
  bedroomsTotal=<giá trị> <đường>» ở đủ chín giá trị sai × hai đường; min-cu: PB20-AC-2 đỏ ở rỗng, `%20`, `1e1`, `0x10` × hai
  ngữ cảnh; bo-trang: PB20-AC-3 đỏ ở tám ô rỗng, `abc`, `-1`, `1.5` của hai tham số; bo-loc-bed: PB20-AC-1 đỏ ở `2` cả hai
  đường (phần tử có `bedroomsTotal` khác giá trị gửi).
- AC-5: Given cây sau hàng, When soát, Then (a) mọi tệp đổi nằm trong `data-api/src/routes/listings.ts`,
  `data-api/test/listings-tham-so.test.ts`, `_acceptance/listings-kiem-tham-so-o-bien/**`, khoá `executors.*.dapi_pb20*` của
  `_acceptance/config.yaml`, `PRODUCT-MAP.md`, `LO-TRINH.html`, design doc; (b) `npm run typecheck` của data-api thoát 0;
  (c) mọi test data-api xanh; (d) probe PB8 (mọi đường khai trong `/openapi.json` trên DB dựng từ lược đồ mẫu) vẫn 0 đường
  trả 500.

## Coverage

- Bỏ quét hình thái: không gian là bốn tham số × giá trị viết trước × hai đường, liệt trọn ở bảng phủ ca design §3 (sổ:
  `bỏ coverage-scan`).
- Trục A — `bedroomsTotal`: 11 giá trị × 2 đường [AC-1]
- Trục B — `minBelowMedianPct`: 9 giá trị × 2 ngữ cảnh, kẹp theo Hỏi-2 [AC-2]
- Trục C — `limit` / `offset`: 7 giá trị × 2 tham số, kẹp theo Hỏi-2 [AC-3]
- Trục D — chiều đỏ: ba kiểu bỏ kiểm + bỏ lọc [AC-4]
- Trục E — không lan: test data-api, PB8, typecheck, ranh giới [AC-5]

## Out of scope

- `market`, `area` (mã lạ ra rỗng — hành vi PB2 đã ký); `kind`, `project` (đã kiểm ở biên).
- Các đường khác của data-api (`/v1/price-stats`, `/v1/properties*`, `/v1/markets*`).
- Cập nhật `docs/ROADMAP.md` §2, §4 — GS làm lúc gộp.

## Notes

- Hai câu chờ người ở Cổng Phạm vi; hợp đồng viết theo lối máy khuyên:
  - Hỏi-1 (gồm `limit`, `offset`) — lối khác «chỉ hai tham số»: bỏ AC-3, E3; AC-4 bỏ ô bo-trang (còn bốn ô); AC-5 không đổi.
  - Hỏi-2 (giữ kẹp `minBelowMedianPct` 0–50, `limit` 1–200) — lối khác «ngoài khoảng trả 400»: AC-2 đổi `-5`, `60` thành
    400; AC-3 đổi `limit=500` thành 400; thông điệp mới «minBelowMedianPct phải trong 0–50», «limit phải trong 1–200».

- Nhánh `fix/listings-kiem-tham-so-o-bien` do GS đẩy trên origin ＠8ea4a9a78 (29/11).
- Known limits — chọn ở Cổng Bằng chứng 2026-11-29:
  - Ngoài-1: tài liệu API (/openapi.json) của /v1/listings chưa khai mã 400 mới cho bedroomsTotal, limit, offset.
  - Ngoài-2: bài kiểm AC-3 đọc số trang và vị trí trang API báo lại, chưa đếm số tin thật trên trang.
- Known limits — chọn ở Cổng Bằng chứng 2026-11-30:
  - Ngoài-1 (vòng 2): bài kiểm không đỏ nếu ai bỏ kẹp đầu dưới của ngưỡng giá tốt (−5 so 0), vì bảng hạng giá chỉ gắn nhãn tin dưới trung vị; chỉ đầu trên (60 so 50) có phép đo.
