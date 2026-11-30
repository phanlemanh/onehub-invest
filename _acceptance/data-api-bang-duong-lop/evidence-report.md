---
schema_version: 2
feature_slug: data-api-bang-duong-lop
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 5e840a04fc997dfc29a530a619ad729adad27121
human_signoff: Mạnh 2026-11-30
---

# Evidence Report: data-api-bang-duong-lop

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
  run_id: minted-data-api-bang-duong-lop-E1-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dapi_bdl
  verified_at: 2026-11-30T07:47:58Z
  output: |
    ℹ duration_ms 961.712125

- eval: E2
  run_id: minted-data-api-bang-duong-lop-E2-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dapi_bdl
  verified_at: 2026-11-30T07:47:58Z
  output: |
    ℹ duration_ms 961.712125

- eval: E3
  run_id: minted-data-api-bang-duong-lop-E3-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dapi_bdl
  verified_at: 2026-11-30T07:47:58Z
  output: |
    ℹ duration_ms 961.712125

- eval: E4
  run_id: minted-data-api-bang-duong-lop-E4-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.dapi_bdl_pha
  verified_at: 2026-11-30T07:47:58Z
  output: |
    pha: đủ 8 ô; cây nguồn data-api/ không đổi

- eval: E5
  run_id: minted-data-api-bang-duong-lop-E5-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dapi_bdl_all
  verified_at: 2026-11-30T07:47:58Z
  output: |
    ℹ duration_ms 29026.315417

- eval: E6
  run_id: minted-data-api-bang-duong-lop-E6-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.dapi_bdl_pham_vi
  verified_at: 2026-11-30T07:47:58Z
  output: |
    pham-vi: nền 6da78b9f6; 23 tệp đổi, đều trong ranh giới; lớp chỉ khai ở route-layers.ts; README + CLAUDE.md ghi bảng lớp và ROUTE_LAYER_NOT_DECLARED; typecheck data-api thoát 0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-data-api-bang-duong-lop-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 0
  verified_at: 2026-11-30T07:47:58Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-data-api-bang-duong-lop-SUITE-lint-r3
  exit_code: 0
  verified_at: 2026-11-30T07:47:58Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-data-api-bang-duong-lop-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r3
  exit_code: 0
  verified_at: 2026-11-30T07:47:58Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-data-api-bang-duong-lop-SUITE-test_a-r3
  exit_code: 0
  verified_at: 2026-11-30T07:47:58Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-data-api-bang-duong-lop-SUITE-test_b-r3
  exit_code: 0
  verified_at: 2026-11-30T07:47:58Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-data-api-bang-duong-lop-SUITE-test_that-r3
  exit_code: 0
  verified_at: 2026-11-30T07:47:58Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-data-api-bang-duong-lop-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-11-30T07:47:58Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-data-api-bang-duong-lop-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2026-11-30T07:47:58Z

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round 2 — baseline khong do lai round nay

none — khong eval nao khong-phan-biet duoc liet ke; lenh suite xanh-ca-hai-phia la regression-guard binh thuong.

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: S4 vòng 1 trên M5 — 6/6 eval xanh nhưng bị trả lại vì ba finding trong hợp đồng. Returned to implementation.
Round 2: S4 vòng 2 — routeLayer lấy route khớp cuối, đường tĩnh chưa khai lớp cạnh /:tham-số vẫn mở. Returned to implementation.
Round 3: sáu eval và các lệnh suite xanh; routeLayer lấy lớp của route thực chạy, ca đường chồng và quét toàn bảng đường đã thêm. PASS.

### Re-pin lần 1 — 2026-11-30, do ghim lại bằng làn eval
run_id: repin-20261130T135850Z-48284
sha: 217bbeb6f54e13f22b1586498cc8aa005e4fddf5 · suites: 8 lệnh exit 0 · evals: 6/6 eval máy đạt kỳ vọng

### Re-pin lần 2 — 2026-11-30, do ghim lại bằng làn eval
run_id: repin-20261130T160530Z-93757
sha: 5e840a04fc997dfc29a530a619ad729adad27121 · suites: 8 lệnh exit 0 · evals: 6/6 eval máy đạt kỳ vọng
