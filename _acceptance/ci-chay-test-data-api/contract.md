---
schema_version: 1
feature: CI chạy trọn bộ test data-api trên mỗi PR, trong job data-api riêng song song (service PostGIS + ci-db-init, DB thử oneinvest_suite_*)
slug: ci-chay-test-data-api
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-05
design_doc: _acceptance/ci-chay-test-data-api/design.md
---

# Acceptance Contract: ci-chay-test-data-api

## Context

Hàng HT61 (hàng nền, đợt hang-nen-0512; miễn điều kiện số trên màn). Mỗi PR hôm nay: **0/65 ca data-api chạy trong CI** — job
`data-api` của `ci-test` chỉ typecheck. Sau hàng (GS phán lối A 05/12): **0 → 58/65 ca trên mỗi PR**, job đỏ khi một ca đỏ;
**job data-api 0,3′ → khoảng 2,4′** (đường nền trên runner: 2′21″), không quá 11,5′ (p50 job pipeline, job dài nhất) nên thời gian
tường của `ci-test` không dài thêm. Bảy ca còn lại cần dữ liệu thật của máy thu: bỏ qua trên CI đúng tên, gỡ ở hàng HT62.

## Criteria

- AC-1: Given `data-api/package.json`, When chạy `npm test` trong `data-api` trên lược đồ mẫu như CI (cụm dùng một lần, DB
  trống từ migration, CI=true — lời Mạnh 08/12 «Chạy trên lược đồ mẫu»), Then script mở glob `test/*.test.ts` (số tệp có trên
  main ở cùng sha) chạy tuần tự, `ℹ pass` bằng tests, 0 ca đỏ, bỏ đúng bảy ca như CI.
- AC-2: Given `.github/workflows/ci-test.yml`, When đọc tĩnh bằng `scripts/check-ci-test.mjs`, Then job `data-api` có: service
  PostGIS cùng khuôn (ảnh `kartoza/postgis:17-3.5`, `5433:5432`, healthcheck), `POSTGRES_DB` và `DATABASE_URL` của job cùng trỏ
  một DB `oneinvest_suite_*`, bước `dựng DB trống từ migration` gọi `ci-db-init`, bước `test` chạy `npm test` trong `data-api`,
  `timeout-minutes: 25`; vẫn đúng năm job, `pull_request` không lọc `paths`, không `continue-on-error`/`if:`/`|| true`. Chiều đỏ:
  mỗi luật mới có một đột biến bị đúng luật đó gọi tên.
- AC-3: Given bản clone sạch của HEAD, When chạy job `data-api` bằng `scripts/ci-test-local.mjs --job data-api` (PostGIS tạm,
  container node user thường, CI=true), Then job xanh: 58 ca qua, 0 ca đỏ, đúng bảy ca bỏ qua theo khoá `data-api` của
  `scripts/ci-bo-qua.json`, không ca nào trong danh sách vẫn chạy.
- AC-4: Given một lỗi logic kiểu đúng cấy vào mã data-api có test phủ, When chạy `ci-test-local.mjs --cay-test data-api`, Then job
  `data-api` đỏ ở bước `test` (không phải `typecheck`) và tên ca đỏ hiện trong nhật ký; đối chứng: cùng bản clone không cấy thì
  xanh.
- AC-5: Given các test sẵn có của AU11 và HT53 (`scripts/ci-test-module.test.mjs`, `scripts/ci-test-local.test.mjs`), When chạy,
  Then xanh; ma trận cấy 5×5 của AU11 (bảng `CAY`) không đổi.
- AC-6: Given nhánh đã đẩy và lượt `ci-test` trên đúng HEAD đã xong, When chạy probe đo runner, Then job `data-api` thành công,
  số ca thật trong nhật ký bằng số ca thật của E1 ở cùng sha (lời Mạnh 06/12, lối a — thôi chốt cứng 58; 08/12 E1 chạy lược đồ mẫu nên thôi trừ bảy),
  `ℹ fail 0` và bảy ca bỏ qua đúng tên; probe in `ℹ tests`, `ℹ pass`, `ℹ skipped` và thời lượng từng
  job cạnh số trước (data-api 0,3′, pipeline p50 11,5′). Ngưỡng (GS phán 05/12): job data-api không quá 11,5′; vượt → dòng
  `VƯỢT`, P4 báo GS trước khi trình Cổng Bằng chứng, eval không đỏ.
- AC-7: Given diff nhánh so `origin/main`, When quét, Then chỉ đổi `.github/workflows/ci-test.yml`, `data-api/package.json`,
  `scripts/check-ci-test.mjs`, `scripts/ci-test-local.mjs`, `scripts/ci-bo-qua.json`, `scripts/ci-bo-qua-data-api.test.mjs`,
  `_acceptance/**`, `PRODUCT-MAP.md`, `LO-TRINH.html`; không đổi `scripts/ci-db-init.mjs` hay `data-api/test/**`; check bắt buộc
  của bảo vệ nhánh `main` vẫn đúng `gate` + `ui-lint`.
