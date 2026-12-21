---
schema_version: 2
feature_slug: danh-ba-nguoi-len-cloud
verdict: PENDING-JUDGMENT
failed_evals: []
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 6891405a6056ecbddc05367b10609fc79044e725
human_signoff:
---

# Evidence Report: danh-ba-nguoi-len-cloud

lệnh eval chạy với môi trường của phiên chấm — kho chưa khai feature_loop.eval_blank_env

còn 1 mục trong hợp đồng chưa định đoạt — người quyết ở Cổng Bằng chứng

Round 3. Nội dung thay trọn round cũ; lịch sử round nằm ở mục Iterations.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-2 | test | PASS |
| E10 | AC-6 | ui-check | PASS |
| E11 | AC-6 | script | PASS |

không chạy theo hồ sơ: E9

## Evidence

- eval: E1
  run_id: minted-danh-ba-nguoi-len-cloud-E1-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ng5_view
  verified_at: 2026-12-21T02:37:01Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_ng5v --chay node --test --test-concurrency=1 pipeline/tests/danh-ba-nguoi-len-cloud.itest.mjs
    ℹ duration_ms 5178.186292
    __EXIT=0

- eval: E2
  run_id: minted-danh-ba-nguoi-len-cloud-E2-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ng5_sync
  verified_at: 2026-12-21T02:37:01Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_ng5s --chay node --test --test-concurrency=1 pipeline/sync-cloud-danh-ba-nguoi.test.mjs
    ℹ duration_ms 3608.808625
    __EXIT=0

- eval: E3
  run_id: minted-danh-ba-nguoi-len-cloud-E3-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ng5_sync
  verified_at: 2026-12-21T02:37:01Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_ng5s --chay node --test --test-concurrency=1 pipeline/sync-cloud-danh-ba-nguoi.test.mjs
    ℹ duration_ms 3608.808625
    __EXIT=0

- eval: E4
  run_id: minted-danh-ba-nguoi-len-cloud-E4-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ng5_sync
  verified_at: 2026-12-21T02:37:01Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_ng5s --chay node --test --test-concurrency=1 pipeline/sync-cloud-danh-ba-nguoi.test.mjs
    ℹ duration_ms 3608.808625
    __EXIT=0

- eval: E5
  run_id: minted-danh-ba-nguoi-len-cloud-E5-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ng5_ddl
  verified_at: 2026-12-21T02:37:01Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_ng5d --chay node --test --test-concurrency=1 pipeline/tests/danh-ba-nguoi-ddl.itest.mjs
    ℹ duration_ms 267.770375
    __EXIT=0

- eval: E6
  run_id: minted-danh-ba-nguoi-len-cloud-E6-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ng5_app
  verified_at: 2026-12-21T02:37:01Z
  output: |
    cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_ng5a --chay node --import tsx --test --test-concurrency=1 tests/danh-ba-nguoi-len-cloud.test.tsx
    ℹ duration_ms 3679.2365
    __EXIT=0

- eval: E7
  run_id: r3-l5-1-20261221023701
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ng5_kho
  verified_at: 2026-12-21T02:37:01Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_ng5k --chay node pipeline/scripts/do-danh-ba-nguoi-cloud.mjs --kho
    khớp: payload sáu bảng Người = đếm thẳng; 0 tên nguồn; 0 cột cấm; tăng dần 0 → hai dòng đổi + một khoá xoá → 0
    __EXIT=0

- eval: E8
  run_id: minted-danh-ba-nguoi-len-cloud-E8-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ng5_ca_cu
  verified_at: 2026-12-21T02:37:01Z
  output: |
    cmd: node --test pipeline/sync-cloud.test.mjs pipeline/scripts/sync-cloud-pii.test.mjs pipeline/scripts/soat-tang-a.test.mjs
    ℹ duration_ms 78511.829958
    __EXIT=0

- eval: E10
  run_id: 20261221023701
  exit_code: 0
  baseline: n-a
  verifier: scripts/ui-capture-login.mjs
  verified_at: 2026-12-21T02:37:01Z
  screenshot: evidence/E10-step1.png
  observed: |
    Đã mở bằng Read cả bốn ảnh. Vai ops: /ops/people có 50.892 người đang dùng, 8.005 môi giới, bảng hiện tên và mã pty_, hồ sơ pty_01M65VVSV3MH5F7PEX7RK91FCS có 8 ô hoạt động và khối Liên hệ (tên, số, tài khoản tầng C), không có chữ «Chỉ ở máy thu».
    Vai Người xem: chân thanh bên ghi «Người xem», KPI giống ops, cột tên và Số chính ghi «Ẩn với vai Người xem», hồ sơ pty_01M65VVSV3QCACATNQBJ5GS5YV ẩn Tên, Số điện thoại, Tài khoản. Không có ngày sinh, giới tính hay mã Zalo; email thanh bên đã che.
  network_observed: n-a (driver)

- eval: E11
  run_id: design-gate-29de5cfd8e
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.ng5_gate
  verified_at: 2026-12-21T02:37:01Z
  output: |
    cmd: design-gate --jsdom app trên từng tệp app/src/app/ops/people/**, app/src/components/ops/people/*.tsx
    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-danh-ba-nguoi-len-cloud-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 0
  verified_at: 2026-12-21T02:37:01Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-danh-ba-nguoi-len-cloud-SUITE-lint-r3
  exit_code: 0
  verified_at: 2026-12-21T02:37:01Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-danh-ba-nguoi-len-cloud-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r3
  exit_code: 0
  verified_at: 2026-12-21T02:37:01Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-danh-ba-nguoi-len-cloud-SUITE-test_a-r3
  exit_code: 0
  verified_at: 2026-12-21T02:37:01Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-danh-ba-nguoi-len-cloud-SUITE-test_b-r3
  exit_code: 0
  verified_at: 2026-12-21T02:37:01Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: r3-l13-1-20261221023701
  exit_code: 0
  verified_at: 2026-12-21T02:37:01Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-danh-ba-nguoi-len-cloud-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-12-21T02:37:01Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-danh-ba-nguoi-len-cloud-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2026-12-21T02:37:01Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-danh-ba-nguoi-len-cloud-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r3
  exit_code: 0
  verified_at: 2026-12-21T02:37:01Z

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round 1 — baseline khong do lai round nay

Eval không phân biệt (xanh cả trên HEAD lẫn baseline): không có.

## Variance

none — mọi eval chạy một lần, xác định; không có pass_rate lẫn.

## Judgment

Không có panel judge nào được đề xuất cho vòng này; không có mục nào chờ human_override. Verdict PENDING-JUDGMENT do còn mục ngoài hợp đồng và một mục trong hợp đồng (AC-4) cần người đọc ở review-findings.md trước khi ký Cổng 2.

## Iterations

Round 1: có lỗi ngoài hợp đồng được nêu (tin S03 đọc từ ảnh lên cloud), chưa có quyết định của Mạnh.
Round 2: ghi sổ các chỗ sửa theo phán GS; lỗi tin đọc từ ảnh vẫn chưa quyết.
Round 3: mọi eval máy xanh trên commit 6891405a6; review còn một lỗi trong hợp đồng (AC-4) và các mục ngoài hợp đồng, chuyển người quyết ở Cổng 2.
