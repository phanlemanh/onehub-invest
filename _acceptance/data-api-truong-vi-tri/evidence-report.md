---
schema_version: 2
feature_slug: data-api-truong-vi-tri
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 3c65e1384c13f224d0cdd37116b2c747fbb55508
human_signoff:
---

# Evidence Report: data-api-truong-vi-tri

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | test | PASS |
| E8 | AC-8 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-data-api-truong-vi-tri-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dapi_tvt
  verified_at: 2026-12-01T21:17:04Z
  output: |
    bash db/db-thu.sh oneinvest_suite_dapi_tvt --chay sh -c 'cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/truong-vi-tri.test.ts'
    ℹ duration_ms 1472.79375

- eval: E2
  run_id: minted-data-api-truong-vi-tri-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dapi_tvt
  verified_at: 2026-12-01T21:17:04Z
  output: |
    cùng lệnh với E1 (một lần chạy phủ E1-E5)
    ℹ duration_ms 1472.79375

- eval: E3
  run_id: minted-data-api-truong-vi-tri-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dapi_tvt
  verified_at: 2026-12-01T21:17:04Z
  output: |
    cùng lệnh với E1 (một lần chạy phủ E1-E5)
    ℹ duration_ms 1472.79375

- eval: E4
  run_id: minted-data-api-truong-vi-tri-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dapi_tvt
  verified_at: 2026-12-01T21:17:04Z
  output: |
    cùng lệnh với E1 (một lần chạy phủ E1-E5)
    ℹ duration_ms 1472.79375

- eval: E5
  run_id: minted-data-api-truong-vi-tri-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dapi_tvt
  verified_at: 2026-12-01T21:17:04Z
  output: |
    cùng lệnh với E1 (một lần chạy phủ E1-E5)
    ℹ duration_ms 1472.79375

- eval: E6
  run_id: minted-data-api-truong-vi-tri-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.dapi_tvt_so_that
  verified_at: 2026-12-01T21:17:04Z
  output: |
    DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest_may_thu node --import ./data-api/node_modules/tsx/dist/esm/index.mjs _acceptance/data-api-truong-vi-tri/probes/so-that.mts
    (phần đuôi đầu ra không mang dòng tóm tắt; lệnh kết thúc thành công)

- eval: E7
  run_id: minted-data-api-truong-vi-tri-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dapi_tvt_all
  verified_at: 2026-12-01T21:17:04Z
  output: |
    bash db/db-thu.sh oneinvest_suite_dapi_tvtall --chay sh -c 'cd data-api && npm run typecheck && node --import tsx --test ... test/*.test.ts'
    ℹ duration_ms 568094.493875

- eval: E8
  run_id: minted-data-api-truong-vi-tri-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.dapi_tvt_pham_vi
  verified_at: 2026-12-01T21:17:04Z
  output: |
    PHAM VI PASS

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-data-api-truong-vi-tri-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-01T21:17:04Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-data-api-truong-vi-tri-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-01T21:17:04Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-data-api-truong-vi-tri-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-01T21:17:04Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-data-api-truong-vi-tri-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-01T21:17:04Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-data-api-truong-vi-tri-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-01T21:17:04Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-data-api-truong-vi-tri-SUITE-test_that-r2
  exit_code: 0
  verified_at: 2026-12-01T21:17:04Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-data-api-truong-vi-tri-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-01T21:17:04Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-data-api-truong-vi-tri-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-01T21:17:04Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — moi eval feature deu red tren baseline (co phan biet)

Ghi chú: mọi eval ở round này có baseline n-a (không đo được trên diffBase), nên không có căn cứ red hay green.

Baseline khong do:
- bash db/db-thu.sh oneinvest_suite_dapi_tvt --chay sh -c 'cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/truong-vi-tri.test.ts': bo qua baseline: tep data-api/test/truong-vi-tri.test.ts co o cay dang kiem nhung chua co o merge-base e3c375bc752c366723d049c58f5af2adea17023a — eval moi, chay tren code cu khong phan biet gi
- DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest_may_thu TSX_TSCONFIG_PATH=data-api/tsconfig.json node --import ./data-api/node_modules/tsx/dist/esm/index.mjs _acceptance/data-api-truong-vi-tri/probes/so-that.mts: bo qua baseline: tep _acceptance/data-api-truong-vi-tri/probes/so-that.mts co o cay dang kiem nhung chua co o merge-base e3c375bc752c366723d049c58f5af2adea17023a — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_dapi_tvtall --chay sh -c 'cd data-api && npm run typecheck && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/*.test.ts': baseline vuot tran 180 giay/lenh — da dung ca cay tien trinh; BLOCKED ha tang, khong phai ket qua cua code cu
- node _acceptance/data-api-truong-vi-tri/probes/pham-vi.mjs: bo qua baseline: tep _acceptance/data-api-truong-vi-tri/probes/pham-vi.mjs co o cay dang kiem nhung chua co o merge-base e3c375bc752c366723d049c58f5af2adea17023a — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: chi tiết không có trong dữ liệu round này, xem run-log.jsonl.
Round 2: E1-E8 xanh, toàn bộ lệnh suite xanh. Verdict PASS.

### Re-pin lần 1 — 2026-12-02, do lấy main sau VT1 (eede2d776) vào nhánh API1, đầu 3c65e138
run_id: repin-20261202T075941Z-41457
sha: 3c65e1384c13f224d0cdd37116b2c747fbb55508 · suites: 8 lệnh exit 0 · evals: 8/8 eval máy đạt kỳ vọng
