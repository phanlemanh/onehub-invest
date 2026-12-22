---
schema_version: 2
feature_slug: so-luot-chay-s06
verdict: REJECT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 967d47975e34d394d3f59960cf18394bd4e1bc1b
human_signoff:
---

# Evidence Report: so-luot-chay-s06

Cả 13 eval đều đạt. Vòng bị trả lại vì một lệnh suite không gắn eval bị đỏ: `node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'`. Ca trượt là «AC-3 không còn khuôn cũ» trong `pipeline/scripts/entrypoint-symlink.test.mjs`, gọi tên tệp mới của vòng này, `pipeline/scripts/so-luot-chay-thuan.test.mjs`. Đọc mã cho thấy nguyên nhân khả dĩ: bộ quét bắt tệp có cả `argv[1]` lẫn `import.meta.url`, và tệp ấy có `sys.argv[1]` trong chuỗi lệnh Python (dòng 243) cùng `import.meta.url` (dòng 16). Chưa chạy thử bản sửa.

Giờ `verified_at` ở mọi khối là giờ khởi lượt chấm (`invokedAt` trong `s4-args.json`), không phải giờ xong của từng lệnh.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-2 | test | PASS |
| E4 | AC-3 | test | PASS |
| E5 | AC-4 | test | PASS |
| E6 | AC-5 | test | PASS |
| E7 | AC-6 | test | PASS |
| E8 | AC-7 | test | PASS |
| E9 | AC-8 | test | PASS |
| E10 | AC-9 | test | PASS |
| E11 | AC-7 | script | PASS |
| E12 | AC-7 | test | PASS |
| E13 | AC-1 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-so-luot-chay-s06-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.slc_db
  verified_at: 2026-12-22T01:01:43Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

- eval: E2
  run_id: minted-so-luot-chay-s06-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.slc_thuan
  verified_at: 2026-12-22T01:01:43Z
  output: |
    ℹ duration_ms 4284.257125

- eval: E3
  run_id: minted-so-luot-chay-s06-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.slc_db
  verified_at: 2026-12-22T01:01:43Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

- eval: E4
  run_id: minted-so-luot-chay-s06-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.slc_db
  verified_at: 2026-12-22T01:01:43Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

- eval: E5
  run_id: minted-so-luot-chay-s06-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.slc_db
  verified_at: 2026-12-22T01:01:43Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

- eval: E6
  run_id: minted-so-luot-chay-s06-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.slc_db
  verified_at: 2026-12-22T01:01:43Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

- eval: E7
  run_id: minted-so-luot-chay-s06-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.slc_db
  verified_at: 2026-12-22T01:01:43Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

- eval: E8
  run_id: minted-so-luot-chay-s06-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.slc_thuan
  verified_at: 2026-12-22T01:01:43Z
  output: |
    ℹ duration_ms 4284.257125

- eval: E9
  run_id: minted-so-luot-chay-s06-E9-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.slc_db
  verified_at: 2026-12-22T01:01:43Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

- eval: E10
  run_id: minted-so-luot-chay-s06-E10-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.slc_thuan
  verified_at: 2026-12-22T01:01:43Z
  output: |
    ℹ duration_ms 4284.257125

- eval: E11
  run_id: minted-so-luot-chay-s06-E11-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.slc_diff
  verified_at: 2026-12-22T01:01:43Z
  output: |
    SLC-AC-7 đạt: 31 tệp đổi, không tệp job nào · kho giả và đối chứng đạt

- eval: E12
  run_id: minted-so-luot-chay-s06-E12-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.slc_db
  verified_at: 2026-12-22T01:01:43Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

- eval: E13
  run_id: minted-so-luot-chay-s06-E13-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-22T01:01:43Z
  output: |
    may-phu-xuat-xu: M5 phu

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-so-luot-chay-s06-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-22T01:01:43Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-so-luot-chay-s06-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-22T01:01:43Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-so-luot-chay-s06-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-22T01:01:43Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-so-luot-chay-s06-SUITE-test_a-r1
  exit_code: 1
  verified_at: 2026-12-22T01:01:43Z
  output: |
    ℹ pass 943
    ℹ fail 1
    ℹ skipped 21
    test at scripts/entrypoint-symlink.test.mjs:134:1
    ✖ AC-3 không còn khuôn cũ
      AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal
      'AC-3 còn lối vào khuôn cũ: pipeline/scripts/so-luot-chay-thuan.test.mjs'

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-so-luot-chay-s06-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-22T01:01:43Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-so-luot-chay-s06-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-22T01:01:43Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-so-luot-chay-s06-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-22T01:01:43Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-so-luot-chay-s06-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-22T01:01:43Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — không eval nào được đo là xanh ở cả hai phía. Chỉ E13 có số đo baseline (red); mười hai eval còn lại là n-a, nên chưa có số đo về khả năng phân biệt của chúng. E13 là eval hạ tầng, không chấm tiêu chí nào; `s4-args.json` liệt `scripts/suite-neu-doi.mjs` ở mục `coVangEval.mergeBase`, nên chữ red của nó có thể chỉ do lệnh chưa có trên cây cũ.

### Baseline khong do

- bash db/db-thu.sh oneinvest_suite_slc --chay-trong node --test --test-concurrency=1 pipeline/scripts/so-luot-chay.test.mjs: bo qua baseline: tep pipeline/scripts/so-luot-chay.test.mjs co o cay dang kiem nhung chua co o merge-base 59ad2d93a19167520b24dc347d91d5c25e7c26ce — eval moi, chay tren code cu khong phan biet gi
- node --test pipeline/scripts/so-luot-chay-thuan.test.mjs: bo qua baseline: tep pipeline/scripts/so-luot-chay-thuan.test.mjs co o cay dang kiem nhung chua co o merge-base 59ad2d93a19167520b24dc347d91d5c25e7c26ce — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/so-luot-chay-s06/probes/diff-vong.mjs: bo qua baseline: tep _acceptance/so-luot-chay-s06/probes/diff-vong.mjs co o cay dang kiem nhung chua co o merge-base 59ad2d93a19167520b24dc347d91d5c25e7c26ce — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: không eval nào trượt; lệnh suite pipeline_a đỏ một ca («AC-3 không còn khuôn cũ», gọi tên pipeline/scripts/so-luot-chay-thuan.test.mjs). Trả về thi công. Lượt soát còn ghi một lỗ hổng phép đo trong hợp đồng ở AC-7 (xem review-findings.md).
