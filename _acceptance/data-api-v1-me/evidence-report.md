---
schema_version: 2
feature_slug: data-api-v1-me
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 7d8645edc18995e0713d4698dfe08743ed6f6ee0
human_signoff:
---

# Evidence Report: data-api-v1-me

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | test | PASS |
| E8 | AC-8 | test | PASS |
| E9 | AC-7 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-data-api-v1-me-E1-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb28_me
  verified_at: 2026-12-12T12:46:19Z
  output: |
    ℹ duration_ms 913.367292
    __EXIT=0

- eval: E2
  run_id: minted-data-api-v1-me-E2-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb28_me
  verified_at: 2026-12-12T12:46:19Z
  output: |
    ℹ duration_ms 913.367292
    __EXIT=0

- eval: E3
  run_id: minted-data-api-v1-me-E3-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb28_me
  verified_at: 2026-12-12T12:46:19Z
  output: |
    ℹ duration_ms 913.367292
    __EXIT=0

- eval: E4
  run_id: minted-data-api-v1-me-E4-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb28_me
  verified_at: 2026-12-12T12:46:19Z
  output: |
    ℹ duration_ms 913.367292
    __EXIT=0

- eval: E5
  run_id: minted-data-api-v1-me-E5-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb28_me
  verified_at: 2026-12-12T12:46:19Z
  output: |
    ℹ duration_ms 913.367292
    __EXIT=0

- eval: E6
  run_id: minted-data-api-v1-me-E6-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb28_me
  verified_at: 2026-12-12T12:46:19Z
  output: |
    ℹ duration_ms 913.367292
    __EXIT=0

- eval: E7
  run_id: minted-data-api-v1-me-E7-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb28_me
  verified_at: 2026-12-12T12:46:19Z
  output: |
    ℹ duration_ms 913.367292
    __EXIT=0

- eval: E8
  run_id: minted-data-api-v1-me-E8-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb28_me
  verified_at: 2026-12-12T12:46:19Z
  output: |
    ℹ duration_ms 913.367292
    __EXIT=0

- eval: E9
  run_id: minted-data-api-v1-me-E9-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb28_dapi_all
  verified_at: 2026-12-12T12:46:19Z
  output: |
    ℹ duration_ms 455243.063583
    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-data-api-v1-me-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 0
  verified_at: 2026-12-12T12:46:19Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-data-api-v1-me-SUITE-lint-r3
  exit_code: 0
  verified_at: 2026-12-12T12:46:19Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-data-api-v1-me-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r3
  exit_code: 0
  verified_at: 2026-12-12T12:46:19Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-data-api-v1-me-SUITE-test_a-r3
  exit_code: 0
  verified_at: 2026-12-12T12:46:19Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-data-api-v1-me-SUITE-test_b-r3
  exit_code: 0
  verified_at: 2026-12-12T12:46:19Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-data-api-v1-me-SUITE-test_that-r3
  exit_code: 0
  verified_at: 2026-12-12T12:46:19Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-data-api-v1-me-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-12-12T12:46:19Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-data-api-v1-me-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2026-12-12T12:46:19Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-data-api-v1-me-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r3
  exit_code: 0
  verified_at: 2026-12-12T12:46:19Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — không eval nào đo được trên baseline (mọi eval ghi n-a, lý do ở dưới), nên không có eval nào xanh cả hai phía.

Baseline không đo:
- bash db/db-thu.sh oneinvest_suite_pb28 --chay-trong sh -c 'cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/v1-me.test.ts': bỏ qua baseline: tệp data-api/test/v1-me.test.ts có ở cây đang kiểm nhưng chưa có ở merge-base db0600dac4975e1f23b5c93906482f18df8da9fc, đây là eval mới, chạy trên code cũ không phân biệt gì
- bash db/db-thu.sh oneinvest_suite_pb28all --chay sh -c 'cd data-api && npm run typecheck && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/*.test.ts': lệnh hoặc script không tồn tại ở chỗ đúng (command not found), hạ tầng chấm, không phải sản phẩm

## Variance

none — mọi eval nhiều lần chạy đều đồng nhất (không eval nào có runs lớn hơn 1).

## Iterations

Round 3: 9/9 eval PASS, 10 lệnh suite hồi quy xanh tại 7d8645edc; không eval lẫn judgment nào chờ người. Lịch sử round 1 và 2 không có trong đầu vào của bước này.
