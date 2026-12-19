---
schema_version: 2
feature_slug: khoa-gom-hai-tang
verdict: REJECT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 95fbbfe3493bb51ff2dce0247bfdedb8db8ecbed
human_signoff:
---

# Evidence Report: khoa-gom-hai-tang

Round 7. Mọi eval máy chạy xanh, nhưng vòng soát tìm ra hai phát hiện trong hợp đồng (AC-7): phép đo chưa chứng được quan hệ mà AC-7 hứa. Verdict REJECT, danh sách eval đỏ rỗng, chi tiết ở review-findings.md.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | script | PASS |
| E9 | AC-9 | script | PASS |
| E10 | AC-10 | script | PASS |
| E11a | AC-10 | test | PASS |
| E11b | AC-10 | test | PASS |
| E11c | AC-10 | test | PASS |
| E11d | AC-10 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-khoa-gom-hai-tang-E1-r7
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/cong-tac.sh
  verified_at: 2026-12-19T00:46:19Z
  output: |
    XANH: cong-tac

- eval: E2
  run_id: minted-khoa-gom-hai-tang-E2-r7
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/ham-gom.sh
  verified_at: 2026-12-19T00:46:19Z
  output: |
    XANH: ham-gom

- eval: E3
  run_id: minted-khoa-gom-hai-tang-E3-r7
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/ham-gom.sh
  verified_at: 2026-12-19T00:46:19Z
  output: |
    XANH: ham-gom

- eval: E4
  run_id: minted-khoa-gom-hai-tang-E4-r7
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/ham-gom.sh
  verified_at: 2026-12-19T00:46:19Z
  output: |
    XANH: ham-gom

- eval: E6
  run_id: minted-khoa-gom-hai-tang-E6-r7
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/ham-gom.sh
  verified_at: 2026-12-19T00:46:19Z
  output: |
    XANH: ham-gom

- eval: E5
  run_id: minted-khoa-gom-hai-tang-E5-r7
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/phan-khu.sh
  verified_at: 2026-12-19T00:46:19Z
  output: |
    XANH: phan-khu

- eval: E7
  run_id: minted-khoa-gom-hai-tang-E7-r7
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/duong-noi.sh
  verified_at: 2026-12-19T00:46:19Z
  output: |
    XANH: duong-noi

- eval: E8
  run_id: minted-khoa-gom-hai-tang-E8-r7
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/dang-bai.sh
  verified_at: 2026-12-19T00:46:19Z
  output: |
    XANH: dang-bai

- eval: E9
  run_id: minted-khoa-gom-hai-tang-E9-r7
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/thuoc.sh
  verified_at: 2026-12-19T00:46:19Z
  output: |
    XANH: thuoc

- eval: E10
  run_id: r7-l7-1-20261219004619
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/chay-thu.sh
  verified_at: 2026-12-19T00:46:19Z
  output: |
    XANH: chay-thu

- eval: E11a
  run_id: minted-khoa-gom-hai-tang-E11a-r7
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.app_ui
  verified_at: 2026-12-19T00:46:19Z
  output: |
    bộ test giao diện app xanh trên nhánh

- eval: E11b
  run_id: minted-khoa-gom-hai-tang-E11b-r7
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_a
  verified_at: 2026-12-19T00:46:19Z
  output: |
    bộ pipeline nửa a xanh trên nhánh

- eval: E11c
  run_id: minted-khoa-gom-hai-tang-E11c-r7
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_b
  verified_at: 2026-12-19T00:46:19Z
  output: |
    bộ pipeline nửa b xanh trên nhánh

- eval: E11d
  run_id: minted-khoa-gom-hai-tang-E11d-r7
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-19T00:46:19Z
  output: |
    bộ pipeline ca dữ liệu thật xanh trên nhánh

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-khoa-gom-hai-tang-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r7
  exit_code: 0
  verified_at: 2026-12-19T00:46:19Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-khoa-gom-hai-tang-SUITE-lint-r7
  exit_code: 0
  verified_at: 2026-12-19T00:46:19Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-khoa-gom-hai-tang-SUITE-test_lint_rules-r7
  exit_code: 0
  verified_at: 2026-12-19T00:46:19Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-khoa-gom-hai-tang-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r7
  exit_code: 0
  verified_at: 2026-12-19T00:46:19Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-khoa-gom-hai-tang-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r7
  exit_code: 0
  verified_at: 2026-12-19T00:46:19Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature có baseline đo được đều red trên baseline (có phân biệt); các eval còn lại là eval mới, không đo được trên code cũ (xem bên dưới).

Baseline khong do:
- GT5_NGUON=oneinvest_may_thu bash _acceptance/khoa-gom-hai-tang/probes/cong-tac.sh: bo qua baseline: tep _acceptance/khoa-gom-hai-tang/probes/cong-tac.sh co o cay dang kiem nhung chua co o merge-base 9800c11163d8f602a71baede719044028793b82c — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/khoa-gom-hai-tang/probes/ham-gom.sh: bo qua baseline: tep _acceptance/khoa-gom-hai-tang/probes/ham-gom.sh co o cay dang kiem nhung chua co o merge-base 9800c11163d8f602a71baede719044028793b82c — eval moi, chay tren code cu khong phan biet gi
- GT5_NGUON=oneinvest_may_thu bash _acceptance/khoa-gom-hai-tang/probes/phan-khu.sh: bo qua baseline: tep _acceptance/khoa-gom-hai-tang/probes/phan-khu.sh co o cay dang kiem nhung chua co o merge-base 9800c11163d8f602a71baede719044028793b82c — eval moi, chay tren code cu khong phan biet gi
- GT5_NGUON=oneinvest_may_thu bash _acceptance/khoa-gom-hai-tang/probes/duong-noi.sh: bo qua baseline: tep _acceptance/khoa-gom-hai-tang/probes/duong-noi.sh co o cay dang kiem nhung chua co o merge-base 9800c11163d8f602a71baede719044028793b82c — eval moi, chay tren code cu khong phan biet gi
- GT5_NGUON=oneinvest_may_thu bash _acceptance/khoa-gom-hai-tang/probes/dang-bai.sh: bo qua baseline: tep _acceptance/khoa-gom-hai-tang/probes/dang-bai.sh co o cay dang kiem nhung chua co o merge-base 9800c11163d8f602a71baede719044028793b82c — eval moi, chay tren code cu khong phan biet gi
- GT5_NGUON=oneinvest_may_thu bash _acceptance/khoa-gom-hai-tang/probes/thuoc.sh: bo qua baseline: tep _acceptance/khoa-gom-hai-tang/probes/thuoc.sh co o cay dang kiem nhung chua co o merge-base 9800c11163d8f602a71baede719044028793b82c — eval moi, chay tren code cu khong phan biet gi
- GT5_NGUON=oneinvest_may_thu bash _acceptance/khoa-gom-hai-tang/probes/chay-thu.sh: bo qua baseline: tep _acceptance/khoa-gom-hai-tang/probes/chay-thu.sh co o cay dang kiem nhung chua co o merge-base 9800c11163d8f602a71baede719044028793b82c — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval chạy một lần, xác định, không có phương sai.

## Iterations

Round 7: mọi eval máy xanh, nhưng vòng soát tìm hai phát hiện trong hợp đồng (AC-7: quan hệ superseded_by chưa được đo, vế «tắt lại thì quay về khoá cũ» chưa được đo). Verdict REJECT, trả về cho bước cài đặt.
