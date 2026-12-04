---
schema_version: 2
feature_slug: soat-ten-nguon-data-api-moc-doc-lap
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 02272c045665d803c7521cd36b016e626e47dedb
human_signoff: Mạnh 2026-11-30
---

# Evidence Report: soat-ten-nguon-data-api-moc-doc-lap

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-soat-ten-nguon-data-api-moc-doc-lap-E1-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb5_db_mau
  verified_at: 2026-11-29T15:34:33Z
  output: |
    ℹ duration_ms 4850.93024
    __EXIT=0

- eval: E2
  run_id: minted-soat-ten-nguon-data-api-moc-doc-lap-E2-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb5_db_mau
  verified_at: 2026-11-29T15:34:33Z
  output: |
    ℹ duration_ms 4850.93024
    __EXIT=0

- eval: E3
  run_id: minted-soat-ten-nguon-data-api-moc-doc-lap-E3-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb21_pha
  verified_at: 2026-11-29T15:34:33Z
  output: |
    pha: đủ 5 ô; cây nguồn không đổi
    __EXIT=0

- eval: E4
  run_id: minted-soat-ten-nguon-data-api-moc-doc-lap-E4-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb21_pham_vi
  verified_at: 2026-11-29T15:34:33Z
  output: |
    pham-vi: nền 48ec70352; 21 tệp đổi, đều trong ranh giới; khoá config chỉ pb21*; PB5-AC-1..3 xanh không DB (pass 12); 15 tệp đổi 0 chuỗi tên nguồn thật; CI job scripts có PostGIS :5433, chạy scripts/*.test.mjs, ...
    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-soat-ten-nguon-data-api-moc-doc-lap-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 0
  verified_at: 2026-11-29T15:34:33Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-soat-ten-nguon-data-api-moc-doc-lap-SUITE-lint-r3
  exit_code: 0
  verified_at: 2026-11-29T15:34:33Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-soat-ten-nguon-data-api-moc-doc-lap-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r3
  exit_code: 0
  verified_at: 2026-11-29T15:34:33Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-soat-ten-nguon-data-api-moc-doc-lap-SUITE-test_a-r3
  exit_code: 0
  verified_at: 2026-11-29T15:34:33Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-soat-ten-nguon-data-api-moc-doc-lap-SUITE-test_b-r3
  exit_code: 0
  verified_at: 2026-11-29T15:34:33Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-soat-ten-nguon-data-api-moc-doc-lap-SUITE-test_that-r3
  exit_code: 0
  verified_at: 2026-11-29T15:34:33Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-soat-ten-nguon-data-api-moc-doc-lap-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-11-29T15:34:33Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-soat-ten-nguon-data-api-moc-doc-lap-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2026-11-29T15:34:33Z

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round 1 — baseline khong do lai round nay.

Eval khong-phan-biet: none (khong eval nao duoc liet ke).

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: E4 do — probe pham-vi bat loi o chieu pham vi. Returned to implementation.
Round 2: E3 do — o cay nguon cua probe pha, hai finding trong hop dong AC-4. Returned to implementation.
Round 3: E1, E2, E3, E4 deu xanh; probe pham-vi loai tao pham cham khoi tap quet ten nguon (xem review-findings.md).

### Re-pin lần 1 — 2026-11-30, do Ghim lại sau chữ ký Gate 2 (Mạnh 22:28:43Z, Known limits cho ba finding AC-4c) trên đỉnh 02272c04 sau gộp main c308f1276 (đã có PL44)
run_id: repin-20261130T001508Z-96144
sha: 02272c045665d803c7521cd36b016e626e47dedb · suites: 8 lệnh exit 0 · evals: 4/4 eval máy đạt kỳ vọng
