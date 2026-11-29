---
schema_version: 2
feature_slug: sync-cloud-swap-vuot-tran-cong-mgmt
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 0017b2373fda739af8fd11a4178ec0dac97c59f2
human_signoff: Mạnh 2026-11-29
---

# Evidence Report: sync-cloud-swap-vuot-tran-cong-mgmt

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
| E10 | AC-1 | test | PASS |
| E11 | AC-10 | script | PASS |
| E12 | AC-11 | script | PASS |

không chạy theo hồ sơ: E9

## Evidence

- eval: E1
  run_id: minted-sync-cloud-swap-vuot-tran-cong-mgmt-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht47_duong_pg
  verified_at: 2026-11-29T11:04:26Z
  output: |
    ℹ duration_ms 211019.138083

- eval: E2
  run_id: minted-sync-cloud-swap-vuot-tran-cong-mgmt-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht47_quyen
  verified_at: 2026-11-29T11:04:26Z
  output: |
    ℹ duration_ms 358.635709

- eval: E3
  run_id: minted-sync-cloud-swap-vuot-tran-cong-mgmt-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht47_thieu_quyen
  verified_at: 2026-11-29T11:04:26Z
  output: |
    ℹ duration_ms 969.6145

- eval: E4
  run_id: minted-sync-cloud-swap-vuot-tran-cong-mgmt-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht47_du_phong
  verified_at: 2026-11-29T11:04:26Z
  output: |
    ℹ duration_ms 3868.173417

- eval: E5
  run_id: minted-sync-cloud-swap-vuot-tran-cong-mgmt-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht47_dut_giua
  verified_at: 2026-11-29T11:04:26Z
  output: |
    ℹ duration_ms 29308.914083

- eval: E6
  run_id: one-invest-db-thu-51789
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht47_cham
  verified_at: 2026-11-29T11:04:26Z
  output: |
    ℹ duration_ms 93709.842583

- eval: E7
  run_id: minted-sync-cloud-swap-vuot-tran-cong-mgmt-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht47_lo_khoa
  verified_at: 2026-11-29T11:04:26Z
  output: |
    ℹ duration_ms 94814.332334

- eval: E8
  run_id: minted-sync-cloud-swap-vuot-tran-cong-mgmt-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht47_cung_dau
  verified_at: 2026-11-29T11:04:26Z
  output: |
    ℹ duration_ms 1002.748916

- eval: E10
  run_id: minted-sync-cloud-swap-vuot-tran-cong-mgmt-E10-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.test.pipeline
  verified_at: 2026-11-29T11:04:26Z
  output: |
    ℹ duration_ms 5330533.404459

- eval: E11
  run_id: minted-sync-cloud-swap-vuot-tran-cong-mgmt-E11-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht47_mat_khau
  verified_at: 2026-11-29T11:04:26Z
  output: |
    ℹ duration_ms 337.419875

- eval: E12
  run_id: minted-sync-cloud-swap-vuot-tran-cong-mgmt-E12-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht47_do_thu_cloud
  verified_at: 2026-11-29T11:04:26Z
  output: |
    ℹ duration_ms 832.846208

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-sync-cloud-swap-vuot-tran-cong-mgmt-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-11-29T11:04:26Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-sync-cloud-swap-vuot-tran-cong-mgmt-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-11-29T11:04:26Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-sync-cloud-swap-vuot-tran-cong-mgmt-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-11-29T11:04:26Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-sync-cloud-swap-vuot-tran-cong-mgmt-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-11-29T11:04:26Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-sync-cloud-swap-vuot-tran-cong-mgmt-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-11-29T11:04:26Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-sync-cloud-swap-vuot-tran-cong-mgmt-SUITE-test_that-r2
  exit_code: 0
  verified_at: 2026-11-29T11:04:26Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-sync-cloud-swap-vuot-tran-cong-mgmt-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-11-29T11:04:26Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-sync-cloud-swap-vuot-tran-cong-mgmt-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-11-29T11:04:26Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — moi eval feature deu red tren baseline (co phan biet)

Baseline khong do

