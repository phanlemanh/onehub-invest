---
schema_version: 2
feature_slug: canh-bao-day-toi-nguoi
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 0085a7b64f6f80d7b9c4490c045f389913b7a006
human_signoff: Mạnh 2026-12-01
---

# Evidence Report: canh-bao-day-toi-nguoi

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | script | PASS |
| E9 | AC-9 | test | PASS |
| E10 | AC-10 | test | PASS |
| E11 | AC-9 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-canh-bao-day-toi-nguoi-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh1_dieu_kien
  verified_at: 2026-12-01T03:49:49Z
  output: |
    cmd: node --test --test-name-pattern 'VH1-AC-1 ' scripts/canh-bao-day.test.mjs
    ℹ duration_ms 53.035417
    __EXIT=0

- eval: E2
  run_id: minted-canh-bao-day-toi-nguoi-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh1_khu_trung
  verified_at: 2026-12-01T03:49:49Z
  output: |
    cmd: node --test --test-name-pattern 'VH1-AC-2 ' scripts/canh-bao-day.test.mjs
    ℹ duration_ms 808.846375
    __EXIT=0

- eval: E3
  run_id: minted-canh-bao-day-toi-nguoi-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh1_vong_doi
  verified_at: 2026-12-01T03:49:49Z
  output: |
    cmd: node --test --test-name-pattern 'VH1-AC-3 ' scripts/canh-bao-day.test.mjs
    ℹ duration_ms 47.191542
    __EXIT=0

- eval: E4
  run_id: minted-canh-bao-day-toi-nguoi-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh1_noi_dung
  verified_at: 2026-12-01T03:49:49Z
  output: |
    cmd: node --test --test-name-pattern 'VH1-AC-4 ' scripts/canh-bao-day.test.mjs
    ℹ duration_ms 104.4195
    __EXIT=0

- eval: E5
  run_id: minted-canh-bao-day-toi-nguoi-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh1_soat_tang_a
  verified_at: 2026-12-01T03:49:49Z
  output: |
    cmd: node --test --test-name-pattern 'VH1-AC-5 ' scripts/canh-bao-day.test.mjs
    ℹ duration_ms 1161.896083
    __EXIT=0

- eval: E6
  run_id: minted-canh-bao-day-toi-nguoi-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh1_auth_fail
  verified_at: 2026-12-01T03:49:49Z
  output: |
    cmd: node --test --test-name-pattern 'VH1-AC-6 ' scripts/canh-bao-day.test.mjs
    ℹ duration_ms 501.577583
    __EXIT=0

- eval: E7
  run_id: minted-canh-bao-day-toi-nguoi-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.vh1_su_co_1311
  verified_at: 2026-12-01T03:49:49Z
  output: |
    cmd: node scripts/canh-bao-day/acceptance.mjs su-co-1311
    KẾT: đạt
    __EXIT=0

- eval: E8
  run_id: minted-canh-bao-day-toi-nguoi-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.vh1_tuan_khoe
  verified_at: 2026-12-01T03:49:49Z
  output: |
    cmd: node scripts/canh-bao-day/acceptance.mjs tuan-khoe
    KẾT: đạt
    __EXIT=0

- eval: E9
  run_id: minted-canh-bao-day-toi-nguoi-E9-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh1_kenh
  verified_at: 2026-12-01T03:49:49Z
  output: |
    cmd: node --test --test-name-pattern 'VH1-AC-9 ' scripts/canh-bao-day.test.mjs
    ℹ duration_ms 386.152166
    __EXIT=0

- eval: E10
  run_id: minted-canh-bao-day-toi-nguoi-E10-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh1_hong_khong_im
  verified_at: 2026-12-01T03:49:49Z
  output: |
    cmd: node --test --test-name-pattern 'VH1-AC-10 ' scripts/canh-bao-day.test.mjs
    ℹ duration_ms 2896.789542
    __EXIT=0

- eval: E11
  run_id: r2-l11-1-20261201034949
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-01T03:49:49Z
  output: |
    cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
    ℹ duration_ms 3647864.643458
    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-canh-bao-day-toi-nguoi-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-01T03:49:49Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-canh-bao-day-toi-nguoi-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-01T03:49:49Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-canh-bao-day-toi-nguoi-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-01T03:49:49Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-canh-bao-day-toi-nguoi-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-01T03:49:49Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-canh-bao-day-toi-nguoi-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-01T03:49:49Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-canh-bao-day-toi-nguoi-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-01T03:49:49Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-canh-bao-day-toi-nguoi-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-01T03:49:49Z

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round 1 — baseline khong do lai round nay

Eval khong-phan-biet: none. Lenh suite xanh o ca hai phia la regression-guard binh thuong, khong liet ke.

## Variance

none — moi eval chay mot lan, deterministic, ket qua dong nhat.

## Iterations

Round 1: da chay, findings ngoai hop dong duoc ghi o review-findings.md; chi tiet xem round cu.
Round 2: E1–E11 va bay lenh suite deu xanh tren verified_commit; evals.yaml khong doi nen baseline carried tu round 1.

### Re-pin lần 1 — 2026-12-03, do hoá cũ do lấy main tới 9757f811d
run_id: repin-20261203T001114Z-54906
sha: 0085a7b64f6f80d7b9c4490c045f389913b7a006 · suites: 8 lệnh exit 0 · evals: 11/11 eval máy đạt kỳ vọng
