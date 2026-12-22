---
schema_version: 2
feature_slug: pipeline-that-chia-phan
verdict: REJECT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 817f53f7db23f8c39939ce9d1d3bb58b741ff813
human_signoff:
---

# Evidence Report: pipeline-that-chia-phan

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
| E9 | AC-2 | script | PASS |

Cột Verdict là kết quả chạy lệnh của từng eval. Verdict tổng là REJECT vì soát đối kháng còn lỗi trong hợp đồng ở AC-2: vế «không còn tiến trình test nào của lượt» mà E2 và E9 báo đạt thực ra chưa được đo (xem Iterations). Kết quả máy không mang mốc giờ chạy, nên các dòng `verified_at` ghi «không ghi được».

## Evidence

- eval: E1
  run_id: minted-pipeline-that-chia-phan-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/pipeline-that-chia-phan/rang/chay.sh
  verified_at: 2026-12-22T01:25:10Z
  output: |
    ℹ duration_ms 21241.123959
    __EXIT=0

- eval: E2
  run_id: minted-pipeline-that-chia-phan-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/pipeline-that-chia-phan/rang/chay.sh
  verified_at: 2026-12-22T01:25:10Z
  output: |
    ℹ duration_ms 18197.884917
    __EXIT=0

- eval: E3
  run_id: minted-pipeline-that-chia-phan-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/pipeline-that-chia-phan/rang/chay.sh
  verified_at: 2026-12-22T01:25:10Z
  output: |
    ℹ duration_ms 12737.514834
    __EXIT=0

- eval: E4
  run_id: minted-pipeline-that-chia-phan-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/pipeline-that-chia-phan/rang/chay.sh
  verified_at: 2026-12-22T01:25:10Z
  output: |
    ℹ duration_ms 1820.472833
    __EXIT=0

- eval: E5
  run_id: minted-pipeline-that-chia-phan-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/pipeline-that-chia-phan/rang/chay.sh
  verified_at: 2026-12-22T01:25:10Z
  output: |
    ℹ duration_ms 27305.888166
    __EXIT=0

- eval: E6
  run_id: minted-pipeline-that-chia-phan-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/pipeline-that-chia-phan/rang/chay.sh
  verified_at: 2026-12-22T01:25:10Z
  output: |
    E6 xanh — 2075 giây, ba thợ, khe khác oneinvest_suite_pipeline_that_47029
    __EXIT=0

- eval: E7
  run_id: minted-pipeline-that-chia-phan-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/pipeline-that-chia-phan/rang/chay.sh
  verified_at: 2026-12-22T01:25:10Z
  output: |
    E7 xanh — mốc 69343d2d6..b2285411e
    __EXIT=0

- eval: E8
  run_id: minted-pipeline-that-chia-phan-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/pipeline-that-chia-phan/rang/chay.sh
  verified_at: 2026-12-22T01:25:10Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4
    __EXIT=0

- eval: E9
  run_id: minted-pipeline-that-chia-phan-E9-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/pipeline-that-chia-phan/rang/chay.sh
  verified_at: 2026-12-22T01:25:10Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4
    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-pipeline-that-chia-phan-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-22T01:25:10Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-pipeline-that-chia-phan-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-22T01:25:10Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-pipeline-that-chia-phan-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-22T01:25:10Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-pipeline-that-chia-phan-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-22T01:25:10Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-pipeline-that-chia-phan-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-22T01:25:10Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-pipeline-that-chia-phan-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-22T01:25:10Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-pipeline-that-chia-phan-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-22T01:25:10Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-pipeline-that-chia-phan-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-22T01:25:10Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-pipeline-that-chia-phan-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-22T01:25:10Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — không eval nào được ghi nhận xanh trên cả nhánh lẫn baseline. Baseline không đo được cho E1–E9, nên báo cáo này cũng không khẳng định eval nào đỏ trên code cũ.

### Baseline khong do

- bash _acceptance/pipeline-that-chia-phan/rang/chay.sh E1: bo qua baseline: tep _acceptance/pipeline-that-chia-phan/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 69343d2d66d685c92e9a5e7bc5d4bfacb950d0e0 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/pipeline-that-chia-phan/rang/chay.sh E2: bo qua baseline: tep _acceptance/pipeline-that-chia-phan/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 69343d2d66d685c92e9a5e7bc5d4bfacb950d0e0 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/pipeline-that-chia-phan/rang/chay.sh E3: bo qua baseline: tep _acceptance/pipeline-that-chia-phan/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 69343d2d66d685c92e9a5e7bc5d4bfacb950d0e0 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/pipeline-that-chia-phan/rang/chay.sh E4: bo qua baseline: tep _acceptance/pipeline-that-chia-phan/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 69343d2d66d685c92e9a5e7bc5d4bfacb950d0e0 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/pipeline-that-chia-phan/rang/chay.sh E5: bo qua baseline: tep _acceptance/pipeline-that-chia-phan/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 69343d2d66d685c92e9a5e7bc5d4bfacb950d0e0 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/pipeline-that-chia-phan/rang/chay.sh E6: bo qua baseline: tep _acceptance/pipeline-that-chia-phan/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 69343d2d66d685c92e9a5e7bc5d4bfacb950d0e0 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/pipeline-that-chia-phan/rang/chay.sh E7: bo qua baseline: tep _acceptance/pipeline-that-chia-phan/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 69343d2d66d685c92e9a5e7bc5d4bfacb950d0e0 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/pipeline-that-chia-phan/rang/chay.sh E8: bo qua baseline: tep _acceptance/pipeline-that-chia-phan/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 69343d2d66d685c92e9a5e7bc5d4bfacb950d0e0 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/pipeline-that-chia-phan/rang/chay.sh E9: bo qua baseline: tep _acceptance/pipeline-that-chia-phan/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 69343d2d66d685c92e9a5e7bc5d4bfacb950d0e0 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval chạy một lượt, không có kết quả lẫn lộn.

## Iterations

Round 1: E1–E9 và các lệnh suite đều đạt, nhưng soát đối kháng còn lỗi trong hợp đồng ở AC-2: phép dò tiến trình test của E2 và E9 không thể đỏ (pgrep đọc mẫu bắt đầu bằng hai gạch như một cờ), SIGTERM mẹ lúc DB thợ phụ đang dựng để sót DB, và kịch bản «đang dựng» của E9 không chứng minh DB phụ từng được dựng. Trả về bước hiện thực; chi tiết ở review-findings.md.
