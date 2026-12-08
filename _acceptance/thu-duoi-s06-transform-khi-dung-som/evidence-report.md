---
schema_version: 2
feature_slug: thu-duoi-s06-transform-khi-dung-som
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 8cbaa5661cc4fb2e7dffddbe565df398fd1d7ae6
human_signoff: Mạnh 2026-12-08
---

# Evidence Report: thu-duoi-s06-transform-khi-dung-som

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-thu-duoi-s06-transform-khi-dung-som-E1-r2
  exit_code: 0
  baseline: green
  verifier: config:executors.test.zc30_test
  verified_at: 2026-12-08T07:59:51Z
  output: |
    ℹ duration_ms 68313.479

- eval: E2
  run_id: minted-thu-duoi-s06-transform-khi-dung-som-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.zc30_dot_bien
  verified_at: 2026-12-08T07:59:51Z
  output: |
    DOT-BIEN-ZC30 OK

- eval: E3
  run_id: minted-thu-duoi-s06-transform-khi-dung-som-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.zc30_pham_vi
  verified_at: 2026-12-08T07:59:51Z
  output: |
    PHAM-VI-ZC30 OK

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-thu-duoi-s06-transform-khi-dung-som-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-08T07:59:51Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-thu-duoi-s06-transform-khi-dung-som-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-08T07:59:51Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-thu-duoi-s06-transform-khi-dung-som-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-08T07:59:51Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-thu-duoi-s06-transform-khi-dung-som-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-08T07:59:51Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-thu-duoi-s06-transform-khi-dung-som-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-08T07:59:51Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-thu-duoi-s06-transform-khi-dung-som-SUITE-test_that-r2
  exit_code: 0
  verified_at: 2026-12-08T07:59:51Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-thu-duoi-s06-transform-khi-dung-som-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-08T07:59:51Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-thu-duoi-s06-transform-khi-dung-som-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-08T07:59:51Z

## Known limits

## Ngoài hợp đồng

## Analyst

Eval không phân biệt (xanh ở cả HEAD lẫn baseline):
- node --test scripts/thu-duoi-s06.test.mjs (E1): xanh trên cả code cũ lẫn mới, nên cần viết lại để khẳng định hành vi mới hoặc xác nhận là regression-guard có chủ ý.

Baseline khong do:
- node _acceptance/thu-duoi-s06-transform-khi-dung-som/probes/dot-bien.mjs: bo qua baseline: tep _acceptance/thu-duoi-s06-transform-khi-dung-som/probes/dot-bien.mjs co o cay dang kiem nhung chua co o merge-base b53155a3bf4163f9a25d9ab8dd1410fa7aed1950 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/thu-duoi-s06-transform-khi-dung-som/probes/pham-vi.mjs: bo qua baseline: tep _acceptance/thu-duoi-s06-transform-khi-dung-som/probes/pham-vi.mjs co o cay dang kiem nhung chua co o merge-base b53155a3bf4163f9a25d9ab8dd1410fa7aed1950 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: E3 failed (đầu dò so với gốc cố định nên đếm cả tệp của main; phép soát trap đọc nhầm dòng trap EXIT); các suite agent, app_ui, pipeline_a cũng đỏ. Returned to implementation.
Round 2: E1, E2, E3 và mọi lệnh suite xanh; verdict PASS. Mốc verified_at lấy từ run-log (mốc gần nhất đọc được ở vòng 1), không phải giờ riêng của vòng 2.

