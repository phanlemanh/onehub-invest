---
schema_version: 2
feature_slug: ui-capture-thieu-database-url
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 5ca8bf795ff01daf484490d49951a2ae979056f3
human_signoff: Mạnh 2026-12-04
---

# Evidence Report: ui-capture-thieu-database-url

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-ui-capture-thieu-database-url-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ui_capture_rao_db
  verified_at: 2026-12-04T03:05:23Z
  output: |
    node --test scripts/ui-capture-rao-db.test.mjs
    ℹ duration_ms 10496.04875
    lệnh kết thúc với mã 0

- eval: E2
  run_id: minted-ui-capture-thieu-database-url-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ui_capture_rao_db
  verified_at: 2026-12-04T03:05:23Z
  output: |
    node --test scripts/ui-capture-rao-db.test.mjs
    ℹ duration_ms 10496.04875
    lệnh kết thúc với mã 0

- eval: E3
  run_id: minted-ui-capture-thieu-database-url-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ui_capture_rao_db
  verified_at: 2026-12-04T03:05:23Z
  output: |
    node --test scripts/ui-capture-rao-db.test.mjs
    ℹ duration_ms 10496.04875
    lệnh kết thúc với mã 0

- eval: E4
  run_id: minted-ui-capture-thieu-database-url-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ui_capture_rao_db
  verified_at: 2026-12-04T03:05:23Z
  output: |
    node --test scripts/ui-capture-rao-db.test.mjs
    ℹ duration_ms 10496.04875
    lệnh kết thúc với mã 0

- eval: E5
  run_id: minted-ui-capture-thieu-database-url-E5-r1
  exit_code: 0
  baseline: green
  verifier: config:executors.test.ui_capture_login
  verified_at: 2026-12-04T03:05:23Z
  output: |
    node --test scripts/ui-capture-login.test.mjs
    ℹ duration_ms 156.033292
    lệnh kết thúc với mã 0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-ui-capture-thieu-database-url-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-04T03:05:23Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-ui-capture-thieu-database-url-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-04T03:05:23Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-ui-capture-thieu-database-url-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-04T03:05:23Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-ui-capture-thieu-database-url-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-04T03:05:23Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-ui-capture-thieu-database-url-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-04T03:05:23Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-ui-capture-thieu-database-url-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-04T03:05:23Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-ui-capture-thieu-database-url-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-04T03:05:23Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-ui-capture-thieu-database-url-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-04T03:05:23Z

## Suite: đã chạy hay bị bỏ qua

Mã thoát 0 ở khối trên là mã của lệnh bọc `suite-neu-doi`; bảng này mới nói suite có chạy thật không.

| Suite | Trạng thái | Số ca |
|---|---|---|
| agent | chạy, đạt | 432: 431 đạt, 1 bỏ qua, 0 đỏ |
| app | chạy, đạt (tsc và lint: 0 lỗi, 5 cảnh báo) | không đếm ca |
| app_ui | chạy, đạt | 1406: 1392 đạt, 14 bỏ qua, 0 đỏ |
| pipeline_a | chạy, đạt | 495: 474 đạt, 21 bỏ qua, 0 đỏ |
| pipeline_b | chạy, đạt | 962: 960 đạt, 2 bỏ qua, 0 đỏ |
| pipeline_that | BỎ QUA: nhánh không đổi tệp trong vùng của suite | không có |
| ui_lint_rules | BỎ QUA: nhánh không đổi tệp trong vùng của suite | không có |
| portal_static | BỎ QUA: nhánh không đổi tệp trong vùng của suite | không có |

Eval: E1–E4 chung lệnh ui_capture_rao_db (33 ca, 33 đạt, 0 đỏ, 0 bỏ qua); E5 lệnh ui_capture_login (15 ca, 15 đạt, 0 đỏ, 0 bỏ qua).

## Giờ chạy thật và cách chạy

Máy chấm: M5. Người chấm: M5.chấm-1 gọi Workflow `wf_8163aa4c-520`, 17 tác tử, 0 lỗi, từ khoảng 03:06Z tới 03:28Z ngày 04/12.
Các dòng `verified_at: 2026-12-04T03:05:23Z` là giờ dựng đề bài, không phải giờ chạy.
Tải máy lúc dựng đề, ngay trước khi gọi: 5,46.
Trước đó một lượt gọi (`wf_3b14eb84-e55`) bị workflow từ chối sau 3 ms vì đề thiếu dấu của khối luật thời gian: 0 tác tử, 0 lệnh chạy, không tính vòng.
Mốc so sánh đặt tay là `98ffa91bb` (đỉnh origin/main mà nhánh đã gộp), vì nhánh main trên M5 chậm.
Đề bài gửi workflow bỏ hai bản chụp cây (thuocChup, cayChup) và chỉ giữ khối luật thời gian công cụ; bản đủ ở `s4-args-r1.json`.

## Known limits

Không mục nào được thêm ở vòng này.

## Ngoài hợp đồng

Một mục mức thấp, đề xuất ghi Known limits, người quyết: xem `review-findings.md`. Ca RD-4 (địa chỉ trang không đọc được) chỉ kiểm
công cụ có dừng, không kiểm nó dừng vì đúng lý do đó.

## Analyst

Eval không phân biệt (xanh cả trên code hiện tại lẫn baseline):
- node --test scripts/ui-capture-login.test.mjs: E5 (regression-guard có chủ ý)

Baseline không đo:
- node --test scripts/ui-capture-rao-db.test.mjs: bo qua baseline: tep scripts/ui-capture-rao-db.test.mjs co o cay dang kiem nhung chua co o merge-base 98ffa91bb23750beb2ba6a6598de9332cb18103f — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval chạy một lần, xác định, không có phương sai.

## Iterations

Round 1: E1, E2, E3, E4, E5 đều đạt; không eval nào hỏng. Không có judgment item, không có eval ui-check.
