---
schema_version: 2
feature_slug: sao-luu-lui-gan-toa
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 9003fec0259457450e8c1b394d93a5c7512c054a
human_signoff: Mạnh 2026-12-04
---

# Evidence Report: sao-luu-lui-gan-toa

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-4 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-sao-luu-lui-gan-toa-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.sll_ham
  verified_at: 2026-12-04T00:49:41Z
  output: |
    node --test pipeline/scripts/bi-danh-toa/sao-luu-lui.test.mjs
    duration_ms 566.446958

- eval: E2
  run_id: minted-sao-luu-lui-gan-toa-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.sll_ham
  verified_at: 2026-12-04T00:49:41Z
  output: |
    node --test pipeline/scripts/bi-danh-toa/sao-luu-lui.test.mjs
    duration_ms 566.446958

- eval: E4
  run_id: minted-sao-luu-lui-gan-toa-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.sll_ham
  verified_at: 2026-12-04T00:49:41Z
  output: |
    node --test pipeline/scripts/bi-danh-toa/sao-luu-lui.test.mjs
    duration_ms 566.446958

- eval: E3
  run_id: minted-sao-luu-lui-gan-toa-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.sll_db
  verified_at: 2026-12-04T00:49:41Z
  output: |
    bash db/db-thu.sh oneinvest_suite_sll --chay node --test --test-concurrency=1 pipeline/tests/sao-luu-lui.itest.mjs
    duration_ms 19484.677333

- eval: E5
  run_id: minted-sao-luu-lui-gan-toa-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.sll_db
  verified_at: 2026-12-04T00:49:41Z
  output: |
    bash db/db-thu.sh oneinvest_suite_sll --chay node --test --test-concurrency=1 pipeline/tests/sao-luu-lui.itest.mjs
    duration_ms 19484.677333

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-sao-luu-lui-gan-toa-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-04T00:49:41Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-sao-luu-lui-gan-toa-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-04T00:49:41Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-sao-luu-lui-gan-toa-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-04T00:49:41Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-sao-luu-lui-gan-toa-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-04T00:49:41Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-sao-luu-lui-gan-toa-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-04T00:49:41Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-sao-luu-lui-gan-toa-SUITE-test_that-r2
  exit_code: 0
  verified_at: 2026-12-04T00:49:41Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-sao-luu-lui-gan-toa-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-04T00:49:41Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-sao-luu-lui-gan-toa-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-04T00:49:41Z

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

Eval: E1, E2, E4 chung lệnh sll_ham (9 ca, 9 đạt, 0 bỏ qua); E3, E5 chung lệnh sll_db (6 ca, 6 đạt, 0 bỏ qua).

## Giờ chạy thật và cách chạy

Máy chấm: M5. Người chấm: M5.chấm-1 gọi Workflow `wf_d97f880f-f85`, 19 tác tử, 0 lỗi, từ khoảng 01:17Z tới 01:40Z ngày 04/12.
Các dòng `verified_at: 2026-12-04T00:49:41Z` là giờ dựng đề bài, không phải giờ chạy.
Tải máy ngay trước khi gọi 6,02; lúc đó hai bộ pipeline_that của phiên khác đang chạy.
Mốc so sánh đặt tay là `98ffa91bb` (đỉnh origin/main mà nhánh đã gộp), vì nhánh main trên M5 chậm 12 commit.
Đề bài gửi workflow bỏ hai bản chụp cây (thuocChup, cayChup) và chỉ giữ khối luật thời gian công cụ; bản đủ ở `s4-args-r2.json`.

## Known limits

Giới hạn đã duyệt nằm ở mục Notes của `contract.md`.

## Ngoài hợp đồng

Năm mục, đều đề xuất ghi Known limits, người quyết: xem `review-findings.md`. Ba mục mức vừa chỉ ra chỗ bằng chứng hẹp hơn câu kỳ vọng:
E2 vế «tệp không có thoát 5» chỉ đo ca không nối được DB; E5 vế «dòng lạ có sẵn lúc sao lưu» chưa có ca thử; test thuần không nằm trong
lệnh test của CI. Trong hợp đồng có hai mục mức thấp, cùng một lỗi AC-2: `--so` không từ chối tệp của DB khác.

## Analyst

Không đo được trên mã cũ: cả hai lệnh eval dùng tệp test mới, chưa có ở mốc so sánh. Nên không nói được eval nào phân biệt hay không.

Baseline khong do

- node --test pipeline/scripts/bi-danh-toa/sao-luu-lui.test.mjs: bo qua baseline: tep pipeline/scripts/bi-danh-toa/sao-luu-lui.test.mjs co o cay dang kiem nhung chua co o merge-base 98ffa91bb23750beb2ba6a6598de9332cb18103f — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_sll --chay node --test --test-concurrency=1 pipeline/tests/sao-luu-lui.itest.mjs: bo qua baseline: tep pipeline/tests/sao-luu-lui.itest.mjs co o cay dang kiem nhung chua co o merge-base 98ffa91bb23750beb2ba6a6598de9332cb18103f — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 2: tất cả eval máy và lệnh suite đạt; không có judgment item. Các phát hiện của review nằm ở review-findings.md. 
Round 1 (`fd7706089`, 23:58Z 03/12): không có kết quả dùng được. 5 eval xanh, nhưng DC-AC-1 trong app_ui vượt trần giờ (trung vị 53,6 giây,
trần 45), nghi do máy bận; không ghi PASS hay REJECT, không có dòng trong run-log. Review nêu hai lỗi AC-2 và AC-3, P1 đã sửa.
Lượt gọi ở `fc45a3581` (00:38Z) dừng lúc 00:49Z khi chưa có verdict vì P1 đổi sha; không tính vòng.
