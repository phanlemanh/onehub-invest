---
schema_version: 2
feature_slug: chep-nguyen-db-sang-m5
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: dd9dce71540d8cfd08ebdcb0cc4778b810596c05
human_signoff: Mạnh 2026-11-30
---

# Evidence Report: chep-nguyen-db-sang-m5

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
| E9 | AC-9 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-chep-nguyen-db-sang-m5-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.cdm_thuan
  verified_at: 2026-11-30T21:53:18Z
  output: |
    ℹ duration_ms 55.223042

- eval: E2
  run_id: minted-chep-nguyen-db-sang-m5-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cdm_itest
  verified_at: 2026-11-30T21:53:18Z
  output: |
    ℹ duration_ms 57891.823625

- eval: E3
  run_id: minted-chep-nguyen-db-sang-m5-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cdm_itest
  verified_at: 2026-11-30T21:53:18Z
  output: |
    ℹ duration_ms 57891.823625

- eval: E4
  run_id: minted-chep-nguyen-db-sang-m5-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cdm_itest
  verified_at: 2026-11-30T21:53:18Z
  output: |
    ℹ duration_ms 57891.823625

- eval: E5
  run_id: minted-chep-nguyen-db-sang-m5-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cdm_itest
  verified_at: 2026-11-30T21:53:18Z
  output: |
    ℹ duration_ms 57891.823625

- eval: E6
  run_id: minted-chep-nguyen-db-sang-m5-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cdm_khoa
  verified_at: 2026-11-30T21:53:18Z
  output: |
    khoa: ĐẠT 19/19

- eval: E7
  run_id: that-cdm-20261130T215454Z-90501
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cdm_that
  verified_at: 2026-11-30T21:53:18Z
  output: |
    that: ĐẠT 9/9

- eval: E8
  run_id: minted-chep-nguyen-db-sang-m5-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cdm_tai_lieu
  verified_at: 2026-11-30T21:53:18Z
  output: |
    tai-lieu: ĐẠT 4/4

- eval: E9
  run_id: minted-chep-nguyen-db-sang-m5-E9-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.cdm_thuan
  verified_at: 2026-11-30T21:53:18Z
  output: |
    ℹ duration_ms 55.223042

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-chep-nguyen-db-sang-m5-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-11-30T21:53:18Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-chep-nguyen-db-sang-m5-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-11-30T21:53:18Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-chep-nguyen-db-sang-m5-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-11-30T21:53:18Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-chep-nguyen-db-sang-m5-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-11-30T21:53:18Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-chep-nguyen-db-sang-m5-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-11-30T21:53:18Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-chep-nguyen-db-sang-m5-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-11-30T21:53:18Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-chep-nguyen-db-sang-m5-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-11-30T21:53:18Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-chep-nguyen-db-sang-m5-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-11-30T21:53:18Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — không eval nào được đo green-on-both (cả chín eval feature đều n-a ở baseline, lý do ở dưới); lệnh suite là regression-guard bình thường.

Baseline khong do
- node --test --test-concurrency=1 scripts/chep-db-sang-m5.test.mjs: bo qua baseline: tep scripts/chep-db-sang-m5.test.mjs co o cay dang kiem nhung chua co o merge-base bdb17b09f3dbf4ce1fb9d9d34260afd2043452f4 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_cdm --chay-trong node --test --test-concurrency=1 scripts/chep-db-sang-m5.itest.mjs: bo qua baseline: tep scripts/chep-db-sang-m5.itest.mjs co o cay dang kiem nhung chua co o merge-base bdb17b09f3dbf4ce1fb9d9d34260afd2043452f4 — eval moi, chay tren code cu khong phan biet gi
- node scripts/chep-db-sang-m5-kiem.mjs khoa: bo qua baseline: tep scripts/chep-db-sang-m5-kiem.mjs co o cay dang kiem nhung chua co o merge-base bdb17b09f3dbf4ce1fb9d9d34260afd2043452f4 — eval moi, chay tren code cu khong phan biet gi
- CDM_DAY=${CDM_DAY:-P4} node scripts/chep-db-sang-m5-kiem.mjs that: bo qua baseline: tep scripts/chep-db-sang-m5-kiem.mjs co o cay dang kiem nhung chua co o merge-base bdb17b09f3dbf4ce1fb9d9d34260afd2043452f4 — eval moi, chay tren code cu khong phan biet gi
- node scripts/chep-db-sang-m5-kiem.mjs tai-lieu: bo qua baseline: tep scripts/chep-db-sang-m5-kiem.mjs co o cay dang kiem nhung chua co o merge-base bdb17b09f3dbf4ce1fb9d9d34260afd2043452f4 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: E1-E9 đều đạt, không eval nào hỏng; không có judgment item nào chờ người.
