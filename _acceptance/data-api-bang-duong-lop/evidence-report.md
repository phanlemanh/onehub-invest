---
schema_version: 2
feature_slug: data-api-bang-duong-lop
verdict: REJECT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 29c71fb596039131797fd230fd2433682360585b
human_signoff:
---

# Evidence Report: data-api-bang-duong-lop

Vòng 1. Sáu eval của hợp đồng đều xanh trên máy. Verdict REJECT vì một lệnh suite hồi quy không gắn eval nào (app_ui, `cd app && npm test`) trả mã thoát khác 0: ca `SD-AC-6 chip Căn giá tốt có số tin người bán` (tests/sellers-chip.test.tsx) hết hạn 180000ms. Lệnh này không gắn eval nào, nên `failed_evals` để trống.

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
  run_id: minted-data-api-bang-duong-lop-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dapi_bdl
  verified_at: 2026-11-29T08:12:33Z
  output: |
    bash db/db-thu.sh oneinvest_suite_dapi_bdl --chay sh -c 'cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/bang-duong-lop.test.ts'
    ℹ duration_ms 1249.836584

- eval: E2
  run_id: minted-data-api-bang-duong-lop-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dapi_bdl
  verified_at: 2026-11-29T08:12:33Z
  output: |
    cùng lệnh với E1 (một lượt chạy bao ba eval E1, E2, E3)
    ℹ duration_ms 1249.836584

- eval: E3
  run_id: minted-data-api-bang-duong-lop-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dapi_bdl
  verified_at: 2026-11-29T08:12:33Z
  output: |
    cùng lệnh với E1 (một lượt chạy bao ba eval E1, E2, E3)
    ℹ duration_ms 1249.836584

- eval: E4
  run_id: minted-data-api-bang-duong-lop-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.dapi_bdl_pha
  verified_at: 2026-11-29T08:12:33Z
  output: |
    node _acceptance/data-api-bang-duong-lop/probes/pha.mjs
    pha: đủ 8 ô; cây nguồn data-api/ không đổi

- eval: E5
  run_id: minted-data-api-bang-duong-lop-E5-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.test.dapi_bdl_all
  verified_at: 2026-11-29T08:12:33Z
  output: |
    bash db/db-thu.sh oneinvest_suite_dapi_bdlall --chay sh -c 'cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/*.test.ts'
    ℹ duration_ms 29133.308209

- eval: E6
  run_id: minted-data-api-bang-duong-lop-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.dapi_bdl_pham_vi
  verified_at: 2026-11-29T08:12:33Z
  output: |
    node _acceptance/data-api-bang-duong-lop/probes/pham-vi.mjs
    pham-vi: nền 6da78b9f6; 20 tệp đổi, đều trong ranh giới; lớp chỉ khai ở route-layers.ts; README + CLAUDE.md ghi bảng lớp và ROUTE_LAYER_NOT_DECLARED; typecheck data-api thoát 0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-data-api-bang-duong-lop-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-11-29T08:12:33Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-data-api-bang-duong-lop-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-11-29T08:12:33Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-data-api-bang-duong-lop-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 1
  verified_at: 2026-11-29T08:12:33Z
  output: |
    ℹ tests 1333 · pass 1323 · fail 0 · cancelled 1 · skipped 9
    ca bị hủy: tests/sellers-chip.test.tsx, «SD-AC-6 chip Căn giá tốt có số tin người bán», báo 'test timed out after 180000ms'

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-data-api-bang-duong-lop-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-11-29T08:12:33Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-data-api-bang-duong-lop-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-11-29T08:12:33Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-data-api-bang-duong-lop-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-11-29T08:12:33Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-data-api-bang-duong-lop-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-11-29T08:12:33Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-data-api-bang-duong-lop-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-11-29T08:12:33Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — không eval nào xanh trên cả hai phía của baseline; E5 đỏ trên baseline (có phân biệt), các eval còn lại không đo được baseline.

Lệnh fail không gắn eval: `node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'` (không gắn eval nào). Chỉ một ca hết hạn chờ 180000ms (sellers-chip, SD-AC-6); các ca còn lại của app đều xanh. Ca này nằm ở app/, chưa thấy dính tới data-api; cần người xác định đây là ca chậm của máy hay lỗi thật rồi chạy lại.

Baseline không đo:
- bash db/db-thu.sh oneinvest_suite_dapi_bdl --chay sh -c 'cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/bang-duong-lop.test.ts': bo qua baseline: tep data-api/test/bang-duong-lop.test.ts co o cay dang kiem nhung chua co o merge-base 6da78b9f68a2f51fa06a5c1181cefa16f707edf3 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/data-api-bang-duong-lop/probes/pha.mjs: bo qua baseline: tep _acceptance/data-api-bang-duong-lop/probes/pha.mjs co o cay dang kiem nhung chua co o merge-base 6da78b9f68a2f51fa06a5c1181cefa16f707edf3 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/data-api-bang-duong-lop/probes/pham-vi.mjs: bo qua baseline: tep _acceptance/data-api-bang-duong-lop/probes/pham-vi.mjs co o cay dang kiem nhung chua co o merge-base 6da78b9f68a2f51fa06a5c1181cefa16f707edf3 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval chạy một lượt, xác định.

## Iterations

Round 1: sáu eval của hợp đồng xanh; lệnh suite app_ui (npm test của app) hết hạn ở một ca sellers-chip nên REJECT. Trả lại để xác định ca chậm hay lỗi thật rồi chạy lại.
