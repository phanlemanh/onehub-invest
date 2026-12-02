---
schema_version: 2
feature_slug: dien-tich-suy-ra-toa-truc
verdict: REJECT
failed_evals: ["E1","E2","E4","E5","E7","E8"]
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 700b8fc549036e4147d8ed9ecb122e10bdda84cb
human_signoff:
---

# Evidence Report: dien-tich-suy-ra-toa-truc

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | FAIL |
| E2 | AC-2 | script | FAIL |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | FAIL |
| E5 | AC-5 | script | FAIL |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | script | FAIL |
| E8 | AC-8 | script | FAIL |
| E9 | AC-9 | script | PASS |
| E10 | AC-3 | test | PASS |

Ghi chú về nhóm E1, E2, E4, E5, E7, E8: sáu eval này dùng chung MỘT lệnh (`pipeline/tests/dien-tich-suy-ra.itest.mjs` trong cụm dùng một lần `oneinvest_suite_gc2`). Lệnh chạy 11 ca, 10 ca xanh, 1 ca đỏ. Ca đỏ là `GC2-AC-7/danh-muc` (thuộc E7): «không còn dải sống nào của toà T1 × 2 PN — ca không đo được thẻ», tại `pipeline/tests/dien-tich-suy-ra.itest.mjs:267`. Vì lệnh thoát khác 0 nên cả sáu eval chung lệnh bị ghi đỏ theo máy; theo kết quả từng ca, chỉ ca AC-7 đã được thấy đỏ trực tiếp.

## Evidence

- eval: E1
  run_id: minted-dien-tich-suy-ra-toa-truc-E1-r4
  baseline: n-a
  verifier: config:executors.script.gc2_test
  verified_at: 2026-12-02T16:10:43Z
  output: |
    lệnh chung của sáu eval: tests 11, pass 10, fail 1. Eval đỏ theo lệnh chung (xem ghi chú dưới bảng).

- eval: E2
  run_id: minted-dien-tich-suy-ra-toa-truc-E2-r4
  baseline: n-a
  verifier: config:executors.script.gc2_test
  verified_at: 2026-12-02T16:10:43Z
  output: |
    lệnh chung của sáu eval: tests 11, pass 10, fail 1. Eval đỏ theo lệnh chung (xem ghi chú dưới bảng).

- eval: E3
  run_id: minted-dien-tich-suy-ra-toa-truc-E3-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gc2_khong_doi
  verified_at: 2026-12-02T16:10:43Z
  output: |
    dien-tich-suy-ra-db: chiều đỏ --thu-pha đỏ đúng (area_m2 và ít nhất một bảng thước lệch)

- eval: E4
  run_id: minted-dien-tich-suy-ra-toa-truc-E4-r4
  baseline: n-a
  verifier: config:executors.script.gc2_test
  verified_at: 2026-12-02T16:10:43Z
  output: |
    lệnh chung của sáu eval: tests 11, pass 10, fail 1. Eval đỏ theo lệnh chung (xem ghi chú dưới bảng).

- eval: E5
  run_id: minted-dien-tich-suy-ra-toa-truc-E5-r4
  baseline: n-a
  verifier: config:executors.script.gc2_test
  verified_at: 2026-12-02T16:10:43Z
  output: |
    lệnh chung của sáu eval: tests 11, pass 10, fail 1. Eval đỏ theo lệnh chung (xem ghi chú dưới bảng).

- eval: E6
  run_id: b555l5w8p
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gc2_thu_nguoc
  verified_at: 2026-12-02T16:10:43Z
  output: |
    dien-tich-suy-ra-db: dữ liệu này không có ô dưới ngưỡng — chiều đỏ chặn ô không áp dụng (test thuần oChan giữ chiều đỏ)

- eval: E7
  run_id: minted-dien-tich-suy-ra-toa-truc-E7-r4
  baseline: n-a
  verifier: config:executors.script.gc2_test
  verified_at: 2026-12-02T16:10:43Z
  output: |
    GC2-AC-7/danh-muc: trung vị danh mục ngoài dải → một thẻ; chạy lại vẫn một; trong dải hay < 3 căn → không
    AssertionError: không còn dải sống nào của toà T1 × 2 PN — ca không đo được thẻ (itest.mjs:267)

