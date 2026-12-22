---
schema_version: 2
feature_slug: pipeline-that-chia-phan
verdict: REJECT
failed_evals: [E9]
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 2488d292d4e296407c975341c22e22531905314c
human_signoff:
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
| E9 | AC-2 | script | FAIL |

Verdict tổng là REJECT vì E9 đỏ: dừng cả cây tiến trình lúc DB của thợ phụ đang dựng, sau 90 giây DB `oneinvest_suite_pipeline_that_p2_91570` vẫn còn trên cụm. Lượt chấm không ghi DB ấy đã được dọn sau đó hay chưa. Lệnh đỏ duy nhất là lệnh của E9; các lệnh suite đều đạt. Soát đối kháng còn thêm một lỗi trong hợp đồng ở AC-3 (chi tiết ở review-findings.md). Kết quả máy không mang mốc giờ chạy cho từng lệnh, nên `verified_at` chỉ có giờ ở E9 (mốc cuối mà chính đầu ra E9 in); chỗ khác ghi «không ghi được».

## Evidence

- eval: E1
  run_id: minted-pipeline-that-chia-phan-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/pipeline-that-chia-phan/rang/chay.sh
  verified_at: 2026-12-22T04:14:55Z
  output: |
    ℹ duration_ms 21600.901208
    __EXIT=0

- eval: E2
  run_id: minted-pipeline-that-chia-phan-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/pipeline-that-chia-phan/rang/chay.sh
  verified_at: 2026-12-22T04:14:55Z
  output: |
    ℹ duration_ms 69757.6075
    __EXIT=0

- eval: E3
  run_id: minted-pipeline-that-chia-phan-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/pipeline-that-chia-phan/rang/chay.sh
  verified_at: 2026-12-22T04:14:55Z
  output: |
    ℹ duration_ms 12783.595208
    __EXIT=0

- eval: E4
  run_id: minted-pipeline-that-chia-phan-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/pipeline-that-chia-phan/rang/chay.sh
  verified_at: 2026-12-22T04:14:55Z
  output: |
    ℹ duration_ms 1576.682917
    __EXIT=0

- eval: E5
  run_id: minted-pipeline-that-chia-phan-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/pipeline-that-chia-phan/rang/chay.sh
  verified_at: 2026-12-22T04:14:55Z
  output: |
    ℹ duration_ms 27704.614667
    __EXIT=0

- eval: E6
  run_id: minted-pipeline-that-chia-phan-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/pipeline-that-chia-phan/rang/chay.sh
  verified_at: 2026-12-22T04:14:55Z
  output: |
    E6 xanh — 2191 giây, ba thợ, khe khác oneinvest_suite_agent_56754
    __EXIT=0

- eval: E7
  run_id: minted-pipeline-that-chia-phan-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/pipeline-that-chia-phan/rang/chay.sh
  verified_at: 2026-12-22T04:14:55Z
  output: |
    E7 xanh — mốc 69343d2d6..b2285411e
    __EXIT=0

- eval: E8
  run_id: minted-pipeline-that-chia-phan-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/pipeline-that-chia-phan/rang/chay.sh
  verified_at: 2026-12-22T04:14:55Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

- eval: E9
  run_id: minted-pipeline-that-chia-phan-E9-r2
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/pipeline-that-chia-phan/rang/chay.sh
  verified_at: 2026-12-22T04:14:55Z
  output: |
    E9 dừng cả cây khi DB phụ đang dựng: phiên chép DB ấy đang chạy lúc giết, DB còn 1; tiến trình test trước có, còn không
    E9 dừng cả cây khi DB của chính lượt đang dựng: phiên chép DB ấy đang chạy lúc giết, DB còn 0; tiến trình test trước không, còn không
    E9 chiều đỏ: bản sao bỏ theo dõi mẹ để lại oneinvest_suite_pipeline_that_p2_97003 và tiến trình test (đúng kỳ vọng) — tự dọn
    E9 ĐỎ: dừng cả cây khi DB phụ đang dựng: DB của lượt còn sau 90 giây: oneinvest_suite_pipeline_that_p2_91570
    dung-cay: {"ma":1,"dung":null,"lan":null}
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=1

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-pipeline-that-chia-phan-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-22T04:14:55Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-pipeline-that-chia-phan-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-22T04:14:55Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-pipeline-that-chia-phan-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-22T04:14:55Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-pipeline-that-chia-phan-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-22T04:14:55Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-pipeline-that-chia-phan-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-22T04:14:55Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-pipeline-that-chia-phan-SUITE-test_that-r2
  exit_code: 0
  verified_at: 2026-12-22T04:14:55Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-pipeline-that-chia-phan-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-22T04:14:55Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-pipeline-that-chia-phan-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-22T04:14:55Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-pipeline-that-chia-phan-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2026-12-22T04:14:55Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — không eval nào được ghi nhận xanh trên cả nhánh lẫn baseline. Baseline không đo được cho E1–E9, nên báo cáo này cũng không khẳng định eval nào đỏ trên code cũ.

