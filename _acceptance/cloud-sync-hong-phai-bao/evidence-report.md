---
schema_version: 2
feature_slug: cloud-sync-hong-phai-bao
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 2424898e0a2124b22505963c665ae4540e6d0f0d
human_signoff: Mạnh 2026-12-21
---

# Evidence Report: cloud-sync-hong-phai-bao

lệnh eval chạy với môi trường của phiên chấm — kho chưa khai feature_loop.eval_blank_env

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | test | PASS |
| E8 | AC-8 | test | PASS |
| E9 | AC-9 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-cloud-sync-hong-phai-bao-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: scripts/cloud-sync-hong.test.mjs
  verified_at: 2026-12-21T06:58:37Z
  output: |
    lệnh: node --test --test-name-pattern '^HT27-AC-1 ' scripts/cloud-sync-hong.test.mjs
    ℹ duration_ms 65.585917

- eval: E2
  run_id: minted-cloud-sync-hong-phai-bao-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: scripts/cloud-sync-hong.test.mjs
  verified_at: 2026-12-21T06:58:37Z
  output: |
    lệnh: node --test --test-name-pattern '^HT27-AC-2 ' scripts/cloud-sync-hong.test.mjs
    ℹ duration_ms 79.8565

- eval: E3
  run_id: minted-cloud-sync-hong-phai-bao-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: scripts/cloud-sync-hong.test.mjs
  verified_at: 2026-12-21T06:58:37Z
  output: |
    lệnh: node --test --test-name-pattern '^HT27-AC-3 ' scripts/cloud-sync-hong.test.mjs
    ℹ duration_ms 322.970083

- eval: E4
  run_id: minted-cloud-sync-hong-phai-bao-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: scripts/cloud-sync-hong.test.mjs
  verified_at: 2026-12-21T06:58:37Z
  output: |
    lệnh: node --test --test-name-pattern '^HT27-AC-4 ' scripts/cloud-sync-hong.test.mjs
    ℹ duration_ms 62.3875

- eval: E5
  run_id: minted-cloud-sync-hong-phai-bao-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: scripts/cloud-sync-hong.test.mjs
  verified_at: 2026-12-21T06:58:37Z
  output: |
    lệnh: node --test --test-name-pattern '^HT27-AC-5 ' scripts/cloud-sync-hong.test.mjs
    ℹ duration_ms 59.113042

- eval: E6
  run_id: minted-cloud-sync-hong-phai-bao-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: scripts/cloud-sync-hong.test.mjs
  verified_at: 2026-12-21T06:58:37Z
  output: |
    lệnh: node --test --test-name-pattern '^HT27-AC-6 ' scripts/cloud-sync-hong.test.mjs
    ℹ duration_ms 206.188375

- eval: E7
  run_id: minted-cloud-sync-hong-phai-bao-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-21T06:58:37Z
  output: |
    lệnh: bash db/db-thu.sh oneinvest_suite_ht27 --chay node _acceptance/cloud-sync-hong-phai-bao/rang/cli-db.mjs
    may-phu-xuat-xu: M5 phu

- eval: E8
  run_id: minted-cloud-sync-hong-phai-bao-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: scripts/cloud-sync-hong.test.mjs
  verified_at: 2026-12-21T06:58:37Z
  output: |
    lệnh: node --test --test-name-pattern '^HT27-AC-8 ' scripts/cloud-sync-hong.test.mjs
    ℹ duration_ms 6693.447291

- eval: E9
  run_id: minted-cloud-sync-hong-phai-bao-E9-r2
  exit_code: 0
  baseline: n-a
  verifier: scripts/cloud-sync-hong.test.mjs
  verified_at: 2026-12-21T06:58:37Z
  output: |
    lệnh: node --test --test-name-pattern '^HT27-AC-9 ' scripts/cloud-sync-hong.test.mjs && node _acceptance/cloud-sync-hong-phai-bao/rang/log-that.mjs
    HT27-AC-9b: đạt

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-cloud-sync-hong-phai-bao-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-21T06:58:37Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-cloud-sync-hong-phai-bao-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-21T06:58:37Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-cloud-sync-hong-phai-bao-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-21T06:58:37Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-cloud-sync-hong-phai-bao-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-21T06:58:37Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-cloud-sync-hong-phai-bao-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-21T06:58:37Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-cloud-sync-hong-phai-bao-SUITE-test_that-r2
  exit_code: 0
  verified_at: 2026-12-21T06:58:37Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-cloud-sync-hong-phai-bao-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-21T06:58:37Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-cloud-sync-hong-phai-bao-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-21T06:58:37Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-cloud-sync-hong-phai-bao-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2026-12-21T06:58:37Z

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round 2 — baseline khong do lai round nay (evals.yaml khong doi tu lan baseline cuoi). Field baseline cua tung eval ghi n-a. Khong co eval khong-phan-biet nao duoc liet ke; lenh suite xanh o ca hai phia la regression-guard binh thuong.

## Variance

none — moi eval chay mot lan, xac dinh (deterministic), khong eval nao co pass_rate lech.

Judge panels: khong co eval judgment nao trong round nay, nen khong co panel de xuat va khong co muc nao cho human_override.

## Iterations

Round 1: lich su round truoc nam trong run-log.jsonl va review-findings.md cua hang.
Round 2: E1 den E9 va moi lenh suite deu dat tren commit 2424898e0a2124b22505963c665ae4540e6d0f0d.
