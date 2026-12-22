---
schema_version: 2
feature_slug: chuan-hoa-thuoc-tinh-can
verdict: REJECT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 53c4a8de9623bf0dcbf30525d2d176576fd059af
human_signoff:
---

# Evidence Report: chuan-hoa-thuoc-tinh-can

Vòng 1. Cả mười eval máy và chín lệnh suite đều xanh. Kết luận chung vẫn là REJECT, theo phần soát mã: có lỗi nằm trong hợp đồng (AC-5, AC-7), ghi ở `review-findings.md`. Vì vậy `failed_evals` để trống. Kết quả xanh của E8 đang bị một lỗi trong số đó nghi là không đo đúng vế cloud của AC-7.

Giờ chạy chính xác của từng lệnh không được truyền sang bước soạn báo cáo, nên `verified_at` chỉ ghi ngày.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | test | PASS |
| E8 | AC-7 | script | PASS |
| E9 | AC-8 | script | PASS |
| E10 | AC-9 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-chuan-hoa-thuoc-tinh-can-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chuan-hoa-thuoc-tinh-can/probes/thuan.sh
  verified_at: 2026-12-22T10:55:56Z
  output: |
    ℹ duration_ms 42.584708

    __EXIT=0

- eval: E2
  run_id: minted-chuan-hoa-thuoc-tinh-can-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chuan-hoa-thuoc-tinh-can/probes/thuan.sh
  verified_at: 2026-12-22T10:55:56Z
  output: |
    ℹ duration_ms 40.978708

    __EXIT=0

- eval: E3
  run_id: minted-chuan-hoa-thuoc-tinh-can-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chuan-hoa-thuoc-tinh-can/probes/thuan.sh
  verified_at: 2026-12-22T10:55:56Z
  output: |
    ℹ duration_ms 41.118833

    __EXIT=0

- eval: E4
  run_id: minted-chuan-hoa-thuoc-tinh-can-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chuan-hoa-thuoc-tinh-can/probes/db.sh
  verified_at: 2026-12-22T10:55:56Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E5
  run_id: minted-chuan-hoa-thuoc-tinh-can-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chuan-hoa-thuoc-tinh-can/probes/db.sh
  verified_at: 2026-12-22T10:55:56Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E6
  run_id: minted-chuan-hoa-thuoc-tinh-can-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chuan-hoa-thuoc-tinh-can/probes/db.sh
  verified_at: 2026-12-22T10:55:56Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E7
  run_id: minted-chuan-hoa-thuoc-tinh-can-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chuan-hoa-thuoc-tinh-can/probes/app.sh
  verified_at: 2026-12-22T10:55:56Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E8
  run_id: minted-chuan-hoa-thuoc-tinh-can-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chuan-hoa-thuoc-tinh-can/probes/pham-vi.sh
  verified_at: 2026-12-22T10:55:56Z
  output: |
    chiều đỏ: ĐỎ bảng trong danh sách đẩy: field_assertions

    __EXIT=0

- eval: E9
  run_id: minted-chuan-hoa-thuoc-tinh-can-E9-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chuan-hoa-thuoc-tinh-can/probes/may-thu.sh
  verified_at: 2026-12-22T10:55:56Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E10
  run_id: minted-chuan-hoa-thuoc-tinh-can-E10-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chuan-hoa-thuoc-tinh-can/probes/tai-lieu.sh
  verified_at: 2026-12-22T10:55:56Z
  output: |
    tai-lieu: 56 ô bảng khớp thư viện · 4 điều kiện S17 · mappings S08, S10 · ap.md đủ 5 mục

    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-chuan-hoa-thuoc-tinh-can-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-22T10:55:56Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-chuan-hoa-thuoc-tinh-can-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-22T10:55:56Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-chuan-hoa-thuoc-tinh-can-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-22T10:55:56Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-chuan-hoa-thuoc-tinh-can-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-22T10:55:56Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-chuan-hoa-thuoc-tinh-can-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-22T10:55:56Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: r1-l16-1-20261222105556
  exit_code: 0
  verified_at: 2026-12-22T10:55:56Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-chuan-hoa-thuoc-tinh-can-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-22T10:55:56Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-chuan-hoa-thuoc-tinh-can-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-22T10:55:56Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-chuan-hoa-thuoc-tinh-can-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-22T10:55:56Z

