---
schema_version: 2
feature_slug: audit-p1-resilience
verdict: REJECT
failed_evals: [E8]
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 30818227292489f7d274f81116fe302f7dbe684e
human_signoff:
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
| E8 | AC-6 | test | FAIL |
| E9 | AC-7 | script | PASS |
| E10 | AC-8 | script | PASS |
| E11 | AC-9 | script | PASS |

Lệnh fail không gắn eval: không có. Lệnh duy nhất fail là `cd pipeline && npm test`, và nó gắn với E8.

## Evidence

- eval: E1
  run_id: minted-audit-p1-resilience-E1-r3
  exit_code: 0
  baseline: green
  verifier: config:executors.script.zc3_l4b_scan
  verified_at: 2026-11-29T07:36:22Z
  output: |
    L4B-SCAN PASS

- eval: E2
  run_id: minted-audit-p1-resilience-E2-r3
  exit_code: 0
  baseline: green
  verifier: config:executors.script.zc3_gateway
  verified_at: 2026-11-29T07:36:22Z
  output: |
    GATEWAY PASS

- eval: E3
  run_id: minted-audit-p1-resilience-E3-r3
  exit_code: 0
  baseline: green
  verifier: config:executors.script.zc3_l4a_drop
  verified_at: 2026-11-29T07:36:22Z
  output: |
    L4A-DROP PASS

- eval: E4
  run_id: minted-audit-p1-resilience-E4-r3
  exit_code: 0
  baseline: green
  verifier: config:executors.script.zc3_l5b_db
  verified_at: 2026-11-29T07:36:22Z
  output: |
    L5B-DB PASS

- eval: E5
  run_id: minted-audit-p1-resilience-E5-r3
  exit_code: 0
  baseline: red
  verifier: config:executors.script.zc3_import_daily
  verified_at: 2026-11-29T07:36:22Z
  output: |
    IMPORT-DAILY PASS

- eval: E9
  run_id: minted-audit-p1-resilience-E9-r3
  exit_code: 0
  baseline: red
  verifier: config:executors.script.zc3_import_daily
  verified_at: 2026-11-29T07:36:22Z
  output: |
    IMPORT-DAILY PASS

- eval: E10
  run_id: minted-audit-p1-resilience-E10-r3
  exit_code: 0
  baseline: red
  verifier: config:executors.script.zc3_import_daily
  verified_at: 2026-11-29T07:36:22Z
  output: |
    IMPORT-DAILY PASS

- eval: E11
  run_id: minted-audit-p1-resilience-E11-r3
  exit_code: 0
  baseline: red
  verifier: config:executors.script.zc3_import_daily
  verified_at: 2026-11-29T07:36:22Z
  output: |
    IMPORT-DAILY PASS

- eval: E6
  run_id: minted-audit-p1-resilience-E6-r3
  exit_code: 0
  baseline: red
  verifier: config:executors.script.zc3_err_detail
  verified_at: 2026-11-29T07:36:22Z
  output: |
    ERR-DETAIL PASS

- eval: E7
  run_id: minted-audit-p1-resilience-E7-r3
  exit_code: 0
  baseline: green
  verifier: config:executors.script.zc3_syntax
  verified_at: 2026-11-29T07:36:22Z
  output: |
    SYNTAX OK

- eval: E8
  run_id: minted-audit-p1-resilience-E8-r3
  exit_code: 1
  baseline: red
  verifier: config:executors.test.pipeline
  verified_at: 2026-11-29T07:36:22Z
  output: |
    tests 1335, suites 56, pass 1333, fail 1, skipped 1
    Một ca đỏ: scripts/ops-facts-so-tong-hop.test.mjs:292 «ON22-AC-10 máy thu thật, chế độ khô».
    Ca đòi khối s03 «đo được», thực tế «không đo được»; 8 khối còn lại đo được.
    Lệnh `cd pipeline && npm test` chạy trên cây worktree cham-ht45.

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-audit-p1-resilience-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 0
  verified_at: 2026-11-29T07:36:22Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-audit-p1-resilience-SUITE-lint-r3
  exit_code: 0
  verified_at: 2026-11-29T07:36:22Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-audit-p1-resilience-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r3
  exit_code: 0
  verified_at: 2026-11-29T07:36:22Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-audit-p1-resilience-SUITE-test_a-r3
  exit_code: 0
  verified_at: 2026-11-29T07:36:22Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-audit-p1-resilience-SUITE-test_b-r3
  exit_code: 0
  verified_at: 2026-11-29T07:36:22Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-audit-p1-resilience-SUITE-test_that-r3
  exit_code: 0
  verified_at: 2026-11-29T07:36:22Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-audit-p1-resilience-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-11-29T07:36:22Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-audit-p1-resilience-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2026-11-29T07:36:22Z

## Known limits

## Ngoài hợp đồng

## Analyst

Eval không phân biệt (xanh cả trên HEAD lẫn baseline). Chúng chứng minh bộ kiểm, không chứng minh tính năng mới. Cần viết lại để assert hành vi mới, hoặc xác nhận là regression-guard có chủ ý:
- E1 (`node scripts/audit-p1-resilience/acceptance.mjs l4b-scan`)
- E2 (`node scripts/audit-p1-resilience/acceptance.mjs gateway`)
- E3 (`node scripts/audit-p1-resilience/acceptance.mjs l4a-drop`)
- E4 (`node scripts/audit-p1-resilience/acceptance.mjs l5b-db`)
- E7 (`bash -n` hai script, `node --check` hai tệp mjs)

Các eval E5, E6, E8, E9, E10, E11 đỏ trên baseline, nên có phân biệt.

## Variance

none — mọi eval chạy một lần, xác định, không có pass_rate hỗn hợp.

## Iterations

Round 1: lịch sử vòng không có trong dữ liệu của lượt này; xem run-log.jsonl.
Round 2: lịch sử vòng không có trong dữ liệu của lượt này; xem run-log.jsonl.
Round 3: E8 failed — suite pipeline có một ca đỏ, ON22-AC-10 trong ops-facts-so-tong-hop.test.mjs: khối s03 không đo được trên máy thu thật. 10 eval còn lại và 8 lệnh suite đều xanh. Returned to implementation. Sau round 3 thì chuyển lên người dùng.
