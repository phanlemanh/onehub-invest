---
schema_version: 1
feature: Bảy ca test data-api (PB4-AC-1..4, DRL-PB6, PB20-AC-1, PB20-AC-2) tự cấy dữ liệu vào DB thử oneinvest_suite_* và tự dọn, để chạy được trên DB trống của CI; gỡ khỏi danh sách bỏ qua
slug: bay-ca-data-api-tu-cay-du-lieu
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: approved
approved_by: Mạnh
approved_at: 2026-12-05
design_doc: _acceptance/bay-ca-data-api-tu-cay-du-lieu/design.md
---

# Acceptance Contract: bay-ca-data-api-tu-cay-du-lieu

## Context

Hàng HT62 (hàng nền, đợt hang-nen-0512; miễn điều kiện số trên màn), đứng trên HT61. Sau HT61, CI chạy 58/65 ca data-api mỗi
PR; bảy ca bỏ qua vì chỉ đứng được trên dữ liệu thật chép từ máy thu (DB của CI dựng trống: 0 tin, 0 toà, 0 dòng bảng hạng).
Sau hàng: **CI 58 → 65/65 ca, khoá `data-api` của `scripts/ci-bo-qua.json` 7 → 0 mục**; bảy ca tự cấy đúng dữ liệu chúng cần,
đối chứng dương nhắm khoá đã cấy, và dọn sạch.

## Criteria

- AC-1: Given DB thử trống dựng từ migration (`db/db-thu.sh … --chay-trong`, khuôn DB của CI), When chạy
  `data-api/test/anh-kho-rieng.test.ts`, Then 4/4 ca PB4 qua; không ca nào báo «PB4 không có tin để cấy» hay «bảng media không có
  dòng để cấy cặp lệch»; tin ca đọc là tin đã cấy, chọn theo phường cấy; chuỗi URL `media` đã cấy (host riêng của lượt) vắng
  trong thân trả về của mọi tin cấy; tin bán cấy không có dòng `media` ra `media: null`.
- AC-2: Given DB thử trống như AC-1, When chạy `data-api/test/dong-ba-route.test.ts`, Then trọn tệp qua, và DRL-PB6 chạy trên
  đúng toà cấy (ca in một dòng `DRL-PB6 toà <khoá>` và khoá ấy mang hạt `ht62` của lượt).
- AC-3: Given DB thử trống như AC-1, When chạy `data-api/test/listings-tham-so.test.ts`, Then trọn tệp qua; đối chứng dương
  nhắm khoá cấy, mọi phép tìm gọi kèm `area=<phường cấy>`: tin bed 2 dưới trung vị 30% có ở `bedroomsTotal=2` (đường thường
  và giá tốt) và `minBelowMedianPct=10`; tin bed 0 có ở `bedroomsTotal=0`; đối chứng âm cùng fixture: tin bed 2 dưới trung vị
  8% vắng ở `minBelowMedianPct=10`, có ở mức kẹp 0; tin bed 0 vắng ở `bedroomsTotal=2`; hai tin bed 2 vắng ở
  `bedroomsTotal=0`.
- AC-4: Given bản sao `data-api` trong thư mục tạm bị cấy một lỗi route (bỏ lọc phòng ngủ · bỏ ngưỡng dưới trung vị · bỏ ảnh
  kho riêng · `/v1/properties/:upi` trả 404 · bỏ hai lớp chặn dòng ảnh hỏng), When chạy tệp test tương ứng trên DB thử trống,
  Then đúng ca PB20-AC-1 · PB20-AC-2 · PB4-AC-1 · DRL-PB6 · PB4-AC-2 đỏ, thông điệp ghim tên ca; đối chứng: bản sao không cấy thì xanh; mẫu sửa không khớp tệp → FAIL.
- AC-5: Given DB thử chép máy thu, When chạy riêng từng tệp trong ba tệp — đường xanh, một ca bị ép đỏ, và `before()` ném lỗi
  giữa chừng sau khi đã chèn một phần (hai đường sau trên bản sao tệp) — Then số dòng của MỌI bảng trong schema `public` (đọc
  từ `pg_class`, không liệt tay) bằng trước khi chạy, và không còn khoá mang hạt `ht62`.
- AC-6: Given DB thử chép máy thu, When chạy `npm test` trong `data-api` (11 tệp), Then `ℹ tests` ≥ 65, `ℹ pass` bằng tests,
  0 đỏ — dữ liệu cấy không làm hỏng ca nào đang xanh trên dữ liệu thật; và cùng DB ấy, route còn đọc đúng dòng thật: `kind=sale&
  minBelowMedianPct=10` trả ≥ 1 tin không mang hạt `ht62`, khớp số đếm SQL trên `offer_price_rank` cùng điều kiện, và
  `/v1/properties/:upi` của một toà thật có căn trả 200.
