---
schema_version: 2
feature_slug: ca-thu-s06-khong-truot-thoi-diem
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: c7891e3a2e06e6455f4fce3d32bf2d74b310b6a6
human_signoff:
---

# Evidence Report: ca-thu-s06-khong-truot-thoi-diem

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-3 | script | PASS |
| E5 | AC-4 | script | PASS |
| E6 | AC-4 | test | PASS |
| E7 | AC-4 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-ca-thu-s06-khong-truot-thoi-diem-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ca-thu-s06-khong-truot-thoi-diem/probes/ca.sh
  verified_at: 2026-12-21T22:21:51Z
  output: |
    CA OK 2/2

- eval: E2
  run_id: minted-ca-thu-s06-khong-truot-thoi-diem-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ca-thu-s06-khong-truot-thoi-diem/probes/ca.sh
  verified_at: 2026-12-21T22:21:51Z
  output: |
    CA OK 3/3

- eval: E3
  run_id: minted-ca-thu-s06-khong-truot-thoi-diem-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ca-thu-s06-khong-truot-thoi-diem/probes/ca.sh
  verified_at: 2026-12-21T22:21:51Z
  output: |
    CA OK 5/5

- eval: E4
  run_id: minted-ca-thu-s06-khong-truot-thoi-diem-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ca-thu-s06-khong-truot-thoi-diem/probes/ghim-chu.sh
  verified_at: 2026-12-21T22:21:51Z
  output: |
    GHIM CHU OK

- eval: E5
  run_id: r1-l5-1-20261221222151
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ca-thu-s06-khong-truot-thoi-diem/probes/lap-20.sh
  verified_at: 2026-12-21T22:21:51Z
  output: |
    20/20 lượt xanh

- eval: E6
  run_id: minted-ca-thu-s06-khong-truot-thoi-diem-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ca-thu-s06-khong-truot-thoi-diem/probes/ca.sh
  verified_at: 2026-12-21T22:21:51Z
  output: |
    CA OK 56/56

- eval: E7
  run_id: minted-ca-thu-s06-khong-truot-thoi-diem-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ca-thu-s06-khong-truot-thoi-diem/probes/khong-doi.sh
  verified_at: 2026-12-21T22:21:51Z
  output: |
    KHONG DOI

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-ca-thu-s06-khong-truot-thoi-diem-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-21T22:21:51Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-ca-thu-s06-khong-truot-thoi-diem-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-21T22:21:51Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-ca-thu-s06-khong-truot-thoi-diem-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-21T22:21:51Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-ca-thu-s06-khong-truot-thoi-diem-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-21T22:21:51Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-ca-thu-s06-khong-truot-thoi-diem-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-21T22:21:51Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-ca-thu-s06-khong-truot-thoi-diem-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-21T22:21:51Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-ca-thu-s06-khong-truot-thoi-diem-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-21T22:21:51Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-ca-thu-s06-khong-truot-thoi-diem-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-21T22:21:51Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-ca-thu-s06-khong-truot-thoi-diem-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-21T22:21:51Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đều không có số đo baseline (xem mục dưới), nên không có eval nào bị xếp là không-phân-biệt.

Giờ ghi ở verified_at lấy từ dấu thời gian trong mã lượt E5 (r1-l5-1-20261221222151); máy không ghi giờ riêng cho từng lệnh.

Baseline khong do:
- bash _acceptance/ca-thu-s06-khong-truot-thoi-diem/probes/ca.sh '^W17' 2: bo qua baseline: tep _acceptance/ca-thu-s06-khong-truot-thoi-diem/probes/ca.sh co o cay dang kiem nhung chua co o merge-base 14dd2af708b7e631be2222461a523678b1c5e61b — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/ca-thu-s06-khong-truot-thoi-diem/probes/ca.sh '^W18' 3: bo qua baseline: tep _acceptance/ca-thu-s06-khong-truot-thoi-diem/probes/ca.sh co o cay dang kiem nhung chua co o merge-base 14dd2af708b7e631be2222461a523678b1c5e61b — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/ca-thu-s06-khong-truot-thoi-diem/probes/ca.sh '^W(5|8)[^:]*-đỏ' 5: bo qua baseline: tep _acceptance/ca-thu-s06-khong-truot-thoi-diem/probes/ca.sh co o cay dang kiem nhung chua co o merge-base 14dd2af708b7e631be2222461a523678b1c5e61b — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/ca-thu-s06-khong-truot-thoi-diem/probes/ghim-chu.sh: bo qua baseline: tep _acceptance/ca-thu-s06-khong-truot-thoi-diem/probes/ghim-chu.sh co o cay dang kiem nhung chua co o merge-base 14dd2af708b7e631be2222461a523678b1c5e61b — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/ca-thu-s06-khong-truot-thoi-diem/probes/lap-20.sh: bo qua baseline: tep _acceptance/ca-thu-s06-khong-truot-thoi-diem/probes/lap-20.sh co o cay dang kiem nhung chua co o merge-base 14dd2af708b7e631be2222461a523678b1c5e61b — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/ca-thu-s06-khong-truot-thoi-diem/probes/ca.sh '' 56: bo qua baseline: tep _acceptance/ca-thu-s06-khong-truot-thoi-diem/probes/ca.sh co o cay dang kiem nhung chua co o merge-base 14dd2af708b7e631be2222461a523678b1c5e61b — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/ca-thu-s06-khong-truot-thoi-diem/probes/khong-doi.sh: bo qua baseline: tep _acceptance/ca-thu-s06-khong-truot-thoi-diem/probes/khong-doi.sh co o cay dang kiem nhung chua co o merge-base 14dd2af708b7e631be2222461a523678b1c5e61b — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval chạy một lần, xác định; không eval nào có pass_rate lẫn.

## Iterations

Round 1: E1-E7 đạt cả bảy, chín lệnh suite đạt; không vòng trả lại.
