---
schema_version: 2
feature_slug: s06-duoi-toi-invest-trong-nhip
verdict: REJECT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: b52f9a139b33de823f0d305cf0a710b866f992e7
human_signoff:
---

# Evidence Report: s06-duoi-toi-invest-trong-nhip

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | script | PASS |
| E9 | AC-9 | script | PASS |
| E11 | AC-10 | script | PASS |
| E12 | AC-9 | test | PASS |

không chạy theo hồ sơ: E10

## Evidence

- eval: E1
  run_id: minted-s06-duoi-toi-invest-trong-nhip-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pl38_nho
  verified_at: 2026-12-03T11:48:48Z
  output: |
    ℹ duration_ms 8592.375792

- eval: E2
  run_id: minted-s06-duoi-toi-invest-trong-nhip-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pl38_nho
  verified_at: 2026-12-03T11:48:48Z
  output: |
    ℹ duration_ms 8592.375792

- eval: E3
  run_id: minted-s06-duoi-toi-invest-trong-nhip-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pl38_nho
  verified_at: 2026-12-03T11:48:48Z
  output: |
    ℹ duration_ms 8592.375792

- eval: E4
  run_id: minted-s06-duoi-toi-invest-trong-nhip-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pl38_nho
  verified_at: 2026-12-03T11:48:48Z
  output: |
    ℹ duration_ms 8592.375792

- eval: E5
  run_id: minted-s06-duoi-toi-invest-trong-nhip-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pl38_nho
  verified_at: 2026-12-03T11:48:48Z
  output: |
    ℹ duration_ms 8592.375792

- eval: E6
  run_id: minted-s06-duoi-toi-invest-trong-nhip-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pl38_tien_trinh
  verified_at: 2026-12-03T11:48:48Z
  output: |
    ℹ duration_ms 19050.694417

- eval: E7
  run_id: minted-s06-duoi-toi-invest-trong-nhip-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pl38_tien_trinh
  verified_at: 2026-12-03T11:48:48Z
  output: |
    ℹ duration_ms 19050.694417

- eval: E8
  run_id: minted-s06-duoi-toi-invest-trong-nhip-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pl38_that
  verified_at: 2026-12-03T11:48:48Z
  output: |
    đạt: so với lượt đầy đủ (282 s): 558 tin, 0 lệch

- eval: E9
  run_id: minted-s06-duoi-toi-invest-trong-nhip-E9-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pl38_day_du
  verified_at: 2026-12-03T11:48:48Z
  output: |
    ℹ duration_ms 7727.918375

- eval: E11
  run_id: minted-s06-duoi-toi-invest-trong-nhip-E11-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pl38_do_test
  verified_at: 2026-12-03T11:48:48Z
  output: |
    ℹ duration_ms 2960.130875

- eval: E12
  run_id: minted-s06-duoi-toi-invest-trong-nhip-E12-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-03T11:48:48Z
  output: |
    ℹ duration_ms 2344446.95

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-s06-duoi-toi-invest-trong-nhip-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-03T11:48:48Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-s06-duoi-toi-invest-trong-nhip-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-03T11:48:48Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-s06-duoi-toi-invest-trong-nhip-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-03T11:48:48Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-s06-duoi-toi-invest-trong-nhip-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-03T11:48:48Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-s06-duoi-toi-invest-trong-nhip-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-03T11:48:48Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-s06-duoi-toi-invest-trong-nhip-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-03T11:48:48Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-s06-duoi-toi-invest-trong-nhip-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-03T11:48:48Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đều red trên baseline (có phân biệt) hoặc là eval mới không đo được baseline (xem dưới); E12 red trên baseline.

Baseline không đo
- bash db/db-thu.sh oneinvest_suite_pl38 --chay-trong node --test --test-concurrency=1 pipeline/tests/transform-chotot-phan-moi.itest.mjs: bo qua baseline: tep pipeline/tests/transform-chotot-phan-moi.itest.mjs co o cay dang kiem nhung chua co o merge-base 040ac57c1ea98f0545498da24a60ec85cb3536e1 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_pl38k --chay-trong node --test --test-concurrency=1 pipeline/tests/transform-chotot-khoa.itest.mjs: bo qua baseline: tep pipeline/tests/transform-chotot-khoa.itest.mjs co o cay dang kiem nhung chua co o merge-base 040ac57c1ea98f0545498da24a60ec85cb3536e1 — eval moi, chay tren code cu khong phan biet gi
- bash pipeline/scripts/pl38-that.sh: bo qua baseline: tep pipeline/scripts/pl38-that.sh co o cay dang kiem nhung chua co o merge-base 040ac57c1ea98f0545498da24a60ec85cb3536e1 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_pl38d --chay-trong node --test --test-concurrency=1 pipeline/tests/transform-chotot-day-du.itest.mjs pipeline/scripts/gan-sdt-s06.test.mjs: bo qua baseline: tep pipeline/tests/transform-chotot-day-du.itest.mjs co o cay dang kiem nhung chua co o merge-base 040ac57c1ea98f0545498da24a60ec85cb3536e1 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_pl38o --chay-trong node --test --test-concurrency=1 pipeline/tests/do-s06-cho-thanh-tin.itest.mjs: bo qua baseline: tep pipeline/tests/do-s06-cho-thanh-tin.itest.mjs co o cay dang kiem nhung chua co o merge-base 040ac57c1ea98f0545498da24a60ec85cb3536e1 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval nhiều lần chạy đều đồng nhất

## Iterations

Round 1: các eval máy đều xanh nhưng vòng soát tìm thấy lỗi trong hợp đồng (lệnh E10 đăng ký thiếu mốc, cách nhận mốc lượt đầy đủ lệch, bài kiểm AC-3, AC-4, AC-5, AC-6, AC-7, AC-10 chưa ghim đúng điều đã hứa). Trả về cho bước triển khai.
