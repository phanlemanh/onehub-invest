---
schema_version: 2
feature_slug: sync-khong-ket-vi-dai
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 06f5ade97640d83076b3a3137b49f7fef5c339a9
human_signoff: Mạnh 2026-12-12
---

# Evidence Report: sync-khong-ket-vi-dai

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | script | PASS |
| E9 | AC-9 | script | PASS |
| E9b | AC-9 | script | PASS |
| E10 | AC-2 | script | PASS |
| E11 | AC-4 | script | PASS |
| E12 | AC-9 | test | PASS |
| E13 | AC-9 | test | PASS |
| E14 | AC-9 | test | PASS |
| E15 | AC-9 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-sync-khong-ket-vi-dai-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht64_db
  verified_at: 2026-12-11T16:42:49Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_ht64 --chay-trong node --test --test-concurrency=1 pipeline/tests/dien-tich-suy-ra-so.itest.mjs pipeline/tests/dien-tich-suy-ra.itest.mjs
    ℹ duration_ms 1438.028625

- eval: E7
  run_id: minted-sync-khong-ket-vi-dai-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht64_db
  verified_at: 2026-12-11T16:42:49Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_ht64 --chay-trong node --test --test-concurrency=1 pipeline/tests/dien-tich-suy-ra-so.itest.mjs pipeline/tests/dien-tich-suy-ra.itest.mjs
    ℹ duration_ms 1438.028625

- eval: E10
  run_id: minted-sync-khong-ket-vi-dai-E10-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht64_db
  verified_at: 2026-12-11T16:42:49Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_ht64 --chay-trong node --test --test-concurrency=1 pipeline/tests/dien-tich-suy-ra-so.itest.mjs pipeline/tests/dien-tich-suy-ra.itest.mjs
    ℹ duration_ms 1438.028625

- eval: E11
  run_id: minted-sync-khong-ket-vi-dai-E11-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht64_db
  verified_at: 2026-12-11T16:42:49Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_ht64 --chay-trong node --test --test-concurrency=1 pipeline/tests/dien-tich-suy-ra-so.itest.mjs pipeline/tests/dien-tich-suy-ra.itest.mjs
    ℹ duration_ms 1438.028625

- eval: E2
  run_id: minted-sync-khong-ket-vi-dai-E2-r2
  exit_code: 0
  baseline: green
  verifier: config:executors.script.ht64_sync
  verified_at: 2026-12-11T16:42:49Z
  output: |
    cmd: node --test pipeline/sync-cloud-dai.test.mjs pipeline/sync-cloud.test.mjs
    ℹ duration_ms 83.340666

- eval: E3
  run_id: minted-sync-khong-ket-vi-dai-E3-r2
  exit_code: 0
  baseline: green
  verifier: config:executors.script.ht64_sync
  verified_at: 2026-12-11T16:42:49Z
  output: |
    cmd: node --test pipeline/sync-cloud-dai.test.mjs pipeline/sync-cloud.test.mjs
    ℹ duration_ms 83.340666

- eval: E9
  run_id: minted-sync-khong-ket-vi-dai-E9-r2
  exit_code: 0
  baseline: green
  verifier: config:executors.script.ht64_sync
  verified_at: 2026-12-11T16:42:49Z
  output: |
    cmd: node --test pipeline/sync-cloud-dai.test.mjs pipeline/sync-cloud.test.mjs
    ℹ duration_ms 83.340666

- eval: E4
  run_id: minted-sync-khong-ket-vi-dai-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht64_ham
  verified_at: 2026-12-11T16:42:49Z
  output: |
    cmd: node --test pipeline/lib/dien-tich-suy-ra-chan.test.mjs
    ℹ duration_ms 34.084333

- eval: E6
  run_id: minted-sync-khong-ket-vi-dai-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht64_ham
  verified_at: 2026-12-11T16:42:49Z
  output: |
    cmd: node --test pipeline/lib/dien-tich-suy-ra-chan.test.mjs
    ℹ duration_ms 34.084333

- eval: E5
  run_id: minted-sync-khong-ket-vi-dai-E5-r2
  exit_code: 0
  baseline: green
  verifier: config:executors.script.gc2_thu_nguoc
  verified_at: 2026-12-11T16:42:49Z
  output: |
    cmd: bash pipeline/scripts/dien-tich-suy-ra-db.sh thu-nguoc
    dien-tich-suy-ra-db: chiều đỏ đỏ đúng (ghi không chặn → ô dưới ngưỡng bị nêu)

