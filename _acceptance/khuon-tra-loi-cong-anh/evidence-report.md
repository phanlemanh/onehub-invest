---
schema_version: 2
feature_slug: khuon-tra-loi-cong-anh
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 07ae6255451333dbdf3211ab8f6fddc798003878
human_signoff: Mạnh 2026-12-17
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
| E8 | AC-7 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-khuon-tra-loi-cong-anh-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ac5_thuan
  verified_at: 2026-12-16T21:36:54Z
  output: |
    node --test pipeline/lib/anh-cong-khai.test.mjs pipeline/lib/anh-cong-khai-khuon.test.mjs && cd agent && node --import tsx --test tests/cong-anh.test.ts tests/cong-anh-khuon.test.ts
    ℹ duration_ms 1198.340459

- eval: E2
  run_id: minted-khuon-tra-loi-cong-anh-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ac5_thuan
  verified_at: 2026-12-16T21:36:54Z
  output: |
    cùng lệnh với E1; ca «AC5-AC-2 …» nằm trong lượt chạy này
    ℹ duration_ms 1198.340459

- eval: E3
  run_id: minted-khuon-tra-loi-cong-anh-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ac5_thuan
  verified_at: 2026-12-16T21:36:54Z
  output: |
    cùng lệnh với E1; ca «AC5-AC-3 …» nằm trong lượt chạy này
    ℹ duration_ms 1198.340459

- eval: E4
  run_id: minted-khuon-tra-loi-cong-anh-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ac5_thuan
  verified_at: 2026-12-16T21:36:54Z
  output: |
    cùng lệnh với E1; ca «AC5-AC-4 …» nằm trong lượt chạy này
    ℹ duration_ms 1198.340459

- eval: E5
  run_id: minted-khuon-tra-loi-cong-anh-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ac5_thuan
  verified_at: 2026-12-16T21:36:54Z
  output: |
    cùng lệnh với E1; ca «AC5-AC-5 …» nằm trong lượt chạy này
    ℹ duration_ms 1198.340459

- eval: E6
  run_id: minted-khuon-tra-loi-cong-anh-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ac5_thuan
  verified_at: 2026-12-16T21:36:54Z
  output: |
    cùng lệnh với E1; ca «AC5-AC-6 …» nằm trong lượt chạy này
    ℹ duration_ms 1198.340459

- eval: E7
  run_id: minted-khuon-tra-loi-cong-anh-E7-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-16T21:36:54Z
  output: |
    node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
    ℹ duration_ms 3931037.544917

- eval: E8
  run_id: minted-khuon-tra-loi-cong-anh-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ac5_thuan
  verified_at: 2026-12-16T21:36:54Z
  output: |
    cùng lệnh với E1; ca «AC5-AC-7 …» nằm trong lượt chạy này
    ℹ duration_ms 1198.340459

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-khuon-tra-loi-cong-anh-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-16T21:36:54Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-khuon-tra-loi-cong-anh-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-16T21:36:54Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-khuon-tra-loi-cong-anh-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-16T21:36:54Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-khuon-tra-loi-cong-anh-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-16T21:36:54Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-khuon-tra-loi-cong-anh-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-16T21:36:54Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-khuon-tra-loi-cong-anh-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-16T21:36:54Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-khuon-tra-loi-cong-anh-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-16T21:36:54Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-khuon-tra-loi-cong-anh-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2026-12-16T21:36:54Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — moi eval feature deu red tren baseline (co phan biet)

Baseline khong do:
- node --test pipeline/lib/anh-cong-khai.test.mjs pipeline/lib/anh-cong-khai-khuon.test.mjs && cd agent && node --import tsx --test tests/cong-anh.test.ts tests/cong-anh-khuon.test.ts: bo qua baseline: tep pipeline/lib/anh-cong-khai-khuon.test.mjs co o cay dang kiem nhung chua co o merge-base dbe5f0a18136a1b0476db685eaf9435a325b4ae7 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 2: mọi eval E1–E8 và các lệnh suite xanh; nội dung thay trọn round cũ.

### Re-pin lần 1 — 2026-12-17, do AC6 đổi cong-anh.ts trong paths ba hồ sơ cổng ảnh
run_id: repin-20261217T194803Z-49737
sha: 07ae6255451333dbdf3211ab8f6fddc798003878 · suites: 9 lệnh exit 0 · evals: 8/8 eval máy đạt kỳ vọng
