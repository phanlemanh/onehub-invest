---
schema_version: 2
feature_slug: data-api-property-khong-doc-source-registry
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: e594b24e76108347bff95f4a26c696ab726abe5e
human_signoff: Mạnh 2026-11-30
---

# Evidence Report: data-api-property-khong-doc-source-registry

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
  run_id: minted-data-api-property-khong-doc-source-registry-E1-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.test.dapi_pkr
  verified_at: 2026-11-30T06:56:12Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_dapi_pkr --chay sh -c 'cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/properties.test.ts'
    ℹ duration_ms 7567.621959

- eval: E2
  run_id: minted-data-api-property-khong-doc-source-registry-E2-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.test.dapi_pkr
  verified_at: 2026-11-30T06:56:12Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_dapi_pkr --chay sh -c 'cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/properties.test.ts'
    ℹ duration_ms 7567.621959

- eval: E3
  run_id: minted-data-api-property-khong-doc-source-registry-E3-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.test.dapi_pkr
  verified_at: 2026-11-30T06:56:12Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_dapi_pkr --chay sh -c 'cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/properties.test.ts'
    ℹ duration_ms 7567.621959

- eval: E4
  run_id: minted-data-api-property-khong-doc-source-registry-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.dapi_pkr_pha
  verified_at: 2026-11-30T06:56:12Z
  output: |
    cmd: node _acceptance/data-api-property-khong-doc-source-registry/probes/pha.mjs
    pha: đủ 5 ô; cây nguồn data-api/ không đổi

- eval: E5
  run_id: minted-data-api-property-khong-doc-source-registry-E5-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.test.dapi_pkr_all
  verified_at: 2026-11-30T06:56:12Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_dapi_pkrall --chay sh -c 'cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/*.test.ts'
    ℹ duration_ms 38207.02725

- eval: E5b
  run_id: minted-data-api-property-khong-doc-source-registry-E5b-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.script.dapi_smp_route
  verified_at: 2026-11-30T06:56:12Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_dapi_smp_route --chay node _acceptance/data-api-schema-mau-du-bang-property/probes/moi-route.mjs
    moi-route: đạt

- eval: E6
  run_id: minted-data-api-property-khong-doc-source-registry-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.dapi_pkr_pham_vi
  verified_at: 2026-11-30T06:56:12Z
  output: |
    cmd: node _acceptance/data-api-property-khong-doc-source-registry/probes/pham-vi.mjs
    pham-vi: nền 48ec70352; 16 tệp đổi, đều trong ranh giới; khoá config chỉ dapi_pkr*; typecheck data-api thoát 0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-data-api-property-khong-doc-source-registry-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-11-30T06:56:12Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-data-api-property-khong-doc-source-registry-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-11-30T06:56:12Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-data-api-property-khong-doc-source-registry-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-11-30T06:56:12Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-data-api-property-khong-doc-source-registry-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-11-30T06:56:12Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-data-api-property-khong-doc-source-registry-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-11-30T06:56:12Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-data-api-property-khong-doc-source-registry-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-11-30T06:56:12Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-data-api-property-khong-doc-source-registry-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-11-30T06:56:12Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-data-api-property-khong-doc-source-registry-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-11-30T06:56:12Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đo được baseline đều red trên baseline (có phân biệt).

Baseline khong do
- node _acceptance/data-api-property-khong-doc-source-registry/probes/pha.mjs: bo qua baseline: tep _acceptance/data-api-property-khong-doc-source-registry/probes/pha.mjs co o cay dang kiem nhung chua co o merge-base 48ec703524dabcd5718286618bdb83370613ef43 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/data-api-property-khong-doc-source-registry/probes/pham-vi.mjs: bo qua baseline: tep _acceptance/data-api-property-khong-doc-source-registry/probes/pham-vi.mjs co o cay dang kiem nhung chua co o merge-base 48ec703524dabcd5718286618bdb83370613ef43 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval nhiều lượt chạy đều đồng nhất (mọi eval chạy một lượt, xác định).

## Iterations

Round 1: E1, E2, E3, E4, E5, E5b, E6 đều đạt; không eval nào hỏng. Verdict PASS.

### Re-pin lần 1 — 2026-11-30, do ghim lại bằng làn eval
run_id: repin-20261130T130045Z-76423
sha: e594b24e76108347bff95f4a26c696ab726abe5e · suites: 8 lệnh exit 0 · evals: 7/7 eval máy đạt kỳ vọng
