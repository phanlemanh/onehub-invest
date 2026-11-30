---
schema_version: 2
feature_slug: anh-tin-qua-api-kho-rieng
verdict: REJECT
failed_evals: [E6]
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 08581c03b084fff3a83f546d485df4655fcf3535
human_signoff:
---

# Evidence Report: anh-tin-qua-api-kho-rieng

Vòng 1. E6 đỏ: bộ test data-api đầy đủ có một ca PB20 lệch. Các eval E1 đến E5, E6b và E7 xanh.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | test | FAIL |
| E6b | AC-6 | script | PASS |
| E7 | AC-6 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-anh-tin-qua-api-kho-rieng-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dapi_pb4
  verified_at: 2026-11-30T04:06:09Z
  output: |
    ℹ duration_ms 4457.098333

- eval: E2
  run_id: minted-anh-tin-qua-api-kho-rieng-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dapi_pb4
  verified_at: 2026-11-30T04:06:09Z
  output: |
    ℹ duration_ms 4457.098333

- eval: E3
  run_id: minted-anh-tin-qua-api-kho-rieng-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dapi_pb4
  verified_at: 2026-11-30T04:06:09Z
  output: |
    ℹ duration_ms 4457.098333

- eval: E4
  run_id: minted-anh-tin-qua-api-kho-rieng-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dapi_pb4
  verified_at: 2026-11-30T04:06:09Z
  output: |
    ℹ duration_ms 4457.098333

- eval: E5
  run_id: minted-anh-tin-qua-api-kho-rieng-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.dapi_pb4_pha
  verified_at: 2026-11-30T04:06:09Z
  output: |
    pha: đủ 8 ô; cây nguồn data-api/ không đổi

- eval: E6
  run_id: minted-anh-tin-qua-api-kho-rieng-E6-r1
  exit_code: 1
  baseline: red
  verifier: config:executors.test.dapi_pb4_all
  verified_at: 2026-11-30T04:06:09Z
  output: |
    at TestContext.<anonymous> (data-api/test/listings-tham-so.test.ts:110:10)
    code: 'ERR_ASSERTION'
    actual: [ 'PB20 ô minBelowMedianPct=-5 khong-bed: trọn tập khác trọn tập của 0 (24627 ≠ 24624)' ]
    expected: []

- eval: E6b
  run_id: minted-anh-tin-qua-api-kho-rieng-E6b-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.script.dapi_smp_route
  verified_at: 2026-11-30T04:06:09Z
  output: |
    moi-route: đạt

- eval: E7
  run_id: minted-anh-tin-qua-api-kho-rieng-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.dapi_pb4_pham_vi
  verified_at: 2026-11-30T04:06:09Z
  output: |
    pham-vi: nền 14a852d3f; 22 tệp đổi, đều trong ranh giới; khoá config chỉ dapi_pb4*; schema.sql, db/migrations không đổi; typecheck data-api thoát 0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-anh-tin-qua-api-kho-rieng-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-11-30T04:06:09Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-anh-tin-qua-api-kho-rieng-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-11-30T04:06:09Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-anh-tin-qua-api-kho-rieng-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-11-30T04:06:09Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-anh-tin-qua-api-kho-rieng-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-11-30T04:06:09Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-anh-tin-qua-api-kho-rieng-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-11-30T04:06:09Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-anh-tin-qua-api-kho-rieng-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-11-30T04:06:09Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-anh-tin-qua-api-kho-rieng-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-11-30T04:06:09Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-anh-tin-qua-api-kho-rieng-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-11-30T04:06:09Z

Lệnh fail không gắn eval: không có. Lệnh `bash db/db-thu.sh oneinvest_suite_dapi_pb4all --chay sh -c 'cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/*.test.ts'` đã gắn với E6.

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đều red trên baseline (có phân biệt), trừ các eval mới không đo được baseline.

Baseline không đo:
- bash db/db-thu.sh oneinvest_suite_dapi_pb4 --chay sh -c 'cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/anh-kho-rieng.test.ts': bo qua baseline: tep data-api/test/anh-kho-rieng.test.ts co o cay dang kiem nhung chua co o merge-base 14a852d3fdcf5aebf0fbb25a437c8f8410935c99 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/anh-tin-qua-api-kho-rieng/probes/pha.mjs: bo qua baseline: tep _acceptance/anh-tin-qua-api-kho-rieng/probes/pha.mjs co o cay dang kiem nhung chua co o merge-base 14a852d3fdcf5aebf0fbb25a437c8f8410935c99 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/anh-tin-qua-api-kho-rieng/probes/pham-vi.mjs: bo qua baseline: tep _acceptance/anh-tin-qua-api-kho-rieng/probes/pham-vi.mjs co o cay dang kiem nhung chua co o merge-base 14a852d3fdcf5aebf0fbb25a437c8f8410935c99 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval nhiều lần chạy đều đồng nhất (mọi eval chạy một lần, xác định).

## Iterations

Round 1: E6 failed — ca PB20 minBelowMedianPct=-5 trong test/listings-tham-so.test.ts lệch số tin (24627 so với 24624) khi chạy cả bộ test data-api. Returned to implementation.
