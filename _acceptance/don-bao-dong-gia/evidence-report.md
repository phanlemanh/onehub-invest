---
schema_version: 2
feature_slug: don-bao-dong-gia
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: cd9cd7e6024e8b6848fb79ed4cfe671b7d8d8326
human_signoff: Mạnh 2026-12-22
---

# Evidence Report: don-bao-dong-gia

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
| E10 | AC-10 | script | PASS |
| E11 | AC-10 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-don-bao-dong-gia-E1-r3
  exit_code: 0
  baseline: n-a
  verifier: scripts/canh-bao-job.test.mjs
  verified_at: 2026-12-22T09:23:42Z
  output: |
    ℹ duration_ms 538.707458

    __EXIT=0

- eval: E2
  run_id: minted-don-bao-dong-gia-E2-r3
  exit_code: 0
  baseline: n-a
  verifier: scripts/canh-bao-job.test.mjs
  verified_at: 2026-12-22T09:23:42Z
  output: |
    ℹ duration_ms 13796.763167

    __EXIT=0

- eval: E3
  run_id: minted-don-bao-dong-gia-E3-r3
  exit_code: 0
  baseline: n-a
  verifier: scripts/canh-bao-job.test.mjs
  verified_at: 2026-12-22T09:23:42Z
  output: |
    ℹ duration_ms 85.104209

    __EXIT=0

- eval: E4
  run_id: minted-don-bao-dong-gia-E4-r3
  exit_code: 0
  baseline: n-a
  verifier: scripts/canh-bao-job.test.mjs
  verified_at: 2026-12-22T09:23:42Z
  output: |
    ℹ duration_ms 131.102458

    __EXIT=0

- eval: E5
  run_id: minted-don-bao-dong-gia-E5-r3
  exit_code: 0
  baseline: n-a
  verifier: scripts/canh-bao-job.test.mjs
  verified_at: 2026-12-22T09:23:42Z
  output: |
    ℹ duration_ms 130.788

    __EXIT=0

- eval: E6
  run_id: minted-don-bao-dong-gia-E6-r3
  exit_code: 0
  baseline: n-a
  verifier: scripts/canh-bao-job.test.mjs
  verified_at: 2026-12-22T09:23:42Z
  output: |
    ℹ duration_ms 3407.353792

    __EXIT=0

- eval: E7
  run_id: minted-don-bao-dong-gia-E7-r3
  exit_code: 0
  baseline: n-a
  verifier: scripts/canh-bao-job.test.mjs
  verified_at: 2026-12-22T09:23:42Z
  output: |
    ℹ duration_ms 9889.464916

    __EXIT=0

- eval: E8
  run_id: minted-don-bao-dong-gia-E8-r3
  exit_code: 0
  baseline: n-a
  verifier: scripts/canh-bao-job.test.mjs
  verified_at: 2026-12-22T09:23:42Z
  output: |
    ℹ duration_ms 140.078333

    __EXIT=0

- eval: E9
  run_id: minted-don-bao-dong-gia-E9-r3
  exit_code: 0
  baseline: n-a
  verifier: scripts/canh-bao-job.test.mjs
  verified_at: 2026-12-22T09:23:42Z
  output: |
    ℹ duration_ms 219547.751875

    __EXIT=0

- eval: E10
  run_id: minted-don-bao-dong-gia-E10-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/don-bao-dong-gia/rang/chay-kho.mjs
  verified_at: 2026-12-22T09:23:42Z
  output: |
    ℹ duration_ms 13118.944291

    __EXIT=0

- eval: E11
  run_id: minted-don-bao-dong-gia-E11-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-22T09:23:42Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-don-bao-dong-gia-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 0
  verified_at: 2026-12-22T09:23:42Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-don-bao-dong-gia-SUITE-lint-r3
  exit_code: 0
  verified_at: 2026-12-22T09:23:42Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-don-bao-dong-gia-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r3
  exit_code: 0
  verified_at: 2026-12-22T09:23:42Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-don-bao-dong-gia-SUITE-test_a-r3
  exit_code: 0
  verified_at: 2026-12-22T09:23:42Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-don-bao-dong-gia-SUITE-test_b-r3
  exit_code: 0
  verified_at: 2026-12-22T09:23:42Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-don-bao-dong-gia-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-12-22T09:23:42Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-don-bao-dong-gia-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2026-12-22T09:23:42Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-don-bao-dong-gia-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r3
  exit_code: 0
  verified_at: 2026-12-22T09:23:42Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — không eval nào đo được là xanh trên cả HEAD lẫn baseline. Baseline của cả 11 eval đều là n-a, nên lượt này không chứng minh được eval nào phân biệt code mới với code cũ.

