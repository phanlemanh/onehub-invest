---
schema_version: 2
feature_slug: khoa-gom-hai-tang
verdict: BLOCKED
failed_evals: []
reason: Lệnh `node _acceptance/khoa-gom-hai-tang/probes/dang-bai.mjs` (eval E8) thoát ngay, không chạy được eval. Nhật ký r6-l5-1-20261218072920.log chỉ có dòng «từ chối: DB «» không phải DB lượt», tức biến DATABASE_URL (hoặc DB lượt) chưa được đặt khi chạy nên script từ chối trước khi làm gì. Không bị công cụ giết, không có lượt chờ quá 30 phút. Cần đặt đúng env DB lượt (db/db-thu.sh --chay) rồi chạy lại; không tự đoán PASS hay FAIL.
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 57926bcabc10c11e86cb5af5dbcf0669c81fe493
human_signoff:
---

# Evidence Report: khoa-gom-hai-tang

Vòng 6. Các eval khác đều chạy xong và xanh; riêng E8 không chạy được nên cả hồ sơ ở trạng thái BLOCKED.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | script | BLOCKED |
| E9 | AC-9 | script | PASS |
| E10 | AC-10 | script | PASS |
| E11a | AC-10 | test | PASS |
| E11b | AC-10 | test | PASS |
| E11c | AC-10 | test | PASS |
| E11d | AC-10 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-khoa-gom-hai-tang-E1-r6
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/cong-tac.sh
  verified_at: 2026-12-18T07:29:20Z
  output: |
    XANH: cong-tac

- eval: E2
  run_id: minted-khoa-gom-hai-tang-E2-r6
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/ham-gom.sh
  verified_at: 2026-12-18T07:29:20Z
  output: |
    XANH: ham-gom

- eval: E3
  run_id: minted-khoa-gom-hai-tang-E3-r6
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/ham-gom.sh
  verified_at: 2026-12-18T07:29:20Z
  output: |
    XANH: ham-gom

- eval: E4
  run_id: minted-khoa-gom-hai-tang-E4-r6
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/ham-gom.sh
  verified_at: 2026-12-18T07:29:20Z
  output: |
    XANH: ham-gom

- eval: E6
  run_id: minted-khoa-gom-hai-tang-E6-r6
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/ham-gom.sh
  verified_at: 2026-12-18T07:29:20Z
  output: |
    XANH: ham-gom

- eval: E5
  run_id: minted-khoa-gom-hai-tang-E5-r6
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/phan-khu.sh
  verified_at: 2026-12-18T07:29:20Z
  output: |
    XANH: phan-khu

- eval: E7
  run_id: minted-khoa-gom-hai-tang-E7-r6
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/duong-noi.sh
  verified_at: 2026-12-18T07:29:20Z
  output: |
    XANH: duong-noi

- eval: E8
  run_id: minted-khoa-gom-hai-tang-E8-r6
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/dang-bai.mjs
  verified_at: 2026-12-18T07:29:20Z
  output: |
    từ chối: DB «» không phải DB lượt
    (eval không chạy được, probe thoát trước khi đo; chưa có kết quả PASS hay FAIL)

- eval: E9
  run_id: minted-khoa-gom-hai-tang-E9-r6
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/thuoc.sh
  verified_at: 2026-12-18T07:29:20Z
  output: |
    XANH: thuoc

- eval: E10
  run_id: minted-khoa-gom-hai-tang-E10-r6
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/chay-thu.sh
  verified_at: 2026-12-18T07:29:20Z
  output: |
    XANH: chay-thu

- eval: E11a
  run_id: minted-khoa-gom-hai-tang-E11a-r6
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.app_ui
  verified_at: 2026-12-18T07:29:20Z
  output: |
    ℹ duration_ms 6177.782459

- eval: E11b
  run_id: minted-khoa-gom-hai-tang-E11b-r6
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_a
  verified_at: 2026-12-18T07:29:20Z
  output: |
    ℹ duration_ms 795247.31625

