---
schema_version: 2
feature_slug: do-xa-cu-nhanh
verdict: PENDING-JUDGMENT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 9042508f9499d230b5dce61255e70f5a4f7bebaf
human_signoff:
---

# Evidence Report: do-xa-cu-nhanh

còn 1 mục trong hợp đồng chưa định đoạt — người quyết ở Cổng Bằng chứng

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-6 | test | PASS |
| E8 | AC-7 | script | PASS |
| E9 | AC-6 | script | PASS |
| E10 | AC-6 | script | PASS |
| E11 | AC-7 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-do-xa-cu-nhanh-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/do-xa-cu-nhanh/probes/may-thu.sh
  verified_at: 2026-12-26T00:26:52Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E2
  run_id: minted-do-xa-cu-nhanh-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/do-xa-cu-nhanh/probes/may-thu.sh
  verified_at: 2026-12-26T00:26:52Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E3
  run_id: minted-do-xa-cu-nhanh-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: pipeline/lib/do-xa-cu.test.mjs
  verified_at: 2026-12-26T00:26:52Z
  output: |
    ℹ duration_ms 18490.760667

    __EXIT=0

- eval: E4
  run_id: minted-do-xa-cu-nhanh-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/do-xa-cu-nhanh/probes/may-thu.sh
  verified_at: 2026-12-26T00:26:52Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E5
  run_id: minted-do-xa-cu-nhanh-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/do-xa-cu-nhanh/probes/may-thu.sh
  verified_at: 2026-12-26T00:26:52Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E6
  run_id: minted-do-xa-cu-nhanh-E6-r1
  exit_code: 0
  baseline: green
  verifier: config:executors.test.px1_thuan
  verified_at: 2026-12-26T00:26:52Z
  output: |
    ℹ duration_ms 2966.3375

    __EXIT=0

- eval: E7
  run_id: minted-do-xa-cu-nhanh-E7-r1
  exit_code: 0
  baseline: green
  verifier: config:executors.test.px1_db
  verified_at: 2026-12-26T00:26:52Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E8
  run_id: minted-do-xa-cu-nhanh-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/do-xa-cu-nhanh/probes/tai-lieu.sh
  verified_at: 2026-12-26T00:26:52Z
  output: |
    ĐẠT: đủ 5 mục, 6 câu, 4 số khớp đầu ra gốc; 15 bản cấy lỗi đều bị bắt

    __EXIT=0

- eval: E9
  run_id: minted-do-xa-cu-nhanh-E9-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/do-xa-cu-nhanh/probes/px1-cu.sh
  verified_at: 2026-12-26T00:26:52Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E10
  run_id: 9042508
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/do-xa-cu-nhanh/probes/px1-do.sh
  verified_at: 2026-12-26T00:26:52Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E11
  run_id: minted-do-xa-cu-nhanh-E11-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/do-xa-cu-nhanh/probes/may-thu.sh
  verified_at: 2026-12-26T00:26:52Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-do-xa-cu-nhanh-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-26T00:26:52Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-do-xa-cu-nhanh-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-26T00:26:52Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-do-xa-cu-nhanh-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-26T00:26:52Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-do-xa-cu-nhanh-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-26T00:26:52Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-do-xa-cu-nhanh-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-26T00:26:52Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-do-xa-cu-nhanh-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-26T00:26:52Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-do-xa-cu-nhanh-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-26T00:26:52Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-do-xa-cu-nhanh-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-26T00:26:52Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-do-xa-cu-nhanh-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-26T00:26:52Z

## Known limits

## Ngoài hợp đồng

## Analyst

Eval không phân biệt (đạt trên cả nhánh lẫn baseline):

- E6 (`node --test pipeline/lib/dvhc.test.mjs`)
- E7 (`cd pipeline && bash ../db/db-thu.sh oneinvest_suite_px1 --chay node --test --test-concurrency=1 scripts/nap-dvhc.test.mjs`)

Hai phép này thuộc AC-6, vốn đòi phép đã ký của PX1 vẫn đạt trên mã mới; người soát xác nhận chúng là rào hồi quy có chủ ý.

Đuôi đầu ra chuyển cho người viết báo cáo của E1, E2, E4, E5, E7, E9, E10, E11 chỉ có dòng xuất xứ máy phụ và dòng kết thúc, không có các số mà `expected` đòi. Muốn đối số thì mở nhật ký lượt chấm.

`verified_at` chỉ ghi ngày: kết quả chuyển cho người viết báo cáo không có giờ chạy.

### Baseline khong do

- bash _acceptance/do-xa-cu-nhanh/probes/may-thu.sh: bo qua baseline: tep _acceptance/do-xa-cu-nhanh/probes/may-thu.sh co o cay dang kiem nhung chua co o merge-base 1f98ef2bb8aa506a2356f2871dea171237f6592d — eval moi, chay tren code cu khong phan biet gi
- node --test pipeline/lib/do-xa-cu.test.mjs: bo qua baseline: tep pipeline/lib/do-xa-cu.test.mjs co o cay dang kiem nhung chua co o merge-base 1f98ef2bb8aa506a2356f2871dea171237f6592d — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/do-xa-cu-nhanh/probes/px1-cu.sh: bo qua baseline: tep _acceptance/do-xa-cu-nhanh/probes/px1-cu.sh co o cay dang kiem nhung chua co o merge-base 1f98ef2bb8aa506a2356f2871dea171237f6592d — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/do-xa-cu-nhanh/probes/px1-do.sh: bo qua baseline: tep _acceptance/do-xa-cu-nhanh/probes/px1-do.sh co o cay dang kiem nhung chua co o merge-base 1f98ef2bb8aa506a2356f2871dea171237f6592d — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/do-xa-cu-nhanh/probes/may-thu.sh sau-gop: bo qua baseline: tep _acceptance/do-xa-cu-nhanh/probes/may-thu.sh co o cay dang kiem nhung chua co o merge-base 1f98ef2bb8aa506a2356f2871dea171237f6592d — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/do-xa-cu-nhanh/probes/tai-lieu.sh: bo qua baseline: tep _acceptance/do-xa-cu-nhanh/probes/tai-lieu.sh co o cay dang kiem nhung chua co o merge-base 1f98ef2bb8aa506a2356f2871dea171237f6592d — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: mọi eval máy đạt, không eval nào trượt hay bị chặn. Verdict PENDING-JUDGMENT, chờ người quyết ở Cổng Bằng chứng.
