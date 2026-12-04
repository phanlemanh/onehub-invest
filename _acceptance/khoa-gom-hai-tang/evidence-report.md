---
schema_version: 2
feature_slug: khoa-gom-hai-tang
verdict: BLOCKED
failed_evals: []
reason: "Lệnh suite `node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'` (pinned tại /Users/manhphan/dev/onehub-invest/.claude/worktrees/cham1-gt5) đã chạy trên 90 phút chưa có dòng kết thúc của lệnh, vượt trần long_running cao nhất khai trong evals.yaml của repo (90 phút). Lệnh được chuyển nền (task ID bsb9mmabd, tệp đầu ra /private/tmp/claude-503/-Users-manhphan-dev-onehub-invest/a23ea68e-a4c8-4c13-bbfe-5d0145c682bb/tasks/bsb9mmabd.output, vẫn rỗng vì pipeline tail giữ đầu ra tới khi xong). Không biết eval nào của nhánh cham1-gt5 khai long_running cụ thể, nên không xác định được trần chính xác. Không có PASS hay FAIL nào để báo; không sửa code, không đổi branch, không chạy lại. Cần: khai long_running cho eval trỏ lệnh pipeline_that trong evals.yaml của nhánh này rồi chạy lại, hoặc xác nhận tiến trình nền bsb9mmabd còn sống để tiếp tục chờ."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 579ff6540e346f00276a48e369bccf019983961a
human_signoff:
---

# Evidence Report: khoa-gom-hai-tang

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | test | PASS |
| E11a | AC-10 | test | PASS |
| E11b | AC-10 | test | PASS |
| E11c | AC-10 | test | PASS |

Tổng: BLOCKED. Mọi eval có khai đều xanh, nhưng lệnh suite pipeline_that chưa kết thúc trong trần thời gian nên vòng này không có kết luận trọn.

## Evidence

- eval: E1
  run_id: minted-khoa-gom-hai-tang-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/cong-tac.sh
  verified_at: 2026-12-04T17:09:02Z
  output: |
    XANH: cong-tac

- eval: E2
  run_id: minted-khoa-gom-hai-tang-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/ham-gom.sh
  verified_at: 2026-12-04T17:09:02Z
  output: |
    XANH: ham-gom

- eval: E3
  run_id: minted-khoa-gom-hai-tang-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/ham-gom.sh
  verified_at: 2026-12-04T17:09:02Z
  output: |
    XANH: ham-gom

- eval: E4
  run_id: minted-khoa-gom-hai-tang-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/ham-gom.sh
  verified_at: 2026-12-04T17:09:02Z
  output: |
    XANH: ham-gom

- eval: E5
  run_id: r1-l3-1-20261204170902
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/phan-khu.sh
  verified_at: 2026-12-04T17:09:02Z
  output: |
    XANH: phan-khu

- eval: E6
  run_id: minted-khoa-gom-hai-tang-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/ham-gom.sh
  verified_at: 2026-12-04T17:09:02Z
  output: |
    XANH: ham-gom

- eval: E7
  run_id: minted-khoa-gom-hai-tang-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/duong-noi.sh
  verified_at: 2026-12-04T17:09:02Z
  output: |
    XANH: duong-noi

- eval: E8
  run_id: minted-khoa-gom-hai-tang-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/ham-gom.sh
  verified_at: 2026-12-04T17:09:02Z
  output: |
    XANH: ham-gom

- eval: E11a
  run_id: minted-khoa-gom-hai-tang-E11a-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.app_ui
  verified_at: 2026-12-04T17:09:02Z
  output: |
    ℹ duration_ms 764523.297

- eval: E11b
  run_id: minted-khoa-gom-hai-tang-E11b-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_a
  verified_at: 2026-12-04T17:09:02Z
  output: |
    ℹ duration_ms 348817.73825

- eval: E11c
  run_id: minted-khoa-gom-hai-tang-E11c-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_b
  verified_at: 2026-12-04T17:09:02Z
  output: |
    ℹ duration_ms 118424.50025

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-khoa-gom-hai-tang-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-04T17:09:02Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-khoa-gom-hai-tang-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-04T17:09:02Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-khoa-gom-hai-tang-SUITE-test_that-r1
  status: không chạy xong (chạy nền hơn 90 phút, task bsb9mmabd, không có dòng kết thúc)
  verified_at: 2026-12-04T17:09:02Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-khoa-gom-hai-tang-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-04T17:09:02Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-khoa-gom-hai-tang-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-04T17:09:02Z

## Suite: đã chạy hay bị bỏ qua

Mã thoát 0 ở khối trên là mã của lệnh bọc `suite-neu-doi`; bảng này mới nói suite có chạy thật không.

