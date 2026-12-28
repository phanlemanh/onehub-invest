---
schema_version: 2
feature_slug: them-buoc-cuoi-khong-hong-luot-cu
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 4265164d9798dbcc529ebe32264b362da221b417
human_signoff: Mạnh 2026-12-28
---

# Evidence Report: them-buoc-cuoi-khong-hong-luot-cu

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-5 | script | PASS |
| E7 | AC-6 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-them-buoc-cuoi-khong-hong-luot-cu-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/them-buoc-cuoi-khong-hong-luot-cu/rang/chay.sh
  verified_at: 2026-12-27T19:30:44Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E2
  run_id: minted-them-buoc-cuoi-khong-hong-luot-cu-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/them-buoc-cuoi-khong-hong-luot-cu/rang/chay.sh
  verified_at: 2026-12-27T19:30:44Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E3
  run_id: minted-them-buoc-cuoi-khong-hong-luot-cu-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/them-buoc-cuoi-khong-hong-luot-cu/rang/chay.sh
  verified_at: 2026-12-27T19:30:44Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E4
  run_id: minted-them-buoc-cuoi-khong-hong-luot-cu-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/them-buoc-cuoi-khong-hong-luot-cu/rang/chay.sh
  verified_at: 2026-12-27T19:30:44Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E5
  run_id: minted-them-buoc-cuoi-khong-hong-luot-cu-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/them-buoc-cuoi-khong-hong-luot-cu/rang/chay.sh
  verified_at: 2026-12-27T19:30:44Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E6
  run_id: minted-them-buoc-cuoi-khong-hong-luot-cu-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/them-buoc-cuoi-khong-hong-luot-cu/rang/chay.sh
  verified_at: 2026-12-27T19:30:44Z
  output: |
    BT35-AC-5 phạm vi đạt: 34 tệp đổi so với da9a72909, 10 tệp mã, 0 ngoài vùng; ba tệp cấy ngoài vùng đều bị gọi tên

    __EXIT=0

- eval: E7
  run_id: minted-them-buoc-cuoi-khong-hong-luot-cu-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/them-buoc-cuoi-khong-hong-luot-cu/rang/chay.sh
  verified_at: 2026-12-27T19:30:44Z
  output: |
    BT35-AC-6 đạt: hai tệp thử khai báo đều đỏ, gọi tên lịch và nhắc oldSteps; bản sao không sửa thì xanh

    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-them-buoc-cuoi-khong-hong-luot-cu-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-27T19:30:44Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-them-buoc-cuoi-khong-hong-luot-cu-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-27T19:30:44Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-them-buoc-cuoi-khong-hong-luot-cu-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-27T19:30:44Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-them-buoc-cuoi-khong-hong-luot-cu-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-27T19:30:44Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-them-buoc-cuoi-khong-hong-luot-cu-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-27T19:30:44Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-them-buoc-cuoi-khong-hong-luot-cu-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-27T19:30:44Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-them-buoc-cuoi-khong-hong-luot-cu-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-27T19:30:44Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-them-buoc-cuoi-khong-hong-luot-cu-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-27T19:30:44Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-them-buoc-cuoi-khong-hong-luot-cu-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-27T19:30:44Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — không eval nào được ghi là xanh trên cả nhánh lẫn baseline. Cả bảy eval đều mang baseline `n-a`, nên phép đo A/B của lượt này không chứng minh được eval nào red trên mã cũ. Theo `evals.yaml`, chiều đỏ (mã cũ hay bản phá) nằm ngay trong từng eval.

Đầu ra lưu lại của E1 đến E5 chỉ có dòng xuất xứ máy phụ và dòng mã thoát, không in tên ca hay số ô. Đầu ra của các lệnh suite cũng vậy, nên từ đó không biết được suite nào chạy thật và suite nào tự bỏ qua.

### Baseline khong do

- bash _acceptance/them-buoc-cuoi-khong-hong-luot-cu/rang/chay.sh luot-sau-mo: bo qua baseline: tep _acceptance/them-buoc-cuoi-khong-hong-luot-cu/rang/chay.sh co o cay dang kiem nhung chua co o merge-base da9a729099e1cb34e5472306a1220853a12c50d9 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/them-buoc-cuoi-khong-hong-luot-cu/rang/chay.sh qua-gio: bo qua baseline: tep _acceptance/them-buoc-cuoi-khong-hong-luot-cu/rang/chay.sh co o cay dang kiem nhung chua co o merge-base da9a729099e1cb34e5472306a1220853a12c50d9 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/them-buoc-cuoi-khong-hong-luot-cu/rang/chay.sh buoc-moi-da-thay: bo qua baseline: tep _acceptance/them-buoc-cuoi-khong-hong-luot-cu/rang/chay.sh co o cay dang kiem nhung chua co o merge-base da9a729099e1cb34e5472306a1220853a12c50d9 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/them-buoc-cuoi-khong-hong-luot-cu/rang/chay.sh log-that: bo qua baseline: tep _acceptance/them-buoc-cuoi-khong-hong-luot-cu/rang/chay.sh co o cay dang kiem nhung chua co o merge-base da9a729099e1cb34e5472306a1220853a12c50d9 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/them-buoc-cuoi-khong-hong-luot-cu/rang/chay.sh on-dinh: bo qua baseline: tep _acceptance/them-buoc-cuoi-khong-hong-luot-cu/rang/chay.sh co o cay dang kiem nhung chua co o merge-base da9a729099e1cb34e5472306a1220853a12c50d9 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/them-buoc-cuoi-khong-hong-luot-cu/rang/chay.sh pham-vi: bo qua baseline: tep _acceptance/them-buoc-cuoi-khong-hong-luot-cu/rang/chay.sh co o cay dang kiem nhung chua co o merge-base da9a729099e1cb34e5472306a1220853a12c50d9 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/them-buoc-cuoi-khong-hong-luot-cu/rang/chay.sh cau-nhac: bo qua baseline: tep _acceptance/them-buoc-cuoi-khong-hong-luot-cu/rang/chay.sh co o cay dang kiem nhung chua co o merge-base da9a729099e1cb34e5472306a1220853a12c50d9 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: E1 đến E7 và các lệnh suite đều đạt; không eval nào hỏng hay bị chặn. `verified_at` là giờ gọi lượt chấm (`invokedAt` trong `s4-args.json`), không phải giờ riêng của từng lệnh.
