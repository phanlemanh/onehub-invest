---
schema_version: 2
feature_slug: tran-gio-bo-test-pipeline-ci
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: b80b5d1d8d740c5b56f4583c6a6754e75ecbbcf1
human_signoff: Mạnh 2027-01-02
---

# Evidence Report: tran-gio-bo-test-pipeline-ci

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-1 | script | PASS |
| E3 | AC-2 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-tran-gio-bo-test-pipeline-ci-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/tran-gio-bo-test-pipeline-ci/probes/mot-so.mjs
  verified_at: 2027-01-01T23:30:28Z
  output: |
    ĐẠT HẾT
    __EXIT=0

- eval: E2
  run_id: minted-tran-gio-bo-test-pipeline-ci-E2-r1
  exit_code: 0
  baseline: green
  verifier: config:executors.script.ci_test_static
  verified_at: 2027-01-01T23:30:28Z
  output: |
    check-ci-test: PASS
    __EXIT=0

- eval: E3
  run_id: minted-tran-gio-bo-test-pipeline-ci-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/tran-gio-bo-test-pipeline-ci/probes/ci-that.mjs
  verified_at: 2027-01-01T23:30:28Z
  output: |
    ĐẠT HẾT
    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-tran-gio-bo-test-pipeline-ci-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2027-01-01T23:30:28Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-tran-gio-bo-test-pipeline-ci-SUITE-lint-r1
  exit_code: 0
  verified_at: 2027-01-01T23:30:28Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-tran-gio-bo-test-pipeline-ci-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2027-01-01T23:30:28Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-tran-gio-bo-test-pipeline-ci-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2027-01-01T23:30:28Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-tran-gio-bo-test-pipeline-ci-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2027-01-01T23:30:28Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: r1-l9-1-20270101233028
  exit_code: 0
  verified_at: 2027-01-01T23:30:28Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-tran-gio-bo-test-pipeline-ci-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2027-01-01T23:30:28Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-tran-gio-bo-test-pipeline-ci-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2027-01-01T23:30:28Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-tran-gio-bo-test-pipeline-ci-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2027-01-01T23:30:28Z

## Known limits

## Ngoài hợp đồng

Có 2 mục ngoài phạm vi đã duyệt, chờ người xem ở Cổng Bằng chứng; chi tiết trong review-findings.md.

## Analyst

Eval không phân biệt (đạt trên cả nhánh lẫn bản gốc):

- E2 (`node scripts/check-ci-test.mjs`): đạt cả trước và sau khi đổi trần, nên chỉ có giá trị canh hồi quy cho tệp workflow, không tự chứng minh thay đổi của hàng này.

Baseline khong do:

- node _acceptance/tran-gio-bo-test-pipeline-ci/probes/mot-so.mjs: bo qua baseline: tep _acceptance/tran-gio-bo-test-pipeline-ci/probes/mot-so.mjs co o cay dang kiem nhung chua co o merge-base c6bdddee2673be0f6801fd19abfc3496f0bee43e — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/tran-gio-bo-test-pipeline-ci/probes/ci-that.mjs: bo qua baseline: tep _acceptance/tran-gio-bo-test-pipeline-ci/probes/ci-that.mjs co o cay dang kiem nhung chua co o merge-base c6bdddee2673be0f6801fd19abfc3496f0bee43e — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: E1, E2, E3 đạt; không có eval trượt hay bị chặn.

Ghi chú về nguồn: `verified_at` là giờ mở vòng chấm (`invokedAt` trong `s4-args.json`), không phải giờ xong của từng lệnh. Phần đuôi đầu ra của các lệnh suite chỉ ghi máy phụ M5-2 phu-2 và mã thoát, không cho biết từng suite chạy đủ ca hay được `suite-neu-doi` bỏ qua vì phần nó canh không đổi.
