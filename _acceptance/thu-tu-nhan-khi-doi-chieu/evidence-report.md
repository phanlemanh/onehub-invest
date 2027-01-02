---
schema_version: 2
feature_slug: thu-tu-nhan-khi-doi-chieu
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: af14438c9c95ef6233fefe2f1f3d19fb81a665c2
human_signoff:
---

# Evidence Report: thu-tu-nhan-khi-doi-chieu

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-3 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-thu-tu-nhan-khi-doi-chieu-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thu-tu-nhan-khi-doi-chieu/rang/ca.sh
  verified_at: 2027-01-02T01:52:16Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E2
  run_id: minted-thu-tu-nhan-khi-doi-chieu-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thu-tu-nhan-khi-doi-chieu/rang/ca.sh
  verified_at: 2027-01-02T01:52:16Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E3
  run_id: minted-thu-tu-nhan-khi-doi-chieu-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thu-tu-nhan-khi-doi-chieu/rang/chung-thu-tu.sh
  verified_at: 2027-01-02T01:52:16Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E4
  run_id: minted-thu-tu-nhan-khi-doi-chieu-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thu-tu-nhan-khi-doi-chieu/rang/ca.sh
  verified_at: 2027-01-02T01:52:16Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E5
  run_id: minted-thu-tu-nhan-khi-doi-chieu-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thu-tu-nhan-khi-doi-chieu/rang/ca.sh
  verified_at: 2027-01-02T01:52:16Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E6
  run_id: minted-thu-tu-nhan-khi-doi-chieu-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thu-tu-nhan-khi-doi-chieu/rang/canh-cum-do.sh
  verified_at: 2027-01-02T01:52:16Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-thu-tu-nhan-khi-doi-chieu-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2027-01-02T01:52:16Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-thu-tu-nhan-khi-doi-chieu-SUITE-lint-r2
  exit_code: 0
  verified_at: 2027-01-02T01:52:16Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-thu-tu-nhan-khi-doi-chieu-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2027-01-02T01:52:16Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-thu-tu-nhan-khi-doi-chieu-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2027-01-02T01:52:16Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-thu-tu-nhan-khi-doi-chieu-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2027-01-02T01:52:16Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-thu-tu-nhan-khi-doi-chieu-SUITE-test_that-r2
  exit_code: 0
  verified_at: 2027-01-02T01:52:16Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-thu-tu-nhan-khi-doi-chieu-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2027-01-02T01:52:16Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-thu-tu-nhan-khi-doi-chieu-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2027-01-02T01:52:16Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-thu-tu-nhan-khi-doi-chieu-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2027-01-02T01:52:16Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — không eval nào được ghi nhận là xanh ở cả hai phía. Lượt này cũng không đo được baseline cho eval nào (cả sáu là n-a), nên báo cáo không khẳng định các eval đỏ trên code cũ. Số đo mã cũ đối chiếu mã mới do dãy tự chạy trước lượt chấm nằm ở `rang/chung-nguyen-nhan.md`; đó không phải baseline của lượt này.

### Baseline khong do

- bash _acceptance/thu-tu-nhan-khi-doi-chieu/rang/ca.sh AC-1: bo qua baseline: tep _acceptance/thu-tu-nhan-khi-doi-chieu/rang/ca.sh co o cay dang kiem nhung chua co o merge-base c6bdddee2673be0f6801fd19abfc3496f0bee43e — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thu-tu-nhan-khi-doi-chieu/rang/ca.sh AC-2: bo qua baseline: tep _acceptance/thu-tu-nhan-khi-doi-chieu/rang/ca.sh co o cay dang kiem nhung chua co o merge-base c6bdddee2673be0f6801fd19abfc3496f0bee43e — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thu-tu-nhan-khi-doi-chieu/rang/chung-thu-tu.sh: bo qua baseline: tep _acceptance/thu-tu-nhan-khi-doi-chieu/rang/chung-thu-tu.sh co o cay dang kiem nhung chua co o merge-base c6bdddee2673be0f6801fd19abfc3496f0bee43e — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thu-tu-nhan-khi-doi-chieu/rang/ca.sh AC-4: bo qua baseline: tep _acceptance/thu-tu-nhan-khi-doi-chieu/rang/ca.sh co o cay dang kiem nhung chua co o merge-base c6bdddee2673be0f6801fd19abfc3496f0bee43e — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thu-tu-nhan-khi-doi-chieu/rang/ca.sh AC-5: bo qua baseline: tep _acceptance/thu-tu-nhan-khi-doi-chieu/rang/ca.sh co o cay dang kiem nhung chua co o merge-base c6bdddee2673be0f6801fd19abfc3496f0bee43e — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thu-tu-nhan-khi-doi-chieu/rang/canh-cum-do.sh: bo qua baseline: tep _acceptance/thu-tu-nhan-khi-doi-chieu/rang/canh-cum-do.sh co o cay dang kiem nhung chua co o merge-base c6bdddee2673be0f6801fd19abfc3496f0bee43e — eval moi, chay tren code cu khong phan biet gi

## Variance

none — không eval nào chạy nhiều lần, không eval nào có kết quả lẫn.

## Iterations

Round 1: dừng ở phút thứ tám, trước khi phép đo nào của hồ sơ chạy, để sửa năm chỗ của phép đo (cụm DB, lát số đo đêm, thứ tự đã lưu, tệp ca đã ký, mẫu tên ca); vẫn tính một vòng (sổ quyết định d-20270102T014707Z-15).

Round 2: E1 đến E6 và các lệnh suite đều đạt trên commit af14438c9. Workflow không truyền giờ chấm, nên `verified_at` chỉ ghi ngày; phần output chỉ có đoạn đuôi mà workflow trả về.
