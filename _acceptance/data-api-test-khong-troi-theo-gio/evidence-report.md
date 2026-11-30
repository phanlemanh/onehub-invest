---
schema_version: 2
feature_slug: data-api-test-khong-troi-theo-gio
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 46dacbb1b26a9686943d3d9b0ddcf7cb49de5b37
human_signoff: Mạnh 2026-11-30
---

# Evidence Report: data-api-test-khong-troi-theo-gio

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-data-api-test-khong-troi-theo-gio-E1-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.test.dapi_ktg
  verified_at: 2026-11-30T11:21:29Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_dapi_ktg --chay sh -c 'cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/listings-tham-so.test.ts'
    ℹ duration_ms 6684.150125

- eval: E2
  run_id: minted-data-api-test-khong-troi-theo-gio-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.dapi_ktg_pha
  verified_at: 2026-11-30T11:21:29Z
  output: |
    cmd: node _acceptance/data-api-test-khong-troi-theo-gio/probes/pha.mjs
    pha: đủ 5 ô; bốn ô cấy 1200 tin sát mốc; cây nguồn không đổi

- eval: E3
  run_id: minted-data-api-test-khong-troi-theo-gio-E3-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.test.dapi_ktg_all
  verified_at: 2026-11-30T11:21:29Z
  output: |
    cmd: for i in 1 2; do bash db/db-thu.sh oneinvest_suite_dapi_ktgall --chay sh -c 'cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/*.test.ts' || exit 1; done
    ℹ duration_ms 455689.032041

- eval: E4
  run_id: minted-data-api-test-khong-troi-theo-gio-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.dapi_ktg_pham_vi
  verified_at: 2026-11-30T11:21:29Z
  output: |
    cmd: node _acceptance/data-api-test-khong-troi-theo-gio/probes/pham-vi.mjs
    pham-vi: nền 14a852d3f; 17 tệp đổi, đều trong ranh giới; khoá config chỉ dapi_ktg*; data-api/src không đổi; typecheck data-api thoát 0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-data-api-test-khong-troi-theo-gio-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-11-30T11:21:29Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-data-api-test-khong-troi-theo-gio-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-11-30T11:21:29Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-data-api-test-khong-troi-theo-gio-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-11-30T11:21:29Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-data-api-test-khong-troi-theo-gio-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-11-30T11:21:29Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-data-api-test-khong-troi-theo-gio-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-11-30T11:21:29Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-data-api-test-khong-troi-theo-gio-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-11-30T11:21:29Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-data-api-test-khong-troi-theo-gio-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-11-30T11:21:29Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-data-api-test-khong-troi-theo-gio-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-11-30T11:21:29Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — moi eval feature deu red tren baseline (co phan biet)

Ghi chú: E2 và E4 là eval mới (baseline n-a), không phải eval không-phân-biệt.

### Baseline khong do

- node _acceptance/data-api-test-khong-troi-theo-gio/probes/pha.mjs: bo qua baseline: tep _acceptance/data-api-test-khong-troi-theo-gio/probes/pha.mjs co o cay dang kiem nhung chua co o merge-base 14a852d3fdcf5aebf0fbb25a437c8f8410935c99 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/data-api-test-khong-troi-theo-gio/probes/pham-vi.mjs: bo qua baseline: tep _acceptance/data-api-test-khong-troi-theo-gio/probes/pham-vi.mjs co o cay dang kiem nhung chua co o merge-base 14a852d3fdcf5aebf0fbb25a437c8f8410935c99 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: E1, E2, E3, E4 đều đạt; không eval nào hỏng. Không có judgment item nên không có panel giám khảo nào được chấm.
