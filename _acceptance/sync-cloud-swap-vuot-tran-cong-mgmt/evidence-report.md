---
schema_version: 2
feature_slug: sync-cloud-swap-vuot-tran-cong-mgmt
verdict: BLOCKED
failed_evals: []
reason: "E10 (cd pipeline && npm test): vuot thoi luong khai (long_running) — lenh cho tra __QUA_HAN, chua co dong __EXIT=; chay lai voi timeout cong cu dai hon, khong phai loi code"
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: ffccbdcb7cc5b4002bbcc150fe231d228f905cb0
human_signoff:
---

# Evidence Report: sync-cloud-swap-vuot-tran-cong-mgmt

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | script | PASS |
| E10 | AC-1 | test | BLOCKED |
| E11 | AC-10 | script | PASS |
| E12 | AC-11 | script | PASS |

không chạy theo hồ sơ: E9

## Evidence

- eval: E1
  run_id: minted-sync-cloud-swap-vuot-tran-cong-mgmt-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht47_duong_pg
  verified_at: 2026-11-29T08:40:52Z
  output: |
    ℹ duration_ms 211954.68825
    __EXIT=0

- eval: E2
  run_id: minted-sync-cloud-swap-vuot-tran-cong-mgmt-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht47_quyen
  verified_at: 2026-11-29T08:40:52Z
  output: |
    ℹ duration_ms 1026.500125
    __EXIT=0

- eval: E3
  run_id: minted-sync-cloud-swap-vuot-tran-cong-mgmt-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht47_thieu_quyen
  verified_at: 2026-11-29T08:40:52Z
  output: |
    ℹ duration_ms 1918.197959
    __EXIT=0

- eval: E4
  run_id: minted-sync-cloud-swap-vuot-tran-cong-mgmt-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht47_du_phong
  verified_at: 2026-11-29T08:40:52Z
  output: |
    ℹ duration_ms 4772.82925
    __EXIT=0

- eval: E5
  run_id: minted-sync-cloud-swap-vuot-tran-cong-mgmt-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht47_dut_giua
  verified_at: 2026-11-29T08:40:52Z
  output: |
    ℹ duration_ms 30180.430167
    __EXIT=0

- eval: E6
  run_id: minted-sync-cloud-swap-vuot-tran-cong-mgmt-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht47_cham
  verified_at: 2026-11-29T08:40:52Z
  output: |
    ℹ duration_ms 93700.535917
    __EXIT=0

- eval: E7
  run_id: minted-sync-cloud-swap-vuot-tran-cong-mgmt-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht47_lo_khoa
  verified_at: 2026-11-29T08:40:52Z
  output: |
    ℹ duration_ms 4585.673875
    __EXIT=0

- eval: E8
  run_id: one-invest-db-thu-7115
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht47_cung_dau
  verified_at: 2026-11-29T08:40:52Z
  output: |
    ℹ duration_ms 2270.331083
    __EXIT=0

- eval: E10
  run_id: minted-sync-cloud-swap-vuot-tran-cong-mgmt-E10-r1
  baseline: red
  verifier: config:executors.test.pipeline
  verified_at: 2026-11-29T08:40:52Z
  output: |
    Không chạy được trọn: vượt thời lượng khai (long_running), lệnh chờ trả __QUA_HAN, chưa có dòng kết thúc __EXIT=.
    Đuôi log dừng ở tests/s08-danh-muc-nap.test.mjs: "Promise resolution is still pending but the event loop has already resolved".
    Cần chạy lại với timeout công cụ dài hơn.

- eval: E11
  run_id: minted-sync-cloud-swap-vuot-tran-cong-mgmt-E11-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht47_mat_khau
  verified_at: 2026-11-29T08:40:52Z
  output: |
    ℹ duration_ms 616.962875
    __EXIT=0

- eval: E12
  run_id: minted-sync-cloud-swap-vuot-tran-cong-mgmt-E12-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht47_do_thu_cloud
  verified_at: 2026-11-29T08:40:52Z
  output: |
    ℹ duration_ms 979.982458
    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-sync-cloud-swap-vuot-tran-cong-mgmt-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-11-29T08:40:52Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-sync-cloud-swap-vuot-tran-cong-mgmt-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-11-29T08:40:52Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-sync-cloud-swap-vuot-tran-cong-mgmt-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  ket_qua: THẤT BẠI, không gắn eval nào. Các ca CG9 (ví dụ CG9-AC-7 /api/v1/deals) lỗi ERR_MODULE_NOT_FOUND: không tìm thấy package 'pg' import từ data-api/src/db/client.ts trong worktree (môi trường thiếu node_modules của data-api, không phải đổi của feature này).
  verified_at: 2026-11-29T08:40:52Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-sync-cloud-swap-vuot-tran-cong-mgmt-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-11-29T08:40:52Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-sync-cloud-swap-vuot-tran-cong-mgmt-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-11-29T08:40:52Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-sync-cloud-swap-vuot-tran-cong-mgmt-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-11-29T08:40:52Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-sync-cloud-swap-vuot-tran-cong-mgmt-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-11-29T08:40:52Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-sync-cloud-swap-vuot-tran-cong-mgmt-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-11-29T08:40:52Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đều red trên baseline (có phân biệt) hoặc là eval mới không đo được baseline (xem dưới); không eval nào xanh cả hai phía.

