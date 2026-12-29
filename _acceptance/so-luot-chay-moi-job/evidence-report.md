---
schema_version: 2
feature_slug: so-luot-chay-moi-job
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 20c6161fcfad31a98697659668d7fcc0f0feea27
human_signoff: Mạnh 2026-12-23
---

# Evidence Report: so-luot-chay-moi-job

còn 1 mục trong hợp đồng chưa định đoạt — người quyết ở Cổng Bằng chứng

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | test | PASS |
| E8 | AC-7 | script | PASS |
| E9 | AC-8 | test | PASS |
| E10 | AC-9 | script | PASS |
| E11 | AC-8 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-so-luot-chay-moi-job-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.slm_db
  verified_at: 2026-12-23T11:15:44Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

- eval: E2
  run_id: minted-so-luot-chay-moi-job-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.slm_db
  verified_at: 2026-12-23T11:15:44Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

- eval: E3
  run_id: minted-so-luot-chay-moi-job-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.slm_db
  verified_at: 2026-12-23T11:15:44Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

- eval: E4
  run_id: minted-so-luot-chay-moi-job-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.slm_db
  verified_at: 2026-12-23T11:15:44Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

- eval: E5
  run_id: minted-so-luot-chay-moi-job-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.slm_thuan
  verified_at: 2026-12-23T11:15:44Z
  output: |
    ℹ duration_ms 679.889708
    __EXIT=0

- eval: E6
  run_id: minted-so-luot-chay-moi-job-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.slm_log_that
  verified_at: 2026-12-23T11:15:44Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

- eval: E7
  run_id: minted-so-luot-chay-moi-job-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.slm_thuan
  verified_at: 2026-12-23T11:15:44Z
  output: |
    ℹ duration_ms 679.889708
    __EXIT=0

- eval: E8
  run_id: minted-so-luot-chay-moi-job-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.slm_diff
  verified_at: 2026-12-23T11:15:44Z
  output: |
    SLM-AC-7 đạt: 41 tệp đổi, vùng job chỉ hai tệp cho phép · 3065 dòng thêm, 0 dòng mang tên của 6 nguồn · số thứ nhất: 0% → chưa đo ở đây, có sổ · kho tạm đạt
    __EXIT=0

- eval: E9
  run_id: minted-so-luot-chay-moi-job-E9-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.slm_db
  verified_at: 2026-12-23T11:15:44Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

- eval: E10
  run_id: minted-so-luot-chay-moi-job-E10-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.slm_bt5
  verified_at: 2026-12-23T11:15:44Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

- eval: E11
  run_id: minted-so-luot-chay-moi-job-E11-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.slm_ho_so_ap
  verified_at: 2026-12-23T11:15:44Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-so-luot-chay-moi-job-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-23T11:15:44Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-so-luot-chay-moi-job-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-23T11:15:44Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-so-luot-chay-moi-job-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-23T11:15:44Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-so-luot-chay-moi-job-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-23T11:15:44Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-so-luot-chay-moi-job-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-23T11:15:44Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-so-luot-chay-moi-job-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-23T11:15:44Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-so-luot-chay-moi-job-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-23T11:15:44Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-so-luot-chay-moi-job-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-23T11:15:44Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-so-luot-chay-moi-job-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-23T11:15:44Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — không eval nào được ghi là xanh trên cả HEAD lẫn baseline. Baseline của mọi eval là n-a, nên vòng này cũng không có bằng chứng eval nào đỏ trên code cũ.

### Baseline khong do

- bash db/db-thu.sh oneinvest_suite_slm --chay-trong node --test --test-concurrency=1 pipeline/scripts/so-luot-chay-moi-job.test.mjs: bo qua baseline: tep pipeline/scripts/so-luot-chay-moi-job.test.mjs co o cay dang kiem nhung chua co o merge-base 28e78ee2256087faf1692bfb08e953e8e26dd59f — eval moi, chay tren code cu khong phan biet gi
- node --test pipeline/scripts/so-luot-chay-moi-job-thuan.test.mjs: bo qua baseline: tep pipeline/scripts/so-luot-chay-moi-job-thuan.test.mjs co o cay dang kiem nhung chua co o merge-base 28e78ee2256087faf1692bfb08e953e8e26dd59f — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/so-luot-chay-moi-job/probes/log-that.sh: bo qua baseline: tep _acceptance/so-luot-chay-moi-job/probes/log-that.sh co o cay dang kiem nhung chua co o merge-base 28e78ee2256087faf1692bfb08e953e8e26dd59f — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/so-luot-chay-moi-job/probes/diff-vong.mjs: bo qua baseline: tep _acceptance/so-luot-chay-moi-job/probes/diff-vong.mjs co o cay dang kiem nhung chua co o merge-base 28e78ee2256087faf1692bfb08e953e8e26dd59f — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/so-luot-chay-moi-job/probes/bo-thu-bt5.sh: bo qua baseline: tep _acceptance/so-luot-chay-moi-job/probes/bo-thu-bt5.sh co o cay dang kiem nhung chua co o merge-base 28e78ee2256087faf1692bfb08e953e8e26dd59f — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/so-luot-chay-moi-job/probes/ho-so-ap.sh: bo qua baseline: tep _acceptance/so-luot-chay-moi-job/probes/ho-so-ap.sh co o cay dang kiem nhung chua co o merge-base 28e78ee2256087faf1692bfb08e953e8e26dd59f — eval moi, chay tren code cu khong phan biet gi

## Variance

none — không eval nào chạy nhiều lần cho kết quả lẫn.

## Iterations

Round 1: E1–E11 đạt, các lệnh suite đạt; không eval nào hỏng.


### Re-pin lần 1 — 2026-12-23, do lấy main 8faba5ded có HT86; BT6 sửa bộ nạp, view và bộ thử mà BT5 đã đo
run_id: repin-20261223T162504Z-34311
sha: 20c6161fcfad31a98697659668d7fcc0f0feea27 · suites: 9 lệnh exit 0 · evals: 11/11 eval máy đạt kỳ vọng · giữ theo phần đổi từ ab9d719 (paths không giao phần đổi, không chạy lại): E1←minted-so-luot-chay-moi-job-E1-r1, E2←minted-so-luot-chay-moi-job-E2-r1, E3←minted-so-luot-chay-moi-job-E3-r1, E4←minted-so-luot-chay-moi-job-E4-r1, E5←minted-so-luot-chay-moi-job-E5-r1, E6←minted-so-luot-chay-moi-job-E6-r1, E7←minted-so-luot-chay-moi-job-E7-r1, E8←minted-so-luot-chay-moi-job-E8-r1, E9←minted-so-luot-chay-moi-job-E9-r1, E10←minted-so-luot-chay-moi-job-E10-r1, E11←minted-so-luot-chay-moi-job-E11-r1
