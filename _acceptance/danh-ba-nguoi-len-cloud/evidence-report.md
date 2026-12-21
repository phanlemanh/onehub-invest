---
schema_version: 2
feature_slug: danh-ba-nguoi-len-cloud
verdict: PENDING-JUDGMENT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 059b493c521471fc06f35bbba41a50db9bac1ceb
human_signoff:
---

# Evidence Report: danh-ba-nguoi-len-cloud

lệnh eval chạy với môi trường của phiên chấm — kho chưa khai feature_loop.eval_blank_env

còn 5 mục trong hợp đồng chưa định đoạt — người quyết ở Cổng Bằng chứng

Round 4. Mọi eval máy chạy xanh; verdict PENDING-JUDGMENT vì còn findings cần người đọc ở Cổng 2 (xem review-findings.md). Không có mục judgment nào chờ chữ ký riêng.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS (mang từ vòng 3) |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-2 | test | PASS |
| E10 | AC-6 | ui-check | PASS (mang từ vòng 3) |
| E11 | AC-6 | script | PASS (mang từ vòng 3) |
| E12 | AC-9 | script | PASS |
| E13 | AC-10 | script | PASS |
| E14 | AC-11 | script | PASS |
| E15 | AC-11 | script | PASS |

không chạy theo hồ sơ: E9

## Analyst

none — mọi eval feature đều red trên baseline (có phân biệt) hoặc là eval mới không đo được baseline (xem dưới).

Baseline khong do
- bash db/db-thu.sh oneinvest_suite_ng5s --chay node --test --test-concurrency=1 pipeline/sync-cloud-danh-ba-nguoi.test.mjs: bo qua baseline: tep pipeline/sync-cloud-danh-ba-nguoi.test.mjs co o cay dang kiem nhung chua co o merge-base 9b7f744026098022e17cccffd4243b8a5c52ac5e — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_ng5d --chay node --test --test-concurrency=1 pipeline/tests/danh-ba-nguoi-ddl.itest.mjs: bo qua baseline: tep pipeline/tests/danh-ba-nguoi-ddl.itest.mjs co o cay dang kiem nhung chua co o merge-base 9b7f744026098022e17cccffd4243b8a5c52ac5e — eval moi, chay tren code cu khong phan biet gi
- cd app && bash ../db/db-thu.sh oneinvest_suite_ng5a --chay node --import tsx --test --test-concurrency=1 tests/danh-ba-nguoi-len-cloud.test.tsx: bo qua baseline: tep app/tests/danh-ba-nguoi-len-cloud.test.tsx co o cay dang kiem nhung chua co o merge-base 9b7f744026098022e17cccffd4243b8a5c52ac5e — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_ng5k --chay node pipeline/scripts/do-danh-ba-nguoi-cloud.mjs --kho: bo qua baseline: tep pipeline/scripts/do-danh-ba-nguoi-cloud.mjs co o cay dang kiem nhung chua co o merge-base 9b7f744026098022e17cccffd4243b8a5c52ac5e — eval moi, chay tren code cu khong phan biet gi
- node --test pipeline/scripts/do-danh-ba-nguoi-cloud.test.mjs: bo qua baseline: tep pipeline/scripts/do-danh-ba-nguoi-cloud.test.mjs co o cay dang kiem nhung chua co o merge-base 9b7f744026098022e17cccffd4243b8a5c52ac5e — eval moi, chay tren code cu khong phan biet gi

## Evidence

- eval: E1
  run_id: minted-danh-ba-nguoi-len-cloud-E1-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ng5_view
  verified_at: 2026-12-21T02:37:01Z
  carried_from_round: 3
  output: |
    carry-forward tu round 3 — delta khong cham paths cua eval

- eval: E2
  run_id: minted-danh-ba-nguoi-len-cloud-E2-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ng5_sync
  verified_at: 2026-12-21T10:24:35Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_ng5s --chay node --test --test-concurrency=1 pipeline/sync-cloud-danh-ba-nguoi.test.mjs
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

- eval: E3
  run_id: minted-danh-ba-nguoi-len-cloud-E3-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ng5_sync
  verified_at: 2026-12-21T10:24:35Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_ng5s --chay node --test --test-concurrency=1 pipeline/sync-cloud-danh-ba-nguoi.test.mjs
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

- eval: E4
  run_id: minted-danh-ba-nguoi-len-cloud-E4-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ng5_sync
  verified_at: 2026-12-21T10:24:35Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_ng5s --chay node --test --test-concurrency=1 pipeline/sync-cloud-danh-ba-nguoi.test.mjs
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

- eval: E5
  run_id: minted-danh-ba-nguoi-len-cloud-E5-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ng5_ddl
  verified_at: 2026-12-21T10:24:35Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_ng5d --chay node --test --test-concurrency=1 pipeline/tests/danh-ba-nguoi-ddl.itest.mjs
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

- eval: E6
  run_id: minted-danh-ba-nguoi-len-cloud-E6-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ng5_app
  verified_at: 2026-12-21T10:24:35Z
  output: |
    cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_ng5a --chay node --import tsx --test --test-concurrency=1 tests/danh-ba-nguoi-len-cloud.test.tsx
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

