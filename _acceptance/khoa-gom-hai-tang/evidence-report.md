---
schema_version: 2
feature_slug: khoa-gom-hai-tang
verdict: REJECT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: f254efa776c265fbc147b2cfe4b4e516f8f8a05c
human_signoff:
---

# Evidence Report: khoa-gom-hai-tang

Vòng 5. Mọi eval máy đều xanh, nhưng vòng bị từ chối vì một phát hiện trong hợp đồng (AC-8) còn mở, xem mục Iterations và review-findings.md.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | test | PASS |
| E9 | AC-9 | script | PASS |
| E10 | AC-10 | script | PASS |
| E11a | AC-10 | test | PASS |
| E11b | AC-10 | test | PASS |
| E11c | AC-10 | test | PASS |
| E11d | AC-10 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-khoa-gom-hai-tang-E1-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/cong-tac.sh
  verified_at: 2026-12-18T03:01:46Z
  output: |
    XANH: cong-tac

- eval: E2
  run_id: minted-khoa-gom-hai-tang-E2-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/ham-gom.sh
  verified_at: 2026-12-18T03:01:46Z
  output: |
    XANH: ham-gom

- eval: E3
  run_id: minted-khoa-gom-hai-tang-E3-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/ham-gom.sh
  verified_at: 2026-12-18T03:01:46Z
  output: |
    XANH: ham-gom

- eval: E4
  run_id: minted-khoa-gom-hai-tang-E4-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/ham-gom.sh
  verified_at: 2026-12-18T03:01:46Z
  output: |
    XANH: ham-gom

- eval: E5
  run_id: minted-khoa-gom-hai-tang-E5-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/phan-khu.sh
  verified_at: 2026-12-18T03:01:46Z
  output: |
    XANH: phan-khu

- eval: E6
  run_id: minted-khoa-gom-hai-tang-E6-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/ham-gom.sh
  verified_at: 2026-12-18T03:01:46Z
  output: |
    XANH: ham-gom

- eval: E7
  run_id: r5-l4-1-20261218030146
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/duong-noi.sh
  verified_at: 2026-12-18T03:01:46Z
  output: |
    XANH: duong-noi

- eval: E8
  run_id: minted-khoa-gom-hai-tang-E8-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/ham-gom.sh
  verified_at: 2026-12-18T03:01:46Z
  output: |
    XANH: ham-gom

- eval: E9
  run_id: minted-khoa-gom-hai-tang-E9-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/thuoc.sh
  verified_at: 2026-12-18T03:01:46Z
  output: |
    XANH: thuoc

- eval: E10
  run_id: r5-l6-1-20261218030146
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/chay-thu.sh
  verified_at: 2026-12-18T03:01:46Z
  output: |
    XANH: chay-thu

- eval: E11a
  run_id: minted-khoa-gom-hai-tang-E11a-r5
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.app_ui
  verified_at: 2026-12-18T03:01:46Z
  output: |
    ℹ duration_ms 6723.529708

- eval: E11b
  run_id: byn09klvl
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_a
  verified_at: 2026-12-18T03:01:46Z
  output: |
    ℹ duration_ms 801919.336416

- eval: E11c
  run_id: minted-khoa-gom-hai-tang-E11c-r5
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_b
  verified_at: 2026-12-18T03:01:46Z
  output: |
    ℹ duration_ms 231427.317625

- eval: E11d
  run_id: minted-khoa-gom-hai-tang-E11d-r5
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-18T03:01:46Z
  output: |
    ℹ duration_ms 4805273.212709

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-khoa-gom-hai-tang-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r5
  exit_code: 0
  verified_at: 2026-12-18T03:01:46Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-khoa-gom-hai-tang-SUITE-lint-r5
  exit_code: 0
  verified_at: 2026-12-18T03:01:46Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-khoa-gom-hai-tang-SUITE-test_lint_rules-r5
  exit_code: 0
  verified_at: 2026-12-18T03:01:46Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-khoa-gom-hai-tang-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r5
  exit_code: 0
  verified_at: 2026-12-18T03:01:46Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-khoa-gom-hai-tang-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r5
  exit_code: 0
  verified_at: 2026-12-18T03:01:46Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — không eval tính năng nào xanh trên cả hai phía của baseline; các eval của tính năng không có mốc đối chiếu (n-a) và bốn eval suite E11a–E11d đều red trên baseline (có phân biệt).

Baseline khong do:
- GT5_NGUON=oneinvest_may_thu bash _acceptance/khoa-gom-hai-tang/probes/cong-tac.sh: bo qua baseline: tep _acceptance/khoa-gom-hai-tang/probes/cong-tac.sh co o cay dang kiem nhung chua co o merge-base 9800c11163d8f602a71baede719044028793b82c — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/khoa-gom-hai-tang/probes/ham-gom.sh: bo qua baseline: tep _acceptance/khoa-gom-hai-tang/probes/ham-gom.sh co o cay dang kiem nhung chua co o merge-base 9800c11163d8f602a71baede719044028793b82c — eval moi, chay tren code cu khong phan biet gi
- GT5_NGUON=oneinvest_may_thu bash _acceptance/khoa-gom-hai-tang/probes/phan-khu.sh: bo qua baseline: tep _acceptance/khoa-gom-hai-tang/probes/phan-khu.sh co o cay dang kiem nhung chua co o merge-base 9800c11163d8f602a71baede719044028793b82c — eval moi, chay tren code cu khong phan biet gi
- GT5_NGUON=oneinvest_may_thu bash _acceptance/khoa-gom-hai-tang/probes/duong-noi.sh: bo qua baseline: tep _acceptance/khoa-gom-hai-tang/probes/duong-noi.sh co o cay dang kiem nhung chua co o merge-base 9800c11163d8f602a71baede719044028793b82c — eval moi, chay tren code cu khong phan biet gi
- GT5_NGUON=oneinvest_may_thu bash _acceptance/khoa-gom-hai-tang/probes/thuoc.sh: bo qua baseline: tep _acceptance/khoa-gom-hai-tang/probes/thuoc.sh co o cay dang kiem nhung chua co o merge-base 9800c11163d8f602a71baede719044028793b82c — eval moi, chay tren code cu khong phan biet gi
- GT5_NGUON=oneinvest_may_thu bash _acceptance/khoa-gom-hai-tang/probes/chay-thu.sh: bo qua baseline: tep _acceptance/khoa-gom-hai-tang/probes/chay-thu.sh co o cay dang kiem nhung chua co o merge-base 9800c11163d8f602a71baede719044028793b82c — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 5: mọi eval máy xanh, nhưng bị từ chối vì một phát hiện trong hợp đồng ở AC-8 chưa được chứng minh: ba ô AC-8 dùng trường dangBai tự đặt tay, pipeline thật không sinh trường này (chi tiết ở review-findings.md, mục Trong hợp đồng). Trả về cho khâu triển khai. Lịch sử các vòng trước nằm ở run-log và các báo cáo cũ.
