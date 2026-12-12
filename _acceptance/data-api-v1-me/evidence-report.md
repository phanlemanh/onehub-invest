---
schema_version: 2
feature_slug: data-api-v1-me
verdict: PASS
failed_evals: []
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 27805eaf388f6cbcf409fedae45c0895bb397ac9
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
  run_id: minted-data-api-v1-me-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb28_me
  verified_at: 2026-12-12T12:04:27Z
  output: |
    Lệnh: bash db/db-thu.sh oneinvest_suite_pb28 --chay-trong sh -c 'cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/v1-me.test.ts'
    ℹ duration_ms 3061.934875

- eval: E2
  run_id: minted-data-api-v1-me-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb28_me
  verified_at: 2026-12-12T12:04:27Z
  output: |
    Cùng lệnh test/v1-me.test.ts với E1 (một lượt chạy phủ E1–E8).
    ℹ duration_ms 3061.934875

- eval: E3
  run_id: minted-data-api-v1-me-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb28_me
  verified_at: 2026-12-12T12:04:27Z
  output: |
    Cùng lệnh test/v1-me.test.ts với E1.
    ℹ duration_ms 3061.934875

- eval: E4
  run_id: minted-data-api-v1-me-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb28_me
  verified_at: 2026-12-12T12:04:27Z
  output: |
    Cùng lệnh test/v1-me.test.ts với E1.
    ℹ duration_ms 3061.934875

- eval: E5
  run_id: minted-data-api-v1-me-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb28_me
  verified_at: 2026-12-12T12:04:27Z
  output: |
    Cùng lệnh test/v1-me.test.ts với E1.
    ℹ duration_ms 3061.934875

- eval: E6
  run_id: minted-data-api-v1-me-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb28_me
  verified_at: 2026-12-12T12:04:27Z
  output: |
    Cùng lệnh test/v1-me.test.ts với E1.
    ℹ duration_ms 3061.934875

- eval: E7
  run_id: minted-data-api-v1-me-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb28_me
  verified_at: 2026-12-12T12:04:27Z
  output: |
    Cùng lệnh test/v1-me.test.ts với E1.
    ℹ duration_ms 3061.934875

- eval: E8
  run_id: minted-data-api-v1-me-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb28_me
  verified_at: 2026-12-12T12:04:27Z
  output: |
    Cùng lệnh test/v1-me.test.ts với E1.
    ℹ duration_ms 3061.934875

- eval: E9
  run_id: r2-l2-1-20261212120427
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb28_dapi_all
  verified_at: 2026-12-12T12:04:27Z
  output: |
    Lệnh: bash db/db-thu.sh oneinvest_suite_pb28all --chay sh -c 'cd data-api && npm run typecheck && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/*.test.ts'
    ℹ duration_ms 454958.924917

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-data-api-v1-me-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-12T12:04:27Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-data-api-v1-me-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-12T12:04:27Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-data-api-v1-me-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-12T12:04:27Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-data-api-v1-me-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-12T12:04:27Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-data-api-v1-me-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-12T12:04:27Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-data-api-v1-me-SUITE-test_that-r2
  exit_code: 0
  verified_at: 2026-12-12T12:04:27Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-data-api-v1-me-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-12T12:04:27Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-data-api-v1-me-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-12T12:04:27Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-data-api-v1-me-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2026-12-12T12:04:27Z

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round 1 — baseline khong do lai round nay

none — không có eval nào không-phân-biệt được liệt kê; lệnh suite xanh cả hai phía là lưới hồi quy bình thường.

## Variance

none — mọi eval chạy một lần, không có eval ngẫu nhiên và không có eval chập chờn.

## Iterations

Round 1: bản đầu của hồ sơ, baseline đã đo ở round này.
Round 2: E1–E9 xanh, evals.yaml không đổi so với round 1, baseline không đo lại; 2 mục ngoài hợp đồng chuyển người quyết ở Cổng 2 (xem review-findings.md).
