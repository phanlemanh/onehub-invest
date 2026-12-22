---
schema_version: 2
feature_slug: pipeline-that-chia-phan
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 59f1da4cd0ccfc131caa430b063f4e896cbdf537
human_signoff: Mạnh 2026-12-22
---

# Evidence Report: pipeline-that-chia-phan

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | test | PASS |
| E8 | AC-8 | test | PASS |
| E9 | AC-2 | script | PASS |

Vòng 3: chín eval và các lệnh suite đều đạt. Soát đối kháng không ghi lỗi nào trong hợp đồng; còn 11 mục ngoài hợp đồng chờ người quyết, nằm ở review-findings.md.

Ba điều cần biết khi đọc bằng chứng:

- Mốc giờ: kết quả máy không mang giờ chạy của từng lệnh. `verified_at` ở mọi khối là mốc có nguồn muộn nhất trước vòng này (bản ghi d-20261222T101854Z-21 trong decisions.jsonl, 10:20Z). Đây là cận dưới, không phải giờ chạy thật.
- E6 soát bản ghi lượt M5 đã lưu trong hồ sơ (số 2383 giây là của bản ghi ấy), không chạy lại trọn bộ.
- E9: đoạn đuôi đầu ra mà vòng này thu được chỉ còn dấu kết thúc, không có các dòng kể từng cảnh. Kết quả dựa vào mã thoát của lệnh. Tệp evidence/e9.txt là bản ghi của bước hiện thực, không được tính là đầu ra của vòng này.

## Evidence

- eval: E1
  run_id: minted-pipeline-that-chia-phan-E1-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/pipeline-that-chia-phan/rang/chay.sh
  verified_at: 2026-12-22T10:26:28Z
  output: |
    ℹ duration_ms 22404.041792
    __EXIT=0

- eval: E2
  run_id: minted-pipeline-that-chia-phan-E2-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/pipeline-that-chia-phan/rang/chay.sh
  verified_at: 2026-12-22T10:26:28Z
  output: |
    ℹ duration_ms 126492.349083
    __EXIT=0

- eval: E3
  run_id: minted-pipeline-that-chia-phan-E3-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/pipeline-that-chia-phan/rang/chay.sh
  verified_at: 2026-12-22T10:26:28Z
  output: |
    ℹ duration_ms 15271.177125
    __EXIT=0

- eval: E4
  run_id: minted-pipeline-that-chia-phan-E4-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/pipeline-that-chia-phan/rang/chay.sh
  verified_at: 2026-12-22T10:26:28Z
  output: |
    ℹ duration_ms 2841.287333
    __EXIT=0

- eval: E5
  run_id: minted-pipeline-that-chia-phan-E5-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/pipeline-that-chia-phan/rang/chay.sh
  verified_at: 2026-12-22T10:26:28Z
  output: |
    ℹ duration_ms 30999.371583
    __EXIT=0

- eval: E6
  run_id: minted-pipeline-that-chia-phan-E6-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/pipeline-that-chia-phan/rang/chay.sh
  verified_at: 2026-12-22T10:26:28Z
  output: |
    E6 xanh — 2383 giây, ba thợ, khe khác oneinvest_suite_vh5kdm_2162
    __EXIT=0

- eval: E7
  run_id: minted-pipeline-that-chia-phan-E7-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/pipeline-that-chia-phan/rang/chay.sh
  verified_at: 2026-12-22T10:26:28Z
  output: |
    E7 xanh — mốc 69343d2d6..b2285411e
    __EXIT=0

- eval: E8
  run_id: minted-pipeline-that-chia-phan-E8-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/pipeline-that-chia-phan/rang/chay.sh
  verified_at: 2026-12-22T10:26:28Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E9
  run_id: minted-pipeline-that-chia-phan-E9-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/pipeline-that-chia-phan/rang/chay.sh
  verified_at: 2026-12-22T10:26:28Z
  output: |
    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-pipeline-that-chia-phan-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 0
  verified_at: 2026-12-22T10:26:28Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-pipeline-that-chia-phan-SUITE-lint-r3
  exit_code: 0
  verified_at: 2026-12-22T10:26:28Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-pipeline-that-chia-phan-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r3
  exit_code: 0
  verified_at: 2026-12-22T10:26:28Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-pipeline-that-chia-phan-SUITE-test_a-r3
  exit_code: 0
  verified_at: 2026-12-22T10:26:28Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-pipeline-that-chia-phan-SUITE-test_b-r3
  exit_code: 0
  verified_at: 2026-12-22T10:26:28Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-pipeline-that-chia-phan-SUITE-test_that-r3
  exit_code: 0
  verified_at: 2026-12-22T10:26:28Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-pipeline-that-chia-phan-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-12-22T10:26:28Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-pipeline-that-chia-phan-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2026-12-22T10:26:28Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-pipeline-that-chia-phan-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r3
  exit_code: 0
  verified_at: 2026-12-22T10:26:28Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — không eval nào được ghi nhận xanh trên cả nhánh lẫn baseline. Baseline không đo được cho E1–E9, nên báo cáo này cũng không khẳng định eval nào đỏ trên code cũ.

