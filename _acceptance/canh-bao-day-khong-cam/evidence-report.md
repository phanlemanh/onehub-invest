---
schema_version: 2
feature_slug: canh-bao-day-khong-cam
verdict: BLOCKED
failed_evals: []
reason: "Lệnh `node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'` chạy quá 30 phút chưa xong (bắt đầu 08:46, quá 09:17 +07), tiến trình vẫn đang chạy, chưa có dòng kết thúc. Không có tín hiệu bị công cụ giết: lệnh chạy nền (ID bzzwf3sim) và tệp đầu ra còn trống vì lệnh ghi đầu ra vào tệp tạm, chỉ in khi xong. Chưa đọc được evals.yaml để xác nhận trần long_running của eval pipeline_that nên dùng mốc mặc định 30 phút. Cần khai long_running cho eval pipeline_that trong evals.yaml, hoặc kiểm tra xem suite có bị treo không trước khi chạy lại. Không chạy lại lần thứ hai."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: ae13623618cdb5f6fa9d9d2dcbed11c6dbdd2523
human_signoff:
---

# Evidence Report: canh-bao-day-khong-cam

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | test | PASS |

Cả bảy eval của feature đều xanh. Verdict tổng là BLOCKED vì một lệnh suite hồi quy (pipeline_that) không chạy xong trong hạn, và một lệnh suite khác (app_ui) đỏ do thiếu gói; chi tiết ở mục Lệnh suite bên dưới.

## Evidence

- eval: E1
  run_id: minted-canh-bao-day-khong-cam-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh1c_thu_muc
  verified_at: 2026-12-02T00:56:05Z
  output: |
    ℹ duration_ms 640.267

- eval: E2
  run_id: minted-canh-bao-day-khong-cam-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh1c_loi_khoa
  verified_at: 2026-12-02T00:56:05Z
  output: |
    ℹ duration_ms 1125.650667

- eval: E3
  run_id: minted-canh-bao-day-khong-cam-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh1c_khoa_moi
  verified_at: 2026-12-02T00:56:05Z
  output: |
    ℹ duration_ms 47.838583

- eval: E4
  run_id: minted-canh-bao-day-khong-cam-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh1c_khoa_cu
  verified_at: 2026-12-02T00:56:05Z
  output: |
    ℹ duration_ms 411.682917

- eval: E5
  run_id: minted-canh-bao-day-khong-cam-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh1c_gianh_khoa
  verified_at: 2026-12-02T00:56:05Z
  output: |
    ℹ duration_ms 6824.3175

- eval: E6
  run_id: minted-canh-bao-day-khong-cam-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh1c_tra_khoa
  verified_at: 2026-12-02T00:56:05Z
  output: |
    ℹ duration_ms 53.830416

- eval: E7
  run_id: minted-canh-bao-day-khong-cam-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh1c_hoi_quy
  verified_at: 2026-12-02T00:56:05Z
  output: |
    ℹ duration_ms 13080.122625

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-canh-bao-day-khong-cam-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-02T00:56:05Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-canh-bao-day-khong-cam-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-02T00:56:05Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-canh-bao-day-khong-cam-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: khác 0 (lệnh không gắn eval nào; ca CG9-AC-7 trong tests/hang-gia-doc.test.tsx báo ERR_MODULE_NOT_FOUND: thiếu gói pg khi nạp data-api/src/db/client.ts trong worktree)
  verified_at: 2026-12-02T00:56:05Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-canh-bao-day-khong-cam-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-02T00:56:05Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-canh-bao-day-khong-cam-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-02T00:56:05Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-canh-bao-day-khong-cam-SUITE-test_that-r1
  exit_code: không có (chưa xong sau hơn 30 phút, không đọc được kết quả; xem reason ở frontmatter)
  verified_at: 2026-12-02T00:56:05Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-canh-bao-day-khong-cam-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-02T00:56:05Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-canh-bao-day-khong-cam-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-02T00:56:05Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — không eval feature nào được ghi nhận là xanh trên cả HEAD lẫn baseline. Cả bảy eval đều có baseline n-a (eval mới, không đo được trên code cũ), nên chưa có bằng chứng A/B rằng chúng phân biệt được; chiều đỏ của từng eval chỉ dựa vào các ca chiều-đỏ khai trong evals.yaml.

Baseline khong do
- node --test --test-name-pattern 'VH1C-AC-1 ' scripts/canh-bao-day.test.mjs: bo qua baseline: tep scripts/canh-bao-day.test.mjs co o cay dang kiem nhung chua co o merge-base d8cd6079df05c1dbe9e50a287398493a415bf48c — eval moi, chay tren code cu khong phan biet gi
- node --test --test-name-pattern 'VH1C-AC-2 ' scripts/canh-bao-day.test.mjs: bo qua baseline: tep scripts/canh-bao-day.test.mjs co o cay dang kiem nhung chua co o merge-base d8cd6079df05c1dbe9e50a287398493a415bf48c — eval moi, chay tren code cu khong phan biet gi
- node --test --test-name-pattern 'VH1C-AC-3 ' scripts/canh-bao-day.test.mjs: bo qua baseline: tep scripts/canh-bao-day.test.mjs co o cay dang kiem nhung chua co o merge-base d8cd6079df05c1dbe9e50a287398493a415bf48c — eval moi, chay tren code cu khong phan biet gi
- node --test --test-name-pattern 'VH1C-AC-4 ' scripts/canh-bao-day.test.mjs: bo qua baseline: tep scripts/canh-bao-day.test.mjs co o cay dang kiem nhung chua co o merge-base d8cd6079df05c1dbe9e50a287398493a415bf48c — eval moi, chay tren code cu khong phan biet gi
- node --test --test-name-pattern 'VH1C-AC-5 ' scripts/canh-bao-day.test.mjs: bo qua baseline: tep scripts/canh-bao-day.test.mjs co o cay dang kiem nhung chua co o merge-base d8cd6079df05c1dbe9e50a287398493a415bf48c — eval moi, chay tren code cu khong phan biet gi
- node --test --test-name-pattern 'VH1C-AC-6 ' scripts/canh-bao-day.test.mjs: bo qua baseline: tep scripts/canh-bao-day.test.mjs co o cay dang kiem nhung chua co o merge-base d8cd6079df05c1dbe9e50a287398493a415bf48c — eval moi, chay tren code cu khong phan biet gi
- node --test scripts/canh-bao-day.test.mjs: bo qua baseline: tep scripts/canh-bao-day.test.mjs co o cay dang kiem nhung chua co o merge-base d8cd6079df05c1dbe9e50a287398493a415bf48c — eval moi, chay tren code cu khong phan biet gi

Lệnh suite app_ui đỏ không gắn eval nào: lỗi nằm ở môi trường (gói pg không tìm thấy từ data-api trong worktree), không ở các tệp feature. Cần xử lý riêng hoặc xác nhận là lỗi nền có từ trước.

## Variance

none — mọi eval nhiều lần chạy đều đồng đều (cả bảy eval chạy một lần, tất định).

## Iterations

Round 1: bảy eval feature xanh; verdict BLOCKED vì lệnh suite pipeline_that quá 30 phút chưa xong (cần khai long_running hoặc kiểm treo) và lệnh suite app_ui đỏ do thiếu gói pg trong worktree. Chưa có judgment item nào.
