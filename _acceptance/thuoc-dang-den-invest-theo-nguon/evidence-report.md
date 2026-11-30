---
schema_version: 2
feature_slug: thuoc-dang-den-invest-theo-nguon
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: c7d05b406a4db71c291494db69e203ae3c18710e
human_signoff:
---

# Evidence Report: thuoc-dang-den-invest-theo-nguon

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | script | PASS |
| E9 | AC-9 | script | PASS |
| E10 | AC-7 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-thuoc-dang-den-invest-theo-nguon-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.tt1_e1
  verified_at: 2026-11-30T19:00:58Z
  output: |
    bash db/db-thu.sh oneinvest_suite_tt1 --chay-trong node --test --test-concurrency=1 --test-name-pattern='^E1 ' scripts/thuoc-dang-den-invest.db.test.mjs
    ℹ duration_ms 162.252334

- eval: E2
  run_id: minted-thuoc-dang-den-invest-theo-nguon-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.tt1_e2
  verified_at: 2026-11-30T19:00:58Z
  output: |
    node --test --test-name-pattern='^E2 ' scripts/thuoc-dang-den-invest.test.mjs
    ℹ duration_ms 50.922333

- eval: E3
  run_id: minted-thuoc-dang-den-invest-theo-nguon-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.tt1_e3
  verified_at: 2026-11-30T19:00:58Z
  output: |
    bash db/db-thu.sh oneinvest_suite_tt1 --chay-trong node --test --test-concurrency=1 --test-name-pattern='^E3 ' scripts/thuoc-dang-den-invest.db.test.mjs
    ℹ duration_ms 130.180083

- eval: E4
  run_id: minted-thuoc-dang-den-invest-theo-nguon-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.tt1_e4
  verified_at: 2026-11-30T19:00:58Z
  output: |
    node --test --test-name-pattern='^E4 ' scripts/thuoc-dang-den-invest.test.mjs
    ℹ duration_ms 53.784459

- eval: E5
  run_id: minted-thuoc-dang-den-invest-theo-nguon-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.tt1_e5
  verified_at: 2026-11-30T19:00:58Z
  output: |
    bash db/db-thu.sh oneinvest_suite_tt1 --chay-trong node --test --test-concurrency=1 --test-name-pattern='^E5 ' scripts/thuoc-dang-den-invest.db.test.mjs
    ℹ duration_ms 118.470667

- eval: E6
  run_id: minted-thuoc-dang-den-invest-theo-nguon-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.tt1_e6
  verified_at: 2026-11-30T19:00:58Z
  output: |
    bash db/db-thu.sh oneinvest_suite_tt1 --chay-trong node --test --test-concurrency=1 --test-name-pattern='^E6 ' scripts/thuoc-dang-den-invest.db.test.mjs
    ℹ duration_ms 740.067208

- eval: E7
  run_id: minted-thuoc-dang-den-invest-theo-nguon-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.tt1_e7
  verified_at: 2026-11-30T19:00:58Z
  output: |
    bash db/db-thu.sh oneinvest_suite_tt1 --chay-trong node --test --test-concurrency=1 --test-name-pattern='^E7 ' scripts/thuoc-dang-den-invest.db.test.mjs
    ℹ duration_ms 711.616084

- eval: E8
  run_id: minted-thuoc-dang-den-invest-theo-nguon-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.tt1_e8
  verified_at: 2026-11-30T19:00:58Z
  output: |
    node --test --test-name-pattern='^E8 ' scripts/thuoc-dang-den-invest.test.mjs
    ℹ duration_ms 458.131125

- eval: E9
  run_id: minted-thuoc-dang-den-invest-theo-nguon-E9-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.tt1_e9
  verified_at: 2026-11-30T19:00:58Z
  output: |
    node scripts/thuoc-dang-den-invest-that.mjs
    E9 ĐẠT

