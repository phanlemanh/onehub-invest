---
schema_version: 2
feature_slug: danh-ba-nguoi-len-cloud
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 2632e3f4fa6fc36d0e15100e5a5c1fe083194bab
human_signoff: Mạnh 2026-12-22
---

# Evidence Report: danh-ba-nguoi-len-cloud

lệnh eval chạy với môi trường của phiên chấm — kho chưa khai feature_loop.eval_blank_env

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

## Evidence

- eval: E1
  run_id: minted-danh-ba-nguoi-len-cloud-E1-r3
  exit_code: 0
  carried_from_round: 3
  verifier: config:executors.script.ng5_view
  verified_at: 2026-12-21T02:37:01Z
  output: |
    carry-forward tu round 3 — delta khong cham paths cua eval

- eval: E2
  run_id: minted-danh-ba-nguoi-len-cloud-E2-r5
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ng5_sync
  verified_at: 2026-12-21T14:02:07Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    lenh ket thuc thanh cong, 1 lan chay, 1 lan dat

- eval: E3
  run_id: minted-danh-ba-nguoi-len-cloud-E3-r5
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ng5_sync
  verified_at: 2026-12-21T14:02:07Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    lenh ket thuc thanh cong, 1 lan chay, 1 lan dat

- eval: E4
  run_id: minted-danh-ba-nguoi-len-cloud-E4-r5
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ng5_sync
  verified_at: 2026-12-21T14:02:07Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    lenh ket thuc thanh cong, 1 lan chay, 1 lan dat

- eval: E5
  run_id: minted-danh-ba-nguoi-len-cloud-E5-r5
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ng5_ddl
  verified_at: 2026-12-21T14:02:07Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    lenh ket thuc thanh cong, 1 lan chay, 1 lan dat

- eval: E6
  run_id: minted-danh-ba-nguoi-len-cloud-E6-r5
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ng5_app
  verified_at: 2026-12-21T14:02:07Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    lenh ket thuc thanh cong, 1 lan chay, 1 lan dat

- eval: E7
  run_id: minted-danh-ba-nguoi-len-cloud-E7-r5
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ng5_kho
  verified_at: 2026-12-21T14:02:07Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    lenh ket thuc thanh cong, 1 lan chay, 1 lan dat

- eval: E8
  run_id: minted-danh-ba-nguoi-len-cloud-E8-r5
  exit_code: 0
  baseline: red
  verifier: config:executors.test.ng5_ca_cu
  verified_at: 2026-12-21T14:02:07Z
  output: |
    duration_ms 104878.432791
    lenh ket thuc thanh cong, 1 lan chay, 1 lan dat

- eval: E10
  run_id: 20261221023701
  exit_code: 0
  carried_from_round: 3
  verifier: scripts/ui-capture-login.mjs
  verified_at: 2026-12-21T02:37:01Z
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
  carried_from_round: 3
  verifier: config:executors.design.ng5_gate
  verified_at: 2026-12-21T02:37:01Z
  output: |
    carry-forward tu round 3 — delta khong cham paths cua eval

- eval: E12
  run_id: minted-danh-ba-nguoi-len-cloud-E12-r5
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ng5_sync
  verified_at: 2026-12-21T14:02:07Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    lenh ket thuc thanh cong, 1 lan chay, 1 lan dat

- eval: E13
  run_id: minted-danh-ba-nguoi-len-cloud-E13-r5
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ng5_sync
  verified_at: 2026-12-21T14:02:07Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    lenh ket thuc thanh cong, 1 lan chay, 1 lan dat

- eval: E14
  run_id: minted-danh-ba-nguoi-len-cloud-E14-r5
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ng5_sync
  verified_at: 2026-12-21T14:02:07Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    lenh ket thuc thanh cong, 1 lan chay, 1 lan dat

- eval: E15
  run_id: minted-danh-ba-nguoi-len-cloud-E15-r5
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ng5_soat
  verified_at: 2026-12-21T14:02:07Z
  output: |
    duration_ms 96.949625
    lenh ket thuc thanh cong, 1 lan chay, 1 lan dat

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-danh-ba-nguoi-len-cloud-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r5
  exit_code: 0
  verified_at: 2026-12-21T14:02:07Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-danh-ba-nguoi-len-cloud-SUITE-lint-r5
  exit_code: 0
  verified_at: 2026-12-21T14:02:07Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-danh-ba-nguoi-len-cloud-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r5
  exit_code: 0
  verified_at: 2026-12-21T14:02:07Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-danh-ba-nguoi-len-cloud-SUITE-test_a-r5
  exit_code: 0
  verified_at: 2026-12-21T14:02:07Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-danh-ba-nguoi-len-cloud-SUITE-test_b-r5
  exit_code: 0
  verified_at: 2026-12-21T14:02:07Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: r5-l12-1-20261221140207
  exit_code: 0
  verified_at: 2026-12-21T14:02:07Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-danh-ba-nguoi-len-cloud-SUITE-test_lint_rules-r5
  exit_code: 0
  verified_at: 2026-12-21T14:02:07Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-danh-ba-nguoi-len-cloud-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r5
  exit_code: 0
  verified_at: 2026-12-21T14:02:07Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-danh-ba-nguoi-len-cloud-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r5
  exit_code: 0
  verified_at: 2026-12-21T14:02:07Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đều red trên baseline (có phân biệt) hoặc là eval mới không đo được baseline (xem dưới).

