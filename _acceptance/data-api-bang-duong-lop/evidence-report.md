---
schema_version: 2
feature_slug: data-api-bang-duong-lop
verdict: REJECT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 1280686c1a36045851b0f76247e43ab5752f2089
human_signoff:
---

# Evidence Report: data-api-bang-duong-lop

Vòng 2. Cả sáu eval máy đều xanh, nhưng người soát tìm ra một lỗi nằm trong hợp đồng ở mức cao (xem `review-findings.md`, mục «Trong hợp đồng», AC-2). Vì vậy verdict là REJECT. Trả về bước triển khai để sửa `routeLayer` rồi thêm ca test cho đường tĩnh nằm cạnh đường có tham số.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-data-api-bang-duong-lop-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dapi_bdl
  verified_at: 2026-11-30T06:20:50Z
  output: |
    ℹ duration_ms 2764.433625

- eval: E2
  run_id: minted-data-api-bang-duong-lop-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dapi_bdl
  verified_at: 2026-11-30T06:20:50Z
  output: |
    ℹ duration_ms 2764.433625

- eval: E3
  run_id: minted-data-api-bang-duong-lop-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dapi_bdl
  verified_at: 2026-11-30T06:20:50Z
  output: |
    ℹ duration_ms 2764.433625

- eval: E4
  run_id: minted-data-api-bang-duong-lop-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.dapi_bdl_pha
  verified_at: 2026-11-30T06:20:50Z
  output: |
    pha: đủ 8 ô; cây nguồn data-api/ không đổi

- eval: E5
  run_id: minted-data-api-bang-duong-lop-E5-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.test.dapi_bdl_all
  verified_at: 2026-11-30T06:20:50Z
  output: |
    ℹ duration_ms 45675.712209

- eval: E6
  run_id: minted-data-api-bang-duong-lop-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.dapi_bdl_pham_vi
  verified_at: 2026-11-30T06:20:50Z
  output: |
    pham-vi: nền 6da78b9f6; 23 tệp đổi, đều trong ranh giới; lớp chỉ khai ở route-layers.ts; README + CLAUDE.md ghi bảng lớp và ROUTE_LAYER_NOT_DECLARED; typecheck data-api thoát 0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-data-api-bang-duong-lop-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-11-30T06:20:50Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-data-api-bang-duong-lop-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-11-30T06:20:50Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-data-api-bang-duong-lop-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-11-30T06:20:50Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-data-api-bang-duong-lop-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-11-30T06:20:50Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-data-api-bang-duong-lop-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-11-30T06:20:50Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-data-api-bang-duong-lop-SUITE-test_that-r2
  exit_code: 0
  verified_at: 2026-11-30T06:20:50Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-data-api-bang-duong-lop-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-11-30T06:20:50Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-data-api-bang-duong-lop-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-11-30T06:20:50Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đo được trên baseline đều red (có phân biệt). E5 là eval duy nhất có baseline đo được và nó red.

Baseline khong do:
- bash db/db-thu.sh oneinvest_suite_dapi_bdl --chay sh -c 'cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/bang-duong-lop.test.ts': bo qua baseline: tep data-api/test/bang-duong-lop.test.ts co o cay dang kiem nhung chua co o merge-base 6da78b9f68a2f51fa06a5c1181cefa16f707edf3 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/data-api-bang-duong-lop/probes/pha.mjs: bo qua baseline: tep _acceptance/data-api-bang-duong-lop/probes/pha.mjs co o cay dang kiem nhung chua co o merge-base 6da78b9f68a2f51fa06a5c1181cefa16f707edf3 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/data-api-bang-duong-lop/probes/pham-vi.mjs: bo qua baseline: tep _acceptance/data-api-bang-duong-lop/probes/pham-vi.mjs co o cay dang kiem nhung chua co o merge-base 6da78b9f68a2f51fa06a5c1181cefa16f707edf3 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval chạy một lần và xác định (deterministic), không eval nào có runs > 1.

## Iterations

Round 1: S4 vòng 1 trên M5 cho REJECT; 6/6 eval xanh, ba finding vào hợp đồng. Trả về triển khai, sửa ở các commit vòng 2 (AC-2 ghim thân 503 và 401, ca chiều đỏ cho thước ghim, lời AC-3/AC-4 ghi 12 path).
Round 2: REJECT — 6/6 eval xanh nhưng `routeLayer` chọn route khớp cuối thay vì route thực chạy, nên đường tĩnh mới chưa khai lớp cạnh một đường có tham số đã khai vẫn được phục vụ (AC-2). Trả về triển khai.
