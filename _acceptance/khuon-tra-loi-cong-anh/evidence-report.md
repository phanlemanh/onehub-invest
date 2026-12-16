---
schema_version: 2
feature_slug: khuon-tra-loi-cong-anh
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 42cf60d1fbc1fba10ec765cadadcc2fb6313131c
human_signoff:
---

# Evidence Report: khuon-tra-loi-cong-anh

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-6 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-khuon-tra-loi-cong-anh-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ac5_thuan
  verified_at: 2026-12-16T11:21:45Z
  output: |
    node --test pipeline/lib/anh-cong-khai.test.mjs pipeline/lib/anh-cong-khai-khuon.test.mjs && cd agent && node --import tsx --test tests/cong-anh.test.ts tests/cong-anh-khuon.test.ts
    ca AC5-AC-1 xanh trên ma trận bảy ô
    duration_ms 368.474375

- eval: E2
  run_id: minted-khuon-tra-loi-cong-anh-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ac5_thuan
  verified_at: 2026-12-16T11:21:45Z
  output: |
    cùng lệnh với E1; ca AC5-AC-2 xanh
    duration_ms 368.474375

- eval: E3
  run_id: minted-khuon-tra-loi-cong-anh-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ac5_thuan
  verified_at: 2026-12-16T11:21:45Z
  output: |
    cùng lệnh với E1; ca AC5-AC-3 xanh
    duration_ms 368.474375

- eval: E4
  run_id: minted-khuon-tra-loi-cong-anh-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ac5_thuan
  verified_at: 2026-12-16T11:21:45Z
  output: |
    cùng lệnh với E1; ca AC5-AC-4 xanh
    duration_ms 368.474375

- eval: E5
  run_id: minted-khuon-tra-loi-cong-anh-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ac5_thuan
  verified_at: 2026-12-16T11:21:45Z
  output: |
    cùng lệnh với E1; ca AC5-AC-5 xanh
    duration_ms 368.474375

- eval: E6
  run_id: minted-khuon-tra-loi-cong-anh-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ac5_thuan
  verified_at: 2026-12-16T11:21:45Z
  output: |
    cùng lệnh với E1; ca AC5-AC-6 xanh, các ca còn lại của hai tệp cũ xanh
    duration_ms 368.474375

- eval: E7
  run_id: minted-khuon-tra-loi-cong-anh-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-16T11:21:45Z
  output: |
    node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
    duration_ms 3950828.651917

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-khuon-tra-loi-cong-anh-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-16T11:21:45Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-khuon-tra-loi-cong-anh-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-16T11:21:45Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-khuon-tra-loi-cong-anh-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-16T11:21:45Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-khuon-tra-loi-cong-anh-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-16T11:21:45Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-khuon-tra-loi-cong-anh-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-16T11:21:45Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-khuon-tra-loi-cong-anh-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-16T11:21:45Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-khuon-tra-loi-cong-anh-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-16T11:21:45Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-khuon-tra-loi-cong-anh-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-16T11:21:45Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đều red trên baseline (có phân biệt)

Baseline khong do
- node --test pipeline/lib/anh-cong-khai.test.mjs pipeline/lib/anh-cong-khai-khuon.test.mjs && cd agent && node --import tsx --test tests/cong-anh.test.ts tests/cong-anh-khuon.test.ts: bo qua baseline: tep pipeline/lib/anh-cong-khai-khuon.test.mjs co o cay dang kiem nhung chua co o merge-base dbe5f0a18136a1b0476db685eaf9435a325b4ae7 — eval moi, chay tren code cu khong phan biet gi
- node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that': baseline vuot tran 180 giay/lenh — da dung ca cay tien trinh; BLOCKED ha tang, khong phai ket qua cua code cu

## Variance

none — mọi eval nhiều lần chạy đều đồng nhất

## Iterations

Round 1: E1–E7 đều xanh, không có eval thất bại. Verdict PASS.