### Baseline không đo

- bash db/db-thu.sh oneinvest_suite_ng5s --chay node --test --test-concurrency=1 pipeline/sync-cloud-danh-ba-nguoi.test.mjs: bo qua baseline: tep pipeline/sync-cloud-danh-ba-nguoi.test.mjs co o cay dang kiem nhung chua co o merge-base 69343d2d66d685c92e9a5e7bc5d4bfacb950d0e0 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_ng5d --chay node --test --test-concurrency=1 pipeline/tests/danh-ba-nguoi-ddl.itest.mjs: bo qua baseline: tep pipeline/tests/danh-ba-nguoi-ddl.itest.mjs co o cay dang kiem nhung chua co o merge-base 69343d2d66d685c92e9a5e7bc5d4bfacb950d0e0 — eval moi, chay tren code cu khong phan biet gi
- cd app && bash ../db/db-thu.sh oneinvest_suite_ng5a --chay node --import tsx --test --test-concurrency=1 tests/danh-ba-nguoi-len-cloud.test.tsx: bo qua baseline: tep app/tests/danh-ba-nguoi-len-cloud.test.tsx co o cay dang kiem nhung chua co o merge-base 69343d2d66d685c92e9a5e7bc5d4bfacb950d0e0 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_ng5k --chay node pipeline/scripts/do-danh-ba-nguoi-cloud.mjs --kho: bo qua baseline: tep pipeline/scripts/do-danh-ba-nguoi-cloud.mjs co o cay dang kiem nhung chua co o merge-base 69343d2d66d685c92e9a5e7bc5d4bfacb950d0e0 — eval moi, chay tren code cu khong phan biet gi
- node --test pipeline/scripts/do-danh-ba-nguoi-cloud.test.mjs: bo qua baseline: tep pipeline/scripts/do-danh-ba-nguoi-cloud.test.mjs co o cay dang kiem nhung chua co o merge-base 69343d2d66d685c92e9a5e7bc5d4bfacb950d0e0 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval nhiều lần chạy đều đồng nhất (mọi eval chạy một lần, xác định).

## Iterations

Round 5: mọi eval chạy lại xanh trên commit đã ghim; E1, E10, E11 mang từ round 3 vì delta không chạm paths của chúng; E9 không chạy theo hồ sơ.

### Re-pin lần 1 — 2026-12-22, do sửa chuỗi DSN DB chung trong test NG5 cho quét DT-AC-7, lấy main bcb3bb0c3
run_id: repin-20261222T033132Z-46058
sha: 2632e3f4fa6fc36d0e15100e5a5c1fe083194bab · suites: 9 lệnh exit 0 · evals: 13/13 eval máy đạt kỳ vọng · không chạy theo hồ sơ: E9 · ngoài làn máy: E10 · AC không có chốt máy: AC-8 · giữ theo phần đổi từ 89e4353 (paths không giao phần đổi, không chạy lại): E1←minted-danh-ba-nguoi-len-cloud-E1-r3, E2←minted-danh-ba-nguoi-len-cloud-E2-r5, E3←minted-danh-ba-nguoi-len-cloud-E3-r5, E4←minted-danh-ba-nguoi-len-cloud-E4-r5, E5←minted-danh-ba-nguoi-len-cloud-E5-r5, E6←minted-danh-ba-nguoi-len-cloud-E6-r5, E7←minted-danh-ba-nguoi-len-cloud-E7-r5, E8←minted-danh-ba-nguoi-len-cloud-E8-r5, E12←minted-danh-ba-nguoi-len-cloud-E12-r5, E13←minted-danh-ba-nguoi-len-cloud-E13-r5, E14←minted-danh-ba-nguoi-len-cloud-E14-r5 · chạy lại theo phần đổi: E11 (lệnh mang biến shell — không biết lệnh đọc tệp nào), E15 (vùng bị chạm: pipeline/scripts/do-danh-ba-nguoi-cloud.test.mjs)
