---
schema_version: 2
feature_slug: danh-tinh-rieng-tro-ly-gan-nhan
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 20926d5acadc01f2b8bd66ae4474d8eb19d17847
human_signoff: Mạnh 2026-12-30
---

# Evidence Report: danh-tinh-rieng-tro-ly-gan-nhan

còn 1 mục trong hợp đồng chưa định đoạt — người quyết ở Cổng Bằng chứng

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
| E9 | AC-9 | test | PASS |
| E10 | AC-10 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-danh-tinh-rieng-tro-ly-gan-nhan-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/danh-tinh-rieng-tro-ly-gan-nhan/rang/do.sh
  verified_at: 2026-12-30T00:16:54Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E2
  run_id: minted-danh-tinh-rieng-tro-ly-gan-nhan-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/danh-tinh-rieng-tro-ly-gan-nhan/rang/do.sh
  verified_at: 2026-12-30T00:16:54Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E3
  run_id: minted-danh-tinh-rieng-tro-ly-gan-nhan-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/danh-tinh-rieng-tro-ly-gan-nhan/rang/do.sh
  verified_at: 2026-12-30T00:16:54Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E4
  run_id: minted-danh-tinh-rieng-tro-ly-gan-nhan-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/danh-tinh-rieng-tro-ly-gan-nhan/rang/do.sh
  verified_at: 2026-12-30T00:16:54Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E5
  run_id: minted-danh-tinh-rieng-tro-ly-gan-nhan-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/danh-tinh-rieng-tro-ly-gan-nhan/rang/do.sh
  verified_at: 2026-12-30T00:16:54Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E6
  run_id: minted-danh-tinh-rieng-tro-ly-gan-nhan-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/danh-tinh-rieng-tro-ly-gan-nhan/rang/do.sh
  verified_at: 2026-12-30T00:16:54Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E7
  run_id: minted-danh-tinh-rieng-tro-ly-gan-nhan-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/danh-tinh-rieng-tro-ly-gan-nhan/rang/do.sh
  verified_at: 2026-12-30T00:16:54Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E8
  run_id: minted-danh-tinh-rieng-tro-ly-gan-nhan-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/danh-tinh-rieng-tro-ly-gan-nhan/rang/do.sh
  verified_at: 2026-12-30T00:16:54Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E9
  run_id: minted-danh-tinh-rieng-tro-ly-gan-nhan-E9-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/danh-tinh-rieng-tro-ly-gan-nhan/rang/do.sh
  verified_at: 2026-12-30T00:16:54Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E10
  run_id: minted-danh-tinh-rieng-tro-ly-gan-nhan-E10-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/danh-tinh-rieng-tro-ly-gan-nhan/rang/do.sh
  verified_at: 2026-12-30T00:16:54Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-danh-tinh-rieng-tro-ly-gan-nhan-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-30T00:16:54Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-danh-tinh-rieng-tro-ly-gan-nhan-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-30T00:16:54Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-danh-tinh-rieng-tro-ly-gan-nhan-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-30T00:16:54Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: ba1rzeok9
  exit_code: 0
  verified_at: 2026-12-30T00:16:54Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-danh-tinh-rieng-tro-ly-gan-nhan-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-30T00:16:54Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-danh-tinh-rieng-tro-ly-gan-nhan-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-30T00:16:54Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-danh-tinh-rieng-tro-ly-gan-nhan-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-30T00:16:54Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-danh-tinh-rieng-tro-ly-gan-nhan-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-30T00:16:54Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-danh-tinh-rieng-tro-ly-gan-nhan-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-30T00:16:54Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — không eval nào được ghi là xanh trên cả HEAD lẫn baseline. Cả mười eval E1 đến E10 có baseline n-a, nên khả năng phân biệt của chúng chưa được đo bằng A/B.

`verified_at` chỉ ghi ngày: kết quả chạy không kèm giờ. Phần `output` của mỗi khối là đúng đoạn đuôi nhận được, không có số ca đã chạy.

### Baseline khong do

- bash _acceptance/danh-tinh-rieng-tro-ly-gan-nhan/rang/do.sh AC-1: bo qua baseline: tep _acceptance/danh-tinh-rieng-tro-ly-gan-nhan/rang/do.sh co o cay dang kiem nhung chua co o merge-base c63664b5d08bb6d8c1d38be8591ab0f26930b450 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/danh-tinh-rieng-tro-ly-gan-nhan/rang/do.sh AC-2: bo qua baseline: tep _acceptance/danh-tinh-rieng-tro-ly-gan-nhan/rang/do.sh co o cay dang kiem nhung chua co o merge-base c63664b5d08bb6d8c1d38be8591ab0f26930b450 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/danh-tinh-rieng-tro-ly-gan-nhan/rang/do.sh AC-3: bo qua baseline: tep _acceptance/danh-tinh-rieng-tro-ly-gan-nhan/rang/do.sh co o cay dang kiem nhung chua co o merge-base c63664b5d08bb6d8c1d38be8591ab0f26930b450 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/danh-tinh-rieng-tro-ly-gan-nhan/rang/do.sh AC-4: bo qua baseline: tep _acceptance/danh-tinh-rieng-tro-ly-gan-nhan/rang/do.sh co o cay dang kiem nhung chua co o merge-base c63664b5d08bb6d8c1d38be8591ab0f26930b450 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/danh-tinh-rieng-tro-ly-gan-nhan/rang/do.sh AC-5: bo qua baseline: tep _acceptance/danh-tinh-rieng-tro-ly-gan-nhan/rang/do.sh co o cay dang kiem nhung chua co o merge-base c63664b5d08bb6d8c1d38be8591ab0f26930b450 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/danh-tinh-rieng-tro-ly-gan-nhan/rang/do.sh AC-6: bo qua baseline: tep _acceptance/danh-tinh-rieng-tro-ly-gan-nhan/rang/do.sh co o cay dang kiem nhung chua co o merge-base c63664b5d08bb6d8c1d38be8591ab0f26930b450 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/danh-tinh-rieng-tro-ly-gan-nhan/rang/do.sh AC-7: bo qua baseline: tep _acceptance/danh-tinh-rieng-tro-ly-gan-nhan/rang/do.sh co o cay dang kiem nhung chua co o merge-base c63664b5d08bb6d8c1d38be8591ab0f26930b450 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/danh-tinh-rieng-tro-ly-gan-nhan/rang/do.sh AC-8: bo qua baseline: tep _acceptance/danh-tinh-rieng-tro-ly-gan-nhan/rang/do.sh co o cay dang kiem nhung chua co o merge-base c63664b5d08bb6d8c1d38be8591ab0f26930b450 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/danh-tinh-rieng-tro-ly-gan-nhan/rang/do.sh AC-9: bo qua baseline: tep _acceptance/danh-tinh-rieng-tro-ly-gan-nhan/rang/do.sh co o cay dang kiem nhung chua co o merge-base c63664b5d08bb6d8c1d38be8591ab0f26930b450 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/danh-tinh-rieng-tro-ly-gan-nhan/rang/do.sh AC-10: bo qua baseline: tep _acceptance/danh-tinh-rieng-tro-ly-gan-nhan/rang/do.sh co o cay dang kiem nhung chua co o merge-base c63664b5d08bb6d8c1d38be8591ab0f26930b450 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: không eval nào đỏ (E1 đến E10 đạt); verdict chung PENDING-JUDGMENT, chờ người quyết ở Cổng Bằng chứng.
