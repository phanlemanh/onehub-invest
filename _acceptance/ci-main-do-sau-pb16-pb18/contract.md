---
schema_version: 1
feature: Sửa main đỏ ci-test sau PB16 và PB18 — test khách API Ops bỏ qua khi CI thiếu DB thử, data-api không còn tên nguồn S03
slug: ci-main-do-sau-pb16-pb18
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [api]
status: signed-off
veto_state: mo
veto_opened_at: 2026-12-06T09:30:00Z
approved_by:
approved_at:
design_doc: docs/superpowers/specs/2026-12-06-ci-main-do-sau-pb16-pb18-design.md
---

# Acceptance Contract: ci-main-do-sau-pb16-pb18

## Context

Main @7180644e đỏ ở `ci-test` (run 47625724408), hai job. Job app đỏ vì `app/tests/khach-api-ops.test.tsx` (PB16, #709)
ném lỗi ở mức tệp khi CI không có `DATABASE_URL`. Job scripts đỏ vì bộ soát tên nguồn PB5 bắt tám cụm mã S03 mà PB18
(#718) đưa vào chú thích và chuỗi test của `data-api/` — phần đi ra kho công khai. GS giao sửa gấp trong một PR (06/12),
phán lối sửa chữ cho PB5 và duyệt hồ sơ T2 nhỏ này. GS nới phạm vi cùng ngày: bản triển khai Vercel production cũng đỏ từ
#709, vì `typeof import("../../data-api/…")` trong cùng tệp test kéo tsc của app vào `data-api/src` mà bản build không cài
`node_modules` của data-api (AC-3).

## Criteria

- AC-1: Given đầu nhánh sửa, When ci-test (`.github/workflows/ci-test.yml`) chạy trên GitHub Actions cho cây mã của đầu nhánh,
  Then cả năm job xanh (run id + sha ghi trong bằng chứng), còn lượt 47625724408 trên main 7180644e đỏ đúng ở app và
  scripts. Riêng `app/tests/khach-api-ops.test.tsx`: không có `DATABASE_URL` thì bảy ca bỏ qua với lý do
  «cần DATABASE_URL trỏ DB thử» và tệp không đỏ; `DATABASE_URL` trỏ DB không phải `oneinvest_suite_*` thì vẫn từ chối
  «PB16 từ chối chạy»; bản tệp của main 7180644e thiếu `DATABASE_URL` thì đỏ đúng thông điệp ấy; trên cụm dùng một lần có
  141, bảy ca vẫn chạy xanh, không ca nào bỏ qua.
- AC-2: Given đầu nhánh sửa, When chạy bộ soát PB5 (`scripts/data-api-ten-nguon.mjs`) trên `data-api/`, Then 0 cụm ngoài
  định danh lược đồ đã biết và 0 tên tệp. Chiều đỏ trên cùng tệp: bốn tệp của main 7180644e cho đúng 8 cụm, đều S03
  (3 chú thích, 5 chuỗi); cấy lại tên S03 vào chú thích đã sửa của `lien-he.ts` cho đúng 1 cụm S03. Test PB18 trên DB thử
  vẫn xanh ở ca AC-5 với tên cột cấm thứ ba rút lúc chạy từ `db/migrations`. Probe phá của PB18 vẫn đỏ AC-5 «PB18 lộ trường
  cấm» khi đọc người bán bằng `to_jsonb` hay bỏ điều kiện nguồn hiển thị. Thông điệp đỏ không in tên thật.
- AC-3: Given cây đầu nhánh chép như bản build Vercel (chỉ có `app/node_modules`), When chạy `tsc --noEmit` của app, Then
  thoát 0 và không dòng lỗi nào trỏ `data-api/`; cùng bản chép với tệp test PB16 của main 7180644e thì đỏ TS2307 trỏ
  `data-api/src` ('pg', 'hono/factory') — đúng lỗi làm bản triển khai production đỏ từ #709.

## Coverage

Bỏ quét không gian — hai chỗ sửa, mỗi chỗ một trục đã quét đủ trong AC: PB16 theo `DATABASE_URL` (vắng · DB lạ · DB thử
có 141) × bản tệp (sửa · main), PB5 theo bản tệp (sửa · main · cấy một chỗ), tsc của app theo bản tệp PB16 (sửa · main) trên bản chép không có
`node_modules` của data-api. Xem dòng descope trong sổ.

## Out of scope

- Đổi bộ soát PB5 hay danh sách `DINH_DANH_BIET` (GS phán: không đổi bộ soát).
- Bỏ qua PB5-AC-1/2/3 trên CI (nới chiều đỏ — GS cấm).
- Chạy `sync-public` hay xử lý việc chữ này đã nằm trên main kho công khai từ #718 (chỉ anh Mạnh gọi; GS báo anh).
- Đổi hành vi data-api, migration hay bộ đọc tầng A.
- Sửa `TS_RE` trong `scripts/*-daily.sh` (làn ZCode) hay container của `scripts/ci-test-local.mjs` cho khớp runner (GS ghi
  tồn đọng 06/12, không mở hàng lúc này).

## Notes

- Mã đã viết trước hồ sơ theo lệnh sửa gấp của GS (nhánh `fix/ci-main-msa-0612`, d109a226); hồ sơ dựng sau khi
  `pre-merge-check` đòi `_acceptance/<slug>/`, theo khuôn các lần sửa main đỏ trước.
- AC-1 sửa 06/12 theo phán GS (hồ sơ chưa có chữ ký Cổng Phạm vi): bản đầu chứng năm job bằng `ci-test-local` trên M5;
  lượt chạy ở d109a226 cho bốn job xanh và job scripts đỏ 43 ca có từ #696, nên AC-1 chuyển sang lượt GitHub Actions.
- Known limits — GS phán 2026-12-06:
  - ci-test-local lệch runner ở awk: container node:24 của bản soi gương có mawk 1.3.4 bản 20200120, không hiểu khoảng
    `{n}` trong `TS_RE` của job nạp S03, S05 (từ #696), nên 43 ca job scripts đỏ chỉ ở bản soi gương; runner GitHub và
    máy thu không vướng.
- Ngoài-1 (máy định tuyến 2026-12-06, đề xuất S4 known-limits): Người tải kho data-api công khai về và chạy bộ thử liên hệ người bán sẽ thấy hai ca đỏ (trường cấm và hợp đồng), vì hai ca này cần tệp chỉ có ở kho nội bộ; năm ca còn lại chạy được. — `data-api/test/lien-he-nguoi-ban.test.ts`
- Known limits — chọn ở Cổng Bằng chứng 2026-12-06:
  - Ngoài-1: Người tải kho data-api công khai về và chạy bộ thử liên hệ người bán sẽ thấy hai ca đỏ (trường cấm và hợp đồng), vì hai ca này cần tệp chỉ có ở kho nội bộ.
