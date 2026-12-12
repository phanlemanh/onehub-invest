---
schema_version: 2
feature_slug: data-api-v1-me
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: a4904da13b2bc7a53f2759363a2b4ec65e1ad3bf
human_signoff: Mạnh 2026-12-13
---

# Evidence Report: data-api-v1-me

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
| E9 | AC-7 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-data-api-v1-me-E1-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb28_me
  verified_at: 2026-12-12T13:24:48Z
  output: |
    Ca «PB28-AC-1 đủ lớp, trần, lượt, hạn» xanh trong tệp test/v1-me.test.ts (spec reporter, concurrency 1).
    ℹ duration_ms 881.172208

- eval: E2
  run_id: minted-data-api-v1-me-E2-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb28_me
  verified_at: 2026-12-12T13:24:48Z
  output: |
    Ca «PB28-AC-2 lượt theo khách» xanh trong cùng lệnh test/v1-me.test.ts.
    ℹ duration_ms 881.172208

- eval: E3
  run_id: minted-data-api-v1-me-E3-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb28_me
  verified_at: 2026-12-12T13:24:48Z
  output: |
    Ca «PB28-AC-3 không ăn hạn mức» xanh trong cùng lệnh test/v1-me.test.ts.
    ℹ duration_ms 881.172208

- eval: E4
  run_id: minted-data-api-v1-me-E4-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb28_me
  verified_at: 2026-12-12T13:24:48Z
  output: |
    Ca «PB28-AC-4 khoá không dùng được» xanh trong cùng lệnh test/v1-me.test.ts.
    ℹ duration_ms 881.172208

- eval: E5
  run_id: minted-data-api-v1-me-E5-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb28_me
  verified_at: 2026-12-12T13:24:48Z
  output: |
    Ca «PB28-AC-5 không lộ» xanh trong cùng lệnh test/v1-me.test.ts.
    ℹ duration_ms 881.172208

- eval: E6
  run_id: minted-data-api-v1-me-E6-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb28_me
  verified_at: 2026-12-12T13:24:48Z
  output: |
    Ca «PB28-AC-6 không thoả thuận» xanh trong cùng lệnh test/v1-me.test.ts.
    ℹ duration_ms 881.172208

- eval: E7
  run_id: minted-data-api-v1-me-E7-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb28_me
  verified_at: 2026-12-12T13:24:48Z
  output: |
    Ca «PB28-AC-7 bảng lớp và tài liệu» xanh trong cùng lệnh test/v1-me.test.ts.
    ℹ duration_ms 881.172208

- eval: E8
  run_id: minted-data-api-v1-me-E8-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb28_me
  verified_at: 2026-12-12T13:24:48Z
  output: |
    Ca «PB28-AC-8 đọc hỏng thì đóng» xanh trong cùng lệnh test/v1-me.test.ts.
    ℹ duration_ms 881.172208

- eval: E9
  run_id: minted-data-api-v1-me-E9-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb28_dapi_all
  verified_at: 2026-12-12T13:24:48Z
  output: |
    Typecheck data-api sạch và mọi test/*.test.ts xanh trên DB thử oneinvest_suite_pb28all.
    ℹ duration_ms 455071.557875

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-data-api-v1-me-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r4
  exit_code: 0
  verified_at: 2026-12-12T13:24:48Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-data-api-v1-me-SUITE-lint-r4
  exit_code: 0
  verified_at: 2026-12-12T13:24:48Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-data-api-v1-me-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r4
  exit_code: 0
  verified_at: 2026-12-12T13:24:48Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-data-api-v1-me-SUITE-test_a-r4
  exit_code: 0
  verified_at: 2026-12-12T13:24:48Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-data-api-v1-me-SUITE-test_b-r4
  exit_code: 0
  verified_at: 2026-12-12T13:24:48Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-data-api-v1-me-SUITE-test_that-r4
  exit_code: 0
  verified_at: 2026-12-12T13:24:48Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-data-api-v1-me-SUITE-test_lint_rules-r4
  exit_code: 0
  verified_at: 2026-12-12T13:24:48Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-data-api-v1-me-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r4
  exit_code: 0
  verified_at: 2026-12-12T13:24:48Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-data-api-v1-me-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r4
  exit_code: 0
  verified_at: 2026-12-12T13:24:48Z

## Known limits

## Ngoài hợp đồng

## Analyst

carried từ round 3 — baseline khong do lai round nay.

Baseline khong do: evals.yaml khong doi tu lan baseline cuoi (round 3), nen field baseline cua moi eval ghi n-a.

Eval khong-phan-biet: none. Lenh suite xanh o ca hai phia la regression-guard binh thuong, khong liet ke.

## Variance

none — every multi-run eval is uniform (moi eval chay mot lan, deterministic)

## Iterations

Round 3: PASS tai 7d8645ed (9/9 eval + 9 suite, M5 chấm-1).
Round 4: PASS tai a4904da13 — E1 đến E9 và chín lệnh suite đều xanh; code đổi từ round 3 chỉ là tài liệu (docs data-api), evals không đổi.
