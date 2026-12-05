---
schema_version: 1
feature: CI chạy trọn bộ test data-api trên mỗi PR, trong job data-api riêng song song (service PostGIS + ci-db-init, DB thử oneinvest_suite_*)
slug: ci-chay-test-data-api
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: draft
approved_by:
approved_at:
design_doc: _acceptance/ci-chay-test-data-api/design.md
---

# Acceptance Contract: ci-chay-test-data-api

## Context

Hàng HT61 (hàng nền, đợt hang-nen-0512; miễn điều kiện số trên màn). Mỗi PR hôm nay: **0/49 ca data-api chạy trong CI** — job
`data-api` của `ci-test` chỉ typecheck. Sau hàng: **49 ca (11 tệp) chạy trên mỗi PR**, job đỏ khi một ca đỏ, và job data-api không
quá 11,5′ (p50 job pipeline, job dài nhất, trên 12 lượt main) nên thời gian tường của `ci-test` không dài thêm. Trước: job
data-api 0,3′ (p50), thời gian tường do pipeline quyết (p50 11,5′); sau: đo trên runner (AC-6).

## Criteria

- AC-1: Given `data-api/package.json`, When chạy `npm test` trong `data-api` trên một DB thử `oneinvest_suite_*` có lược đồ thật,
  Then script mở glob `test/*.test.ts` (11 tệp) chạy tuần tự, báo `ℹ tests` ≥ 49, `ℹ pass` bằng tests, 0 ca đỏ.
- AC-2: Given `.github/workflows/ci-test.yml`, When đọc tĩnh bằng `scripts/check-ci-test.mjs`, Then job `data-api` có: service
  PostGIS cùng khuôn (ảnh `kartoza/postgis:17-3.5`, `5433:5432`, healthcheck), `POSTGRES_DB` và `DATABASE_URL` của job cùng trỏ
  một DB `oneinvest_suite_*`, bước `dựng DB trống từ migration` gọi `ci-db-init`, bước `test` chạy `npm test` trong `data-api`,
  `timeout-minutes: 25`; vẫn đúng năm job, `pull_request` không lọc `paths`, không `continue-on-error`/`if:`/`|| true`. Chiều đỏ:
  mỗi luật mới có một đột biến bị đúng luật đó gọi tên.
- AC-3: Given bản clone sạch của HEAD, When chạy job `data-api` bằng `scripts/ci-test-local.mjs --job data-api` (PostGIS tạm,
  container node user thường, CI=true), Then job xanh, 0 ca đỏ, số ca qua = số ca − số mục khoá `data-api` của
  `scripts/ci-bo-qua.json`; mục tiêu 0 mục. Khác 0 thì lệnh in tên từng ca bỏ qua kèm lý do, và Cổng Bằng chứng trình
  chúng cho GS phán (không tự xanh).
- AC-4: Given một lỗi logic kiểu đúng cấy vào mã data-api có test phủ, When chạy `ci-test-local.mjs --cay-test data-api`, Then job
  `data-api` đỏ ở bước `test` (không phải `typecheck`) và tên ca đỏ hiện trong nhật ký; đối chứng: cùng bản clone không cấy thì
  xanh.
- AC-5: Given các test sẵn có của AU11 và HT53 (`scripts/ci-test-module.test.mjs`, `scripts/ci-test-local.test.mjs`), When chạy,
  Then xanh; ma trận cấy 5×5 của AU11 (bảng `CAY`) không đổi.
- AC-6: Given nhánh đã đẩy và lượt `ci-test` trên đúng HEAD đã xong, When chạy probe đo runner, Then job `data-api` thành công,
  nhật ký báo `ℹ tests` ≥ 49, `ℹ fail 0`, và `ℹ pass` = 49 − số mục khoá `data-api` của `ci-bo-qua.json`; probe in `ℹ pass`,
  `ℹ skipped`, số mục bỏ qua cạnh mục tiêu 0, và thời lượng từng job cạnh số trước (pipeline p50 11,5′). Ngưỡng (GS phán 05/12): job
  data-api không quá 11,5′ (p50 job pipeline trước hàng); vượt → dòng `VƯỢT`, P4 báo GS trước khi trình Cổng Bằng chứng, eval
  không đỏ.
- AC-7: Given diff nhánh so `origin/main`, When quét, Then chỉ đổi `.github/workflows/ci-test.yml`, `data-api/package.json`,
  `scripts/check-ci-test.mjs`, `scripts/ci-test-local.mjs`, `scripts/ci-bo-qua.json`, `_acceptance/**`, `PRODUCT-MAP.md`,
  `LO-TRINH.html`; không đổi `scripts/ci-db-init.mjs` hay `data-api/test/**`; check bắt buộc của bảo vệ nhánh `main` vẫn đúng
  `gate` + `ui-lint`.

## Coverage

| Trục | Giá trị | AC |
|---|---|---|
| Nơi chạy | máy (DB thử) · bản sạch trong docker · runner GitHub | AC-1, AC-3, AC-6 |
| Lớp vật | script npm · workflow (tĩnh) · bộ chạy cục bộ · test sẵn có | AC-1, AC-2, AC-4, AC-5 |
| Chiều | xanh · đỏ do lỗi kiểu · đỏ do lỗi logic | AC-3, AC-4, AC-5 |
| Số đo | số ca · số ca bỏ qua · thời lượng job | AC-1, AC-3, AC-6 |
| Ranh giới | tệp đổi · bảo vệ nhánh · luật năm job | AC-2, AC-7 |

## Đường đo

- «0 → 49 ca data-api chạy trên mỗi PR»: số `ℹ tests` trong nhật ký job `data-api` của lượt CI (AC-6, probe đọc `gh run view
  --log`); trước = 0 (job không có bước test).
- Thời gian tường: thời lượng từng job của cùng lượt từ `gh run view --json jobs` (AC-6), so bảng trước trong design.

## Out of scope

- OOS-1: Lọc `paths` cho job data-api (lối B) — lọt lỗi do tệp ngoài danh sách.
- OOS-2: Chạy song song từng tệp test trên nhiều DB (lối C) — phải đo lại độ an toàn song song; để sau.
- OOS-3: Đưa `ci-test` vào check bắt buộc của bảo vệ nhánh `main`.
- OOS-4: Sửa test data-api hay `scripts/ci-db-init.mjs`; ca đỏ trên CI vì lược đồ dựng từ migration khác máy thu → mục có lý do
  trong `ci-bo-qua.json`, sửa ca là hàng riêng.

## Notes

- Đường nền (GS phán 05/12): CI của main không chạy ca data-api nào nên không làm nền được. Nhánh thử `ci-probe/ht61-nen` =
  main `0750adebc` + đúng khung CI của hàng (script `test`, job data-api mới), mã data-api không đổi; soát job data-api trên M5
  (lệnh soát M5, không khoá s4 Mac mini) và đọc lượt CI runner của nhánh ấy; ghi pass/fail/skip, tên ca đỏ và thời lượng vào
  `duong-nen.md`. Ca đỏ sẵn trên nền gọi tên ở Cổng Bằng chứng, không tính cho vòng và không lặng lẽ vào `ci-bo-qua.json`.
