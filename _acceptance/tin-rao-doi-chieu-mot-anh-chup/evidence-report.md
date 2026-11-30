---
schema_version: 2
feature_slug: tin-rao-doi-chieu-mot-anh-chup
verdict: REJECT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 4558b3d7adc4581029e5311cadf89a30d989383f
human_signoff:
---

# Evidence Report: tin-rao-doi-chieu-mot-anh-chup

Round 1. Cả sáu eval của tính năng (E1 đến E6) chạy xanh. Verdict tổng là REJECT vì một lệnh suite không gắn eval nào (bộ app chung, `npm test`) đỏ: ca SCB-AC-2 báo «TRAN BI DOI tin-rao-doi-chieu.test.tsx». Chi tiết ở mục Evidence (Lệnh suite) và `review-findings.md`.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-tin-rao-doi-chieu-mot-anh-chup-E1-r1
  exit_code: 0
  baseline: green
  verifier: config:executors.test.tir_mot_anh
  verified_at: 2026-11-30T03:38:21Z
  output: |
    Lệnh: bash db/db-thu.sh oneinvest_suite_trma --chay-trong sh -c 'cd app && node --import tsx --test --test-concurrency=1 --test-name-pattern=TRMA tests/tin-rao-doi-chieu.test.tsx'
    runs: 1, passes: 1
    ℹ duration_ms 354.242625

- eval: E2
  run_id: minted-tin-rao-doi-chieu-mot-anh-chup-E2-r1
  exit_code: 0
  baseline: green
  verifier: config:executors.test.tir_mot_anh
  verified_at: 2026-11-30T03:38:21Z
  output: |
    Cùng lệnh với E1 (một lượt chạy phủ E1, E2, E3, E4, E6).
    runs: 1, passes: 1
    ℹ duration_ms 354.242625

- eval: E3
  run_id: minted-tin-rao-doi-chieu-mot-anh-chup-E3-r1
  exit_code: 0
  baseline: green
  verifier: config:executors.test.tir_mot_anh
  verified_at: 2026-11-30T03:38:21Z
  output: |
    Cùng lệnh với E1.
    runs: 1, passes: 1
    ℹ duration_ms 354.242625

- eval: E4
  run_id: minted-tin-rao-doi-chieu-mot-anh-chup-E4-r1
  exit_code: 0
  baseline: green
  verifier: config:executors.test.tir_mot_anh
  verified_at: 2026-11-30T03:38:21Z
  output: |
    Cùng lệnh với E1.
    runs: 1, passes: 1
    ℹ duration_ms 354.242625

- eval: E5
  run_id: minted-tin-rao-doi-chieu-mot-anh-chup-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.tir_doi_chieu
  verified_at: 2026-11-30T03:38:21Z
  output: |
    Lệnh: cd app && node --import tsx --test tests/tin-rao-doi-chieu.test.tsx
    runs: 1, passes: 1
    ℹ duration_ms 193438.690375

- eval: E6
  run_id: minted-tin-rao-doi-chieu-mot-anh-chup-E6-r1
  exit_code: 0
  baseline: green
  verifier: config:executors.test.tir_mot_anh
  verified_at: 2026-11-30T03:38:21Z
  output: |
    Cùng lệnh với E1.
    runs: 1, passes: 1
    ℹ duration_ms 354.242625

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-tin-rao-doi-chieu-mot-anh-chup-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-11-30T03:38:21Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-tin-rao-doi-chieu-mot-anh-chup-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-11-30T03:38:21Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-tin-rao-doi-chieu-mot-anh-chup-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 1
  verified_at: 2026-11-30T03:38:21Z
  note: 1338 ca, 1325 qua, 1 đỏ, 12 bỏ qua. Ca đỏ là tests/suite-chung-bo-ca.test.tsx «SCB-AC-2 trần có tên của hai tệp bằng bản ở gốc vòng», lỗi «TRAN BI DOI tin-rao-doi-chieu.test.tsx». Lệnh này không gắn eval nào.

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-tin-rao-doi-chieu-mot-anh-chup-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-11-30T03:38:21Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-tin-rao-doi-chieu-mot-anh-chup-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-11-30T03:38:21Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-tin-rao-doi-chieu-mot-anh-chup-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-11-30T03:38:21Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-tin-rao-doi-chieu-mot-anh-chup-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-11-30T03:38:21Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-tin-rao-doi-chieu-mot-anh-chup-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-11-30T03:38:21Z

## Known limits

## Ngoài hợp đồng

## Analyst

Eval không phân biệt (xanh trên cả HEAD lẫn baseline, chứng minh harness chứ chưa chứng minh tính năng; cần viết lại để assert hành vi mới hoặc xác nhận là regression-guard có chủ ý): E1, E2, E3, E4, E6 (cùng một lệnh `bash db/db-thu.sh oneinvest_suite_trma --chay-trong sh -c 'cd app && node --import tsx --test --test-concurrency=1 --test-name-pattern=TRMA tests/tin-rao-doi-chieu.test.tsx'`).

Baseline không đo:
- cd app && node --import tsx --test tests/tin-rao-doi-chieu.test.tsx: baseline vượt trần 180 giây/lệnh — đã dừng cả cây tiến trình; BLOCKED hạ tầng, không phải kết quả của code cũ

Ghi chú nguyên nhân REJECT: lệnh suite `app_ui` đỏ ở một ca của bộ chung (SCB-AC-2), không gắn eval nào nên `failed_evals` để trống. Nguyên nhân gốc theo finding: các trần mới (ba ca `timeout: 120_000` và `lock_timeout = '30s'`) làm danh sách trần của tin-rao-doi-chieu.test.tsx khác bản ở gốc vòng. Ngoài ra có một finding trong hợp đồng ở AC-6 (bảng năm URL chạy trên bản chép regex, không chạy trên DB_THU hay TRMA_SKIP thật). Xem `review-findings.md`.

Judge: không có judgment item nào trong vòng này, không có panel.

## Variance

none — mọi eval nhiều lượt đều đồng nhất (mọi eval chạy một lượt, tất định)

## Iterations

Round 1: không eval nào đỏ; lệnh suite app_ui đỏ ở SCB-AC-2 (trần tin-rao-doi-chieu.test.tsx bị đổi) và có finding trong hợp đồng ở AC-6. Trả lại phần triển khai.