- eval: E10
  run_id: minted-thuoc-dang-den-invest-theo-nguon-E10-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-11-30T19:00:58Z
  output: |
    node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
    ℹ duration_ms 3234502.583334

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-thuoc-dang-den-invest-theo-nguon-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-11-30T19:00:58Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-thuoc-dang-den-invest-theo-nguon-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-11-30T19:00:58Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-thuoc-dang-den-invest-theo-nguon-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-11-30T19:00:58Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-thuoc-dang-den-invest-theo-nguon-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-11-30T19:00:58Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-thuoc-dang-den-invest-theo-nguon-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-11-30T19:00:58Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-thuoc-dang-den-invest-theo-nguon-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-11-30T19:00:58Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-thuoc-dang-den-invest-theo-nguon-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-11-30T19:00:58Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đo được baseline đều red trên baseline (có phân biệt).

Baseline khong do
- bash db/db-thu.sh oneinvest_suite_tt1 --chay-trong node --test --test-concurrency=1 --test-name-pattern='^E1 ' scripts/thuoc-dang-den-invest.db.test.mjs: bo qua baseline: tep scripts/thuoc-dang-den-invest.db.test.mjs co o cay dang kiem nhung chua co o merge-base 5cefe708e521b9cda2e94358bfea19b82a231503 — eval moi, chay tren code cu khong phan biet gi
- node --test --test-name-pattern='^E2 ' scripts/thuoc-dang-den-invest.test.mjs: bo qua baseline: tep scripts/thuoc-dang-den-invest.test.mjs co o cay dang kiem nhung chua co o merge-base 5cefe708e521b9cda2e94358bfea19b82a231503 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_tt1 --chay-trong node --test --test-concurrency=1 --test-name-pattern='^E3 ' scripts/thuoc-dang-den-invest.db.test.mjs: bo qua baseline: tep scripts/thuoc-dang-den-invest.db.test.mjs co o cay dang kiem nhung chua co o merge-base 5cefe708e521b9cda2e94358bfea19b82a231503 — eval moi, chay tren code cu khong phan biet gi
- node --test --test-name-pattern='^E4 ' scripts/thuoc-dang-den-invest.test.mjs: bo qua baseline: tep scripts/thuoc-dang-den-invest.test.mjs co o cay dang kiem nhung chua co o merge-base 5cefe708e521b9cda2e94358bfea19b82a231503 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_tt1 --chay-trong node --test --test-concurrency=1 --test-name-pattern='^E5 ' scripts/thuoc-dang-den-invest.db.test.mjs: bo qua baseline: tep scripts/thuoc-dang-den-invest.db.test.mjs co o cay dang kiem nhung chua co o merge-base 5cefe708e521b9cda2e94358bfea19b82a231503 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_tt1 --chay-trong node --test --test-concurrency=1 --test-name-pattern='^E6 ' scripts/thuoc-dang-den-invest.db.test.mjs: bo qua baseline: tep scripts/thuoc-dang-den-invest.db.test.mjs co o cay dang kiem nhung chua co o merge-base 5cefe708e521b9cda2e94358bfea19b82a231503 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_tt1 --chay-trong node --test --test-concurrency=1 --test-name-pattern='^E7 ' scripts/thuoc-dang-den-invest.db.test.mjs: bo qua baseline: tep scripts/thuoc-dang-den-invest.db.test.mjs co o cay dang kiem nhung chua co o merge-base 5cefe708e521b9cda2e94358bfea19b82a231503 — eval moi, chay tren code cu khong phan biet gi
- node --test --test-name-pattern='^E8 ' scripts/thuoc-dang-den-invest.test.mjs: bo qua baseline: tep scripts/thuoc-dang-den-invest.test.mjs co o cay dang kiem nhung chua co o merge-base 5cefe708e521b9cda2e94358bfea19b82a231503 — eval moi, chay tren code cu khong phan biet gi
- node scripts/thuoc-dang-den-invest-that.mjs: bo qua baseline: tep scripts/thuoc-dang-den-invest-that.mjs co o cay dang kiem nhung chua co o merge-base 5cefe708e521b9cda2e94358bfea19b82a231503 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval đều chạy một lần, xác định, không có phương sai.

## Iterations

Round 1: E1–E10 đều đạt, các lệnh suite hồi quy đều xanh. Không có eval hỏng nên không trả về bước triển khai.