- bash db/db-thu.sh oneinvest_suite_ht47 --chay-trong node --test --test-name-pattern='^E1 ' pipeline/sync-cloud-swap-pg.test.mjs: bo qua baseline: tep pipeline/sync-cloud-swap-pg.test.mjs co o cay dang kiem nhung chua co o merge-base 6da78b9f68a2f51fa06a5c1181cefa16f707edf3 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_ht47 --chay-trong node --test --test-name-pattern='^E2 ' pipeline/sync-cloud-swap-pg.test.mjs: bo qua baseline: tep pipeline/sync-cloud-swap-pg.test.mjs co o cay dang kiem nhung chua co o merge-base 6da78b9f68a2f51fa06a5c1181cefa16f707edf3 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_ht47 --chay-trong node --test --test-name-pattern='^E3 ' pipeline/sync-cloud-swap-pg.test.mjs: bo qua baseline: tep pipeline/sync-cloud-swap-pg.test.mjs co o cay dang kiem nhung chua co o merge-base 6da78b9f68a2f51fa06a5c1181cefa16f707edf3 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_ht47 --chay-trong node --test --test-name-pattern='^E4 ' pipeline/sync-cloud-swap-pg.test.mjs: bo qua baseline: tep pipeline/sync-cloud-swap-pg.test.mjs co o cay dang kiem nhung chua co o merge-base 6da78b9f68a2f51fa06a5c1181cefa16f707edf3 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_ht47 --chay-trong node --test --test-name-pattern='^E5 ' pipeline/sync-cloud-swap-pg.test.mjs: bo qua baseline: tep pipeline/sync-cloud-swap-pg.test.mjs co o cay dang kiem nhung chua co o merge-base 6da78b9f68a2f51fa06a5c1181cefa16f707edf3 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_ht47 --chay-trong node --test --test-name-pattern='^E6 ' pipeline/sync-cloud-swap-pg.test.mjs: bo qua baseline: tep pipeline/sync-cloud-swap-pg.test.mjs co o cay dang kiem nhung chua co o merge-base 6da78b9f68a2f51fa06a5c1181cefa16f707edf3 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_ht47 --chay-trong node --test --test-name-pattern='^E7 ' pipeline/sync-cloud-swap-pg.test.mjs: bo qua baseline: tep pipeline/sync-cloud-swap-pg.test.mjs co o cay dang kiem nhung chua co o merge-base 6da78b9f68a2f51fa06a5c1181cefa16f707edf3 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_ht47 --chay-trong node --test --test-name-pattern='^E8 ' pipeline/sync-cloud-swap-pg.test.mjs: bo qua baseline: tep pipeline/sync-cloud-swap-pg.test.mjs co o cay dang kiem nhung chua co o merge-base 6da78b9f68a2f51fa06a5c1181cefa16f707edf3 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_ht47 --chay-trong node --test --test-name-pattern='^E11 ' pipeline/sync-cloud-swap-pg.test.mjs: bo qua baseline: tep pipeline/sync-cloud-swap-pg.test.mjs co o cay dang kiem nhung chua co o merge-base 6da78b9f68a2f51fa06a5c1181cefa16f707edf3 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_ht47 --chay-trong node --test --test-name-pattern='^E12 ' pipeline/sync-cloud-swap-pg.test.mjs: bo qua baseline: tep pipeline/sync-cloud-swap-pg.test.mjs co o cay dang kiem nhung chua co o merge-base 6da78b9f68a2f51fa06a5c1181cefa16f707edf3 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: BLOCKED — E10 quá thời lượng (suite pipeline chạy khoảng 50 phút), 3 finding đo được ghi vào hợp đồng. Returned to implementation.
Round 2: toàn bộ eval đã chạy đều PASS — E1/E8 so nguyên văn buildSwapSql, E2 rút quyền từ câu tráo, E7 gom đủ kịch bản, E10 khai long_running 120.

### Re-pin lần 1 — 2026-11-29, do ghim trên main 079f2825e (NB13, DA66 đã vào) trước khi gộp #605
run_id: repin-20261129T151354Z-74029
sha: 0017b2373fda739af8fd11a4178ec0dac97c59f2 · suites: 8 lệnh exit 0 · evals: 11/11 eval máy đạt kỳ vọng · không chạy theo hồ sơ: E9 · AC không có chốt máy: AC-9
