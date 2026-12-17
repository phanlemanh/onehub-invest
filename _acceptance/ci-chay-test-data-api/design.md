# HT61 — CI chạy trọn bộ test data-api trên mỗi PR (design)

Hàng nền HT61 (đợt hang-nen-0512, vai `nen`). Miễn điều kiện «số trên màn» (GS phán 05/12). Lời giao: lối A của bảng
`ban-giao/P4-HT60-HT61-bang-loi-0512.md`, thêm điều kiện chạy thành job riêng song song với job pipeline của `ci-test`.

## Vấn đề

`data-api/test/` có 11 tệp, 65 ca (đo đường nền 05/12; bảng lối S1 đếm nhầm 49); không ca nào chạy trên CI. Job `data-api` của `.github/workflows/ci-test.yml` chỉ `npm ci` +
`typecheck` (đo 12 lượt main gần nhất: 14–32 s). Lỗi data-api do migration hay view đổi chỉ lộ khi một lượt chấm S4 của hàng
data-api tình cờ chạy `test/*.test.ts` (ví dụ ca trôi theo giờ nằm trên main tới khi PB4 gặp). `data-api/package.json` không có
script `test`.

## Thiết kế

1. **Mở rộng chính job `data-api`**, không thêm job thứ sáu. Job này vốn đã là một job riêng, chạy song song với `pipeline`;
   `scripts/check-ci-test.mjs` khoá «đúng năm job tên module» và ma trận cấy lỗi 5×5 của AU11 dựa trên tập job ấy. Thêm job mới
   buộc sửa luật đó và ma trận — không được gì hơn.
2. Job `data-api` mới:
   - `timeout-minutes: 25` (đo trọn bộ 6,1–9,5′ trên máy thu/M5 + cài + dựng DB khoảng 2′).
   - service `postgres` cùng khuôn bốn job kia (`kartoza/postgis:17-3.5`, cổng `5433:5432`, healthcheck), nhưng
     `POSTGRES_DB: oneinvest_suite_dapi` — test data-api từ chối DB không mang tên `oneinvest_suite_*`.
   - `env` cấp job: `DATABASE_URL: postgres://oneinvest:oneinvest@localhost:5433/oneinvest_suite_dapi` — `ci-db-init` và test cùng
     đọc biến này.
   - checkout `fetch-depth: 0` (ca `listing-reso` đọc mã commit cũ bằng `git show`).
   - cài phụ thuộc: `data-api` + `app` (`ci-db-init` mượn `pg` từ `app/package.json`).
   - bước giữ nguyên `typecheck`; thêm `dựng DB trống từ migration` (`node scripts/ci-db-init.mjs`, không sửa script — sổ
     au11-ac3-postgis-tam-chap-chon) và `test` (`npm test` trong `data-api`, helper `ci-can-du-lieu.mjs data-api` đứng riêng như
     bốn job kia).
   - không `paths`, không `if:`, không `continue-on-error`.
3. `data-api/package.json` thêm `"test": "node --import tsx --test --test-reporter=spec --test-concurrency=1 test/*.test.ts"`
   — đúng chuỗi lệnh các hồ sơ data-api đã dùng (`dapi_*_all`), tuần tự vì các tệp cùng ghi một DB.
4. `scripts/check-ci-test.mjs`: bảng `LENH["data-api"]` thêm bước `test`; luật mới `db-thu` (job có test data-api thì
   `POSTGRES_DB` và `DATABASE_URL` của job cùng trỏ một DB `oneinvest_suite_*`) và `timeout-data-api` (đúng 25). Mỗi luật một
   đột biến chiều đỏ trong danh sách sẵn có.
5. `scripts/ci-test-local.mjs`: chế độ mới `--cay-test <job>` — clone sạch, cấy một lỗi logic kiểu đúng vào mã data-api có test
   phủ, chạy riêng job đó, đòi đỏ ở bước `test`. Bảng `CAY` 5×5 của AU11 giữ nguyên (lỗi kiểu ở bước typecheck). Bộ chạy cục bộ
   đọc `env` cấp job sẵn (`cauHinh`), nên `--job data-api` chạy được không đổi gì khác.
6. Đường nền (`duong-nen.md`): trên DB dựng từ migration, 58/65 ca qua; bảy ca (PB4-AC-1..4, DRL-PB6, PB20-AC-1, PB20-AC-2) đỏ sẵn
   trên main vì cần dữ liệu thật của máy thu. GS phán lối A: bảy ca vào khoá `data-api` của `scripts/ci-bo-qua.json` đúng tên
   ca, mỗi ca một lý do trỏ hàng gỡ HT62; test mới `scripts/ci-bo-qua-data-api.test.mjs` khoá số mục đúng bảy (thêm mục thì
   đỏ). Bảy ca vẫn chạy ở lượt chấm có DB chép máy thu (Known limits).

## Thời gian tường

Trước (12 lượt `ci-test` thành công trên main tới `0750adebc`, đo `gh run view --json jobs`):

| Job | p50 | thấp nhất | cao nhất |
|---|---|---|---|
| pipeline (dài nhất) | 11,5′ | 8,8′ | 26,4′ |
| app | 6,7′ | 4,8′ | 8,2′ |
| scripts | 6,8′ | 6,0′ | 7,9′ |
| agent | 4,4′ | 4,1′ | 4,7′ |
| data-api | 0,3′ | 0,2′ | 0,5′ |

Sau: đường nền trên runner đo job data-api 2′21″ (khoảng 2,4′), nên thời gian tường của `ci-test` vẫn do job pipeline quyết
định; lượt của HEAD nhánh đo lại ở E6. Job data-api quá 11,5′ (p50 pipeline) → probe in dòng `VƯỢT`, P4 báo GS trước khi trình (GS phán), không tự cắt bộ test.

## Không làm

Lọc `paths` (lối B), chạy song song từng tệp trên nhiều DB (lối C), đưa `ci-test` vào check bắt buộc của bảo vệ nhánh, sửa test
data-api hay `ci-db-init.mjs`.

## Đặc tả UX

Bỏ — không có mặt người nhìn (dòng `descope` trong sổ).
