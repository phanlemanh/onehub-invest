---
schema_version: 2
feature_slug: listings-kiem-tham-so-o-bien
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 28d7395b07885c126b30718230b5265a3c26d2a8
human_signoff:
---

# Evidence Report: listings-kiem-tham-so-o-bien

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | test | PASS |
| E5b | AC-5 | script | PASS |
| E6 | AC-5 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-listings-kiem-tham-so-o-bien-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dapi_pb20
  verified_at: 2026-11-29T15:05:42Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_dapi_pb20 --chay sh -c 'cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/listings-tham-so.test.ts'
    ℹ duration_ms 1127.113417

- eval: E2
  run_id: minted-listings-kiem-tham-so-o-bien-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dapi_pb20
  verified_at: 2026-11-29T15:05:42Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_dapi_pb20 --chay sh -c 'cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/listings-tham-so.test.ts'
    ℹ duration_ms 1127.113417

- eval: E3
  run_id: minted-listings-kiem-tham-so-o-bien-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dapi_pb20
  verified_at: 2026-11-29T15:05:42Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_dapi_pb20 --chay sh -c 'cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/listings-tham-so.test.ts'
    ℹ duration_ms 1127.113417

- eval: E4
  run_id: minted-listings-kiem-tham-so-o-bien-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.dapi_pb20_pha
  verified_at: 2026-11-29T15:05:42Z
  output: |
    cmd: node _acceptance/listings-kiem-tham-so-o-bien/probes/pha.mjs
    pha: đủ 5 ô; cây nguồn data-api/ không đổi

- eval: E5
  run_id: minted-listings-kiem-tham-so-o-bien-E5-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.test.dapi_pb20_all
  verified_at: 2026-11-29T15:05:42Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_dapi_pb20all --chay sh -c 'cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/*.test.ts'
    ℹ duration_ms 50416.788375

- eval: E5b
  run_id: minted-listings-kiem-tham-so-o-bien-E5b-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.script.dapi_smp_route
  verified_at: 2026-11-29T15:05:42Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_dapi_smp_route --chay node _acceptance/data-api-schema-mau-du-bang-property/probes/moi-route.mjs
    moi-route: đạt

- eval: E6
  run_id: minted-listings-kiem-tham-so-o-bien-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.dapi_pb20_pham_vi
  verified_at: 2026-11-29T15:05:42Z
  output: |
    cmd: node _acceptance/listings-kiem-tham-so-o-bien/probes/pham-vi.mjs
    pham-vi: nền 8ea4a9a78; 16 tệp đổi, đều trong ranh giới; khoá config chỉ dapi_pb20*; typecheck data-api thoát 0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-listings-kiem-tham-so-o-bien-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-11-29T15:05:42Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-listings-kiem-tham-so-o-bien-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-11-29T15:05:42Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-listings-kiem-tham-so-o-bien-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-11-29T15:05:42Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-listings-kiem-tham-so-o-bien-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-11-29T15:05:42Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-listings-kiem-tham-so-o-bien-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-11-29T15:05:42Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-listings-kiem-tham-so-o-bien-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-11-29T15:05:42Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-listings-kiem-tham-so-o-bien-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-11-29T15:05:42Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-listings-kiem-tham-so-o-bien-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-11-29T15:05:42Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đo được trên baseline đều red (có phân biệt): E5 và E5b red trên code cũ.

Baseline khong do
- bash db/db-thu.sh oneinvest_suite_dapi_pb20 --chay sh -c 'cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/listings-tham-so.test.ts': bo qua baseline: tep data-api/test/listings-tham-so.test.ts co o cay dang kiem nhung chua co o merge-base 8ea4a9a78d712e0f81d0745a8977d664845299ce — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/listings-kiem-tham-so-o-bien/probes/pha.mjs: bo qua baseline: tep _acceptance/listings-kiem-tham-so-o-bien/probes/pha.mjs co o cay dang kiem nhung chua co o merge-base 8ea4a9a78d712e0f81d0745a8977d664845299ce — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/listings-kiem-tham-so-o-bien/probes/pham-vi.mjs: bo qua baseline: tep _acceptance/listings-kiem-tham-so-o-bien/probes/pham-vi.mjs co o cay dang kiem nhung chua co o merge-base 8ea4a9a78d712e0f81d0745a8977d664845299ce — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: mọi eval xanh (E1–E6), không có mục cần người chốt; verdict PASS.
