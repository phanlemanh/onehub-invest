---
schema_version: 2
feature_slug: audit-p1-resilience
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: ec8c13d34203ec3ca5e416721b483d3423414688
human_signoff: Mạnh 2026-11-30
---

# Evidence Report: audit-p1-resilience

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-1 | script | PASS |
| E8 | AC-6 | test | PASS |
| E9 | AC-7 | script | PASS |
| E10 | AC-8 | script | PASS |
| E11 | AC-9 | script | PASS |
| E12 | AC-6 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-audit-p1-resilience-E1-r5
  exit_code: 0
  baseline: green
  verifier: config:executors.script.zc3_l4b_scan
  verified_at: 2026-11-30T08:33:30Z
  output: |
    L4B-SCAN PASS

- eval: E2
  run_id: minted-audit-p1-resilience-E2-r5
  exit_code: 0
  baseline: green
  verifier: config:executors.script.zc3_gateway
  verified_at: 2026-11-30T08:33:30Z
  output: |
    GATEWAY PASS

- eval: E3
  run_id: minted-audit-p1-resilience-E3-r5
  exit_code: 0
  baseline: green
  verifier: config:executors.script.zc3_l4a_drop
  verified_at: 2026-11-30T08:33:30Z
  output: |
    L4A-DROP PASS

- eval: E4
  run_id: minted-audit-p1-resilience-E4-r5
  exit_code: 0
  baseline: green
  verifier: config:executors.script.zc3_l5b_db
  verified_at: 2026-11-30T08:33:30Z
  output: |
    L5B-DB PASS

- eval: E5
  run_id: minted-audit-p1-resilience-E5-r5
  exit_code: 0
  baseline: red
  verifier: config:executors.script.zc3_import_daily
  verified_at: 2026-11-30T08:33:30Z
  output: |
    IMPORT-DAILY PASS

- eval: E9
  run_id: minted-audit-p1-resilience-E9-r5
  exit_code: 0
  baseline: red
  verifier: config:executors.script.zc3_import_daily
  verified_at: 2026-11-30T08:33:30Z
  output: |
    IMPORT-DAILY PASS

- eval: E10
  run_id: minted-audit-p1-resilience-E10-r5
  exit_code: 0
  baseline: red
  verifier: config:executors.script.zc3_import_daily
  verified_at: 2026-11-30T08:33:30Z
  output: |
    IMPORT-DAILY PASS

- eval: E11
  run_id: minted-audit-p1-resilience-E11-r5
  exit_code: 0
  baseline: red
  verifier: config:executors.script.zc3_import_daily
  verified_at: 2026-11-30T08:33:30Z
  output: |
    IMPORT-DAILY PASS

- eval: E6
  run_id: minted-audit-p1-resilience-E6-r5
  exit_code: 0
  baseline: red
  verifier: config:executors.script.zc3_err_detail
  verified_at: 2026-11-30T08:33:30Z
  output: |
    ERR-DETAIL PASS

- eval: E7
  run_id: minted-audit-p1-resilience-E7-r5
  exit_code: 0
  baseline: green
  verifier: config:executors.script.zc3_syntax
  verified_at: 2026-11-30T08:33:30Z
  output: |
    SYNTAX OK

- eval: E8
  run_id: minted-audit-p1-resilience-E8-r5
  exit_code: 0
  baseline: red
  verifier: config:executors.test.pipeline
  verified_at: 2026-11-30T08:33:30Z
  output: |
    ℹ duration_ms 5705632.689917

- eval: E12
  run_id: minted-audit-p1-resilience-E12-r5
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-11-30T08:33:30Z
  output: |
    suite-neu-doi: bỏ qua pipeline_that: không đổi pipeline/scripts/test-posts.test.mjs, pipeline/scripts/deals-phi-ly.test.mjs, pipeline/scripts/ops-facts-so-tong-hop.test.mjs, pipeline/scripts/install-collector-api.test.mjs … (+30)

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-audit-p1-resilience-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r5
  exit_code: 0
  verified_at: 2026-11-30T08:33:30Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-audit-p1-resilience-SUITE-lint-r5
  exit_code: 0
  verified_at: 2026-11-30T08:33:30Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-audit-p1-resilience-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r5
  exit_code: 0
  verified_at: 2026-11-30T08:33:30Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-audit-p1-resilience-SUITE-test_a-r5
  exit_code: 0
  verified_at: 2026-11-30T08:33:30Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-audit-p1-resilience-SUITE-test_b-r5
  exit_code: 0
  verified_at: 2026-11-30T08:33:30Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-audit-p1-resilience-SUITE-test_lint_rules-r5
  exit_code: 0
  verified_at: 2026-11-30T08:33:30Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-audit-p1-resilience-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r5
  exit_code: 0
  verified_at: 2026-11-30T08:33:30Z

## Known limits

## Ngoài hợp đồng

## Analyst

Eval không phân biệt (xanh cả trên code cũ lẫn HEAD, chứng minh harness chứ không phải feature; là regression-guard có chủ ý hoặc cần viết lại để assert hành vi mới):
- E1: node scripts/audit-p1-resilience/acceptance.mjs l4b-scan
- E2: node scripts/audit-p1-resilience/acceptance.mjs gateway
- E3: node scripts/audit-p1-resilience/acceptance.mjs l4a-drop
- E4: node scripts/audit-p1-resilience/acceptance.mjs l5b-db
- E7: lệnh kiểm cú pháp (bash -n hai script, node --check hai tệp mjs)

## Variance

none — every multi-run eval is uniform

## Iterations

Round 5: toàn bộ 12 eval và 7 lệnh suite xanh; không eval nào có phương sai. Lịch sử các round trước nằm trong run-log.jsonl của feature.

### Re-pin lần 1 — 2026-12-10, do ghim trọn trên Mac mini sau nới trần SLT-DC-7/9 và DTD tuần tự (chờ Mạnh duyệt hai đổi phép đo), bản chép DB lượt chưa có 171 (GS chấp nhận), PR #621
run_id: repin-20261210T152806Z-49026
sha: ec8c13d34203ec3ca5e416721b483d3423414688 · suites: 9 lệnh exit 0 · evals: 12/12 eval máy đạt kỳ vọng
