---
schema_version: 2
feature_slug: gia-mot-dem-s01
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: e203636759984ad6eccba5a46a22a968254f7a97
human_signoff:
---

# Evidence Report: gia-mot-dem-s01

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-4 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-gia-mot-dem-s01-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: pipeline/scripts/s01-gia.test.mjs
  verified_at: 2026-12-22T00:54:04Z
  output: |
    ℹ duration_ms 57.142708

    __EXIT=0

- eval: E2
  run_id: minted-gia-mot-dem-s01-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: pipeline/scripts/s01-gia.test.mjs
  verified_at: 2026-12-22T00:54:04Z
  output: |
    ℹ duration_ms 71.328834

    __EXIT=0

- eval: E3
  run_id: minted-gia-mot-dem-s01-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-22T00:54:04Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E4
  run_id: minted-gia-mot-dem-s01-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-22T00:54:04Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E5
  run_id: r1-l5-1-20261222005404
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-22T00:54:04Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E6
  run_id: minted-gia-mot-dem-s01-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-22T00:54:04Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E7
  run_id: minted-gia-mot-dem-s01-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-22T00:54:04Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E8
  run_id: minted-gia-mot-dem-s01-E8-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-22T00:54:04Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-gia-mot-dem-s01-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-22T00:54:04Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-gia-mot-dem-s01-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-22T00:54:04Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-gia-mot-dem-s01-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-22T00:54:04Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-gia-mot-dem-s01-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-22T00:54:04Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-gia-mot-dem-s01-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-22T00:54:04Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-gia-mot-dem-s01-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-22T00:54:04Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-gia-mot-dem-s01-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-22T00:54:04Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-gia-mot-dem-s01-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-22T00:54:04Z

## Known limits

## Ngoài hợp đồng

## Analyst

Eval không phân biệt (đạt trên cả nhánh lẫn baseline): none — không eval nào được ghi là đạt trên baseline. Chỉ E8 có kết quả baseline (red); E1 đến E7 không đo được baseline (xem dưới), nên chưa có chứng cứ A/B cho khả năng phân biệt của chúng. E8 là eval hạ tầng, không chấm tiêu chí nào.

Baseline khong do:

- node --test --test-name-pattern=HT76-AC-1 pipeline/scripts/s01-gia.test.mjs: bo qua baseline: tep pipeline/scripts/s01-gia.test.mjs co o cay dang kiem nhung chua co o merge-base e9184c5006f007920fff770920369694802d0da7 — eval moi, chay tren code cu khong phan biet gi
- node --test --test-name-pattern=HT76-AC-2 pipeline/scripts/s01-gia.test.mjs: bo qua baseline: tep pipeline/scripts/s01-gia.test.mjs co o cay dang kiem nhung chua co o merge-base e9184c5006f007920fff770920369694802d0da7 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_ht76 --chay node --test --test-concurrency=1 --test-name-pattern=HT76-AC-3 pipeline/scripts/s01-gia.itest.mjs: bo qua baseline: tep pipeline/scripts/s01-gia.itest.mjs co o cay dang kiem nhung chua co o merge-base e9184c5006f007920fff770920369694802d0da7 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_ht76 --chay node --test --test-concurrency=1 --test-name-pattern=HT76-AC-4 pipeline/scripts/s01-gia.itest.mjs: bo qua baseline: tep pipeline/scripts/s01-gia.itest.mjs co o cay dang kiem nhung chua co o merge-base e9184c5006f007920fff770920369694802d0da7 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_ht76 --chay bash _acceptance/gia-mot-dem-s01/ap-may-thu/do-tren-ban-chep.sh ap: bo qua baseline: tep _acceptance/gia-mot-dem-s01/ap-may-thu/do-tren-ban-chep.sh co o cay dang kiem nhung chua co o merge-base e9184c5006f007920fff770920369694802d0da7 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_ht76 --chay bash _acceptance/gia-mot-dem-s01/ap-may-thu/do-tren-ban-chep.sh doc: bo qua baseline: tep _acceptance/gia-mot-dem-s01/ap-may-thu/do-tren-ban-chep.sh co o cay dang kiem nhung chua co o merge-base e9184c5006f007920fff770920369694802d0da7 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_ht76 --chay bash _acceptance/gia-mot-dem-s01/ap-may-thu/do-tren-ban-chep.sh lui: bo qua baseline: tep _acceptance/gia-mot-dem-s01/ap-may-thu/do-tren-ban-chep.sh co o cay dang kiem nhung chua co o merge-base e9184c5006f007920fff770920369694802d0da7 — eval moi, chay tren code cu khong phan biet gi

Giới hạn của đầu ra ghi lại:

- Đuôi đầu ra của E1 đến E8 chỉ có vài dòng cuối. Các con số mà phép đo dự kiến in ra (như 24/24, 8/8, 4/4, 6/6, 5/5) không nằm trong phần ghi lại; phán đạt dựa trên mã thoát của lệnh.
- Đuôi đầu ra của các lệnh suite không cho biết bộ kiểm bên trong suite-neu-doi đã chạy hay được bỏ qua.
- verified_at là giờ khởi động lượt chấm (invokedAt trong s4-args.json); giờ kết thúc từng lệnh không được ghi.

## Variance

none — không eval nào chạy nhiều lần.

## Iterations

Round 1: E1 đến E8 đạt, không eval nào hỏng. Có 10 phát hiện ngoài hợp đồng chờ người quyết ở Cổng Bằng chứng, chi tiết ở review-findings.md.