## Known limits

## Ngoài hợp đồng

## Analyst

Eval không phân biệt (xanh ở cả nhánh lẫn baseline): none — không eval nào được ghi là xanh ở cả hai phía. Baseline không đo được cho eval nào (tất cả là n-a), nên vòng này cũng chưa chứng được các eval đỏ trên code cũ.

### Baseline khong do

- bash _acceptance/chuan-hoa-thuoc-tinh-can/probes/thuan.sh DA77-AC-1: bo qua baseline: tep _acceptance/chuan-hoa-thuoc-tinh-can/probes/thuan.sh co o cay dang kiem nhung chua co o merge-base 619e2029c0702043d16e689b6f46f8332a2d6d20 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/chuan-hoa-thuoc-tinh-can/probes/thuan.sh DA77-AC-2: bo qua baseline: tep _acceptance/chuan-hoa-thuoc-tinh-can/probes/thuan.sh co o cay dang kiem nhung chua co o merge-base 619e2029c0702043d16e689b6f46f8332a2d6d20 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/chuan-hoa-thuoc-tinh-can/probes/thuan.sh DA77-AC-3: bo qua baseline: tep _acceptance/chuan-hoa-thuoc-tinh-can/probes/thuan.sh co o cay dang kiem nhung chua co o merge-base 619e2029c0702043d16e689b6f46f8332a2d6d20 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/chuan-hoa-thuoc-tinh-can/probes/db.sh DA77-AC-4: bo qua baseline: tep _acceptance/chuan-hoa-thuoc-tinh-can/probes/db.sh co o cay dang kiem nhung chua co o merge-base 619e2029c0702043d16e689b6f46f8332a2d6d20 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/chuan-hoa-thuoc-tinh-can/probes/db.sh DA77-AC-5: bo qua baseline: tep _acceptance/chuan-hoa-thuoc-tinh-can/probes/db.sh co o cay dang kiem nhung chua co o merge-base 619e2029c0702043d16e689b6f46f8332a2d6d20 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/chuan-hoa-thuoc-tinh-can/probes/db.sh DA77-AC-6: bo qua baseline: tep _acceptance/chuan-hoa-thuoc-tinh-can/probes/db.sh co o cay dang kiem nhung chua co o merge-base 619e2029c0702043d16e689b6f46f8332a2d6d20 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/chuan-hoa-thuoc-tinh-can/probes/app.sh DA77-AC-7: bo qua baseline: tep _acceptance/chuan-hoa-thuoc-tinh-can/probes/app.sh co o cay dang kiem nhung chua co o merge-base 619e2029c0702043d16e689b6f46f8332a2d6d20 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/chuan-hoa-thuoc-tinh-can/probes/pham-vi.sh: bo qua baseline: tep _acceptance/chuan-hoa-thuoc-tinh-can/probes/pham-vi.sh co o cay dang kiem nhung chua co o merge-base 619e2029c0702043d16e689b6f46f8332a2d6d20 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/chuan-hoa-thuoc-tinh-can/probes/may-thu.sh: bo qua baseline: tep _acceptance/chuan-hoa-thuoc-tinh-can/probes/may-thu.sh co o cay dang kiem nhung chua co o merge-base 619e2029c0702043d16e689b6f46f8332a2d6d20 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/chuan-hoa-thuoc-tinh-can/probes/tai-lieu.sh: bo qua baseline: tep _acceptance/chuan-hoa-thuoc-tinh-can/probes/tai-lieu.sh co o cay dang kiem nhung chua co o merge-base 619e2029c0702043d16e689b6f46f8332a2d6d20 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — không eval nào chạy nhiều lần có kết quả lẫn lộn.

## Iterations

Round 1: E1 đến E10 và các lệnh suite đều xanh; REJECT do lỗi soát mã nằm trong hợp đồng (AC-7: phát biểu nguồn kho vẫn lên cloud qua bản chiếu và E8 không đo được; AC-5: rào --db-that bị bỏ qua khi chuỗi kết nối không ghi tên DB). Trả về bước làm mã.