- eval: E8
  run_id: minted-sync-khong-ket-vi-dai-E8-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.script.ht64_man
  verified_at: 2026-12-11T16:42:49Z
  output: |
    cmd: bash pipeline/scripts/dien-tich-suy-ra-db.sh dem-man
    dien-tich-suy-ra-db: chiều đỏ đỏ đúng (không chặn → có dải 1532; bỏ vế dải → 0)

- eval: E9b
  run_id: minted-sync-khong-ket-vi-dai-E9b-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.script.gc2_test
  verified_at: 2026-12-11T16:42:49Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_gc2 --chay-trong node --test --test-concurrency=1 pipeline/tests/dien-tich-suy-ra.itest.mjs
    ℹ duration_ms 1055.642834

- eval: E12
  run_id: minted-sync-khong-ket-vi-dai-E12-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_a
  verified_at: 2026-12-11T16:42:49Z
  output: |
    cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
    ℹ duration_ms 576011.956417

- eval: E13
  run_id: minted-sync-khong-ket-vi-dai-E13-r2
  exit_code: 0
  baseline: green
  verifier: config:executors.suite.pipeline_b
  verified_at: 2026-12-11T16:42:49Z
  output: |
    cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
    ℹ duration_ms 122841.686083

- eval: E14
  run_id: minted-sync-khong-ket-vi-dai-E14-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-11T16:42:49Z
  output: |
    cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
    ℹ duration_ms 3024210.3465

- eval: E15
  run_id: minted-sync-khong-ket-vi-dai-E15-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.agent
  verified_at: 2026-12-11T16:42:49Z
  output: |
    cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
    ℹ duration_ms 283771.6385

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-sync-khong-ket-vi-dai-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-11T16:42:49Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-sync-khong-ket-vi-dai-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-11T16:42:49Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-sync-khong-ket-vi-dai-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-11T16:42:49Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-sync-khong-ket-vi-dai-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-11T16:42:49Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-sync-khong-ket-vi-dai-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2026-12-11T16:42:49Z

## Known limits

## Ngoài hợp đồng

## Analyst

Eval không phân biệt (xanh cả trên HEAD lẫn baseline; regression-guard có chủ ý, chứng minh harness chứ không chứng minh tính năng mới):
- E2, E3, E9: node --test pipeline/sync-cloud-dai.test.mjs pipeline/sync-cloud.test.mjs
- E5: bash pipeline/scripts/dien-tich-suy-ra-db.sh thu-nguoc
- E13: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'

Baseline không đo:
- bash db/db-thu.sh oneinvest_suite_ht64 --chay-trong node --test --test-concurrency=1 pipeline/tests/dien-tich-suy-ra-so.itest.mjs pipeline/tests/dien-tich-suy-ra.itest.mjs: bo qua baseline: tep pipeline/tests/dien-tich-suy-ra-so.itest.mjs co o cay dang kiem nhung chua co o merge-base ad0a233892cdd759c3ccb4b75c076184525ca332 — eval moi, chay tren code cu khong phan biet gi
- node --test pipeline/lib/dien-tich-suy-ra-chan.test.mjs: bo qua baseline: tep pipeline/lib/dien-tich-suy-ra-chan.test.mjs co o cay dang kiem nhung chua co o merge-base ad0a233892cdd759c3ccb4b75c076184525ca332 — eval moi, chay tren code cu khong phan biet gi
- node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a': baseline vuot tran 180 giay/lenh — da dung ca cay tien trinh; BLOCKED ha tang, khong phai ket qua cua code cu
- node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that': baseline vuot tran 17 giay/lenh — da dung ca cay tien trinh; BLOCKED ha tang, khong phai ket qua cua code cu
- node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test': het tran tong 480 giay cua lane baseline truoc khi toi lenh nay — khong chay

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: REJECT tại 505a2482 — E5 đỏ vì đường nền tranh DB tạm (chạy lại riêng thì xanh); lỗi biên vùng đệm 82 % của AC-4 là thật. Trả về cài đặt: mốc vùng đệm so số nguyên, rào tụt đóng khi dòng sổ thiếu remaining, DB tạm mang đuôi số tiến trình.
Round 2: toàn bộ eval xanh tại ccc080c6, không còn eval hỏng. Verdict PASS.

### Re-pin lần 1 — 2026-12-12, do hoá cũ do lấy main bc7329fa
run_id: repin-20261211T234507Z-65277
sha: 06f5ade97640d83076b3a3137b49f7fef5c339a9 · suites: 9 lệnh exit 0 · evals: 16/16 eval máy đạt kỳ vọng
