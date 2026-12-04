---
schema_version: 1
feature: /v1/listings của data-api trả sáu trường vị trí đã có trên cloud (toà, tầng, đường, số tầng, mặt tiền, tên dự án) theo RESO DD 2.1, và không gãy khi sale_offers thiếu latitude/longitude (API1)
slug: data-api-truong-vi-tri
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [api]
status: machine-cleared
approved_by:
veto_state: mo
veto_opened_at: 2026-12-01T18:08:37Z
design_doc: docs/superpowers/specs/2026-12-01-data-api-truong-vi-tri-design.md
---

# Acceptance Contract: data-api-truong-vi-tri

## Context

Hàng API1 (mốc MSA), Cổng Đáng: Mạnh chọn build 01/12 (`opportunity.md`). Audit 30/11 L14: cloud có `block_raw` 4.734 tin,
`floor_raw` 207, `street_raw` 93.574, `stories` 24.658, `frontage_length` 30.155, tên dự án qua hạng cấp dự án 10.645, mà
`/v1/listings` không trả; route đọc `o.latitude`, `o.longitude` mà `sale_offers` trên cloud không có hai cột ấy. Tên khoá theo
RESO DD 2.1 đã chốt ở `pipeline/mappings.yaml` (BuildingName, UnitFloorLocation, StreetName, Stories, FrontageLength,
SubdivisionName). Không DDL, không ghi cloud. Phương án: design doc.

## Criteria

- AC-1: Given `LISTING_KEYS` của `data-api/src/contract/listing.ts` và `pipeline/mappings.yaml`, When đọc sáu khoá
  `buildingName`, `unitFloorLocation`, `streetName`, `stories`, `frontageLength`, `subdivisionName`, Then mỗi khoá có
  `resource: "Property"`, kiểu đúng bảng design (string · string · string · integer · number · string) và `ddField` BẰNG `dd` mà
  `pipeline/mappings.yaml` khai cho cột nguồn (`block_raw` · `floor_raw` · `street_raw` · `stories` · `frontage_length` ·
  `project_node_id`) — kỳ vọng đọc từ tệp mappings lúc chạy, không viết tay; `/openapi.json` schema Listing có đủ sáu khoá.
  Chiều đỏ ghim: thiếu khoá → «API1 hợp đồng thiếu khoá: <khoá>»; lệch DD → «API1 sai ddField: <khoá> (mappings <dd>)».
- AC-2: Given DB thử có lược đồ đầy đủ và dòng cấy: tin bán A có đủ năm cột + hạng cấp `du_an` trỏ nút dự án tên «Dự án Thử
  API1»; tin B năm cột NULL, không hạng; tin C chỉ có hạng cấp `phuong` (không cấp dự án); tin D hạng `du_an` trỏ nút tên
  rỗng «  »; listing thuê ngắn hạn E, When gọi `GET /v1/listings` (lọc thị trường cấy), Then A trả đúng giá trị năm cột
  (`stories` số nguyên, `frontageLength` số) và `subdivisionName` «Dự án Thử API1»; B, C, D, E trả null ở cả sáu khoá (D vì tên
  rỗng); bảng 5 tin × 6 khoá viết trước, số ô assert = 30. Chiều đỏ ghim: «API1 sai giá trị <khoá> ở tin <nhãn>».
- AC-3: Given cùng dòng cấy, When gọi `GET /v1/listings/<khoá A>` và `GET /v1/listings?minBelowMedianPct=0` lẫn
  `?project=<mã nút dự án>`, Then phần tử của A ở cả ba đường mang đúng sáu giá trị của AC-2.
- AC-4: Given lược đồ vai cloud — bản chép `sale_offers` chỉ giữ cột thuộc `CLOUD_ALLOW.sale_offers` của
  `pipeline/sync-cloud.mjs` (không `latitude`, `longitude`), dựng theo khuôn E4c của `app/tests/tin-rao-cong-khai.test.tsx`
  và data-api đọc qua `search_path` trỏ vào nó, When gọi bốn đường — danh sách, chi tiết `<khoá A>`, `?minBelowMedianPct=0`,
  `?project=<nút>` — Then cả bốn 200, `latitude`/`longitude` của A null, sáu trường của A đúng giá trị (bảng 4 đường × 8 khoá
  viết trước = 32 ô assert). Thêm ba ô lược đồ: (i) lược đồ vai cloud thiếu `offer_price_rank` → danh sách 200,
  `subdivisionName` null; (ii) bản chép bỏ thêm `block_raw` → 200, `buildingName` null; (iii) trong CÙNG tiến trình gọi lược đồ
  đầy đủ rồi lược đồ vai cloud rồi lại lược đồ đầy đủ → mỗi lượt trả đúng toạ độ của lược đồ ấy (không giữ tập cột cũ).
  Đối chứng: lược đồ đầy đủ trả `latitude` 21.03 cho A; câu đọc thẳng `o.latitude` trên lược đồ vai cloud ném «column … does not
  exist»; đường nào trả ≠ 200 → «API1 lược đồ cloud gãy: <đường>».
