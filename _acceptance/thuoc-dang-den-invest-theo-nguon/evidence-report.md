---
schema_version: 2
feature_slug: thuoc-dang-den-invest-theo-nguon
verdict: PASS
failed_evals: []
reason:
verified_by: làn ghim lại repin-20261206T074340Z-88133 (Mac mini) + M5.P2 làn tay cho pipeline_that, run-log ghi lúc chạy
enforcement_mode: strict
bypass_used: false
verified_commit: 330b20511ac8e40fb3b6f1fc650d8f08bf1dd51c
human_signoff:
---

# Evidence Report: thuoc-dang-den-invest-theo-nguon (S4 vòng 2)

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
| E9 | AC-9 | script | PASS |
| E10 | AC-7 | test | PASS |

## Vòng 2 (delta)

Mã chấm `330b20511ac8e40fb3b6f1fc650d8f08bf1dd51c` (lời Mạnh 06/12 đổi số nền S03 của E9, d-20261206T072030Z-22, cộng các lần lấy main). Làn ghim lại `repin-20261206T074340Z-88133`
trên Mac mini chạy đủ 17 lệnh ở mã này: E1–E9 thoát 0, bảy suite hồi quy thoát 0; chỉ lệnh `pipeline_that` (= E10) đỏ vì hai ca
SLT-DC-7, SLT-DC-9 hết trần 900 s của ca khi Mac mini đang tải nặng (load1 7,06, swap 7,5 GB). Dòng `repin-do` của làn giữ nguyên
trong run-log (commit `a7250da30`), nên làn này KHÔNG chống lưng pin nào; vòng này ghi mã thoát từng eval từ dòng đó.

GS phán chạy lại riêng `pipeline_that` trên M5 ở đúng mã `330b20511` (worktree `cham-tt1`, DB lượt riêng của suite). Kết quả:
37/37 ca đạt, 0 đỏ, 3.776 s (10:39:02Z → 11:41:58Z), SLT-DC-7 và SLT-DC-9 đạt. Hai dòng run-log ghi lúc chạy:
`thuoc-dang-den-invest-theo-nguon-E10-20261206T103902Z-r2` và `…-suite_pipeline_that-20261206T103902Z-r2`. Log ở M5
`~/tt1-bu/suite-pipeline_that.log`, không đưa vào evidence (log suite pipeline có thể chứa tên nguồn thật trong ca test — cùng lệ TS1).

Eval mang từ làn `repin-20261206T074340Z-88133` (cùng mã, mã thoát 0 trong `evals_exit`): E1–E9. Suite mang từ làn đó: agent, app, app_ui, pipeline_a,
pipeline_b, ui_lint_rules, portal_static. Mã của hai ca đỏ và mã mà E10 đo không đổi giữa hai lượt (cùng sha).

## Evidence

- eval: E1
  run_id: repin-20261206T074340Z-88133 · evals_exit.E1 = 0 tại 330b20511
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.tt1_e1
  verified_at: 2026-12-06T09:38:38Z
  output: |
    bash db/db-thu.sh oneinvest_suite_tt1 --chay-trong node --test --test-concurrency=1 --test-name-pattern='^E1 ' scripts/thuoc-dang-den-invest.db.test.mjs
    (làn ghim chỉ giữ log lệnh đỏ; mã thoát 0 lấy từ evals_exit của dòng repin-do)

- eval: E2
  run_id: repin-20261206T074340Z-88133 · evals_exit.E2 = 0 tại 330b20511
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.tt1_e2
  verified_at: 2026-12-06T09:38:38Z
  output: |
    node --test --test-name-pattern='^E2 ' scripts/thuoc-dang-den-invest.test.mjs
    (làn ghim chỉ giữ log lệnh đỏ; mã thoát 0 lấy từ evals_exit của dòng repin-do)

- eval: E3
  run_id: repin-20261206T074340Z-88133 · evals_exit.E3 = 0 tại 330b20511
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.tt1_e3
  verified_at: 2026-12-06T09:38:38Z
  output: |
    bash db/db-thu.sh oneinvest_suite_tt1 --chay-trong node --test --test-concurrency=1 --test-name-pattern='^E3 ' scripts/thuoc-dang-den-invest.db.test.mjs
    (làn ghim chỉ giữ log lệnh đỏ; mã thoát 0 lấy từ evals_exit của dòng repin-do)

