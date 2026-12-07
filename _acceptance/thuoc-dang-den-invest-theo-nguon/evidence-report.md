---
schema_version: 2
feature_slug: thuoc-dang-den-invest-theo-nguon
verdict: PASS
failed_evals: []
reason:
verified_by: M5.P2 làn tay (E1–E8, E10, bảy suite) + Mac mini dưới s4 (E9), mọi dòng run-log ghi lúc chạy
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
trong run-log (commit `a7250da30`), nên làn này KHÔNG chống lưng pin nào.

GS phán chạy lại riêng `pipeline_that` trên M5 ở đúng mã `330b20511` (worktree `cham-tt1`, DB lượt riêng của suite). Kết quả:
37/37 ca đạt, 0 đỏ, 3.776 s (10:39:02Z → 11:41:58Z), SLT-DC-7 và SLT-DC-9 đạt. Hai dòng run-log ghi lúc chạy:
`thuoc-dang-den-invest-theo-nguon-E10-20261206T103902Z-r2` và `…-suite_pipeline_that-20261206T103902Z-r2`. Log ở M5
`~/tt1-bu/suite-pipeline_that.log`, không đưa vào evidence (log suite pipeline có thể chứa tên nguồn thật trong ca test — cùng lệ TS1).

Làn `repin-20261206T074340Z-88133` chỉ để lại dòng `repin-do`, không có dòng run-log riêng cho từng eval, nên vòng này KHÔNG trích mã
thoát từ nó. Mọi eval và suite chấm lại ở đúng mã `330b20511`, mỗi lệnh một dòng run-log ghi lúc chạy (hậu tố `-r2b`):

- E1–E8 và bảy suite hồi quy (agent, app, app_ui, pipeline_a, pipeline_b, ui_lint_rules, portal_static): M5, worktree `cham-tt1`,
  DB lượt riêng của suite, 11:52:09Z → 12:58:59Z, mọi lệnh thoát 0.
- E9: Mac mini dưới khoá s4 (GS phán 06/12, cần DB máy thu thật), 11:49:19Z → 11:49:40Z, thoát 0.
- E10 (= suite pipeline_that): M5, dòng `-r2` nêu trên, 37/37.

Log đưa vào evidence (đã quét tên nguồn, 0 chỗ trúng): E1–E9, suite-app, suite-ui_lint_rules, ở `evidence/cham-bu-0612/`. Log
suite agent, app_ui, pipeline_a, pipeline_b, portal_static, pipeline_that giữ ở M5 `~/tt1-bu2/`, `~/tt1-bu/` (lệ GS 06/12).

## Evidence

- eval: E1
  run_id: thuoc-dang-den-invest-theo-nguon-E1-20261206T115209Z-r2b
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.tt1_e1
  verified_at: 2026-12-06T11:52:19Z
  output: |
    bash db/db-thu.sh oneinvest_suite_tt1 --chay-trong node --test --test-concurrency=1 --test-name-pattern='^E1 ' scripts/thuoc-dang-den-invest.db.test.mjs
    ℹ tests 3 · pass 3 · fail 0 (M5, làn tay bu2)

- eval: E2
  run_id: thuoc-dang-den-invest-theo-nguon-E2-20261206T115310Z-r2b
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.tt1_e2
  verified_at: 2026-12-06T11:53:20Z
  output: |
    node --test --test-name-pattern='^E2 ' scripts/thuoc-dang-den-invest.test.mjs
    ℹ tests 4 · pass 4 · fail 0 (M5, làn tay bu2)

- eval: E3
  run_id: thuoc-dang-den-invest-theo-nguon-E3-20261206T115219Z-r2b
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.tt1_e3
  verified_at: 2026-12-06T11:52:29Z
  output: |
    bash db/db-thu.sh oneinvest_suite_tt1 --chay-trong node --test --test-concurrency=1 --test-name-pattern='^E3 ' scripts/thuoc-dang-den-invest.db.test.mjs
    ℹ tests 5 · pass 5 · fail 0 (M5, làn tay bu2)

- eval: E4
  run_id: thuoc-dang-den-invest-theo-nguon-E4-20261206T115320Z-r2b
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.tt1_e4
  verified_at: 2026-12-06T11:53:30Z
  output: |
    node --test --test-name-pattern='^E4 ' scripts/thuoc-dang-den-invest.test.mjs
    ℹ tests 3 · pass 3 · fail 0 (M5, làn tay bu2)

