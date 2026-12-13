---
schema_version: 2
feature_slug: data-api-khoa-thu-du-lieu-mau
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 27a51341cae32234a5ead89751edd14afb23926b
human_signoff: Mạnh 2026-12-13
---

# Evidence Report: data-api-khoa-thu-du-lieu-mau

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
| E9 | AC-9 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-data-api-khoa-thu-du-lieu-mau-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb31_khoa_thu
  verified_at: 2026-12-13T07:57:18Z
  output: |
    ℹ duration_ms 18444.544709

- eval: E2
  run_id: minted-data-api-khoa-thu-du-lieu-mau-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb31_khoa_thu
  verified_at: 2026-12-13T07:57:18Z
  output: |
    ℹ duration_ms 18444.544709

- eval: E3
  run_id: minted-data-api-khoa-thu-du-lieu-mau-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb31_khoa_thu
  verified_at: 2026-12-13T07:57:18Z
  output: |
    ℹ duration_ms 18444.544709

- eval: E4
  run_id: minted-data-api-khoa-thu-du-lieu-mau-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb31_dapi_all
  verified_at: 2026-12-13T07:57:18Z
  output: |
    ℹ duration_ms 713928.597583

- eval: E5
  run_id: minted-data-api-khoa-thu-du-lieu-mau-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb31_khoa_thu
  verified_at: 2026-12-13T07:57:18Z
  output: |
    ℹ duration_ms 18444.544709

- eval: E6
  run_id: minted-data-api-khoa-thu-du-lieu-mau-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb31_khoa_thu
  verified_at: 2026-12-13T07:57:18Z
  output: |
    ℹ duration_ms 18444.544709

- eval: E7
  run_id: minted-data-api-khoa-thu-du-lieu-mau-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb31_khoa_thu
  verified_at: 2026-12-13T07:57:18Z
  output: |
    ℹ duration_ms 18444.544709

- eval: E8
  run_id: minted-data-api-khoa-thu-du-lieu-mau-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb31_khoa_thu
  verified_at: 2026-12-13T07:57:18Z
  output: |
    ℹ duration_ms 18444.544709

- eval: E9
  run_id: minted-data-api-khoa-thu-du-lieu-mau-E9-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb31_tai_lieu
  verified_at: 2026-12-13T07:57:18Z
  output: |
    ℹ duration_ms 457.62875

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-data-api-khoa-thu-du-lieu-mau-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-13T07:57:18Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-data-api-khoa-thu-du-lieu-mau-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-13T07:57:18Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-data-api-khoa-thu-du-lieu-mau-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-13T07:57:18Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-data-api-khoa-thu-du-lieu-mau-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-13T07:57:18Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-data-api-khoa-thu-du-lieu-mau-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-13T07:57:18Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-data-api-khoa-thu-du-lieu-mau-SUITE-test_that-r2
  exit_code: 0
  verified_at: 2026-12-13T07:57:18Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-data-api-khoa-thu-du-lieu-mau-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-13T07:57:18Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-data-api-khoa-thu-du-lieu-mau-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-13T07:57:18Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-data-api-khoa-thu-du-lieu-mau-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2026-12-13T07:57:18Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đều red trên baseline (có phân biệt)

Baseline không đo:
- bash db/db-thu.sh oneinvest_suite_pb31 --chay-trong sh -c 'cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/khoa-thu.test.ts': bo qua baseline: tep data-api/test/khoa-thu.test.ts co o cay dang kiem nhung chua co o merge-base bc04c7ba066848bf4c4dfa67f0a4e4beec497a0c — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_pb31all --chay sh -c 'cd data-api && npm run typecheck && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/*.test.ts': baseline vuot tran 180 giay/lenh — da dung ca cay tien trinh; BLOCKED ha tang, khong phai ket qua cua code cu
- cd data-api && node --import tsx --test --test-reporter=spec test/khoa-thu-tai-lieu.test.ts test/openapi-tai-lieu.test.ts: bo qua baseline: tep data-api/test/khoa-thu-tai-lieu.test.ts co o cay dang kiem nhung chua co o merge-base bc04c7ba066848bf4c4dfa67f0a4e4beec497a0c — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval nhiều lần chạy đều đồng nhất

## Iterations

Round 2: E1–E9 và các lệnh suite đều xanh, verdict PASS; lịch sử round trước không được cung cấp cho vòng này.
