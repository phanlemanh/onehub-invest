---
schema_version: 2
feature_slug: do-s10-tren-stg
verdict: REJECT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: e1163c6a2f7e7caf8391bb7496ef1adf13f6d7e2
human_signoff:
---

# Evidence Report: do-s10-tren-stg

Lý do REJECT: cả bảy eval E1–E7 đạt, nhưng lệnh suite hồi quy `app_ui` (`cd app && npm test`), không gắn eval nào, kết thúc với mã lỗi. Đoạn đuôi đầu ra còn giữ không cho thấy ca nào đỏ: phần cuối hiển thị được là 4/4 ca đạt, sau đó là dòng `dung-cay` và mã thoát của lệnh. Nguyên nhân chưa được xác định từ đầu ra này.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-6 | test | PASS |

## Evidence

Ghi chú chung: `verified_at` là mốc khởi động lượt chấm (`invokedAt` trong `s4-args.json`), không phải giờ chạy riêng của từng lệnh. Đoạn `output` giữ lại chỉ có dấu máy chạy và mã thoát, không có các dòng tên ca mà `expected` nêu. E1–E6 dùng chung một lượt chạy của cùng một lệnh.

- eval: E1
  run_id: minted-do-s10-tren-stg-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.nk_db
  verified_at: 2026-12-26T01:18:40Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E2
  run_id: minted-do-s10-tren-stg-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.nk_db
  verified_at: 2026-12-26T01:18:40Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E3
  run_id: minted-do-s10-tren-stg-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.nk_db
  verified_at: 2026-12-26T01:18:40Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E4
  run_id: minted-do-s10-tren-stg-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.nk_db
  verified_at: 2026-12-26T01:18:40Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E5
  run_id: minted-do-s10-tren-stg-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.nk_db
  verified_at: 2026-12-26T01:18:40Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E6
  run_id: minted-do-s10-tren-stg-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.nk_db
  verified_at: 2026-12-26T01:18:40Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E7
  run_id: minted-do-s10-tren-stg-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-26T01:18:40Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-do-s10-tren-stg-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-26T01:18:40Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-do-s10-tren-stg-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-26T01:18:40Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-do-s10-tren-stg-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 1
  verified_at: 2026-12-26T01:18:40Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-do-s10-tren-stg-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-26T01:18:40Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-do-s10-tren-stg-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-26T01:18:40Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-do-s10-tren-stg-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-26T01:18:40Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-do-s10-tren-stg-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-26T01:18:40Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-do-s10-tren-stg-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-26T01:18:40Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-do-s10-tren-stg-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-26T01:18:40Z

## Known limits

## Ngoài hợp đồng

## Analyst

Không chạy bước đối chứng trên bản trước vòng: bước ấy dựng DB thử ở Mac mini khi không giữ khoá máy (sổ quyết định của hồ sơ). Chiều đỏ của từng tiêu chí nằm trong chính các ca «chiều đỏ FR1-AC-n» của E1–E7.

Eval không phân biệt (xanh cả HEAD lẫn baseline): không có mục nào được liệt kê. Baseline không được đo ở vòng này, nên danh sách rỗng không chứng minh các eval có phân biệt.

## Variance

none — không eval nào chạy nhiều lần.

## Iterations

Round 1: E1–E7 đạt; lệnh suite `app_ui` (`cd app && npm test`) đỏ, chưa xác định được ca gây đỏ từ đoạn đuôi đầu ra. Trả về bước hiện thực.
