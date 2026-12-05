---
schema_version: 2
feature_slug: ghi-suy-ra-tu-quy-uoc-nhom
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: e65834230549301bf65d60ba336c3f7b9d0cb69e
human_signoff: Mạnh 2026-12-04
---

# Evidence Report: ghi-suy-ra-tu-quy-uoc-nhom

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | script | PASS |
| E9 | AC-9 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-ghi-suy-ra-tu-quy-uoc-nhom-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gcq2_test
  verified_at: 2026-12-04T08:02:56Z
  output: |
    cd pipeline && node --test tests/toa-quy-uoc-nhom.test.mjs
    ℹ duration_ms 216.981

- eval: E2
  run_id: minted-ghi-suy-ra-tu-quy-uoc-nhom-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gcq2_db
  verified_at: 2026-12-04T08:02:56Z
  output: |
    cd pipeline && bash ../db/db-thu.sh oneinvest_suite_gcq2 --chay node --test --test-concurrency=1 tests/toa-quy-uoc-nhom.itest.mjs
    ℹ duration_ms 27155.591833

- eval: E3
  run_id: minted-ghi-suy-ra-tu-quy-uoc-nhom-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gcq2_db
  verified_at: 2026-12-04T08:02:56Z
  output: |
    cùng lệnh itest với E2 (một lượt chạy phủ E2-E7)
    ℹ duration_ms 27155.591833

- eval: E4
  run_id: minted-ghi-suy-ra-tu-quy-uoc-nhom-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gcq2_db
  verified_at: 2026-12-04T08:02:56Z
  output: |
    cùng lệnh itest với E2 (một lượt chạy phủ E2-E7)
    ℹ duration_ms 27155.591833

- eval: E5
  run_id: minted-ghi-suy-ra-tu-quy-uoc-nhom-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gcq2_db
  verified_at: 2026-12-04T08:02:56Z
  output: |
    cùng lệnh itest với E2 (một lượt chạy phủ E2-E7)
    ℹ duration_ms 27155.591833

- eval: E6
  run_id: minted-ghi-suy-ra-tu-quy-uoc-nhom-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gcq2_db
  verified_at: 2026-12-04T08:02:56Z
  output: |
    cùng lệnh itest với E2 (một lượt chạy phủ E2-E7)
    ℹ duration_ms 27155.591833

- eval: E7
  run_id: minted-ghi-suy-ra-tu-quy-uoc-nhom-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gcq2_db
  verified_at: 2026-12-04T08:02:56Z
  output: |
    cùng lệnh itest với E2 (một lượt chạy phủ E2-E7)
    ℹ duration_ms 27155.591833

- eval: E8
  run_id: minted-ghi-suy-ra-tu-quy-uoc-nhom-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gcq2_ranh
  verified_at: 2026-12-04T08:02:56Z
  output: |
    node pipeline/scripts/toa-quy-uoc-ranh-gioi.mjs --doi-chung && node pipeline/scripts/toa-quy-uoc-ranh-gioi.mjs --base origin/main
    KẾT: trong ranh giới

- eval: E9
  run_id: minted-ghi-suy-ra-tu-quy-uoc-nhom-E9-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gcq2_do
  verified_at: 2026-12-04T08:02:56Z
  output: |
    bash pipeline/scripts/toa-quy-uoc-db.sh do
    ĐỎ (đúng chiều đối chứng): thước đang đo bằng nháp: TN-012

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-ghi-suy-ra-tu-quy-uoc-nhom-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-04T08:02:56Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-ghi-suy-ra-tu-quy-uoc-nhom-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-04T08:02:56Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-ghi-suy-ra-tu-quy-uoc-nhom-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-04T08:02:56Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-ghi-suy-ra-tu-quy-uoc-nhom-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-04T08:02:56Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-ghi-suy-ra-tu-quy-uoc-nhom-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-04T08:02:56Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-ghi-suy-ra-tu-quy-uoc-nhom-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-04T08:02:56Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-ghi-suy-ra-tu-quy-uoc-nhom-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-04T08:02:56Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-ghi-suy-ra-tu-quy-uoc-nhom-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-04T08:02:56Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — moi eval feature deu red tren baseline (co phan biet)

Baseline khong do
- cd pipeline && node --test tests/toa-quy-uoc-nhom.test.mjs: bo qua baseline: tep pipeline/tests/toa-quy-uoc-nhom.test.mjs co o cay dang kiem nhung chua co o merge-base 98ffa91bb23750beb2ba6a6598de9332cb18103f — eval moi, chay tren code cu khong phan biet gi
- cd pipeline && bash ../db/db-thu.sh oneinvest_suite_gcq2 --chay node --test --test-concurrency=1 tests/toa-quy-uoc-nhom.itest.mjs: bo qua baseline: tep pipeline/tests/toa-quy-uoc-nhom.itest.mjs co o cay dang kiem nhung chua co o merge-base 98ffa91bb23750beb2ba6a6598de9332cb18103f — eval moi, chay tren code cu khong phan biet gi
- node pipeline/scripts/toa-quy-uoc-ranh-gioi.mjs --doi-chung && node pipeline/scripts/toa-quy-uoc-ranh-gioi.mjs --base origin/main: bo qua baseline: tep pipeline/scripts/toa-quy-uoc-ranh-gioi.mjs co o cay dang kiem nhung chua co o merge-base 98ffa91bb23750beb2ba6a6598de9332cb18103f — eval moi, chay tren code cu khong phan biet gi
- bash pipeline/scripts/toa-quy-uoc-db.sh do: bo qua baseline: tep pipeline/scripts/toa-quy-uoc-db.sh co o cay dang kiem nhung chua co o merge-base 98ffa91bb23750beb2ba6a6598de9332cb18103f — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: E1-E9 đều đạt, các lệnh suite hồi quy xanh; không có eval hỏng, không có mục chờ người phán.
