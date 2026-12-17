---
schema_version: 2
feature_slug: anh-tin-qua-api-kho-rieng
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 9eea113395e9fd5a43af5262ee9de8882933ebf6
human_signoff: Mạnh 2026-11-30
---

# Evidence Report: anh-tin-qua-api-kho-rieng

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | test | PASS |
| E6b | AC-6 | script | PASS |
| E7 | AC-6 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-anh-tin-qua-api-kho-rieng-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dapi_pb4
  verified_at: 2026-11-30T07:22:16Z
  output: |
    bash db/db-thu.sh oneinvest_suite_dapi_pb4 --chay (test/anh-kho-rieng.test.ts, ca PB4-AC-1)
    ℹ duration_ms 2354.044542

- eval: E2
  run_id: minted-anh-tin-qua-api-kho-rieng-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dapi_pb4
  verified_at: 2026-11-30T07:22:16Z
  output: |
    bash db/db-thu.sh oneinvest_suite_dapi_pb4 --chay (test/anh-kho-rieng.test.ts, ca PB4-AC-2)
    ℹ duration_ms 2354.044542

- eval: E3
  run_id: minted-anh-tin-qua-api-kho-rieng-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dapi_pb4
  verified_at: 2026-11-30T07:22:16Z
  output: |
    bash db/db-thu.sh oneinvest_suite_dapi_pb4 --chay (test/anh-kho-rieng.test.ts, ca PB4-AC-3)
    ℹ duration_ms 2354.044542

- eval: E4
  run_id: minted-anh-tin-qua-api-kho-rieng-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dapi_pb4
  verified_at: 2026-11-30T07:22:16Z
  output: |
    bash db/db-thu.sh oneinvest_suite_dapi_pb4 --chay (test/anh-kho-rieng.test.ts, ca PB4-AC-4)
    ℹ duration_ms 2354.044542

- eval: E5
  run_id: minted-anh-tin-qua-api-kho-rieng-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.dapi_pb4_pha
  verified_at: 2026-11-30T07:22:16Z
  output: |
    pha: đủ 8 ô; cây nguồn data-api/ không đổi

- eval: E6
  run_id: minted-anh-tin-qua-api-kho-rieng-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dapi_pb4_all
  verified_at: 2026-11-30T07:22:16Z
  output: |
    bash db/db-thu.sh oneinvest_suite_dapi_pb4all --chay (data-api test/*.test.ts, --test-concurrency=1)
    ℹ duration_ms 455689.99

- eval: E6b
  run_id: minted-anh-tin-qua-api-kho-rieng-E6b-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.dapi_smp_route
  verified_at: 2026-11-30T07:22:16Z
  output: |
    moi-route: đạt

- eval: E7
  run_id: minted-anh-tin-qua-api-kho-rieng-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.dapi_pb4_pham_vi
  verified_at: 2026-11-30T07:22:16Z
  output: |
    pham-vi: nền 14a852d3f; 26 tệp đổi, đều trong ranh giới; khoá config chỉ dapi_pb4*; schema.sql, db/migrations không đổi; typecheck data-api thoát 0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-anh-tin-qua-api-kho-rieng-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-11-30T07:22:16Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-anh-tin-qua-api-kho-rieng-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-11-30T07:22:16Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-anh-tin-qua-api-kho-rieng-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-11-30T07:22:16Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-anh-tin-qua-api-kho-rieng-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-11-30T07:22:16Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-anh-tin-qua-api-kho-rieng-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-11-30T07:22:16Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-anh-tin-qua-api-kho-rieng-SUITE-test_that-r2
  exit_code: 0
  verified_at: 2026-11-30T07:22:16Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-anh-tin-qua-api-kho-rieng-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-11-30T07:22:16Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-anh-tin-qua-api-kho-rieng-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-11-30T07:22:16Z

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round 1 — baseline khong do lai round nay. Moi field baseline cua eval ghi n-a (round nay khong do).

Eval khong-phan-biet: khong co.

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: baseline đã đo ở round 1 (evals.yaml không đổi từ đó); kết quả chi tiết nằm trong run-log của round đó.
Round 2: E1, E2, E3, E4, E5, E6, E6b, E7 đều đạt; các lệnh suite hồi quy đều xanh hoặc được bỏ qua do không đổi vùng liên quan.

### Re-pin lần 1 — 2026-11-30, do ghim lại bằng làn eval
run_id: repin-20261130T165828Z-94942
sha: 9da9500fe1f1f435bebd0c40e74f20cbcead23ae · suites: 8 lệnh exit 0 · evals: 8/8 eval máy đạt kỳ vọng

### Re-pin lần 2 — 2026-12-09, do test PB4 không xoá bảng media_public thật (va chạm AC1 migration 157, lộ ở HT61; GS phán 09/12); ghim lại sau khi lấy main có #737 (thước E4b bộ lọc hẹp)
run_id: repin-20261209T035648Z-66866
sha: 9eea113395e9fd5a43af5262ee9de8882933ebf6 · suites: 9 lệnh exit 0 · evals: 8/8 eval máy đạt kỳ vọng
