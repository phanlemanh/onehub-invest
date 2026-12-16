---
schema_version: 2
feature_slug: thuoc-vong-phut
verdict: BLOCKED
failed_evals: ["E8"]
reason: "Lệnh node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that' chạy quá 30 phút chưa xong (không có dòng kết thúc trong tệp đầu ra nền bjhiyz1a6); kết quả suite chưa biết, chưa xác nhận long_running khai báo cho eval pipeline_that, không phải do công cụ giết. Cần xem tệp đầu ra nền hoặc khai long_running rồi chạy lại."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 3d50868f3c0580d5a0eda0961c4958050651e9d7
human_signoff:
---

# Evidence Report: thuoc-vong-phut

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | script | FAIL |

## Evidence

- eval: E1
  run_id: minted-thuoc-vong-phut-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.bt22_e1
  verified_at: 2026-12-16T03:46:09Z
  output: |
    ℹ duration_ms 539.912542

- eval: E2
  run_id: minted-thuoc-vong-phut-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.bt22_e2
  verified_at: 2026-12-16T03:46:09Z
  output: |
    ℹ duration_ms 823.545542

- eval: E3
  run_id: minted-thuoc-vong-phut-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.bt22_e3
  verified_at: 2026-12-16T03:46:09Z
  output: |
    ℹ duration_ms 986.041875

- eval: E4
  run_id: minted-thuoc-vong-phut-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.bt22_e4
  verified_at: 2026-12-16T03:46:09Z
  output: |
    ℹ duration_ms 1180.465708

- eval: E5
  run_id: minted-thuoc-vong-phut-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.bt22_e5
  verified_at: 2026-12-16T03:46:09Z
  output: |
    ℹ duration_ms 554.234166

- eval: E6
  run_id: minted-thuoc-vong-phut-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.bt22_e6
  verified_at: 2026-12-16T03:46:09Z
  output: |
    ℹ duration_ms 385.434

- eval: E7
  run_id: minted-thuoc-vong-phut-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.bt22_e7
  verified_at: 2026-12-16T03:46:09Z
  output: |
    ℹ duration_ms 967.027709

- eval: E8
  run_id: minted-thuoc-vong-phut-E8-r1
  exit_code: 2
  baseline: n-a
  verifier: config:executors.script.bt22_e8
  verified_at: 2026-12-16T03:46:09Z
  output: |
    E8 nhãn: khớp vị từ 461 30612, đọc gộp đếm độc lập 30612 (8 ngày)
    E8: lệnh đo thoát null

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-thuoc-vong-phut-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-16T03:46:09Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-thuoc-vong-phut-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-16T03:46:09Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-thuoc-vong-phut-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 1
  verified_at: 2026-12-16T03:46:09Z
  note: lệnh suite không gắn eval nào. Ca PB16-AC-7 đỏ vì thiếu gói hono khi nạp data-api/src/middleware/auth.ts trong worktree (ERR_MODULE_NOT_FOUND); ba ca DTD-1, DTD-2, DTD-3 xanh.

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-thuoc-vong-phut-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-16T03:46:09Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-thuoc-vong-phut-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-16T03:46:09Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: bjhiyz1a6
  exit_code: 1
  verified_at: 2026-12-16T03:46:09Z
  note: không chạy xong. Quá 30 phút, tệp đầu ra nền rỗng, không có dòng kết thúc; không phải do công cụ giết. Kết quả PASS hay FAIL của suite chưa biết.

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-thuoc-vong-phut-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-16T03:46:09Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-thuoc-vong-phut-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-16T03:46:09Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-thuoc-vong-phut-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-16T03:46:09Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đều chưa có baseline so sánh được (eval mới), không có eval nào xanh cả hai phía.

Baseline khong do:
- bash db/db-thu.sh oneinvest_suite_bt22 --chay-trong node --test --test-concurrency=1 --test-name-pattern='^E1 ' scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs: bo qua baseline: tep scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs co o cay dang kiem nhung chua co o merge-base 143168fb4e0cf91aa01f0ede0253522d30a10fff — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_bt22 --chay-trong node --test --test-concurrency=1 --test-name-pattern='^E2 ' scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs: bo qua baseline: tep scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs co o cay dang kiem nhung chua co o merge-base 143168fb4e0cf91aa01f0ede0253522d30a10fff — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_bt22 --chay-trong node --test --test-concurrency=1 --test-name-pattern='^E3 ' scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs: bo qua baseline: tep scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs co o cay dang kiem nhung chua co o merge-base 143168fb4e0cf91aa01f0ede0253522d30a10fff — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_bt22 --chay-trong node --test --test-concurrency=1 --test-name-pattern='^E4 ' scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs: bo qua baseline: tep scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs co o cay dang kiem nhung chua co o merge-base 143168fb4e0cf91aa01f0ede0253522d30a10fff — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_bt22 --chay-trong node --test --test-concurrency=1 --test-name-pattern='^E5 ' scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs: bo qua baseline: tep scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs co o cay dang kiem nhung chua co o merge-base 143168fb4e0cf91aa01f0ede0253522d30a10fff — eval moi, chay tren code cu khong phan biet gi
- node --test --test-name-pattern='^E6 ' scripts/thuoc-vong-phut/thuoc-vong-phut.test.mjs: bo qua baseline: tep scripts/thuoc-vong-phut/thuoc-vong-phut.test.mjs co o cay dang kiem nhung chua co o merge-base 143168fb4e0cf91aa01f0ede0253522d30a10fff — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_bt22 --chay-trong node --test --test-concurrency=1 --test-name-pattern='^E7 ' scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs: bo qua baseline: tep scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs co o cay dang kiem nhung chua co o merge-base 143168fb4e0cf91aa01f0ede0253522d30a10fff — eval moi, chay tren code cu khong phan biet gi
- node scripts/thuoc-vong-phut/that.mjs: bo qua baseline: tep scripts/thuoc-vong-phut/that.mjs co o cay dang kiem nhung chua co o merge-base 143168fb4e0cf91aa01f0ede0253522d30a10fff — eval moi, chay tren code cu khong phan biet gi

Lệnh đỏ không gắn eval: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test' (một ca đỏ do thiếu gói hono trong worktree, các ca của BT22 không nằm trong đó); lệnh node scripts/thuoc-vong-phut/that.mjs gắn E8.

## Variance

none — mọi eval chạy một lần, không có eval nhiều lần hay flaky.

## Iterations

Round 1: E8 đỏ (lệnh đo thoát mã 2 khi chạy trên DB máy thu, nhãn khớp 30612 bằng đếm độc lập); suite pipeline_that chạy quá 30 phút chưa xong nên verdict BLOCKED; suite app_ui đỏ do thiếu gói hono trong worktree. Chưa có panel judge nào được đề xuất. Trả về phiên bản hiện thực để xử lý.