- eval: E7
  run_id: minted-danh-ba-nguoi-len-cloud-E7-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ng5_kho
  verified_at: 2026-12-21T10:24:35Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_ng5k --chay node pipeline/scripts/do-danh-ba-nguoi-cloud.mjs --kho
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

- eval: E8
  run_id: minted-danh-ba-nguoi-len-cloud-E8-r4
  exit_code: 0
  baseline: red
  verifier: config:executors.test.ng5_ca_cu
  verified_at: 2026-12-21T10:24:35Z
  output: |
    cmd: node --test pipeline/sync-cloud.test.mjs pipeline/scripts/sync-cloud-pii.test.mjs pipeline/scripts/soat-tang-a.test.mjs
    ℹ duration_ms 62703.931583
    __EXIT=0

- eval: E10
  run_id: 20261221023701
  exit_code: 0
  baseline: n-a
  verifier: scripts/ui-capture-login.mjs
  verified_at: 2026-12-21T02:37:01Z
  carried_from_round: 3
  screenshot: evidence/E10-step1.png
  observed: |
    Đã mở bằng Read cả bốn ảnh. Vai ops: /ops/people có 50.892 người đang dùng, 8.005 môi giới, bảng hiện tên và mã pty_, hồ sơ pty_01M65VVSV3MH5F7PEX7RK91FCS có 8 ô hoạt động và khối Liên hệ (tên, số, tài khoản tầng C), không có chữ «Chỉ ở máy thu».
    Vai Người xem: chân thanh bên ghi «Người xem», KPI giống ops, cột tên và Số chính ghi «Ẩn với vai Người xem», hồ sơ pty_01M65VVSV3QCACATNQBJ5GS5YV ẩn Tên, Số điện thoại, Tài khoản. Không có ngày sinh, giới tính hay mã Zalo; email thanh bên đã che.
  network_observed: n-a (driver)
  output: |
    carry-forward tu round 3 — delta khong cham paths cua eval

- eval: E11
  run_id: design-gate-29de5cfd8e
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.ng5_gate
  verified_at: 2026-12-21T02:37:01Z
  carried_from_round: 3
  output: |
    carry-forward tu round 3 — delta khong cham paths cua eval

- eval: E12
  run_id: minted-danh-ba-nguoi-len-cloud-E12-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ng5_sync
  verified_at: 2026-12-21T10:24:35Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_ng5s --chay node --test --test-concurrency=1 pipeline/sync-cloud-danh-ba-nguoi.test.mjs
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

- eval: E13
  run_id: minted-danh-ba-nguoi-len-cloud-E13-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ng5_sync
  verified_at: 2026-12-21T10:24:35Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_ng5s --chay node --test --test-concurrency=1 pipeline/sync-cloud-danh-ba-nguoi.test.mjs
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

- eval: E14
  run_id: minted-danh-ba-nguoi-len-cloud-E14-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ng5_sync
  verified_at: 2026-12-21T10:24:35Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_ng5s --chay node --test --test-concurrency=1 pipeline/sync-cloud-danh-ba-nguoi.test.mjs
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

- eval: E15
  run_id: minted-danh-ba-nguoi-len-cloud-E15-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ng5_soat
  verified_at: 2026-12-21T10:24:35Z
  output: |
    cmd: node --test pipeline/scripts/do-danh-ba-nguoi-cloud.test.mjs
    ℹ duration_ms 70.022125
    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-danh-ba-nguoi-len-cloud-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r4
  exit_code: 0
  verified_at: 2026-12-21T10:24:35Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-danh-ba-nguoi-len-cloud-SUITE-lint-r4
  exit_code: 0
  verified_at: 2026-12-21T10:24:35Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-danh-ba-nguoi-len-cloud-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r4
  exit_code: 0
  verified_at: 2026-12-21T10:24:35Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-danh-ba-nguoi-len-cloud-SUITE-test_a-r4
  exit_code: 0
  verified_at: 2026-12-21T10:24:35Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-danh-ba-nguoi-len-cloud-SUITE-test_b-r4
  exit_code: 0
  verified_at: 2026-12-21T10:24:35Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: r4-l12-1-20261221102435
  exit_code: 0
  verified_at: 2026-12-21T10:24:35Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-danh-ba-nguoi-len-cloud-SUITE-test_lint_rules-r4
  exit_code: 0
  verified_at: 2026-12-21T10:24:35Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-danh-ba-nguoi-len-cloud-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r4
  exit_code: 0
  verified_at: 2026-12-21T10:24:35Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-danh-ba-nguoi-len-cloud-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r4
  exit_code: 0
  verified_at: 2026-12-21T10:24:35Z

## Known limits

## Ngoài hợp đồng

## Variance

none — mọi eval nhiều lần chạy đều đồng nhất (mọi eval round này chạy một lần, xác định).

## Iterations

Round 3: E1, E10, E11 đã chạy và xanh; được mang sang round 4 vì delta không chạm paths của chúng.
Round 4: mọi eval máy xanh trên commit 059b493c; còn findings trong hợp đồng và ngoài hợp đồng chờ người ở Cổng 2 (xem review-findings.md).
