---
schema_version: 2
feature_slug: dat-tra-nhom-land
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 7dea733591d7d5651cdd71110bff67b90a8b716c
human_signoff: Mạnh 2026-12-25
---

# Evidence Report: dat-tra-nhom-land

lệnh eval chạy với môi trường của phiên chấm — kho chưa khai feature_loop.eval_blank_env

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | test | PASS |
| E8 | AC-8 | test | PASS |
| E9 | AC-9 | test | PASS |
| E10 | AC-10 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-dat-tra-nhom-land-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/dat-tra-nhom-land/rang/chay.sh
  verified_at: 2026-12-24T18:45:15Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E2
  run_id: minted-dat-tra-nhom-land-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/dat-tra-nhom-land/rang/chay.sh
  verified_at: 2026-12-24T18:45:15Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E3
  run_id: minted-dat-tra-nhom-land-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/dat-tra-nhom-land/rang/chay.sh
  verified_at: 2026-12-24T18:45:15Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E4
  run_id: minted-dat-tra-nhom-land-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/dat-tra-nhom-land/rang/chay.sh
  verified_at: 2026-12-24T18:45:15Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E5
  run_id: minted-dat-tra-nhom-land-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/dat-tra-nhom-land/rang/chay.sh
  verified_at: 2026-12-24T18:45:15Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E6
  run_id: minted-dat-tra-nhom-land-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/dat-tra-nhom-land/rang/chay.sh
  verified_at: 2026-12-24T18:45:15Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E7
  run_id: minted-dat-tra-nhom-land-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/dat-tra-nhom-land/rang/chay.sh
  verified_at: 2026-12-24T18:45:15Z
  output: |
    ℹ duration_ms 147.375

    __EXIT=0

- eval: E8
  run_id: minted-dat-tra-nhom-land-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/dat-tra-nhom-land/rang/chay.sh
  verified_at: 2026-12-24T18:45:15Z
  output: |
    ℹ duration_ms 1061.653333

    __EXIT=0

- eval: E9
  run_id: minted-dat-tra-nhom-land-E9-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/dat-tra-nhom-land/rang/chay.sh
  verified_at: 2026-12-24T18:45:15Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E10
  run_id: minted-dat-tra-nhom-land-E10-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/dat-tra-nhom-land/rang/chay.sh
  verified_at: 2026-12-24T18:45:15Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-dat-tra-nhom-land-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-24T18:45:15Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-dat-tra-nhom-land-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-24T18:45:15Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-dat-tra-nhom-land-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-24T18:45:15Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-dat-tra-nhom-land-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-24T18:45:15Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-dat-tra-nhom-land-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-24T18:45:15Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-dat-tra-nhom-land-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-24T18:45:15Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-dat-tra-nhom-land-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-24T18:45:15Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-dat-tra-nhom-land-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-24T18:45:15Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-dat-tra-nhom-land-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-24T18:45:15Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — không eval nào được ghi nhận xanh trên cả nhánh lẫn baseline. Baseline không đo được cho eval nào (xem mục dưới), nên lượt này không có bằng chứng A/B rằng các eval phân biệt được mã cũ và mã mới.

Ghi chú cho người đọc:

- Đuôi đầu ra giữ lại của các eval và lệnh suite chỉ có dòng xuất xứ máy, thời lượng và mã thoát. Nó không chứa các con số mà E6 mong in ra (số tin mang loại con cũ, số tin nhóm Land trước và sau).
- verified_at là giờ mở lượt chấm (invokedAt trong s4-args.json), không phải giờ xong của từng lệnh.

### Baseline khong do

- bash _acceptance/dat-tra-nhom-land/rang/chay.sh api: bo qua baseline: tep _acceptance/dat-tra-nhom-land/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 1f4b312d6fcaba338af1e375039ce4980f9e51b4 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/dat-tra-nhom-land/rang/chay.sh ma-tran: bo qua baseline: tep _acceptance/dat-tra-nhom-land/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 1f4b312d6fcaba338af1e375039ce4980f9e51b4 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/dat-tra-nhom-land/rang/chay.sh can: bo qua baseline: tep _acceptance/dat-tra-nhom-land/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 1f4b312d6fcaba338af1e375039ce4980f9e51b4 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/dat-tra-nhom-land/rang/chay.sh so-tu-vung: bo qua baseline: tep _acceptance/dat-tra-nhom-land/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 1f4b312d6fcaba338af1e375039ce4980f9e51b4 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/dat-tra-nhom-land/rang/chay.sh so-that: bo qua baseline: tep _acceptance/dat-tra-nhom-land/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 1f4b312d6fcaba338af1e375039ce4980f9e51b4 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/dat-tra-nhom-land/rang/chay.sh chu: bo qua baseline: tep _acceptance/dat-tra-nhom-land/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 1f4b312d6fcaba338af1e375039ce4980f9e51b4 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/dat-tra-nhom-land/rang/chay.sh nhat-ky: bo qua baseline: tep _acceptance/dat-tra-nhom-land/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 1f4b312d6fcaba338af1e375039ce4980f9e51b4 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/dat-tra-nhom-land/rang/chay.sh app: bo qua baseline: tep _acceptance/dat-tra-nhom-land/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 1f4b312d6fcaba338af1e375039ce4980f9e51b4 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/dat-tra-nhom-land/rang/chay.sh pham-vi: bo qua baseline: tep _acceptance/dat-tra-nhom-land/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 1f4b312d6fcaba338af1e375039ce4980f9e51b4 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: E1 đến E10 và chín lệnh suite đều đạt; không có eval nào trượt.
