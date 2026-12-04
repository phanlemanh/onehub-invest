# API1 · data-api-truong-vi-tri — plan

Design: `docs/superpowers/specs/2026-12-01-data-api-truong-vi-tri-design.md`. Hợp đồng: `_acceptance/data-api-truong-vi-tri/`.
Các task tuần tự (cùng chạm `listings.ts`), không fan-out.

1. **Hợp đồng** — `data-api/src/contract/listing.ts`: sáu khoá `buildingName`, `unitFloorLocation`, `streetName`, `stories`,
   `frontageLength`, `subdivisionName` (resource Property, ddField = `dd` của `pipeline/mappings.yaml`), đặt sau `longitude`.
2. **Route** — `data-api/src/routes/listings.ts`:
   - `docLopCot()` đọc tập cột `sale_offers` của lược đồ mà `to_regclass('sale_offers')` giải ra (information_schema), và
     `offer_price_rank` + `asset_nodes` có không; mỗi lượt gọi, không bộ đệm.
   - `tapGhep(lc, …)`: cột tuỳ chọn (toạ độ + năm cột vị trí) vắng → `NULL::<kiểu>`; tên dự án qua câu nối CG7 khi đủ bảng;
     nhánh thuê ngắn hạn trả NULL cho sáu cột. Ba lời gọi (danh sách, căn giá tốt, chi tiết) truyền `await docLopCot()`.
   - `phanTu`: sáu khoá từ cột `toa`, `tang`, `duong`, `so_tang`, `mat_tien`, `du_an`.
3. **Test** — `data-api/test/truong-vi-tri.test.ts`: AC-1…AC-5 (lược đồ vai cloud dựng như E4c, `search_path` đặt cho cả pool).
4. **README** — bảng khoá Listing thêm sáu khoá; toạ độ null khi DB không có cột.
5. **Đo** — E6 (`probes/so-that.mts` trên `oneinvest_may_thu`, chỉ đọc), E7 (mọi test data-api + typecheck), E8 (phạm vi).
