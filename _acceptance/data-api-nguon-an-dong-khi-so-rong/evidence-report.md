---
schema_version: 2
feature_slug: data-api-nguon-an-dong-khi-so-rong
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 74f3c682428293c03d151c00ca5e08357f73e3e4
human_signoff: Mạnh 2026-11-29
---

# Evidence Report: data-api-nguon-an-dong-khi-so-rong

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-5 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-data-api-nguon-an-dong-khi-so-rong-E1-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.test.dapi_nad
  verified_at: 2026-11-29T05:18:48Z
  output: |
    bash db/db-thu.sh oneinvest_suite_dapi_nad --chay sh -c 'cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/*.test.ts'
    ℹ duration_ms 44091.262375

- eval: E2
  run_id: minted-data-api-nguon-an-dong-khi-so-rong-E2-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.test.dapi_nad
  verified_at: 2026-11-29T05:18:48Z
  output: |
    Cùng lệnh với E1 (một lượt chạy bộ test data-api phủ E1, E2, E4, E5).
    ℹ duration_ms 44091.262375

- eval: E3
  run_id: minted-data-api-nguon-an-dong-khi-so-rong-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.dapi_nad_pha
  verified_at: 2026-11-29T05:18:48Z
  output: |
    pha: đủ 4 ô; cây nguồn data-api/ không đổi

- eval: E4
  run_id: minted-data-api-nguon-an-dong-khi-so-rong-E4-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.test.dapi_nad
  verified_at: 2026-11-29T05:18:48Z
  output: |
    Cùng lệnh với E1 (một lượt chạy bộ test data-api phủ E1, E2, E4, E5).
    ℹ duration_ms 44091.262375

- eval: E5
  run_id: minted-data-api-nguon-an-dong-khi-so-rong-E5-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.test.dapi_nad
  verified_at: 2026-11-29T05:18:48Z
  output: |
    Cùng lệnh với E1 (một lượt chạy bộ test data-api phủ E1, E2, E4, E5).
    ℹ duration_ms 44091.262375

- eval: E6
  run_id: minted-data-api-nguon-an-dong-khi-so-rong-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.dapi_nad_pham_vi
  verified_at: 2026-11-29T05:18:48Z
  output: |
    pham-vi: nền 6da78b9f6; 21 tệp đổi, đều trong ranh giới; openapi + README ghi 503 HIDDEN_SOURCES_NOT_CONFIGURED; không danh sách nguồn ẩn viết tay; typecheck data-api thoát 0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-data-api-nguon-an-dong-khi-so-rong-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-11-29T05:18:48Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-data-api-nguon-an-dong-khi-so-rong-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-11-29T05:18:48Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-data-api-nguon-an-dong-khi-so-rong-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-11-29T05:18:48Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-data-api-nguon-an-dong-khi-so-rong-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-11-29T05:18:48Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-data-api-nguon-an-dong-khi-so-rong-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-11-29T05:18:48Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-data-api-nguon-an-dong-khi-so-rong-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-11-29T05:18:48Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-data-api-nguon-an-dong-khi-so-rong-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-11-29T05:18:48Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-data-api-nguon-an-dong-khi-so-rong-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-11-29T05:18:48Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — moi eval feature deu red tren baseline (co phan biet)

Baseline khong do
- node _acceptance/data-api-nguon-an-dong-khi-so-rong/probes/pha.mjs: bo qua baseline: tep _acceptance/data-api-nguon-an-dong-khi-so-rong/probes/pha.mjs co o cay dang kiem nhung chua co o merge-base 6da78b9f68a2f51fa06a5c1181cefa16f707edf3 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/data-api-nguon-an-dong-khi-so-rong/probes/pham-vi.mjs: bo qua baseline: tep _acceptance/data-api-nguon-an-dong-khi-so-rong/probes/pham-vi.mjs co o cay dang kiem nhung chua co o merge-base 6da78b9f68a2f51fa06a5c1181cefa16f707edf3 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: E1-E6 đều đạt, verdict PASS.

### Re-pin lần 1 — 2026-11-29, do hoá cũ do gộp main có ZC27 (#602): ba tệp ZC27 vào cây sau verified_commit
run_id: repin-20261129T104053Z-28802
sha: 74f3c682428293c03d151c00ca5e08357f73e3e4 · suites: 8 lệnh exit 0 · evals: 6/6 eval máy đạt kỳ vọng
