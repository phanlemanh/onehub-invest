---
schema_version: 2
feature_slug: cloud-sync-hong-phai-bao
verdict: REJECT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: cad7b4d484767fcf47d8d538c04c1ff70ec2c267
human_signoff:
---

# Evidence Report: cloud-sync-hong-phai-bao

lệnh eval chạy với môi trường của phiên chấm — kho chưa khai feature_loop.eval_blank_env

Tổng: REJECT vì một lệnh suite hồi quy không gắn eval nào (pipeline_a) thất bại. Cả chín eval của hàng đều đạt.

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
| E9 | AC-9 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-cloud-sync-hong-phai-bao-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: scripts/cloud-sync-hong.test.mjs
  verified_at: 2026-12-20T21:45:38Z
  output: |
    ℹ duration_ms 57.248917

- eval: E2
  run_id: minted-cloud-sync-hong-phai-bao-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: scripts/cloud-sync-hong.test.mjs
  verified_at: 2026-12-20T21:45:38Z
  output: |
    ℹ duration_ms 64.613875

- eval: E3
  run_id: minted-cloud-sync-hong-phai-bao-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: scripts/cloud-sync-hong.test.mjs
  verified_at: 2026-12-20T21:45:38Z
  output: |
    ℹ duration_ms 309.1025

- eval: E4
  run_id: minted-cloud-sync-hong-phai-bao-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: scripts/cloud-sync-hong.test.mjs
  verified_at: 2026-12-20T21:45:38Z
  output: |
    ℹ duration_ms 60.017292

- eval: E5
  run_id: minted-cloud-sync-hong-phai-bao-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: scripts/cloud-sync-hong.test.mjs
  verified_at: 2026-12-20T21:45:38Z
  output: |
    ℹ duration_ms 56.709542

- eval: E6
  run_id: minted-cloud-sync-hong-phai-bao-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: scripts/cloud-sync-hong.test.mjs
  verified_at: 2026-12-20T21:45:38Z
  output: |
    ℹ duration_ms 204.168208

- eval: E7
  run_id: minted-cloud-sync-hong-phai-bao-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-20T21:45:38Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

- eval: E8
  run_id: minted-cloud-sync-hong-phai-bao-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: scripts/cloud-sync-hong.test.mjs
  verified_at: 2026-12-20T21:45:38Z
  output: |
    ℹ duration_ms 8212.151791

- eval: E9
  run_id: minted-cloud-sync-hong-phai-bao-E9-r1
  exit_code: 0
  baseline: n-a
  verifier: scripts/cloud-sync-hong.test.mjs
  verified_at: 2026-12-20T21:45:38Z
  output: |
    HT27-AC-9b: đạt

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-cloud-sync-hong-phai-bao-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-20T21:45:38Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-cloud-sync-hong-phai-bao-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-20T21:45:38Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-cloud-sync-hong-phai-bao-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-20T21:45:38Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-cloud-sync-hong-phai-bao-SUITE-test_a-r1
  exit_code: 1
  verified_at: 2026-12-20T21:45:38Z
  output: |
    Hai ca CG10-AC-5 và CG10-AC-8 (scripts/gia-tot-du-an.test.mjs) đỏ: bước dựng DB của lượt (scripts/ci-db-init.mjs) báo lỗi ở 031_property_master.sql và 139_sync_swap_role.sql. Lệnh này không gắn eval nào của hàng.

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-cloud-sync-hong-phai-bao-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-20T21:45:38Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-cloud-sync-hong-phai-bao-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-20T21:45:38Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-cloud-sync-hong-phai-bao-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-20T21:45:38Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-cloud-sync-hong-phai-bao-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-20T21:45:38Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-cloud-sync-hong-phai-bao-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-20T21:45:38Z

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round 1 — baseline khong do lai round nay.

Eval không-phân-biệt: không có.

Judge panels: không có panel nào được đề xuất cho round này.

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: không eval nào đỏ; lệnh suite pipeline_a (không gắn eval) thất bại ở bước dựng DB lượt (lỗi migration 031 và 139 trong ci-db-init), làm hai ca CG10-AC-5 và CG10-AC-8 đỏ. Trả lại để xử lý.