- eval: E4
  run_id: repin-20261206T074340Z-88133 · evals_exit.E4 = 0 tại 330b20511
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.tt1_e4
  verified_at: 2026-12-06T09:38:38Z
  output: |
    node --test --test-name-pattern='^E4 ' scripts/thuoc-dang-den-invest.test.mjs
    (làn ghim chỉ giữ log lệnh đỏ; mã thoát 0 lấy từ evals_exit của dòng repin-do)

- eval: E5
  run_id: repin-20261206T074340Z-88133 · evals_exit.E5 = 0 tại 330b20511
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.tt1_e5
  verified_at: 2026-12-06T09:38:38Z
  output: |
    bash db/db-thu.sh oneinvest_suite_tt1 --chay-trong node --test --test-concurrency=1 --test-name-pattern='^E5 ' scripts/thuoc-dang-den-invest.db.test.mjs
    (làn ghim chỉ giữ log lệnh đỏ; mã thoát 0 lấy từ evals_exit của dòng repin-do)

- eval: E6
  run_id: repin-20261206T074340Z-88133 · evals_exit.E6 = 0 tại 330b20511
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.tt1_e6
  verified_at: 2026-12-06T09:38:38Z
  output: |
    bash db/db-thu.sh oneinvest_suite_tt1 --chay-trong node --test --test-concurrency=1 --test-name-pattern='^E6 ' scripts/thuoc-dang-den-invest.db.test.mjs
    (làn ghim chỉ giữ log lệnh đỏ; mã thoát 0 lấy từ evals_exit của dòng repin-do)

- eval: E7
  run_id: repin-20261206T074340Z-88133 · evals_exit.E7 = 0 tại 330b20511
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.tt1_e7
  verified_at: 2026-12-06T09:38:38Z
  output: |
    bash db/db-thu.sh oneinvest_suite_tt1 --chay-trong node --test --test-concurrency=1 --test-name-pattern='^E7 ' scripts/thuoc-dang-den-invest.db.test.mjs
    (làn ghim chỉ giữ log lệnh đỏ; mã thoát 0 lấy từ evals_exit của dòng repin-do)

- eval: E8
  run_id: repin-20261206T074340Z-88133 · evals_exit.E8 = 0 tại 330b20511
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.tt1_e8
  verified_at: 2026-12-06T09:38:38Z
  output: |
    node --test --test-name-pattern='^E8 ' scripts/thuoc-dang-den-invest.test.mjs
    (làn ghim chỉ giữ log lệnh đỏ; mã thoát 0 lấy từ evals_exit của dòng repin-do)

- eval: E9
  run_id: repin-20261206T074340Z-88133 · evals_exit.E9 = 0 tại 330b20511
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.tt1_e9
  verified_at: 2026-12-06T09:38:38Z
  output: |
    node scripts/thuoc-dang-den-invest-that.mjs
    (làn ghim chỉ giữ log lệnh đỏ; mã thoát 0 lấy từ evals_exit của dòng repin-do)

- eval: E10
  run_id: thuoc-dang-den-invest-theo-nguon-E10-20261206T103902Z-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-06T11:41:58Z
  output: |
    node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
    ℹ tests 37 · pass 37 · fail 0 · duration_ms 3758032.877417 (M5, làn tay)

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: repin-20261206T074340Z-88133 · suites_exit 0 tại 330b20511
  exit_code: 0
  verified_at: 2026-12-06T09:38:38Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: repin-20261206T074340Z-88133 · suites_exit 0 tại 330b20511
  exit_code: 0
  verified_at: 2026-12-06T09:38:38Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: repin-20261206T074340Z-88133 · suites_exit 0 tại 330b20511
  exit_code: 0
  verified_at: 2026-12-06T09:38:38Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: repin-20261206T074340Z-88133 · suites_exit 0 tại 330b20511
  exit_code: 0
  verified_at: 2026-12-06T09:38:38Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: repin-20261206T074340Z-88133 · suites_exit 0 tại 330b20511
  exit_code: 0
  verified_at: 2026-12-06T09:38:38Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: repin-20261206T074340Z-88133 · suites_exit 0 tại 330b20511
  exit_code: 0
  verified_at: 2026-12-06T09:38:38Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: repin-20261206T074340Z-88133 · suites_exit 0 tại 330b20511
  exit_code: 0
  verified_at: 2026-12-06T09:38:38Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đo được baseline đều red trên baseline (có phân biệt).