### Baseline khong do

- bash _acceptance/pipeline-that-chia-phan/rang/chay.sh E1: bo qua baseline: tep _acceptance/pipeline-that-chia-phan/rang/chay.sh co o cay dang kiem nhung chua co o merge-base ed59a0926db9c999daab40b75dc4b9dcfe233ecd — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/pipeline-that-chia-phan/rang/chay.sh E2: bo qua baseline: tep _acceptance/pipeline-that-chia-phan/rang/chay.sh co o cay dang kiem nhung chua co o merge-base ed59a0926db9c999daab40b75dc4b9dcfe233ecd — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/pipeline-that-chia-phan/rang/chay.sh E3: bo qua baseline: tep _acceptance/pipeline-that-chia-phan/rang/chay.sh co o cay dang kiem nhung chua co o merge-base ed59a0926db9c999daab40b75dc4b9dcfe233ecd — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/pipeline-that-chia-phan/rang/chay.sh E4: bo qua baseline: tep _acceptance/pipeline-that-chia-phan/rang/chay.sh co o cay dang kiem nhung chua co o merge-base ed59a0926db9c999daab40b75dc4b9dcfe233ecd — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/pipeline-that-chia-phan/rang/chay.sh E5: bo qua baseline: tep _acceptance/pipeline-that-chia-phan/rang/chay.sh co o cay dang kiem nhung chua co o merge-base ed59a0926db9c999daab40b75dc4b9dcfe233ecd — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/pipeline-that-chia-phan/rang/chay.sh E6: bo qua baseline: tep _acceptance/pipeline-that-chia-phan/rang/chay.sh co o cay dang kiem nhung chua co o merge-base ed59a0926db9c999daab40b75dc4b9dcfe233ecd — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/pipeline-that-chia-phan/rang/chay.sh E7: bo qua baseline: tep _acceptance/pipeline-that-chia-phan/rang/chay.sh co o cay dang kiem nhung chua co o merge-base ed59a0926db9c999daab40b75dc4b9dcfe233ecd — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/pipeline-that-chia-phan/rang/chay.sh E8: bo qua baseline: tep _acceptance/pipeline-that-chia-phan/rang/chay.sh co o cay dang kiem nhung chua co o merge-base ed59a0926db9c999daab40b75dc4b9dcfe233ecd — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/pipeline-that-chia-phan/rang/chay.sh E9: bo qua baseline: tep _acceptance/pipeline-that-chia-phan/rang/chay.sh co o cay dang kiem nhung chua co o merge-base ed59a0926db9c999daab40b75dc4b9dcfe233ecd — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval chạy một lượt trong vòng này, không có tỉ lệ lẫn lộn. Ghi chú cho E9: eval này đỏ ở vòng 2 và đạt ở vòng này với một lượt; một lượt đạt tự nó không loại được lỗi hiếm. Phép lặp ở bước hiện thực và giới hạn của nó ghi ở decisions.jsonl (d-20261222T082452Z-20: lỗi hiếm hơn khoảng 3% vẫn có thể lọt).

## Iterations

Round 1: E1–E9 và các lệnh suite đều đạt, nhưng soát đối kháng còn lỗi trong hợp đồng ở AC-2 (phép dò tiến trình test của E2 và E9 không thể đỏ, SIGTERM mẹ lúc DB thợ phụ đang dựng để sót DB, kịch bản «đang dựng» của E9 không chứng minh DB phụ từng được dựng). Trả về bước hiện thực.
Round 2: E9 đỏ — dừng cả cây lúc DB thợ phụ đang dựng, DB ấy còn sau 90 giây (AC-2); E1–E8 và các lệnh suite đạt; soát đối kháng thêm một lỗi trong hợp đồng ở AC-3 (đường nhiều thợ thoát khi đầu ra chưa xả hết). Trả về bước hiện thực.
Round 3: E1–E9 và các lệnh suite đều đạt; soát đối kháng không còn lỗi trong hợp đồng, 11 mục ngoài hợp đồng chuyển người quyết.
