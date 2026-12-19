---
schema_version: 2
feature_slug: sua-loc-ca-cg16-chua-ap-121
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: b3b1aa0a9d8e2fd3f954a0dd543947d664f5e034
human_signoff:
---

# Evidence Report: sua-loc-ca-cg16-chua-ap-121

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-sua-loc-ca-cg16-chua-ap-121-E1-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.script.cg16loc_db
  verified_at: 2026-12-12T07:57:54Z
  output: |
    Ca «CG16-AC-1 chưa áp 121» chạy trên DB lượt oneinvest_suite_cg16loc, 1 ca đạt, 0 ca hỏng.
    ℹ duration_ms 11116.446834

- eval: E2
  run_id: minted-sua-loc-ca-cg16-chua-ap-121-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cg16loc_loc
  verified_at: 2026-12-12T07:57:54Z
  output: |
    ĐẠT lọc chưa áp 121

- eval: E3
  run_id: minted-sua-loc-ca-cg16-chua-ap-121-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cg16loc_pham_vi
  verified_at: 2026-12-12T07:57:54Z
  output: |
    ĐẠT phạm vi

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-sua-loc-ca-cg16-chua-ap-121-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-12T07:57:54Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-sua-loc-ca-cg16-chua-ap-121-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-12T07:57:54Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-sua-loc-ca-cg16-chua-ap-121-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-12T07:57:54Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-sua-loc-ca-cg16-chua-ap-121-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-12T07:57:54Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-sua-loc-ca-cg16-chua-ap-121-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-12T07:57:54Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-sua-loc-ca-cg16-chua-ap-121-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-12T07:57:54Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-sua-loc-ca-cg16-chua-ap-121-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-12T07:57:54Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-sua-loc-ca-cg16-chua-ap-121-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-12T07:57:54Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-sua-loc-ca-cg16-chua-ap-121-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-12T07:57:54Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — moi eval feature deu red tren baseline (co phan biet)

Lưu ý: chỉ E1 có baseline red. E2 và E3 là eval mới nên không đo baseline.

Baseline khong do:
- node _acceptance/sua-loc-ca-cg16-chua-ap-121/probes/loc.mjs: bo qua baseline: tep _acceptance/sua-loc-ca-cg16-chua-ap-121/probes/loc.mjs co o cay dang kiem nhung chua co o merge-base 2178931dbc06de934f86ea3beef5f6a9d439b4af — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/sua-loc-ca-cg16-chua-ap-121/probes/pham-vi.sh: bo qua baseline: tep _acceptance/sua-loc-ca-cg16-chua-ap-121/probes/pham-vi.sh co o cay dang kiem nhung chua co o merge-base 2178931dbc06de934f86ea3beef5f6a9d439b4af — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: E1, E2, E3 đạt; không eval nào hỏng.

### Re-pin lần 1 — 2026-12-12, do hoá cũ do lấy main ce862c47 (PB27)
run_id: repin-20261212T091731Z-11735
sha: be59f75b1ff23e181a3be22534207f3db2909d1b · suites: 9 lệnh exit 0 · evals: 3/3 eval máy đạt kỳ vọng

### Re-pin lần 2 — 2026-12-12, do hoá cũ do lấy main d7df366f (PB29)
run_id: repin-20261212T105450Z-57173
sha: b3b1aa0a9d8e2fd3f954a0dd543947d664f5e034 · suites: 9 lệnh exit 0 · evals: 3/3 eval máy đạt kỳ vọng