Baseline không đo:

- bash db/db-thu.sh oneinvest_suite_ht47 --chay-trong node --test --test-name-pattern='^E1 ' pipeline/sync-cloud-swap-pg.test.mjs: bo qua baseline: tep pipeline/sync-cloud-swap-pg.test.mjs co o cay dang kiem nhung chua co o merge-base 6da78b9f68a2f51fa06a5c1181cefa16f707edf3 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_ht47 --chay-trong node --test --test-name-pattern='^E2 ' pipeline/sync-cloud-swap-pg.test.mjs: bo qua baseline: tep pipeline/sync-cloud-swap-pg.test.mjs co o cay dang kiem nhung chua co o merge-base 6da78b9f68a2f51fa06a5c1181cefa16f707edf3 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_ht47 --chay-trong node --test --test-name-pattern='^E3 ' pipeline/sync-cloud-swap-pg.test.mjs: bo qua baseline: tep pipeline/sync-cloud-swap-pg.test.mjs co o cay dang kiem nhung chua co o merge-base 6da78b9f68a2f51fa06a5c1181cefa16f707edf3 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_ht47 --chay-trong node --test --test-name-pattern='^E4 ' pipeline/sync-cloud-swap-pg.test.mjs: bo qua baseline: tep pipeline/sync-cloud-swap-pg.test.mjs co o cay dang kiem nhung chua co o merge-base 6da78b9f68a2f51fa06a5c1181cefa16f707edf3 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_ht47 --chay-trong node --test --test-name-pattern='^E5 ' pipeline/sync-cloud-swap-pg.test.mjs: bo qua baseline: tep pipeline/sync-cloud-swap-pg.test.mjs co o cay dang kiem nhung chua co o merge-base 6da78b9f68a2f51fa06a5c1181cefa16f707edf3 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_ht47 --chay-trong node --test --test-name-pattern='^E6 ' pipeline/sync-cloud-swap-pg.test.mjs: bo qua baseline: tep pipeline/sync-cloud-swap-pg.test.mjs co o cay dang kiem nhung chua co o merge-base 6da78b9f68a2f51fa06a5c1181cefa16f707edf3 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_ht47 --chay-trong node --test --test-name-pattern='^E7 ' pipeline/sync-cloud-swap-pg.test.mjs: bo qua baseline: tep pipeline/sync-cloud-swap-pg.test.mjs co o cay dang kiem nhung chua co o merge-base 6da78b9f68a2f51fa06a5c1181cefa16f707edf3 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_ht47 --chay-trong node --test --test-name-pattern='^E8 ' pipeline/sync-cloud-swap-pg.test.mjs: bo qua baseline: tep pipeline/sync-cloud-swap-pg.test.mjs co o cay dang kiem nhung chua co o merge-base 6da78b9f68a2f51fa06a5c1181cefa16f707edf3 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_ht47 --chay-trong node --test --test-name-pattern='^E11 ' pipeline/sync-cloud-swap-pg.test.mjs: bo qua baseline: tep pipeline/sync-cloud-swap-pg.test.mjs co o cay dang kiem nhung chua co o merge-base 6da78b9f68a2f51fa06a5c1181cefa16f707edf3 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_ht47 --chay-trong node --test --test-name-pattern='^E12 ' pipeline/sync-cloud-swap-pg.test.mjs: bo qua baseline: tep pipeline/sync-cloud-swap-pg.test.mjs co o cay dang kiem nhung chua co o merge-base 6da78b9f68a2f51fa06a5c1181cefa16f707edf3 — eval moi, chay tren code cu khong phan biet gi

Lệnh fail không gắn eval: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test' (lỗi thiếu package pg khi nạp data-api trong worktree; xem khối suite ở trên).

## Variance

none — mọi eval đa lần chạy đều đồng nhất (mọi eval chạy một lần, tất định).

## Iterations

Round 1: E10 BLOCKED — lệnh suite pipeline vượt thời lượng khai long_running, chưa có dòng kết thúc; cần chạy lại với timeout công cụ dài hơn (không phải lỗi code). Lệnh suite app_ui thất bại vì thiếu package pg trong worktree (không gắn eval).
