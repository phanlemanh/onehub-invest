---
schema_version: 2
feature_slug: data-api-truong-vi-tri
verdict: REJECT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 110cc5d3d24c03fdbf9756d3a8fb1acb2801c69d
human_signoff:
---

# Evidence Report: data-api-truong-vi-tri

Round 1. Tám eval của hợp đồng đều xanh, nhưng một lệnh suite hồi quy không gắn eval (pipeline_b) đỏ nên verdict tổng là REJECT. Lệnh đỏ: `node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'`. Ca đỏ là VL-AC-5 trong `pipeline/scripts/vocab-lint.test.mjs`: bộ kiểm kê chỉ ra một chỗ viết tay ngoài sổ ở `data-api/src/routes/listings.ts:51` (assertion_field với các khoá latitude, longitude, block_raw, floor_raw, street_raw, stories, frontage_length). Cây này đã thêm cột mới vào route nhưng không đăng ký vào sổ ngoại lệ mà vocab-lint ghim.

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
  run_id: minted-data-api-truong-vi-tri-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dapi_tvt
  verified_at: 2026-12-01T20:50:39Z
  output: |
    ℹ duration_ms 1434.966042

- eval: E2
  run_id: minted-data-api-truong-vi-tri-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dapi_tvt
  verified_at: 2026-12-01T20:50:39Z
  output: |
    ℹ duration_ms 1434.966042

- eval: E3
  run_id: minted-data-api-truong-vi-tri-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dapi_tvt
  verified_at: 2026-12-01T20:50:39Z
  output: |
    ℹ duration_ms 1434.966042

- eval: E4
  run_id: minted-data-api-truong-vi-tri-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dapi_tvt
  verified_at: 2026-12-01T20:50:39Z
  output: |
    ℹ duration_ms 1434.966042

- eval: E5
  run_id: minted-data-api-truong-vi-tri-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dapi_tvt
  verified_at: 2026-12-01T20:50:39Z
  output: |
    ℹ duration_ms 1434.966042

- eval: E6
  run_id: minted-data-api-truong-vi-tri-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.dapi_tvt_so_that
  verified_at: 2026-12-01T20:50:39Z
  output: |
    SO THAT PASS

- eval: E7
  run_id: minted-data-api-truong-vi-tri-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dapi_tvt_all
  verified_at: 2026-12-01T20:50:39Z
  output: |
    ℹ duration_ms 599573.145125

- eval: E8
  run_id: minted-data-api-truong-vi-tri-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.dapi_tvt_pham_vi
  verified_at: 2026-12-01T20:50:39Z
  output: |
    PHAM VI PASS

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-data-api-truong-vi-tri-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-01T20:50:39Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-data-api-truong-vi-tri-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-01T20:50:39Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-data-api-truong-vi-tri-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-01T20:50:39Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-data-api-truong-vi-tri-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-01T20:50:39Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-data-api-truong-vi-tri-SUITE-test_b-r1
  exit_code: 1
  verified_at: 2026-12-01T20:50:39Z
  output: |
    ℹ tests 911 · pass 908 · fail 1 · skipped 2
    ✖ VL-AC-5 ma trận kiểm kê: sáu tệp đọc hằng sinh, tập ngoại lệ đúng bản ghim
    cây thật còn chỗ viết tay ngoài sổ: data-api/src/routes/listings.ts:51 · assertion_field · latitude,longitude,block_raw,floor_raw,street_raw,stories,frontage_length

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-data-api-truong-vi-tri-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-01T20:50:39Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-data-api-truong-vi-tri-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-01T20:50:39Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-data-api-truong-vi-tri-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-01T20:50:39Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đo được đều đỏ trên baseline (có phân biệt); bốn eval không đo được baseline nêu dưới đây.

Lệnh suite pipeline_b đỏ nhưng không gắn eval nào: nguyên nhân là mã mới ở `data-api/src/routes/listings.ts:51` chưa vào sổ ngoại lệ của vocab-lint (VL-AC-5). Cần sửa mã hoặc sổ ghim rồi chạy lại vòng sau.

Baseline không đo
- bash db/db-thu.sh oneinvest_suite_dapi_tvt --chay sh -c 'cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/truong-vi-tri.test.ts': bo qua baseline: tep data-api/test/truong-vi-tri.test.ts co o cay dang kiem nhung chua co o merge-base e3c375bc752c366723d049c58f5af2adea17023a — eval moi, chay tren code cu khong phan biet gi
- DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest_may_thu TSX_TSCONFIG_PATH=data-api/tsconfig.json node --import ./data-api/node_modules/tsx/dist/esm/index.mjs _acceptance/data-api-truong-vi-tri/probes/so-that.mts: bo qua baseline: tep _acceptance/data-api-truong-vi-tri/probes/so-that.mts co o cay dang kiem nhung chua co o merge-base e3c375bc752c366723d049c58f5af2adea17023a — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_dapi_tvtall --chay sh -c 'cd data-api && npm run typecheck && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/*.test.ts': baseline vuot tran 180 giay/lenh — da dung ca cay tien trinh; BLOCKED ha tang, khong phai ket qua cua code cu
- node _acceptance/data-api-truong-vi-tri/probes/pham-vi.mjs: bo qua baseline: tep _acceptance/data-api-truong-vi-tri/probes/pham-vi.mjs co o cay dang kiem nhung chua co o merge-base e3c375bc752c366723d049c58f5af2adea17023a — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval chạy một lần, xác định, không có phương sai.

## Iterations

Round 1: tám eval E1–E8 xanh; lệnh suite pipeline_b đỏ ở ca VL-AC-5 của vocab-lint (data-api/src/routes/listings.ts:51 chưa vào sổ ngoại lệ), không gắn eval. Trả về triển khai.
