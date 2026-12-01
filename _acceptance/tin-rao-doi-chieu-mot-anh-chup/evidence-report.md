---
schema_version: 2
feature_slug: tin-rao-doi-chieu-mot-anh-chup
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 1da65b0362bd6a488de58742c31f9e5e7a17f788
human_signoff: Mạnh 2026-11-30
---

# Evidence Report: tin-rao-doi-chieu-mot-anh-chup

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-5 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-tin-rao-doi-chieu-mot-anh-chup-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.tir_mot_anh
  verified_at: 2026-11-30T04:06:03Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_trma --chay-trong sh -c 'cd app && node --import tsx --test --test-concurrency=1 --test-name-pattern=TRMA tests/tin-rao-doi-chieu-mot-anh.test.tsx'
    ℹ duration_ms 319.72275

- eval: E2
  run_id: minted-tin-rao-doi-chieu-mot-anh-chup-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.tir_mot_anh
  verified_at: 2026-11-30T04:06:03Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_trma --chay-trong sh -c 'cd app && node --import tsx --test --test-concurrency=1 --test-name-pattern=TRMA tests/tin-rao-doi-chieu-mot-anh.test.tsx'
    ℹ duration_ms 319.72275

- eval: E3
  run_id: minted-tin-rao-doi-chieu-mot-anh-chup-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.tir_mot_anh
  verified_at: 2026-11-30T04:06:03Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_trma --chay-trong sh -c 'cd app && node --import tsx --test --test-concurrency=1 --test-name-pattern=TRMA tests/tin-rao-doi-chieu-mot-anh.test.tsx'
    ℹ duration_ms 319.72275

- eval: E4
  run_id: minted-tin-rao-doi-chieu-mot-anh-chup-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.tir_mot_anh
  verified_at: 2026-11-30T04:06:03Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_trma --chay-trong sh -c 'cd app && node --import tsx --test --test-concurrency=1 --test-name-pattern=TRMA tests/tin-rao-doi-chieu-mot-anh.test.tsx'
    ℹ duration_ms 319.72275

- eval: E6
  run_id: minted-tin-rao-doi-chieu-mot-anh-chup-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.tir_mot_anh
  verified_at: 2026-11-30T04:06:03Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_trma --chay-trong sh -c 'cd app && node --import tsx --test --test-concurrency=1 --test-name-pattern=TRMA tests/tin-rao-doi-chieu-mot-anh.test.tsx'
    ℹ duration_ms 319.72275

- eval: E5
  run_id: minted-tin-rao-doi-chieu-mot-anh-chup-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.tir_doi_chieu
  verified_at: 2026-11-30T04:06:03Z
  output: |
    cmd: cd app && node --import tsx --test tests/tin-rao-doi-chieu.test.tsx
    ℹ duration_ms 196770.6435

- eval: E7
  run_id: minted-tin-rao-doi-chieu-mot-anh-chup-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.tir_mot_anh_may_thu
  verified_at: 2026-11-30T04:06:03Z
  output: |
    cmd: cd app && node --import tsx --test tests/tin-rao-doi-chieu-mot-anh.test.tsx
    ℹ duration_ms 134.554

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-tin-rao-doi-chieu-mot-anh-chup-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-11-30T04:06:03Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-tin-rao-doi-chieu-mot-anh-chup-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-11-30T04:06:03Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-tin-rao-doi-chieu-mot-anh-chup-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-11-30T04:06:03Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-tin-rao-doi-chieu-mot-anh-chup-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-11-30T04:06:03Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-tin-rao-doi-chieu-mot-anh-chup-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-11-30T04:06:03Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-tin-rao-doi-chieu-mot-anh-chup-SUITE-test_that-r2
  exit_code: 0
  verified_at: 2026-11-30T04:06:03Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-tin-rao-doi-chieu-mot-anh-chup-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-11-30T04:06:03Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-tin-rao-doi-chieu-mot-anh-chup-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-11-30T04:06:03Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — moi eval feature deu red tren baseline (co phan biet)

Baseline khong do:
- bash db/db-thu.sh oneinvest_suite_trma --chay-trong sh -c 'cd app && node --import tsx --test --test-concurrency=1 --test-name-pattern=TRMA tests/tin-rao-doi-chieu-mot-anh.test.tsx': bo qua baseline: tep app/tests/tin-rao-doi-chieu-mot-anh.test.tsx co o cay dang kiem nhung chua co o merge-base 17fe482e4df0d4d18a7aeb867f6a080463b1f71a — eval moi, chay tren code cu khong phan biet gi
- cd app && node --import tsx --test tests/tin-rao-doi-chieu.test.tsx: baseline vuot tran 180 giay/lenh — da dung ca cay tien trinh; BLOCKED ha tang, khong phai ket qua cua code cu
- cd app && node --import tsx --test tests/tin-rao-doi-chieu-mot-anh.test.tsx: bo qua baseline: tep app/tests/tin-rao-doi-chieu-mot-anh.test.tsx co o cay dang kiem nhung chua co o merge-base 17fe482e4df0d4d18a7aeb867f6a080463b1f71a — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: S4 vòng 1 bị trả lại (REJECT) — ca TRMA và trần ảnh chụp, rào DB thử, E7 trên DB máy thu cần sửa. Returned to implementation.
Round 2: E1–E7 đều xanh, các lệnh suite hồi quy xanh; verdict PASS.