Baseline khong do
- bash db/db-thu.sh oneinvest_suite_tt1 --chay-trong node --test --test-concurrency=1 --test-name-pattern='^E1 ' scripts/thuoc-dang-den-invest.db.test.mjs: bo qua baseline: tep scripts/thuoc-dang-den-invest.db.test.mjs co o cay dang kiem nhung chua co o merge-base 5cefe708e521b9cda2e94358bfea19b82a231503 — eval moi, chay tren code cu khong phan biet gi
- node --test --test-name-pattern='^E2 ' scripts/thuoc-dang-den-invest.test.mjs: bo qua baseline: tep scripts/thuoc-dang-den-invest.test.mjs co o cay dang kiem nhung chua co o merge-base 5cefe708e521b9cda2e94358bfea19b82a231503 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_tt1 --chay-trong node --test --test-concurrency=1 --test-name-pattern='^E3 ' scripts/thuoc-dang-den-invest.db.test.mjs: bo qua baseline: tep scripts/thuoc-dang-den-invest.db.test.mjs co o cay dang kiem nhung chua co o merge-base 5cefe708e521b9cda2e94358bfea19b82a231503 — eval moi, chay tren code cu khong phan biet gi
- node --test --test-name-pattern='^E4 ' scripts/thuoc-dang-den-invest.test.mjs: bo qua baseline: tep scripts/thuoc-dang-den-invest.test.mjs co o cay dang kiem nhung chua co o merge-base 5cefe708e521b9cda2e94358bfea19b82a231503 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_tt1 --chay-trong node --test --test-concurrency=1 --test-name-pattern='^E5 ' scripts/thuoc-dang-den-invest.db.test.mjs: bo qua baseline: tep scripts/thuoc-dang-den-invest.db.test.mjs co o cay dang kiem nhung chua co o merge-base 5cefe708e521b9cda2e94358bfea19b82a231503 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_tt1 --chay-trong node --test --test-concurrency=1 --test-name-pattern='^E6 ' scripts/thuoc-dang-den-invest.db.test.mjs: bo qua baseline: tep scripts/thuoc-dang-den-invest.db.test.mjs co o cay dang kiem nhung chua co o merge-base 5cefe708e521b9cda2e94358bfea19b82a231503 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_tt1 --chay-trong node --test --test-concurrency=1 --test-name-pattern='^E7 ' scripts/thuoc-dang-den-invest.db.test.mjs: bo qua baseline: tep scripts/thuoc-dang-den-invest.db.test.mjs co o cay dang kiem nhung chua co o merge-base 5cefe708e521b9cda2e94358bfea19b82a231503 — eval moi, chay tren code cu khong phan biet gi
- node --test --test-name-pattern='^E8 ' scripts/thuoc-dang-den-invest.test.mjs: bo qua baseline: tep scripts/thuoc-dang-den-invest.test.mjs co o cay dang kiem nhung chua co o merge-base 5cefe708e521b9cda2e94358bfea19b82a231503 — eval moi, chay tren code cu khong phan biet gi
- node scripts/thuoc-dang-den-invest-that.mjs: bo qua baseline: tep scripts/thuoc-dang-den-invest-that.mjs co o cay dang kiem nhung chua co o merge-base 5cefe708e521b9cda2e94358bfea19b82a231503 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval đều chạy một lần, xác định, không có phương sai.

## Iterations

Round 1: E1–E10 đều đạt, các lệnh suite hồi quy đều xanh. Không có eval hỏng nên không trả về bước triển khai.
Round 2: tại 330b20511 — E1–E9 và bảy suite đạt trong làn repin-20261206T074340Z-88133; pipeline_that (E10) đỏ ở làn đó vì hai ca hết trần 900 s trên Mac mini tải nặng, chạy lại trên M5 đạt 37/37. Verdict PASS.
