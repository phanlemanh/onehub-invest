---
schema_version: 2
feature_slug: cg7-dot-bien-ngoai-src
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 203e5e4bbd00145acad33e716a462261aa63db77
human_signoff:
---

# Evidence Report: cg7-dot-bien-ngoai-src

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |

## Evidence

- eval: E1
  run_id: r5-l1-1-20261202101001
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cg7b_khong_ghi_src
  verified_at: 2026-12-02T10:10:01Z
  output: |
    KHỚP: bản hiện tại không ghi vào app/src, app/tests; bản trước sửa bị bắt

- eval: E2
  run_id: minted-cg7-dot-bien-ngoai-src-E2-r5
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.cg7_app
  verified_at: 2026-12-02T10:10:01Z
  output: |
    lệnh: cd app && bash ../db/db-thu.sh oneinvest_suite_cg7 --chay node --import tsx --test --test-concurrency=1 tests/can-gia-tot-invest.test.tsx
    ℹ duration_ms 7554.818084

- eval: E3
  run_id: minted-cg7-dot-bien-ngoai-src-E3-r5
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.app_ui
  verified_at: 2026-12-02T10:10:01Z
  output: |
    lệnh: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
    ℹ duration_ms 614340.59025

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-cg7-dot-bien-ngoai-src-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r5
  exit_code: 0
  verified_at: 2026-12-02T10:10:01Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-cg7-dot-bien-ngoai-src-SUITE-lint-r5
  exit_code: 0
  verified_at: 2026-12-02T10:10:01Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-cg7-dot-bien-ngoai-src-SUITE-test_a-r5
  exit_code: 0
  verified_at: 2026-12-02T10:10:01Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-cg7-dot-bien-ngoai-src-SUITE-test_b-r5
  exit_code: 0
  verified_at: 2026-12-02T10:10:01Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-cg7-dot-bien-ngoai-src-SUITE-test_that-r5
  exit_code: 0
  verified_at: 2026-12-02T10:10:01Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-cg7-dot-bien-ngoai-src-SUITE-test_lint_rules-r5
  exit_code: 0
  verified_at: 2026-12-02T10:10:01Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-cg7-dot-bien-ngoai-src-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r5
  exit_code: 0
  verified_at: 2026-12-02T10:10:01Z

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round 2 — baseline khong do lai round nay (evals.yaml khong doi tu lan baseline cuoi). Field baseline cua tung block la n-a.

Eval khong-phan-biet: none. Lenh suite xanh o ca hai phia la regression-guard binh thuong, khong liet ke.

## Variance

none — moi eval deterministic (runs: 1), khong eval nao co pass_rate lech.

## Iterations

Round 5: E1, E2, E3 deu PASS, cac lenh suite xanh; khong eval nao fail. Lich su cac round truoc nam trong run-log.jsonl cua hop dong.