- AC-5: Given `ROUTE_LAYERS` và `/openapi.json`, When soát, Then `GET /v1/listings` và `GET /v1/listings/:listingKey` vẫn L2,
  `route-layers.ts` không đổi so với merge-base, và không khoá nào trong sáu khoá mới khớp mẫu liên hệ người bán
  (`seller|agent|phone|contact|listAgent`) — thuộc L2 của đường, không L3.
- AC-6: Given DB máy thu `oneinvest_may_thu` (mọi phiên chỉ đọc), When probe duyệt trọn `/v1/listings?kind=sale` và
  `?kind=rent_lt` theo trang 200 (in-process) và đếm, trong các tin API trả mà thuộc tập `VISIBLE` của audit (câu P0 của phụ lục
  `docs/research/audit-truong-tin-invest-3011.md`, chép nguyên văn vào probe — KHÔNG dùng điều kiện lọc của route), số tin có giá
  trị khác null cho từng trường, Then mỗi số bằng số của câu P2-kiểu của audit chạy độc lập trên cùng DB (`count(block_raw)`,
  `count(floor_raw)`, `count(street_raw)`, `count(stories)`, `count(frontage_length)`, tên dự án qua hạng cấp `du_an` +
  `asset_nodes`); mọi tin `VISIBLE` đều có trong tập API trả (không tin hiển thị nào rơi); probe in từng trường kèm số cloud P2
  30/11 và hiệu số. Lệch → «API1 đếm lệch <trường>: API <n> ≠ audit <m>»; tin VISIBLE rơi → «API1 rơi tin VISIBLE: <n>».
- AC-7: Given cây sau hàng, When chạy mọi test data-api (`test/*.test.ts`, DB thử) và `npm run typecheck` của data-api, Then
  mọi ca xanh — gồm PB2 hợp đồng Listing (tập khoá cập nhật đúng sáu khoá mới), PB12 bảng lớp, soát tên nguồn, rào S02.
- AC-8: Given diff từ merge-base với `origin/main`, When probe phạm vi chạy, Then tệp đổi chỉ thuộc `data-api/src/routes/**`,
  `data-api/src/contract/**`, `data-api/src/lib/**`, `data-api/src/db/**`, `data-api/src/app.ts`, `data-api/test/**`,
  `data-api/README.md`, `data-api/CLAUDE.md`, `_acceptance/data-api-truong-vi-tri/**`, khoá `executors.*.dapi_tvt*` của
  `_acceptance/config.yaml`, design doc và plan của hàng, `PRODUCT-MAP.md`, `LO-TRINH.html`; không tệp `db/migrations/**`,
  `pipeline/**`; mọi `paths` trong `evals.yaml` thuộc vùng khai hoặc danh sách chỉ-đọc (`pipeline/sync-cloud.mjs`,
  `pipeline/mappings.yaml`); `data-api/README.md` liệt sáu khoá mới. Chiều đỏ: cấy `db/migrations/x.sql` → «CHIEU DO VUNG».

## Coverage

- Trục A — hợp đồng khoá: tên DD, kiểu, openapi → AC-1
- Trục B — giá trị theo dạng tin: đủ / rỗng / hạng cấp khác / tên rỗng / thuê ngắn hạn → AC-2; theo đường: danh sách /
  chi tiết / căn giá tốt / theo dự án → AC-2, AC-3
- Trục C — lược đồ: đầy đủ (máy thu) / vai cloud (thiếu toạ độ) / thiếu bảng hạng / thiếu cột vị trí / đổi lược đồ trong một tiến trình → AC-4; bốn đường trên lược đồ vai cloud → AC-4
- Trục D — lớp dữ liệu PB12 → AC-5
- Trục E — số thật trên dữ liệu máy thu → AC-6
- Trục F — không gãy phần cũ, phạm vi → AC-7, AC-8

## Out of scope

- DDL hay ghi cloud; đưa `offer_project`, `offer_building`, `offer_unit` lên cloud (hàng VT1).
- Bộ lọc `/v1/listings` theo toà, đường, dự án theo tên; đổi bảng lớp đường PB12.
- Hiện các trường này trên màn Invest (VT0, CG7 đã làm tên dự án).
- Đo trực tiếp trên cloud Supabase: số P2 30/11 đã trôi theo các lượt sync sau đó; phép so là API ↔ câu P0/P2 của audit trên cùng DB máy thu, số cloud in cạnh kèm hiệu số.

## Notes

### Known limits

### Ngoài hợp đồng