- eval: E5
  run_id: thuoc-dang-den-invest-theo-nguon-E5-20261206T115229Z-r2b
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.tt1_e5
  verified_at: 2026-12-06T11:52:39Z
  output: |
    bash db/db-thu.sh oneinvest_suite_tt1 --chay-trong node --test --test-concurrency=1 --test-name-pattern='^E5 ' scripts/thuoc-dang-den-invest.db.test.mjs
    ℹ tests 2 · pass 2 · fail 0 (M5, làn tay bu2)

- eval: E6
  run_id: thuoc-dang-den-invest-theo-nguon-E6-20261206T115239Z-r2b
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.tt1_e6
  verified_at: 2026-12-06T11:52:49Z
  output: |
    bash db/db-thu.sh oneinvest_suite_tt1 --chay-trong node --test --test-concurrency=1 --test-name-pattern='^E6 ' scripts/thuoc-dang-den-invest.db.test.mjs
    ℹ tests 2 · pass 2 · fail 0 (M5, làn tay bu2)

- eval: E7
  run_id: thuoc-dang-den-invest-theo-nguon-E7-20261206T115250Z-r2b
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.tt1_e7
  verified_at: 2026-12-06T11:53:10Z
  output: |
    bash db/db-thu.sh oneinvest_suite_tt1 --chay-trong node --test --test-concurrency=1 --test-name-pattern='^E7 ' scripts/thuoc-dang-den-invest.db.test.mjs
    ℹ tests 3 · pass 3 · fail 0 (M5, làn tay bu2)

- eval: E8
  run_id: thuoc-dang-den-invest-theo-nguon-E8-20261206T115330Z-r2b
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.tt1_e8
  verified_at: 2026-12-06T11:53:40Z
  output: |
    node --test --test-name-pattern='^E8 ' scripts/thuoc-dang-den-invest.test.mjs
    ℹ tests 10 · pass 10 · fail 0 (M5, làn tay bu2)

- eval: E9
  run_id: thuoc-dang-den-invest-theo-nguon-E9-20261206T114919Z-r2b
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.tt1_e9   # Mac mini dưới s4 (GS phán 06/12), log evidence/cham-bu-0612/E9.log
  verified_at: 2026-12-06T11:49:40Z
  output: |
    node scripts/thuoc-dang-den-invest-that.mjs
    E9 lượt 1: S03, S06 có số ở 7 ngày trọn; 16.3 s
    E9 lượt 2: S03 2026-11-26 n 99 (nền 99), p50 70.2′ (nền 70.2′); S06 n 3451 (nền 3452), p50 513.7′ (nền 514′); thiếu mốc 0
    E9 ĐẠT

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
  run_id: thuoc-dang-den-invest-theo-nguon-suite_agent-20261206T115430Z-r2b
  exit_code: 0
  verified_at: 2026-12-06T11:59:30Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: thuoc-dang-den-invest-theo-nguon-suite_app-20261206T115340Z-r2b
  exit_code: 0
  verified_at: 2026-12-06T11:54:10Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: thuoc-dang-den-invest-theo-nguon-suite_app_ui-20261206T124627Z-r2b
  exit_code: 0
  verified_at: 2026-12-06T12:58:59Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: thuoc-dang-den-invest-theo-nguon-suite_pipeline_a-20261206T121333Z-r2b
  exit_code: 0
  verified_at: 2026-12-06T12:28:14Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: thuoc-dang-den-invest-theo-nguon-suite_pipeline_b-20261206T124317Z-r2b
  exit_code: 0
  verified_at: 2026-12-06T12:45:27Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: thuoc-dang-den-invest-theo-nguon-suite_ui_lint_rules-20261206T115410Z-r2b
  exit_code: 0
  verified_at: 2026-12-06T11:54:20Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: thuoc-dang-den-invest-theo-nguon-suite_portal_static-20261206T115420Z-r2b
  exit_code: 0
  verified_at: 2026-12-06T11:54:30Z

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
Round 2: tại 330b20511 — làn repin-20261206T074340Z-88133 đỏ ở pipeline_that (hai ca hết trần 900 s trên Mac mini tải nặng). Chấm lại từng lệnh, run-log ghi lúc chạy: E1–E8 và bảy suite trên M5 (-r2b), E9 trên Mac mini dưới s4 (-r2b), E10 trên M5 37/37 (-r2). Mọi lệnh thoát 0. Verdict PASS.
