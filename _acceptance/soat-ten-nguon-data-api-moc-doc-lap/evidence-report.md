---
schema_version: 2
feature_slug: soat-ten-nguon-data-api-moc-doc-lap
verdict: REJECT
failed_evals: ["E4"]
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 7f430341b1810d52d52305fd88a500cea5cccc85
human_signoff:
---

# Evidence Report: soat-ten-nguon-data-api-moc-doc-lap

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | REJECT |

Lệnh fail không gắn eval: không có. Lệnh `node _acceptance/soat-ten-nguon-data-api-moc-doc-lap/probes/pham-vi.mjs` fail và gắn với E4.

## Evidence

- eval: E1
  run_id: minted-soat-ten-nguon-data-api-moc-doc-lap-E1-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.test.pb5_db_mau
  verified_at: 2026-11-29T13:44:04Z
  output: |
    ℹ duration_ms 3422.761841

- eval: E2
  run_id: minted-soat-ten-nguon-data-api-moc-doc-lap-E2-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.test.pb5_db_mau
  verified_at: 2026-11-29T13:44:04Z
  output: |
    ℹ duration_ms 3422.761841

- eval: E3
  run_id: minted-soat-ten-nguon-data-api-moc-doc-lap-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb21_pha
  verified_at: 2026-11-29T13:44:04Z
  output: |
    pha: đủ 5 ô; cây nguồn không đổi

- eval: E4
  run_id: minted-soat-ten-nguon-data-api-moc-doc-lap-E4-r1
  exit_code: 1
  baseline: n-a
  verifier: config:executors.script.pb21_pham_vi
  verified_at: 2026-11-29T13:44:04Z
  output: |
    chieu-do: pha-tep, pha-ten, pha-them, pha-ci — bốn ô cấy đều ra đúng
    PB21 tên nguồn thật trong _acceptance/soat-ten-nguon-data-api-moc-doc-lap/s4-args-r1.json: S03
    PB21 tên nguồn thật trong _acceptance/soat-ten-nguon-data-api-moc-doc-lap/s4-args-r1.json: S01
    PB21 tên nguồn thật trong _acceptance/soat-ten-nguon-data-api-moc-doc-lap/s4-args-r1.json: S06
    pham-vi: 3 vi phạm

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-soat-ten-nguon-data-api-moc-doc-lap-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-11-29T13:44:04Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-soat-ten-nguon-data-api-moc-doc-lap-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-11-29T13:44:04Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-soat-ten-nguon-data-api-moc-doc-lap-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-11-29T13:44:04Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-soat-ten-nguon-data-api-moc-doc-lap-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-11-29T13:44:04Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-soat-ten-nguon-data-api-moc-doc-lap-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-11-29T13:44:04Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-soat-ten-nguon-data-api-moc-doc-lap-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-11-29T13:44:04Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-soat-ten-nguon-data-api-moc-doc-lap-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-11-29T13:44:04Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-soat-ten-nguon-data-api-moc-doc-lap-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-11-29T13:44:04Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đều red trên baseline (có phân biệt) hoặc là eval mới không đo được baseline (xem dưới).

Baseline khong do
- node _acceptance/soat-ten-nguon-data-api-moc-doc-lap/probes/pha.mjs: bo qua baseline: tep _acceptance/soat-ten-nguon-data-api-moc-doc-lap/probes/pha.mjs co o cay dang kiem nhung chua co o merge-base 48ec703524dabcd5718286618bdb83370613ef43 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/soat-ten-nguon-data-api-moc-doc-lap/probes/pham-vi.mjs: bo qua baseline: tep _acceptance/soat-ten-nguon-data-api-moc-doc-lap/probes/pham-vi.mjs co o cay dang kiem nhung chua co o merge-base 48ec703524dabcd5718286618bdb83370613ef43 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval nhiều lần chạy đều đồng nhất (mọi eval chạy một lần, xác định).

## Iterations

Round 1: E4 failed — probe phạm vi quét trọn tệp tạo phẩm chấm s4-args-r1.json (chưa track) và thấy tên nguồn thật S03, S01, S06; bốn ô chiều đỏ vẫn đúng. Returned to implementation.