### Baseline khong do

- bash _acceptance/pipeline-that-chia-phan/rang/chay.sh E1: bo qua baseline: tep _acceptance/pipeline-that-chia-phan/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 69343d2d66d685c92e9a5e7bc5d4bfacb950d0e0 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/pipeline-that-chia-phan/rang/chay.sh E2: bo qua baseline: tep _acceptance/pipeline-that-chia-phan/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 69343d2d66d685c92e9a5e7bc5d4bfacb950d0e0 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/pipeline-that-chia-phan/rang/chay.sh E3: bo qua baseline: tep _acceptance/pipeline-that-chia-phan/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 69343d2d66d685c92e9a5e7bc5d4bfacb950d0e0 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/pipeline-that-chia-phan/rang/chay.sh E4: bo qua baseline: tep _acceptance/pipeline-that-chia-phan/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 69343d2d66d685c92e9a5e7bc5d4bfacb950d0e0 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/pipeline-that-chia-phan/rang/chay.sh E5: bo qua baseline: tep _acceptance/pipeline-that-chia-phan/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 69343d2d66d685c92e9a5e7bc5d4bfacb950d0e0 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/pipeline-that-chia-phan/rang/chay.sh E6: bo qua baseline: tep _acceptance/pipeline-that-chia-phan/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 69343d2d66d685c92e9a5e7bc5d4bfacb950d0e0 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/pipeline-that-chia-phan/rang/chay.sh E7: bo qua baseline: tep _acceptance/pipeline-that-chia-phan/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 69343d2d66d685c92e9a5e7bc5d4bfacb950d0e0 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/pipeline-that-chia-phan/rang/chay.sh E8: bo qua baseline: tep _acceptance/pipeline-that-chia-phan/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 69343d2d66d685c92e9a5e7bc5d4bfacb950d0e0 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/pipeline-that-chia-phan/rang/chay.sh E9: bo qua baseline: tep _acceptance/pipeline-that-chia-phan/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 69343d2d66d685c92e9a5e7bc5d4bfacb950d0e0 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval chạy một lượt trong vòng này, không có tỉ lệ lẫn lộn. Ghi chú cho E9: kịch bản «dừng cả cây khi DB phụ đang dựng» còn 0 DB trong bản ghi của bước hiện thực (evidence/e9.txt, 03:34Z) và còn 1 DB trong vòng này; nghi chập chờn (flaky), chưa chạy lại nên chưa kết luận nguyên nhân.

## Iterations

Round 1: E1–E9 và các lệnh suite đều đạt, nhưng soát đối kháng còn lỗi trong hợp đồng ở AC-2 (phép dò tiến trình test của E2 và E9 không thể đỏ, SIGTERM mẹ lúc DB thợ phụ đang dựng để sót DB, kịch bản «đang dựng» của E9 không chứng minh DB phụ từng được dựng). Trả về bước hiện thực.
Round 2: E9 đỏ — dừng cả cây lúc DB thợ phụ đang dựng, DB ấy còn sau 90 giây (AC-2); E1–E8 và các lệnh suite đạt; soát đối kháng thêm một lỗi trong hợp đồng ở AC-3 (đường nhiều thợ thoát khi đầu ra chưa xả hết). Trả về bước hiện thực.
