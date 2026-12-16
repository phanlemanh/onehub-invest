---
schema_version: 2
feature_slug: thuoc-vong-phut
verdict: BLOCKED
failed_evals: []
reason: [{"cmd":"node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'","reason":"vuot thoi luong khai (long_running) — lenh cho tra __QUA_HAN, chua co dong __EXIT="}]
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 05045632aa0fecf84ba6c573b86ab9ed1479b65c
human_signoff:
---

# Evidence Report: thuoc-vong-phut

Round 2. Verdict BLOCKED: tám eval E1–E8 xanh, E9 (suite pipeline_that) không có dòng kết thúc trong thời lượng đã khai nên không chấm được. Không có eval nào đỏ.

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
| E9 | AC-8 | test | BLOCKED |

## Evidence

- eval: E1
  run_id: minted-thuoc-vong-phut-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.bt22_e1
  verified_at: 2026-12-16T05:04:13Z
  output: |
    ℹ duration_ms 722.146083
    __EXIT=0

- eval: E2
  run_id: minted-thuoc-vong-phut-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.bt22_e2
  verified_at: 2026-12-16T05:04:13Z
  output: |
    ℹ duration_ms 1068.846792
    __EXIT=0

- eval: E3
  run_id: minted-thuoc-vong-phut-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.bt22_e3
  verified_at: 2026-12-16T05:04:13Z
  output: |
    ℹ duration_ms 597.204292
    __EXIT=0

- eval: E4
  run_id: minted-thuoc-vong-phut-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.bt22_e4
  verified_at: 2026-12-16T05:04:13Z
  output: |
    ℹ duration_ms 620.535166
    __EXIT=0

- eval: E5
  run_id: minted-thuoc-vong-phut-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.bt22_e5
  verified_at: 2026-12-16T05:04:13Z
  output: |
    ℹ duration_ms 615.658542
    __EXIT=0

- eval: E6
  run_id: minted-thuoc-vong-phut-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.bt22_e6
  verified_at: 2026-12-16T05:04:13Z
  output: |
    ℹ duration_ms 465.572792
    __EXIT=0

- eval: E7
  run_id: minted-thuoc-vong-phut-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.bt22_e7
  verified_at: 2026-12-16T05:04:13Z
  output: |
    __EXIT=0

- eval: E8
  run_id: minted-thuoc-vong-phut-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.bt22_e8
  verified_at: 2026-12-16T05:04:13Z
  output: |
    E8 ĐẠT
    __EXIT=0

- eval: E9
  run_id: minted-thuoc-vong-phut-E9-r2
  baseline: n-a
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-16T05:04:13Z
  output: |
    BLOCKED: lệnh vượt thời lượng khai (long_running), chờ trả __QUA_HAN, chưa có dòng kết thúc.
    Không phải kết quả đỏ của code; cần chạy lại với thời lượng dài hơn.

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-thuoc-vong-phut-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-16T05:04:13Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-thuoc-vong-phut-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-16T05:04:13Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-thuoc-vong-phut-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-16T05:04:13Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-thuoc-vong-phut-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-16T05:04:13Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-thuoc-vong-phut-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-16T05:04:13Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-thuoc-vong-phut-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-16T05:04:13Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-thuoc-vong-phut-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-16T05:04:13Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-thuoc-vong-phut-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2026-12-16T05:04:13Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — không eval nào được xác nhận xanh ở cả code mới lẫn baseline (baseline không đo được, xem dưới); không có eval không-phân-biệt nào để liệt kê.

Baseline khong do:
- bash db/db-thu.sh oneinvest_suite_bt22 --chay-trong node --test --test-concurrency=1 --test-name-pattern='^E1 ' scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs: bo qua baseline: tep scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs co o cay dang kiem nhung chua co o merge-base 143168fb4e0cf91aa01f0ede0253522d30a10fff — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_bt22 --chay-trong node --test --test-concurrency=1 --test-name-pattern='^E2 ' scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs: bo qua baseline: tep scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs co o cay dang kiem nhung chua co o merge-base 143168fb4e0cf91aa01f0ede0253522d30a10fff — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_bt22 --chay-trong node --test --test-concurrency=1 --test-name-pattern='^E3 ' scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs: bo qua baseline: tep scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs co o cay dang kiem nhung chua co o merge-base 143168fb4e0cf91aa01f0ede0253522d30a10fff — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_bt22 --chay-trong node --test --test-concurrency=1 --test-name-pattern='^E4 ' scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs: bo qua baseline: tep scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs co o cay dang kiem nhung chua co o merge-base 143168fb4e0cf91aa01f0ede0253522d30a10fff — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_bt22 --chay-trong node --test --test-concurrency=1 --test-name-pattern='^E5 ' scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs: bo qua baseline: tep scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs co o cay dang kiem nhung chua co o merge-base 143168fb4e0cf91aa01f0ede0253522d30a10fff — eval moi, chay tren code cu khong phan biet gi
- node --test --test-name-pattern='^E6 ' scripts/thuoc-vong-phut/thuoc-vong-phut.test.mjs: bo qua baseline: tep scripts/thuoc-vong-phut/thuoc-vong-phut.test.mjs co o cay dang kiem nhung chua co o merge-base 143168fb4e0cf91aa01f0ede0253522d30a10fff — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_bt22 --chay-trong node --test --test-concurrency=1 --test-name-pattern='^E7 ' scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs: bo qua baseline: tep scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs co o cay dang kiem nhung chua co o merge-base 143168fb4e0cf91aa01f0ede0253522d30a10fff — eval moi, chay tren code cu khong phan biet gi
- node scripts/thuoc-vong-phut/that.mjs: bo qua baseline: tep scripts/thuoc-vong-phut/that.mjs co o cay dang kiem nhung chua co o merge-base 143168fb4e0cf91aa01f0ede0253522d30a10fff — eval moi, chay tren code cu khong phan biet gi
- node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that': baseline vuot tran 180 giay/lenh — da dung ca cay tien trinh; BLOCKED ha tang, khong phai ket qua cua code cu

## Variance

none — mọi eval chạy một lần, không eval nào ngẫu nhiên.

## Iterations

Round 1: lượt chấm 1 trên Mac mini BLOCKED — E8 quá 300 s vì câu 461 chạy chậm, suite pipeline_that bị ngắt sau 30′. Trả về triển khai: sửa câu 461 (mốc model đọc một lượt), khai long_running cho E9.
Round 2: E1–E8 xanh. E9 BLOCKED — lệnh suite pipeline_that vượt thời lượng long_running đã khai, chưa có dòng kết thúc; cần chạy lại với thời lượng dài hơn, không phải sửa code.
