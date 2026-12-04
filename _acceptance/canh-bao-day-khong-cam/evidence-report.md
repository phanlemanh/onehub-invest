---
schema_version: 2
feature_slug: canh-bao-day-khong-cam
verdict: PASS
failed_evals: []
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 1be9e71fe8fbe71e1a32be86967a1c385b5f03f3
human_signoff: Mạnh 2026-12-04
---

# Evidence Report: canh-bao-day-khong-cam

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-canh-bao-day-khong-cam-E1-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh1c_thu_muc
  verified_at: 2026-12-04T01:42:48Z
  output: |
    node --test --test-name-pattern 'VH1C-AC-1 ' scripts/canh-bao-day.test.mjs
    duration_ms 411.525042

- eval: E2
  run_id: minted-canh-bao-day-khong-cam-E2-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh1c_loi_khoa
  verified_at: 2026-12-04T01:42:48Z
  output: |
    node --test --test-name-pattern 'VH1C-AC-2 ' scripts/canh-bao-day.test.mjs
    duration_ms 1439.974375

- eval: E3
  run_id: minted-canh-bao-day-khong-cam-E3-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh1c_khoa_moi
  verified_at: 2026-12-04T01:42:48Z
  output: |
    node --test --test-name-pattern 'VH1C-AC-3 ' scripts/canh-bao-day.test.mjs
    duration_ms 63.968625

- eval: E4
  run_id: minted-canh-bao-day-khong-cam-E4-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh1c_khoa_cu
  verified_at: 2026-12-04T01:42:48Z
  output: |
    node --test --test-name-pattern 'VH1C-AC-4 ' scripts/canh-bao-day.test.mjs
    duration_ms 295.903458

- eval: E5
  run_id: minted-canh-bao-day-khong-cam-E5-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh1c_gianh_khoa
  verified_at: 2026-12-04T01:42:48Z
  output: |
    node --test --test-name-pattern 'VH1C-AC-5 ' scripts/canh-bao-day.test.mjs
    duration_ms 7050.595709

- eval: E6
  run_id: minted-canh-bao-day-khong-cam-E6-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh1c_tra_khoa
  verified_at: 2026-12-04T01:42:48Z
  output: |
    node --test --test-name-pattern 'VH1C-AC-6 ' scripts/canh-bao-day.test.mjs
    duration_ms 64.326333

- eval: E7
  run_id: minted-canh-bao-day-khong-cam-E7-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh1c_hoi_quy
  verified_at: 2026-12-04T01:42:48Z
  output: |
    node --test scripts/canh-bao-day.test.mjs
    duration_ms 13599.856458

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-canh-bao-day-khong-cam-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 0
  verified_at: 2026-12-04T01:42:48Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-canh-bao-day-khong-cam-SUITE-lint-r3
  exit_code: 0
  verified_at: 2026-12-04T01:42:48Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-canh-bao-day-khong-cam-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r3
  exit_code: 0
  verified_at: 2026-12-04T01:42:48Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-canh-bao-day-khong-cam-SUITE-test_a-r3
  exit_code: 0
  verified_at: 2026-12-04T01:42:48Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-canh-bao-day-khong-cam-SUITE-test_b-r3
  exit_code: 0
  verified_at: 2026-12-04T01:42:48Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-canh-bao-day-khong-cam-SUITE-test_that-r3
  exit_code: 0
  verified_at: 2026-12-04T01:42:48Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-canh-bao-day-khong-cam-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-12-04T01:42:48Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-canh-bao-day-khong-cam-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2026-12-04T01:42:48Z

## Known limits

## Ngoài hợp đồng

## Analyst

carried từ round 1 — baseline không đo lại round này. Mọi eval ghi baseline n-a vì round này không đo.

Eval không-phân-biệt: không có.

## Variance

none — mọi eval chạy một lần, xác định, không có eval nhiều lượt.

## Iterations

Round 1: baseline đã đo; evals.yaml không đổi từ đó.
Round 2: BLOCKED — DC-AC-1 34,5 giây vượt 30 và pipeline_that quá 95 phút khi M5 tải 16 (môi trường, không phải lỗi mã). Chạy lại.
Round 3: E1 đến E7 và tám lệnh suite đều xanh trên commit 1be9e71fe; verdict PASS.