- AC-8: Given khoá `data-api` của `scripts/ci-bo-qua.json`, When chạy `scripts/ci-bo-qua-data-api.test.mjs`, Then khoá có đúng bảy
  mục, tên ca khớp nguyên văn PB4-AC-1, PB4-AC-2, PB4-AC-3, PB4-AC-4, DRL-PB6, PB20-AC-1, PB20-AC-2 (mỗi mục một tên ca đầy đủ,
  không mẫu, không theo tệp), mỗi `ly_do` nêu dữ liệu thiếu và mã hàng gỡ `HT62`. Chiều đỏ trên bản sao danh sách: thêm mục thứ
  tám, bỏ một mục, mục không trỏ HT62, mục mang ký tự mẫu thay tên ca — mỗi bản bị gọi đúng lỗi.

## Coverage

| Trục | Giá trị | AC |
|---|---|---|
| Nơi chạy | máy (DB thử) · bản sạch trong docker · runner GitHub | AC-1, AC-3, AC-6 |
| Lớp vật | script npm · workflow (tĩnh) · bộ chạy cục bộ · test sẵn có | AC-1, AC-2, AC-4, AC-5 |
| Chiều | xanh · đỏ do lỗi kiểu · đỏ do lỗi logic | AC-3, AC-4, AC-5 |
| Số đo | số ca · số ca bỏ qua · thời lượng job | AC-1, AC-3, AC-6, AC-8 |
| Ranh giới | tệp đổi · bảo vệ nhánh · luật năm job · danh sách bỏ qua | AC-2, AC-7, AC-8 |

## Đường đo

- «0 → 58/65 ca data-api chạy trên mỗi PR»: số `ℹ pass` và ca bỏ qua trong nhật ký job `data-api` của lượt CI (AC-6, probe đọc
  `gh run view --log`); trước = 0 (job không có bước test).
- «job data-api 0,3′ → khoảng 2,4′»: thời lượng job từ `gh run view --json jobs` (AC-6); trước là p50 12 lượt main.
- Thời gian tường: thời lượng từng job của cùng lượt từ `gh run view --json jobs` (AC-6), so bảng trước trong design.

## Out of scope

- OOS-1: Lọc `paths` cho job data-api (lối B) — lọt lỗi do tệp ngoài danh sách.
- OOS-2: Chạy song song từng tệp test trên nhiều DB (lối C) — phải đo lại độ an toàn song song; để sau.
- OOS-3: Đưa `ci-test` vào check bắt buộc của bảo vệ nhánh `main`.
- OOS-4: Sửa test data-api hay `scripts/ci-db-init.mjs`; bảy ca cần dữ liệu thật tự cấy dữ liệu là hàng HT62.
- OOS-5: Cấy dữ liệu mẫu cho DB của CI (lối C) — dữ liệu viết tay cho bên đọc, đụng bước dựng DB dùng chung bốn job.

## Notes

- Đường nền (GS phán 05/12): CI của main không chạy ca data-api nào nên không làm nền được. Nhánh thử `ci-probe/ht61-nen` =
  main `0750adebc` + đúng khung CI của hàng (script `test`, job data-api mới), mã data-api không đổi; soát job data-api trên M5
  (lệnh soát M5, không khoá s4 Mac mini) và đọc lượt CI runner của nhánh ấy; ghi pass/fail/skip, tên ca đỏ và thời lượng vào
  `duong-nen.md`. Kết quả: 65 ca, 58 qua, 7 đỏ sẵn trên main cùng một gốc (DB của CI không có dữ liệu), job 2′21″ trên runner.
- Known limits (GS phán 05/12): bảy ca PB4-AC-1..4, DRL-PB6, PB20-AC-1, PB20-AC-2 không chạy trên CI; chúng chỉ chạy ở lượt chấm
  có DB thử chép máy thu (AC-1), tới khi hàng HT62 cho chúng tự cấy dữ liệu.
- Cách đếm «pass 58» của AC-6 (Mạnh chốt 05/12, sổ quyết định dòng 25): 58 ca thật = `ℹ pass` trừ dòng tên tệp không có ca con
  (node báo `test/anh-kho-rieng.test.ts` thành một test qua khi cả bốn ca PB4 của tệp bị bỏ qua). Bỏ phép trừ ở HT62.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-06:
  - Ngoài-1: job data-api trên CI cài thêm thư viện của app chỉ để dùng gói `pg`, tốn thêm khoảng một phút mỗi lượt CI.
- Known limits — lời Mạnh 08/12 «Chạy trên lược đồ mẫu» (sau khi DB máy thu chưa áp migration 141 làm E1 đỏ 22/85 ca):
  - E1 chạy test data-api trên lược đồ mẫu như CI, E6 thôi trừ bảy ca: bảy ca PB4-AC-1..4, DRL-PB6, PB20-AC-1, PB20-AC-2 không
    còn máy nào chạy, kể cả lượt chấm, tới khi hàng HT62 cho chúng tự cấy dữ liệu.
