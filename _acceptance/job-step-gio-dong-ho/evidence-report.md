---
schema_version: 2
feature_slug: job-step-gio-dong-ho
verdict: BLOCKED
failed_evals: ["E8"]
reason: "Lệnh pipeline_that (node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that') chạy nền quá 30 phút (đến 31:00 theo ps), chưa in dòng kết thúc, tệp đầu ra vẫn 0 byte. Hồ sơ không khai long_running nên áp mặc định 30 phút; lượt này đã dừng tiến trình do chính nó khởi chạy (PID 17148, 17221, 17222, SIGTERM). Đây là chạy quá thời gian, không phải kết quả đạt hay hỏng của suite; không có mã thoát thật. Muốn có kết quả cần khai long_running cho eval hoặc để suite chạy lâu hơn rồi chạy lại. Ngoài ra E8 (lưới chia trần của ZCode) đỏ ở ca (6) chiều đỏ b, xem mục Evidence."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 69a6555d4c6e8ee3f09290b47b176b407ff07a00
human_signoff:
---

# Evidence Report: job-step-gio-dong-ho

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-1 | test | PASS |
| E3 | AC-2 | test | PASS |
| E4 | AC-3 | test | PASS |
| E5 | AC-3 | test | PASS |
| E6 | AC-4 | test | PASS |
| E7 | AC-5 | test | PASS |
| E8 | AC-5 | test | FAIL |
| E9 | AC-5 | test | PASS |
| E10 | AC-6 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-job-step-gio-dong-ho-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.jsg_doc
  verified_at: 2026-12-17T14:10:40Z
  output: |
    node --test scripts/job-step-gio-doc.test.mjs
    ℹ duration_ms 2935.977292

- eval: E4
  run_id: minted-job-step-gio-dong-ho-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.jsg_doc
  verified_at: 2026-12-17T14:10:40Z
  output: |
    node --test scripts/job-step-gio-doc.test.mjs
    ℹ duration_ms 2935.977292

- eval: E6
  run_id: minted-job-step-gio-dong-ho-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.jsg_doc
  verified_at: 2026-12-17T14:10:40Z
  output: |
    node --test scripts/job-step-gio-doc.test.mjs
    ℹ duration_ms 2935.977292

- eval: E10
  run_id: minted-job-step-gio-dong-ho-E10-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.jsg_doc
  verified_at: 2026-12-17T14:10:40Z
  output: |
    node --test scripts/job-step-gio-doc.test.mjs
    ℹ duration_ms 2935.977292

- eval: E2
  run_id: minted-job-step-gio-dong-ho-E2-r1
  exit_code: 0
  baseline: green
  verifier: config:executors.test.jst_unit
  verified_at: 2026-12-17T14:10:40Z
  output: |
    node --test scripts/job-step-thoi-luong.test.mjs
    ℹ duration_ms 12678.080084

- eval: E3
  run_id: minted-job-step-gio-dong-ho-E3-r1
  exit_code: 0
  baseline: green
  verifier: config:executors.test.jst_unit
  verified_at: 2026-12-17T14:10:40Z
  output: |
    node --test scripts/job-step-thoi-luong.test.mjs
    ℹ duration_ms 12678.080084

- eval: E5
  run_id: minted-job-step-gio-dong-ho-E5-r1
  exit_code: 0
  baseline: green
  verifier: config:executors.test.do_luot_dem
  verified_at: 2026-12-17T14:10:40Z
  output: |
    bash _acceptance/s03-tran-thoi-gian-luot-nap/ap-may-thu/do-luot-dem.test.sh
    DO-LUOT-DEM OK

- eval: E7
  run_id: minted-job-step-gio-dong-ho-E7-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.test.jst_regress
  verified_at: 2026-12-17T14:10:40Z
  output: |
    node --test scripts/job-exit.test.mjs scripts/s03-nap-nhanh.test.mjs scripts/zalo-import-job.test.mjs scripts/zalo-import-job-nhe.test.mjs scripts/enrich-buoc-job.test.mjs
    ℹ duration_ms 10103.56475

- eval: E8
  run_id: minted-job-step-gio-dong-ho-E8-r1
  exit_code: 1
  baseline: n-a
  verifier: config:executors.test.ht13_chia_tran
  verified_at: 2026-12-17T14:10:40Z
  output: |
    node --test --test-concurrency=1 scripts/zalo-import-chia-tran-zcode.test.mjs
    Ca đỏ: «2311-5 (6) chiều đỏ b: bản sao bỏ KILL ân hạn → node phớt TERM bị TERM mãi không chết, mồ côi (đỏ «sống mồ côi»)» (1135 ms).
    Phép khẳng định mong thông điệp khớp /sống mồ côi/ nhưng nhận được «AssertionError: (6) đồng hồ tổng bắn»
    (scripts/zalo-import-chia-tran-zcode.test.mjs:297, qua voiRoot tại dòng 110).

- eval: E9
  run_id: minted-job-step-gio-dong-ho-E9-r1
  exit_code: 0
  baseline: green
  verifier: config:executors.test.ht13_tran
  verified_at: 2026-12-17T14:10:40Z
  output: |
    node --test --test-concurrency=1 scripts/zalo-import-tran.test.mjs
    ℹ duration_ms 63241.880666

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-job-step-gio-dong-ho-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-17T14:10:40Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-job-step-gio-dong-ho-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-17T14:10:40Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-job-step-gio-dong-ho-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-17T14:10:40Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-job-step-gio-dong-ho-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-17T14:10:40Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-job-step-gio-dong-ho-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-17T14:10:40Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-job-step-gio-dong-ho-SUITE-test_that-r1
  exit_code: n-a (quá 30 phút, tiến trình bị dừng, không có mã thoát thật)
  verified_at: 2026-12-17T14:10:40Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-job-step-gio-dong-ho-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-17T14:10:40Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-job-step-gio-dong-ho-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-17T14:10:40Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-job-step-gio-dong-ho-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-17T14:10:40Z

## Known limits

## Ngoài hợp đồng

## Analyst

Eval không phân biệt (xanh trên cả HEAD lẫn baseline, chứng minh harness chứ không phải tính năng):

- E2, E3: node --test scripts/job-step-thoi-luong.test.mjs
- E5: bash _acceptance/s03-tran-thoi-gian-luot-nap/ap-may-thu/do-luot-dem.test.sh
- E9: node --test --test-concurrency=1 scripts/zalo-import-tran.test.mjs

Baseline không đo:

- node --test scripts/job-step-gio-doc.test.mjs: bo qua baseline: tep scripts/job-step-gio-doc.test.mjs co o cay dang kiem nhung chua co o merge-base 1938ceffb25157e75fa97ffd79ff3ff534d557bd — eval moi, chay tren code cu khong phan biet gi
- node --test --test-concurrency=1 scripts/zalo-import-chia-tran-zcode.test.mjs: baseline vuot tran 180 giay/lenh — da dung ca cay tien trinh; BLOCKED ha tang, khong phai ket qua cua code cu

Lệnh không gắn eval đã hỏng: node --test --test-concurrency=1 scripts/zalo-import-chia-tran-zcode.test.mjs (gắn E8).

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: E8 đỏ ở ca (6) chiều đỏ b của lưới chia trần ZCode; suite pipeline_that quá 30 phút nên bị dừng (BLOCKED hạ tầng, cần khai long_running rồi chạy lại). Trả về triển khai.