- eval: E11c
  run_id: minted-khoa-gom-hai-tang-E11c-r6
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_b
  verified_at: 2026-12-18T07:29:20Z
  output: |
    ℹ duration_ms 248134.668833

- eval: E11d
  run_id: minted-khoa-gom-hai-tang-E11d-r6
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-18T07:29:20Z
  output: |
    ℹ duration_ms 4615156.963417

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-khoa-gom-hai-tang-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r6
  exit_code: 0
  verified_at: 2026-12-18T07:29:20Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-khoa-gom-hai-tang-SUITE-lint-r6
  exit_code: 0
  verified_at: 2026-12-18T07:29:20Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-khoa-gom-hai-tang-SUITE-test_lint_rules-r6
  exit_code: 0
  verified_at: 2026-12-18T07:29:20Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-khoa-gom-hai-tang-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r6
  exit_code: 0
  verified_at: 2026-12-18T07:29:20Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-khoa-gom-hai-tang-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r6
  exit_code: 0
  verified_at: 2026-12-18T07:29:20Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đã đo được baseline đều red trên baseline (có phân biệt).

Baseline không đo:
- GT5_NGUON=oneinvest_may_thu bash _acceptance/khoa-gom-hai-tang/probes/cong-tac.sh: bo qua baseline: tep _acceptance/khoa-gom-hai-tang/probes/cong-tac.sh co o cay dang kiem nhung chua co o merge-base 9800c11163d8f602a71baede719044028793b82c — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/khoa-gom-hai-tang/probes/ham-gom.sh: bo qua baseline: tep _acceptance/khoa-gom-hai-tang/probes/ham-gom.sh co o cay dang kiem nhung chua co o merge-base 9800c11163d8f602a71baede719044028793b82c — eval moi, chay tren code cu khong phan biet gi
- GT5_NGUON=oneinvest_may_thu bash _acceptance/khoa-gom-hai-tang/probes/phan-khu.sh: bo qua baseline: tep _acceptance/khoa-gom-hai-tang/probes/phan-khu.sh co o cay dang kiem nhung chua co o merge-base 9800c11163d8f602a71baede719044028793b82c — eval moi, chay tren code cu khong phan biet gi
- GT5_NGUON=oneinvest_may_thu bash _acceptance/khoa-gom-hai-tang/probes/duong-noi.sh: bo qua baseline: tep _acceptance/khoa-gom-hai-tang/probes/duong-noi.sh co o cay dang kiem nhung chua co o merge-base 9800c11163d8f602a71baede719044028793b82c — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/khoa-gom-hai-tang/probes/dang-bai.mjs: bo qua baseline: tep _acceptance/khoa-gom-hai-tang/probes/dang-bai.mjs co o cay dang kiem nhung chua co o merge-base 9800c11163d8f602a71baede719044028793b82c — eval moi, chay tren code cu khong phan biet gi
- GT5_NGUON=oneinvest_may_thu bash _acceptance/khoa-gom-hai-tang/probes/thuoc.sh: bo qua baseline: tep _acceptance/khoa-gom-hai-tang/probes/thuoc.sh co o cay dang kiem nhung chua co o merge-base 9800c11163d8f602a71baede719044028793b82c — eval moi, chay tren code cu khong phan biet gi
- GT5_NGUON=oneinvest_may_thu bash _acceptance/khoa-gom-hai-tang/probes/chay-thu.sh: bo qua baseline: tep _acceptance/khoa-gom-hai-tang/probes/chay-thu.sh co o cay dang kiem nhung chua co o merge-base 9800c11163d8f602a71baede719044028793b82c — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval nhiều lần chạy đều đồng nhất (mọi eval chỉ chạy một lần, tất định).

## Iterations

Round 6: BLOCKED — E8 không chạy được vì lệnh `node dang-bai.mjs` trần không có DB lượt nên probe từ chối trước khi đo; cần bọc bằng db/db-thu.sh --chay (DB chép từ máy thu) rồi chạy lại. Lịch sử các round trước nằm ở các bản evidence cũ trong git.
