---
schema_version: 2
feature_slug: cg7-dot-bien-ngoai-src
verdict: REJECT
failed_evals: ["E3"]
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 9a76a8eb8643c46d136a79a7907da096776b2450
human_signoff:
---

# Evidence Report: cg7-dot-bien-ngoai-src

Vòng 2. E1 xanh, E2 mang từ vòng 1, E3 đỏ vì một ca thời gian thật của dòng chạy cloud (ngoài phạm vi sửa của hàng này).

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | test | PASS (mang từ vòng 1) |
| E3 | AC-3 | test | REJECT |

## Evidence

- eval: E1
  run_id: minted-cg7-dot-bien-ngoai-src-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cg7b_khong_ghi_src
  verified_at: 2026-12-01T11:20:17Z
  output: |
    KHỚP: bản hiện tại không ghi vào app/src, app/tests; bản trước sửa bị bắt

- eval: E2
  run_id: minted-cg7-dot-bien-ngoai-src-E2-r1
  exit_code: 0
  verifier: config:executors.test.cg7_app
  verified_at: 2026-12-01T10:47:00Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E3
  run_id: r2-l2-1-20261201112017
  exit_code: 1
  baseline: red
  verifier: config:executors.suite.app_ui
  verified_at: 2026-12-01T11:20:17Z
  output: |
    ℹ tests 1377
    ℹ pass 1364
    ℹ fail 1
    ℹ skipped 12
    Ca đỏ duy nhất: tests/dong-chay-cloud.test.tsx — DC-AC-1 thời gian thật, 600 trên DB local thật trong giao dịch ROLLBACK: "600 chạy 42.0 giây > 30" (AssertionError).
    Các ca compare-saved và can-gia-tot-invest nằm trong 1364 ca xanh.

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: r2-l2-1-20261201112017
  exit_code: 1
  verified_at: 2026-12-01T11:20:17Z
  ghi chú: lệnh này không gắn eval nào ngoài E3; xem khối E3.

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-cg7-dot-bien-ngoai-src-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-01T11:20:17Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-cg7-dot-bien-ngoai-src-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-01T11:20:17Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-cg7-dot-bien-ngoai-src-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-01T11:20:17Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-cg7-dot-bien-ngoai-src-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-01T11:20:17Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-cg7-dot-bien-ngoai-src-SUITE-test_that-r2
  exit_code: 0
  verified_at: 2026-12-01T11:20:17Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-cg7-dot-bien-ngoai-src-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-01T11:20:17Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-cg7-dot-bien-ngoai-src-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-01T11:20:17Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — moi eval feature deu red tren baseline (co phan biet), tru E1 la eval moi khong do duoc baseline (xem duoi).

Baseline khong do
- node _acceptance/cg7-dot-bien-ngoai-src/probes/khong-ghi-src.mjs: bo qua baseline: tep _acceptance/cg7-dot-bien-ngoai-src/probes/khong-ghi-src.mjs co o cay dang kiem nhung chua co o merge-base d8cd6079df05c1dbe9e50a287398493a415bf48c — eval moi, chay tren code cu khong phan biet gi

Lệnh fail không gắn eval: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test' (gắn E3, đã nêu ở trên).

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: bị REJECT — E1 chỉ đếm đường lạ không ẩn; đã sửa, ghi run-log và báo cáo vòng 1.
Round 2: E3 failed — ca thời gian thật DC-AC-1 của dong-chay-cloud (600 chạy 42.0 giây, trần 30 giây) đỏ trên DB local; E1 xanh, E2 mang từ vòng 1. Returned to implementation.
