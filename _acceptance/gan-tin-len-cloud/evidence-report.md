---
schema_version: 2
feature_slug: gan-tin-len-cloud
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: db8e9b9e7ef5923bf93f4212ecb547b06a54284e
human_signoff: Mạnh 2026-12-02
---

# Evidence Report: gan-tin-len-cloud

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
| E10 | AC-4 | test | PASS |

không chạy theo hồ sơ: E9

## Evidence

- eval: E1
  run_id: minted-gan-tin-len-cloud-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.vt1_dem
  verified_at: 2026-12-02T04:17:17Z
  output: |
    gan-tin-db: chiều đỏ --thu-pha đỏ đúng (mã 1, xung_dot lọt: offer_building)

- eval: E2
  run_id: minted-gan-tin-len-cloud-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.vt1_view
  verified_at: 2026-12-02T04:17:17Z
  output: |
    ℹ duration_ms 296229.617042

- eval: E3
  run_id: minted-gan-tin-len-cloud-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.vt1_view
  verified_at: 2026-12-02T04:17:17Z
  output: |
    ℹ duration_ms 296229.617042

- eval: E4
  run_id: minted-gan-tin-len-cloud-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.vt1_sync
  verified_at: 2026-12-02T04:17:17Z
  output: |
    ℹ duration_ms 73035.421041

- eval: E5
  run_id: minted-gan-tin-len-cloud-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.vt1_sync
  verified_at: 2026-12-02T04:17:17Z
  output: |
    ℹ duration_ms 73035.421041

- eval: E6
  run_id: minted-gan-tin-len-cloud-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.vt1_sync
  verified_at: 2026-12-02T04:17:17Z
  output: |
    ℹ duration_ms 73035.421041

- eval: E7
  run_id: minted-gan-tin-len-cloud-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.vt1_ddl
  verified_at: 2026-12-02T04:17:17Z
  output: |
    ℹ duration_ms 350.825291

- eval: E8
  run_id: minted-gan-tin-len-cloud-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.vt1_kho
  verified_at: 2026-12-02T04:17:17Z
  output: |
    khớp: payload lượt khô = đếm thẳng; 0 mồ côi; 0 tên nguồn

- eval: E10
  run_id: r1-l6-1-20261202041717
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-02T04:17:17Z
  output: |
    ℹ duration_ms 3407190.877333

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-gan-tin-len-cloud-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-02T04:17:17Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-gan-tin-len-cloud-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-02T04:17:17Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-gan-tin-len-cloud-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-02T04:17:17Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-gan-tin-len-cloud-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-02T04:17:17Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-gan-tin-len-cloud-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-02T04:17:17Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-gan-tin-len-cloud-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-02T04:17:17Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-gan-tin-len-cloud-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-02T04:17:17Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — moi eval feature deu red tren baseline (co phan biet)

Baseline khong do
- bash pipeline/scripts/gan-tin-db.sh dem: bo qua baseline: tep pipeline/scripts/gan-tin-db.sh co o cay dang kiem nhung chua co o merge-base e3c375bc752c366723d049c58f5af2adea17023a — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_vt1 --chay node --test --test-concurrency=1 pipeline/tests/gan-tin-len-cloud.itest.mjs: bo qua baseline: tep pipeline/tests/gan-tin-len-cloud.itest.mjs co o cay dang kiem nhung chua co o merge-base e3c375bc752c366723d049c58f5af2adea17023a — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_vt1s --chay node --test --test-concurrency=1 pipeline/sync-cloud-gan-tin.test.mjs: bo qua baseline: tep pipeline/sync-cloud-gan-tin.test.mjs co o cay dang kiem nhung chua co o merge-base e3c375bc752c366723d049c58f5af2adea17023a — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_vt1d --chay node --test --test-concurrency=1 pipeline/tests/gan-tin-ddl.itest.mjs: bo qua baseline: tep pipeline/tests/gan-tin-ddl.itest.mjs co o cay dang kiem nhung chua co o merge-base e3c375bc752c366723d049c58f5af2adea17023a — eval moi, chay tren code cu khong phan biet gi
- bash pipeline/scripts/gan-tin-db.sh kho: bo qua baseline: tep pipeline/scripts/gan-tin-db.sh co o cay dang kiem nhung chua co o merge-base e3c375bc752c366723d049c58f5af2adea17023a — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: tất cả eval máy đạt (E9 không chạy theo hồ sơ); không có judgment item, không có panel judge nào được đề xuất.

### Re-pin lần 1 — 2026-12-02, do hoá cũ do gộp main 6502136 + sửa bảng vùng suite 4d6fbf1, sau S4 vòng 1 lượt b PASS
run_id: repin-20261202T054343Z-87691
sha: db8e9b9e7ef5923bf93f4212ecb547b06a54284e · suites: 8 lệnh exit 0 · evals: 9/9 eval máy đạt kỳ vọng · không chạy theo hồ sơ: E9 · AC không có chốt máy: AC-9