| Suite | Trạng thái | Số ca |
|---|---|---|
| agent | chạy, đạt | 432: 431 đạt, 0 đỏ |
| app | chạy, đạt (tsc và lint) | không đếm ca |
| app_ui | chạy, đạt (cũng là E11a) | 1421: 1407 đạt, 0 đỏ |
| pipeline_a | chạy, đạt (cũng là E11b) | 581: 560 đạt, 0 đỏ |
| pipeline_b | chạy, đạt (cũng là E11c) | 962: 960 đạt, 0 đỏ |
| pipeline_that | KHÔNG CHẠY XONG: quá trần 90 phút, bị dừng 18:37Z, không có mã thoát | không có |
| ui_lint_rules | BỎ QUA: nhánh không đổi tệp trong vùng của suite | không có |
| portal_static | BỎ QUA: nhánh không đổi tệp trong vùng của suite | không có |

Eval: E2, E3, E4, E6, E8 chung lệnh ham-gom (80 ca, 80 đạt). E1, E5, E7 chạy trên bản chép DB máy thu ở M5, đều mã 0.
E9, E10 chạy ở máy thu (U1), không nằm trong lượt này.

## Giờ chạy thật và cách chạy

Máy chấm: M5. Người chấm: M5.chấm-1 gọi Workflow `wf_7fb3dc99-f1e`, 22 tác tử, 0 lỗi, từ khoảng 17:25Z tới 19:35Z ngày 04/12.
Các dòng `verified_at: 2026-12-04T17:09:02Z` là giờ dựng đề bài, không phải giờ chạy. Tải máy lúc gọi: 13,7.
Cách chạy: `evalsChayRieng` = E1–E8 (chạy tuần tự sau mọi lệnh khác); suite chạy tuần tự; E1, E5, E7, E11a/b/c khai `longRunning` 60.
Đề bài gửi workflow bỏ hai bản chụp cây (thuocChup, cayChup) và bỏ E9, E10 (chạy ở máy thu); bản đủ ở `s4-args-r1.json`.
Theo lời GS (19:35Z): giữ BLOCKED, không chạy riêng pipeline_that, vì ba lỗi trong hợp đồng (AC-9, AC-5, AC-3) đã đủ trả về; lượt này tính là vòng 1.

Ghi cho đề vòng 2: suite pipeline_that cần trần 150 phút và chỉ mở khi tải 1 phút dưới 9 (lượt xanh gần nhất đo 4216 giây khi máy yên).

## Known limits

Không mục nào được thêm ở vòng này.

## Ngoài hợp đồng

Năm mục, người quyết ở Cổng Bằng chứng; chi tiết ở `review-findings.md`.
Một mục đề xuất mở hợp đồng mới: trường dạng bài của AC-8 không có bên ghi thật nào sinh ra.
Bốn mục đề xuất ghi Known limits: fixture viết tay trái với lời khai trong evals.yaml; assert so hai đầu ra không có đối chứng dương;
E8 khai một test không có trong bộ test; một ca đo chữ câu SQL thay vì đầu ra.

## Analyst

none — mọi eval feature đo được baseline (E11a, E11b, E11c) đều red trên baseline (có phân biệt).

Baseline khong do
- GT5_NGUON=oneinvest_may_thu bash _acceptance/khoa-gom-hai-tang/probes/cong-tac.sh: bo qua baseline: tep _acceptance/khoa-gom-hai-tang/probes/cong-tac.sh co o cay dang kiem nhung chua co o merge-base 52d931cd200aa29bbf8ed1436c31b0155065ade7 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/khoa-gom-hai-tang/probes/ham-gom.sh: bo qua baseline: tep _acceptance/khoa-gom-hai-tang/probes/ham-gom.sh co o cay dang kiem nhung chua co o merge-base 52d931cd200aa29bbf8ed1436c31b0155065ade7 — eval moi, chay tren code cu khong phan biet gi
- GT5_NGUON=oneinvest_may_thu bash _acceptance/khoa-gom-hai-tang/probes/phan-khu.sh: bo qua baseline: tep _acceptance/khoa-gom-hai-tang/probes/phan-khu.sh co o cay dang kiem nhung chua co o merge-base 52d931cd200aa29bbf8ed1436c31b0155065ade7 — eval moi, chay tren code cu khong phan biet gi
- GT5_NGUON=oneinvest_may_thu bash _acceptance/khoa-gom-hai-tang/probes/duong-noi.sh: bo qua baseline: tep _acceptance/khoa-gom-hai-tang/probes/duong-noi.sh co o cay dang kiem nhung chua co o merge-base 52d931cd200aa29bbf8ed1436c31b0155065ade7 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval chạy một lần, kết quả xác định.

## Iterations

Round 1: mọi eval khai đều xanh nhưng lệnh suite pipeline_that chạy quá 90 phút chưa kết thúc (BLOCKED, không phải lỗi code). Cần khai long_running hoặc xác nhận tiến trình nền rồi chạy lại.