- AC-7: Given `scripts/ci-bo-qua.json`, When chạy `scripts/ci-bo-qua-data-api.test.mjs`, Then khoá `data-api` có 0 mục; chiều
  đỏ trên bản sao: thêm một mục → lỗi gọi tên mục; loiDanhSach của `ci-can-du-lieu` trả rỗng.
- AC-8: Given bản clone sạch của HEAD và nhánh đã đẩy, When chạy `ci-test-local --job data-api` và đọc lượt `ci-test` của đúng
  HEAD trên GitHub, Then job `data-api` thành công cả hai nơi: `ℹ pass 65`, `ℹ fail 0`, `ℹ skipped 0`, không dòng
  `ci-can-du-lieu: data-api — bỏ qua`.
- AC-9: Given diff nhánh so `origin/main` (sau khi HT61 đã gộp), When quét, Then chỉ đổi ba tệp test của AC-1..3,
  `scripts/ci-bo-qua.json`, `scripts/ci-bo-qua-data-api.test.mjs`, `_acceptance/**`, `PRODUCT-MAP.md`, `LO-TRINH.html`; không đổi
  `data-api/src/**`, `db/migrations/**`, `scripts/ci-db-init.mjs`, `.github/workflows/**`.

## Coverage

| Trục | Giá trị | AC |
|---|---|---|
| Ca | PB4-AC-1..4 · DRL-PB6 · PB20-AC-1 · PB20-AC-2 | AC-1, AC-2, AC-3 |
| Nơi chạy | DB trống từ migration · DB chép máy thu · bản sạch docker · runner GitHub | AC-1..3, AC-5, AC-6, AC-8 |
| Chiều | đối chứng dương nhắm khoá cấy · đối chứng âm cùng fixture · đỏ khi route hỏng | AC-1, AC-3, AC-4 |
| Dọn | số dòng mọi bảng `public` trước = sau · không khoá hạt sót · cả đường đỏ và `before()` hỏng | AC-5 |
| Bên viết thật ↔ bên đọc | dòng bảng hạng giá và toà thật trên DB chép máy thu | AC-6 |
| Danh sách bỏ qua | khoá data-api 7 → 0 · thêm mục là đỏ | AC-7, AC-8 |
| Ranh giới | tệp được đổi · không đổi route, migration, CI | AC-9 |

## Đường đo

- «CI 58 → 65/65 ca»: `ℹ pass`, `ℹ skipped` trong nhật ký job `data-api` của lượt CI trên HEAD (AC-8); trước = 58 qua, 7 bỏ qua
  (khi HT61 đã gộp).
- «khoá data-api 7 → 0 mục»: `scripts/ci-bo-qua.json` (AC-7).

## Out of scope

- OOS-1: Sửa mã route `data-api/src/**` — ca cấy lộ lỗi route thì mở hàng riêng.
- OOS-2: Cấy dữ liệu mẫu dùng chung cho DB của CI (bước dựng DB, `ci-db-init`) — đã loại ở HT61; mỗi tệp tự cấy phần mình.
- OOS-3: Sinh dòng bảng hạng giá bằng SQL pipeline thật trong test data-api — data-api đẩy ra kho công khai, không mang pipeline.
- OOS-4: Đổi các ca data-api khác (58 ca đang xanh) hay ca bỏ qua của module khác trong `ci-bo-qua.json`.

## Notes

- Đường nền: số đo của HT61 (`_acceptance/ci-chay-test-data-api/duong-nen.md`) — 65 ca, 58 qua, 7 đỏ đúng bảy ca này trên DB
  trống; không chạy lại trên Mac mini (luật đợt: không chạy test chạm DB khi chưa giữ khoá s4).
- Known limits: dòng bảng hạng giá cho tin cấy là dữ liệu cấy tay theo khuôn cột của bảng, không do bên viết thật (SQL
  pipeline) sinh; bên viết có test riêng ở pipeline. Khớp bên viết ↔ bên đọc chỉ đo ở lượt chấm có DB chép máy thu (AC-6),
  không đo trên CI.
- Bỏ phép trừ dòng tên tệp của HT61 (Mạnh chốt 05/12, sổ HT61 dòng 25): HT61 E6 đếm 58 ca thật = `ℹ pass` trừ dòng
  `✔ test/anh-kho-rieng.test.ts` (node báo tệp thành một test khi cả bốn ca PB4 bị bỏ qua), nên số «trước» trên runner là
  `ℹ pass 59` gồm một dòng tệp. Hàng này: khi khoá `data-api` thành rỗng, gỡ phép trừ và luật «dòng tên tệp» khỏi
  `_acceptance/ci-chay-test-data-api/probes/do-runner.mjs`; probe AC-8 của hàng này đếm `ℹ pass` thẳng, không trừ gì.
