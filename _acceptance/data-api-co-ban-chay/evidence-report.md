---
schema_version: 2
feature_slug: data-api-co-ban-chay
verdict: REJECT
failed_evals: []
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: dcebbbd1976c78e49912cdbf202bbbb01708bc56
human_signoff:
---

# Evidence Report: data-api-co-ban-chay

Vòng 2. Năm eval máy đều xanh. Verdict REJECT vì một lệnh suite hồi quy đỏ và không gắn eval nào: `node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'` (xem mục Lệnh suite).

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |

không chạy theo hồ sơ: E6, E7

## Evidence

- eval: E1
  run_id: minted-data-api-co-ban-chay-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.dapi_vercel
  verified_at: 2026-12-08T11:04:13Z
  output: |
    kiem-vercel-build: đủ 8 ô (goc, goc-phuc-vu, do-phien-ban, do-cau-hinh, do-mo, do-runtime, do-framework, do-loi-vao)

- eval: E2
  run_id: minted-data-api-co-ban-chay-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.dapi_vercel
  verified_at: 2026-12-08T11:04:13Z
  output: |
    kiem-vercel-build: đủ 8 ô (goc, goc-phuc-vu, do-phien-ban, do-cau-hinh, do-mo, do-runtime, do-framework, do-loi-vao)

- eval: E3
  run_id: minted-data-api-co-ban-chay-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.dapi_vercel
  verified_at: 2026-12-08T11:04:13Z
  output: |
    kiem-vercel-build: đủ 8 ô (goc, goc-phuc-vu, do-phien-ban, do-cau-hinh, do-mo, do-runtime, do-framework, do-loi-vao)

- eval: E4
  run_id: minted-data-api-co-ban-chay-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.dapi_vercel
  verified_at: 2026-12-08T11:04:13Z
  output: |
    kiem-vercel-build: đủ 8 ô (goc, goc-phuc-vu, do-phien-ban, do-cau-hinh, do-mo, do-runtime, do-framework, do-loi-vao)

- eval: E5
  run_id: minted-data-api-co-ban-chay-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.dapi_cbc_pham_vi
  verified_at: 2026-12-08T11:04:13Z
  output: |
    pham-vi: đủ 9 ô

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-data-api-co-ban-chay-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 1
  verified_at: 2026-12-08T11:04:13Z

  Ghi chú: 432 test, 430 qua, 1 đỏ, 1 bỏ qua. Ca đỏ: tests/ghi-tam.test.ts, «E8 AC-8 loại hình ghi tạm không làm căn lên B3; lô đạt thì lên; bậc tin không đổi», lỗi khẳng định «AC-8 lô đạt mà căn không lên B3» (tests/ghi-tam.test.ts:379). Lệnh không gắn eval nào của hợp đồng này.

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-data-api-co-ban-chay-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-08T11:04:13Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-data-api-co-ban-chay-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-08T11:04:13Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-data-api-co-ban-chay-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-08T11:04:13Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-data-api-co-ban-chay-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-08T11:04:13Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-data-api-co-ban-chay-SUITE-test_that-r2
  exit_code: 0
  verified_at: 2026-12-08T11:04:13Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-data-api-co-ban-chay-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-08T11:04:13Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-data-api-co-ban-chay-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-08T11:04:13Z

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round 1 — baseline khong do lai round nay

none — không có eval nào được đánh dấu không-phân-biệt.

## Variance

none — mọi eval chạy một lần, kết quả đồng nhất.

## Iterations

Round 1: đã chạy ở vòng trước, kết quả xem lịch sử run-log.
Round 2: năm eval máy E1–E5 xanh; lệnh suite agent đỏ ở tests/ghi-tam.test.ts (E8 AC-8), không gắn eval nào. Trả về triển khai. Giờ xác minh ghi ở mức ngày, máy không ghi được giờ chính xác.
