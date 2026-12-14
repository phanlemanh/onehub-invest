---
schema_version: 2
feature_slug: data-api-day-cong-khai-tu-main
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 2b2432c903cf49c7570d33fca77c8345e23a40eb
human_signoff: Mạnh 2026-12-14
---

# Evidence Report: data-api-day-cong-khai-tu-main

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-3 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-data-api-day-cong-khai-tu-main-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb39_nguon_main
  verified_at: 2026-12-14T09:48:07Z
  output: |
    cmd: node --test --test-reporter=spec --test-concurrency=1 scripts/sync-public-nguon-main.test.mjs
    ℹ duration_ms 15928.63175
    __EXIT=0

- eval: E2
  run_id: minted-data-api-day-cong-khai-tu-main-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb39_nguon_main
  verified_at: 2026-12-14T09:48:07Z
  output: |
    cmd: node --test --test-reporter=spec --test-concurrency=1 scripts/sync-public-nguon-main.test.mjs
    ℹ duration_ms 15928.63175
    __EXIT=0

- eval: E3
  run_id: minted-data-api-day-cong-khai-tu-main-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb39_nguon_main
  verified_at: 2026-12-14T09:48:07Z
  output: |
    cmd: node --test --test-reporter=spec --test-concurrency=1 scripts/sync-public-nguon-main.test.mjs
    ℹ duration_ms 15928.63175
    __EXIT=0

- eval: E4
  run_id: minted-data-api-day-cong-khai-tu-main-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb39_ban_cu_do
  verified_at: 2026-12-14T09:48:07Z
  output: |
    cmd: bash _acceptance/data-api-day-cong-khai-tu-main/probes/ban-cu-do.sh
    bản PB36: 1 · bản sửa: 0
    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-data-api-day-cong-khai-tu-main-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-14T09:48:07Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-data-api-day-cong-khai-tu-main-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-14T09:48:07Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-data-api-day-cong-khai-tu-main-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-14T09:48:07Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-data-api-day-cong-khai-tu-main-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-14T09:48:07Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-data-api-day-cong-khai-tu-main-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-14T09:48:07Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-data-api-day-cong-khai-tu-main-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-14T09:48:07Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-data-api-day-cong-khai-tu-main-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-14T09:48:07Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-data-api-day-cong-khai-tu-main-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-14T09:48:07Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-data-api-day-cong-khai-tu-main-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-14T09:48:07Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — moi eval feature deu red tren baseline (co phan biet)

Baseline khong do
- node --test --test-reporter=spec --test-concurrency=1 scripts/sync-public-nguon-main.test.mjs: bo qua baseline: tep scripts/sync-public-nguon-main.test.mjs co o cay dang kiem nhung chua co o merge-base ca870d716cf60bbbbdfc4554fc06033f65648e27 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/data-api-day-cong-khai-tu-main/probes/ban-cu-do.sh: bo qua baseline: tep _acceptance/data-api-day-cong-khai-tu-main/probes/ban-cu-do.sh co o cay dang kiem nhung chua co o merge-base ca870d716cf60bbbbdfc4554fc06033f65648e27 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: E1, E2, E3, E4 passed; no eval failed. Verdict PASS.