- eval: E8
  run_id: minted-dien-tich-suy-ra-toa-truc-E8-r4
  baseline: n-a
  verifier: config:executors.script.gc2_test
  verified_at: 2026-12-02T16:10:43Z
  output: |
    lệnh chung của sáu eval: tests 11, pass 10, fail 1. Eval đỏ theo lệnh chung (xem ghi chú dưới bảng).

- eval: E9
  run_id: minted-dien-tich-suy-ra-toa-truc-E9-r4
  exit_code: 0
  baseline: red
  verifier: config:executors.script.gc2_vocab
  verified_at: 2026-12-02T16:10:43Z
  output: |
    vocab.test.mjs xanh, ℹ duration_ms 2025.97

- eval: E10
  run_id: r4-l5-1-20261202161043
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-02T16:10:43Z
  output: |
    pipeline_that: ℹ duration_ms 3282911.72, không ca nào đỏ

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-dien-tich-suy-ra-toa-truc-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r4
  exit_code: 0
  verified_at: 2026-12-02T16:10:43Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-dien-tich-suy-ra-toa-truc-SUITE-lint-r4
  exit_code: 0
  verified_at: 2026-12-02T16:10:43Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-dien-tich-suy-ra-toa-truc-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r4
  exit_code: 0
  verified_at: 2026-12-02T16:10:43Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-dien-tich-suy-ra-toa-truc-SUITE-test_a-r4
  exit_code: 0
  verified_at: 2026-12-02T16:10:43Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-dien-tich-suy-ra-toa-truc-SUITE-test_b-r4
  exit_code: 0
  verified_at: 2026-12-02T16:10:43Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-dien-tich-suy-ra-toa-truc-SUITE-test_lint_rules-r4
  exit_code: 0
  verified_at: 2026-12-02T16:10:43Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-dien-tich-suy-ra-toa-truc-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r4
  exit_code: 0
  verified_at: 2026-12-02T16:10:43Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đo được baseline đều red trên baseline (có phân biệt): E9 và E10 là red; E1, E2, E3, E4, E5, E6, E7, E8 không có baseline.

Baseline khong do
- bash db/db-thu.sh oneinvest_suite_gc2 --chay-trong node --test --test-concurrency=1 pipeline/tests/dien-tich-suy-ra.itest.mjs: bo qua baseline: tep pipeline/tests/dien-tich-suy-ra.itest.mjs co o cay dang kiem nhung chua co o merge-base 90cb438278c4a0e93134cf76c4dcb8c718ed1647 — eval moi, chay tren code cu khong phan biet gi
- bash pipeline/scripts/dien-tich-suy-ra-db.sh khong-doi: bo qua baseline: tep pipeline/scripts/dien-tich-suy-ra-db.sh co o cay dang kiem nhung chua co o merge-base 90cb438278c4a0e93134cf76c4dcb8c718ed1647 — eval moi, chay tren code cu khong phan biet gi
- bash pipeline/scripts/dien-tich-suy-ra-db.sh thu-nguoc: bo qua baseline: tep pipeline/scripts/dien-tich-suy-ra-db.sh co o cay dang kiem nhung chua co o merge-base 90cb438278c4a0e93134cf76c4dcb8c718ed1647 — eval moi, chay tren code cu khong phan biet gi

Lệnh fail không gắn eval: không có. Lệnh `bash db/db-thu.sh oneinvest_suite_gc2 --chay-trong node --test --test-concurrency=1 pipeline/tests/dien-tich-suy-ra.itest.mjs` thất bại và gắn với E1, E2, E4, E5, E7, E8.

## Judge panels

Không có panel được đề xuất ở vòng này (không eval judgment nào). Không có mục chờ human_override.

## Variance

none — mọi eval multi-run đều đồng đều (mọi eval chạy một lần, deterministic).

## Iterations

Round 1: E10 BLOCKED — suite pipeline_that quá 30 phút, chuyển eval sang chuỗi lệnh suite để nhận long_running.
Round 4: E1, E2, E4, E5, E7, E8 failed — một ca đỏ trong lệnh chung: GC2-AC-7/danh-muc (không còn dải sống của toà T1 × 2 PN). Trả về triển khai.