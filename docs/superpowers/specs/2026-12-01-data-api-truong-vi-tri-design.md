# API1 · data-api-truong-vi-tri — /v1/listings trả trường vị trí đã có trên cloud

Hàng API1 (đợt audit-truong-tin-3011, mốc MSA), T2, đứng trên PB12. Cổng Đáng: Mạnh chọn build 01/12.

## Vấn đề

Audit 30/11 (`docs/research/audit-truong-tin-invest-3011.md`, L14): `sale_offers` trên cloud đã có chữ toà (`block_raw`,
4.734 tin), chữ tầng (`floor_raw`, 207), đường (`street_raw`, 93.574), số tầng (`stories`, 24.658), mặt tiền
(`frontage_length`, 30.155), và tên dự án qua hạng cấp dự án (`offer_price_rank` cap `du_an` → `asset_nodes.name`, 10.645).
`/v1/listings` không trả trường nào trong sáu trường ấy. Ngược lại, route đọc `o.latitude`, `o.longitude` — `sale_offers`
trên cloud KHÔNG có hai cột này (P2 đọc `information_schema.columns`), nên câu đọc gãy trên lược đồ cloud.

## Phương án chọn

1. **Sáu khoá mới trong `data-api/src/contract/listing.ts`**, tên theo RESO DD 2.1 đã chốt ở `pipeline/mappings.yaml` và
   ADR-0013 — không extension nào:

   | Khoá | DD 2.1 | Cột | Kiểu |
   |---|---|---|---|
   | `buildingName` | Property.BuildingName | `block_raw` | string |
   | `unitFloorLocation` | Property.UnitFloorLocation | `floor_raw` | string |
   | `streetName` | Property.StreetName | `street_raw` | string |
   | `stories` | Property.Stories | `stories` | integer |
   | `frontageLength` | Property.FrontageLength | `frontage_length` | number |
   | `subdivisionName` | Property.SubdivisionName | `asset_nodes.name` qua `offer_price_rank` cap `du_an` | string |

   Tin thuê ngắn hạn (`listings`) không có các cột này → sáu khoá null. Tên dự án dùng đúng câu nối của CG7
   (`app/src/lib/offers-public.ts` `PROJECT_JOIN`): một tin có đúng một dòng cấp dự án; tên rỗng → null.
2. **Cột tuỳ lược đồ**: mỗi lượt gọi, route đọc tập cột của `sale_offers` trong `search_path` hiện hành qua
   `information_schema.columns` (một câu nhỏ, không bộ đệm — đổi lược đồ không giữ tập cũ); cột tuỳ chọn (`latitude`,
   `longitude` và năm cột trên) vắng thì chọn `NULL` thay vì gãy.
   Bảng `offer_price_rank` hoặc `asset_nodes` vắng → `subdivisionName` null (cùng khuôn `coBangHang`).
3. **Lớp**: cả sáu là trường của tin rao từng tin → lớp L2 của đường `/v1/listings` trong bảng PB12
   (`data-api/src/contract/route-layers.ts`); không trường nào là liên hệ người bán (L3, PB18). Bảng đường không đổi.

Loại bỏ:
- **Bỏ hẳn `latitude`/`longitude` khỏi hợp đồng**: máy thu (DB local) có toạ độ và data-api chạy được trên đó; xoá khoá là
  đổi hợp đồng PB2 đã ký. Giữ khoá, trả null khi lược đồ không có cột.
- **Đọc tên dự án từ `offer_project`**: bảng chưa lên cloud (hàng VT1); khi VT1 lên, đổi nguồn tên là việc của hàng đó.
- **Thêm bộ lọc theo toà/đường**: câu giao chỉ đòi trả trường; bộ lọc là việc riêng.

## Đo

- Test hợp đồng: tập khoá, giá trị từng khoá trên dòng cấy (đủ sáu, rỗng, thuê ngắn hạn, hạng cấp khác dự án), ở cả danh
  sách, chi tiết và chế độ căn giá tốt.
- Lược đồ cloud: DB thử bỏ các cột `sale_offers` mà `pipeline/sync-cloud.mjs` không đẩy lên (khuôn của
  `app/tests/tin-rao-cong-khai.test.tsx`) → 200, toạ độ null, sáu trường có giá trị; đối chứng lược đồ đầy đủ.
- Số thật: trên DB máy thu, đếm tin VISIBLE (câu P0 của audit, chép nguyên văn) có từng trường qua API = câu P2-kiểu của audit trên cùng DB; in cạnh số cloud 30/11 kèm hiệu số.
- `/openapi.json`: sáu khoá trong schema Listing, path `/v1/listings` mang `x-data-layer: L2`.

Không DDL, không ghi cloud, không đổi bảng lớp đường.