verified_at trong các khối trên là giờ gọi lượt chấm vòng 3 (trường invokedAt của s4-args.json), không phải giờ kết thúc riêng của từng lệnh.

### Baseline khong do

- node --test --test-name-pattern '^VH5-AC-1 ' scripts/canh-bao-job.test.mjs: bo qua baseline: tep scripts/canh-bao-job.test.mjs co o cay dang kiem nhung chua co o merge-base ed59a0926db9c999daab40b75dc4b9dcfe233ecd — eval moi, chay tren code cu khong phan biet gi
- node --test --test-name-pattern '^VH5-AC-2 ' scripts/canh-bao-job.test.mjs: bo qua baseline: tep scripts/canh-bao-job.test.mjs co o cay dang kiem nhung chua co o merge-base ed59a0926db9c999daab40b75dc4b9dcfe233ecd — eval moi, chay tren code cu khong phan biet gi
- node --test --test-name-pattern '^VH5-AC-3 ' scripts/canh-bao-job.test.mjs: bo qua baseline: tep scripts/canh-bao-job.test.mjs co o cay dang kiem nhung chua co o merge-base ed59a0926db9c999daab40b75dc4b9dcfe233ecd — eval moi, chay tren code cu khong phan biet gi
- node --test --test-name-pattern '^VH5-AC-4 ' scripts/canh-bao-job.test.mjs: bo qua baseline: tep scripts/canh-bao-job.test.mjs co o cay dang kiem nhung chua co o merge-base ed59a0926db9c999daab40b75dc4b9dcfe233ecd — eval moi, chay tren code cu khong phan biet gi
- node --test --test-name-pattern '^VH5-AC-5 ' scripts/canh-bao-job.test.mjs: bo qua baseline: tep scripts/canh-bao-job.test.mjs co o cay dang kiem nhung chua co o merge-base ed59a0926db9c999daab40b75dc4b9dcfe233ecd — eval moi, chay tren code cu khong phan biet gi
- node --test --test-name-pattern '^VH5-AC-6 ' scripts/canh-bao-job.test.mjs: bo qua baseline: tep scripts/canh-bao-job.test.mjs co o cay dang kiem nhung chua co o merge-base ed59a0926db9c999daab40b75dc4b9dcfe233ecd — eval moi, chay tren code cu khong phan biet gi
- node --test --test-name-pattern '^VH5-AC-7 ' scripts/canh-bao-job.test.mjs: bo qua baseline: tep scripts/canh-bao-job.test.mjs co o cay dang kiem nhung chua co o merge-base ed59a0926db9c999daab40b75dc4b9dcfe233ecd — eval moi, chay tren code cu khong phan biet gi
- node --test --test-name-pattern '^VH5-AC-8 ' scripts/canh-bao-job.test.mjs: bo qua baseline: tep scripts/canh-bao-job.test.mjs co o cay dang kiem nhung chua co o merge-base ed59a0926db9c999daab40b75dc4b9dcfe233ecd — eval moi, chay tren code cu khong phan biet gi
- node --test --test-name-pattern '^VH5-AC-9 ' scripts/canh-bao-job.test.mjs: bo qua baseline: tep scripts/canh-bao-job.test.mjs co o cay dang kiem nhung chua co o merge-base ed59a0926db9c999daab40b75dc4b9dcfe233ecd — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/don-bao-dong-gia/rang/chay-kho.mjs && node --test scripts/canh-bao-day.test.mjs: bo qua baseline: tep _acceptance/don-bao-dong-gia/rang/chay-kho.mjs co o cay dang kiem nhung chua co o merge-base ed59a0926db9c999daab40b75dc4b9dcfe233ecd — eval moi, chay tren code cu khong phan biet gi
- node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that': baseline vuot tran 180 giay/lenh — da dung ca cay tien trinh; BLOCKED ha tang, khong phai ket qua cua code cu

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: bị trả lại theo phán của giám sát — làn soát thấy bảy tệp nhật ký mẫu chưa vào commit và lỗi ở AC-5, AC-6 (sổ quyết định d-19, d-20, d-22). Quay lại sửa.
Round 2: ghi là trượt vì phát hiện ở E9 — đối chứng đã duyệt bị thay bằng phép đo khác (sổ quyết định d-30, d-31). Quay lại sửa.
Round 3: E1–E11 và tám lệnh suite đều xanh ở cd9cd7e60; chờ người quyết ở Cổng 2. Sổ quyết định d-30 và d-34 đánh dấu xem lại ở Cổng 2; các chỗ phép đo còn khác chữ đã duyệt ghi ở do/doi-chieu-eval.md.
