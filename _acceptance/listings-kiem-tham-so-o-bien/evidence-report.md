---
schema_version: 2
feature_slug: listings-kiem-tham-so-o-bien
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 175123f139a54995e48eea3100dddeaaa684de62
human_signoff: Mạnh 2026-11-30
---

# Evidence Report: listings-kiem-tham-so-o-bien

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | test | PASS |
| E5b | AC-5 | script | PASS |
| E6 | AC-5 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-listings-kiem-tham-so-o-bien-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dapi_pb20
  verified_at: 2026-11-29T16:11:20Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_dapi_pb20 --chay sh -c 'cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/listings-tham-so.test.ts'
    ℹ duration_ms 4636.347333

- eval: E2
  run_id: minted-listings-kiem-tham-so-o-bien-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dapi_pb20
  verified_at: 2026-11-29T16:11:20Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_dapi_pb20 --chay sh -c 'cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/listings-tham-so.test.ts'
    ℹ duration_ms 4636.347333

- eval: E3
  run_id: minted-listings-kiem-tham-so-o-bien-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dapi_pb20
  verified_at: 2026-11-29T16:11:20Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_dapi_pb20 --chay sh -c 'cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/listings-tham-so.test.ts'
    ℹ duration_ms 4636.347333

- eval: E4
  run_id: minted-listings-kiem-tham-so-o-bien-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.dapi_pb20_pha
  verified_at: 2026-11-29T16:11:20Z
  output: |
    cmd: node _acceptance/listings-kiem-tham-so-o-bien/probes/pha.mjs
    pha: đủ 5 ô; cây nguồn data-api/ không đổi

- eval: E5
  run_id: minted-listings-kiem-tham-so-o-bien-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dapi_pb20_all
  verified_at: 2026-11-29T16:11:20Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_dapi_pb20all --chay sh -c 'cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/*.test.ts'
    ℹ duration_ms 368134.209209

- eval: E5b
  run_id: minted-listings-kiem-tham-so-o-bien-E5b-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.dapi_smp_route
  verified_at: 2026-11-29T16:11:20Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_dapi_smp_route --chay node _acceptance/data-api-schema-mau-du-bang-property/probes/moi-route.mjs
    moi-route: đạt

- eval: E6
  run_id: minted-listings-kiem-tham-so-o-bien-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.dapi_pb20_pham_vi
  verified_at: 2026-11-29T16:11:20Z
  output: |
    cmd: node _acceptance/listings-kiem-tham-so-o-bien/probes/pham-vi.mjs
    pham-vi: nền 8ea4a9a78; 20 tệp đổi, đều trong ranh giới; khoá config chỉ dapi_pb20*; typecheck data-api thoát 0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-listings-kiem-tham-so-o-bien-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-11-29T16:11:20Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-listings-kiem-tham-so-o-bien-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-11-29T16:11:20Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-listings-kiem-tham-so-o-bien-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-11-29T16:11:20Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-listings-kiem-tham-so-o-bien-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-11-29T16:11:20Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-listings-kiem-tham-so-o-bien-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-11-29T16:11:20Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-listings-kiem-tham-so-o-bien-SUITE-test_that-r2
  exit_code: 0
  verified_at: 2026-11-29T16:11:20Z
  ghi chú: suite bị script bỏ qua vì lượt đổi không chạm vùng của nó, không phải kết quả kiểm thật.

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-listings-kiem-tham-so-o-bien-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-11-29T16:11:20Z
  ghi chú: suite bị script bỏ qua vì lượt đổi không chạm app/**, db/** (5 tệp đổi ngoài vùng).

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-listings-kiem-tham-so-o-bien-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-11-29T16:11:20Z
  ghi chú: lệnh chạy xong trong vài giây, không bị công cụ giết. Suite KHÔNG thực sự chạy: script báo bỏ qua vì lượt đổi không chạm app/**, db/** hay các tệp kiểm portal (5 tệp đổi ngoài vùng). Kết quả thoát sạch đến từ nhánh bỏ qua, không phải từ kết quả kiểm tuân thủ portal.

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round 1 — baseline khong do lai round nay.

none — không eval nào được liệt kê là không-phân-biệt; lệnh suite xanh cả hai phía là regression-guard bình thường.

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: AC-2 chưa đạt vì ô kẹp minBelowMedianPct so tập kết quả ở trang đầu (suy từ commit sửa 9f2365fed). Returned to implementation.
Round 2: ô kẹp so trọn tập qua mọi trang; E1..E6 và các lệnh suite đều xanh. Verdict PASS.

### Re-pin lần 1 — 2026-11-29, do ghim lại sau chữ ký Mạnh 21:00:23Z, đỉnh 175123f13 gộp origin/main 7656c31d2; lần 2, trần 130′ do pipeline_that phải chạy
run_id: repin-20261129T220621Z-66769
sha: 175123f139a54995e48eea3100dddeaaa684de62 · suites: 8 lệnh exit 0 · evals: 7/7 eval máy đạt kỳ vọng
