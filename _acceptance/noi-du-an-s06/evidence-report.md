---
schema_version: 2
feature_slug: noi-du-an-s06
verdict: BLOCKED
failed_evals: []
reason: "Lệnh `node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'` chạy quá 30 phút chưa xong (đã chuyển nền, task bxgg9d6vg, output file rỗng, tiến trình suite-neu-doi vẫn còn sống, chưa có dòng kết thúc). Không đủ bằng chứng PASS hay FAIL. Cần khai long_running cho eval pipeline_that trong evals.yaml (hoặc xác nhận cho chờ thêm) rồi chạy lại; không tự suy kết quả."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: edcde2cc986ccb6e626c908194664776af14f3b1
human_signoff:
---

# Evidence Report: noi-du-an-s06

Vòng 1. Verdict BLOCKED: lệnh suite `pipeline_that` chưa chạy xong trong giới hạn chờ, nên chưa đủ bằng chứng để kết luận. Tám eval của tính năng (E1 đến E8) đều xanh.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | script | PASS |

không chạy theo hồ sơ: E9

## Evidence

- eval: E1
  run_id: minted-noi-du-an-s06-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.da7_de_xuat
  verified_at: 2026-12-18T02:15:28Z
  output: |
    node --test pipeline/tests/noi-du-an-s06-quyet.test.mjs
    ℹ duration_ms 63.120291

- eval: E2
  run_id: minted-noi-du-an-s06-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.da7_db
  verified_at: 2026-12-18T02:15:28Z
  output: |
    bash db/db-thu.sh oneinvest_suite_da7 --chay-trong node --test --test-concurrency=1 pipeline/tests/noi-du-an-s06-quyet.itest.mjs
    ℹ duration_ms 8003.84725

- eval: E3
  run_id: minted-noi-du-an-s06-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.da7_db
  verified_at: 2026-12-18T02:15:28Z
  output: |
    cùng lệnh với E2 (một lượt itest phủ E2 đến E6)
    ℹ duration_ms 8003.84725

- eval: E4
  run_id: minted-noi-du-an-s06-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.da7_db
  verified_at: 2026-12-18T02:15:28Z
  output: |
    cùng lệnh với E2 (một lượt itest phủ E2 đến E6)
    ℹ duration_ms 8003.84725

- eval: E5
  run_id: minted-noi-du-an-s06-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.da7_db
  verified_at: 2026-12-18T02:15:28Z
  output: |
    cùng lệnh với E2 (một lượt itest phủ E2 đến E6)
    ℹ duration_ms 8003.84725

- eval: E6
  run_id: minted-noi-du-an-s06-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.da7_db
  verified_at: 2026-12-18T02:15:28Z
  output: |
    cùng lệnh với E2 (một lượt itest phủ E2 đến E6)
    ℹ duration_ms 8003.84725

- eval: E7
  run_id: minted-noi-du-an-s06-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.da7_kho
  verified_at: 2026-12-18T02:15:28Z
  output: |
    bash db/db-thu.sh oneinvest_da7_do && node pipeline/scripts/do-noi-s06.mjs
    do-noi-s06: khớp

- eval: E8
  run_id: minted-noi-du-an-s06-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.da7_ranh_gioi
  verified_at: 2026-12-18T02:15:28Z
  output: |
    noi-s06-ranh-gioi --doi-chung: 4/4 bản phá đỏ đúng luật, bản thật xanh

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-noi-du-an-s06-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-18T02:15:28Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-noi-du-an-s06-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-18T02:15:28Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-noi-du-an-s06-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-18T02:15:28Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-noi-du-an-s06-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-18T02:15:28Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-noi-du-an-s06-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-18T02:15:28Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-noi-du-an-s06-SUITE-test_that-r1
  ket_qua: chưa có kết quả, lệnh còn chạy nền (task bxgg9d6vg) sau hơn 30 phút, output rỗng, chưa có dòng kết thúc
  verified_at: 2026-12-18T02:15:28Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-noi-du-an-s06-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-18T02:15:28Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-noi-du-an-s06-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-18T02:15:28Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-noi-du-an-s06-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-18T02:15:28Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — không eval nào xanh trên cả hai phía; baseline của bốn lệnh eval tính năng không đo được (n-a), xem mục dưới.

Baseline khong do
- node --test pipeline/tests/noi-du-an-s06-quyet.test.mjs: bo qua baseline: tep pipeline/tests/noi-du-an-s06-quyet.test.mjs co o cay dang kiem nhung chua co o merge-base 9800c11163d8f602a71baede719044028793b82c — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_da7 --chay-trong node --test --test-concurrency=1 pipeline/tests/noi-du-an-s06-quyet.itest.mjs: bo qua baseline: tep pipeline/tests/noi-du-an-s06-quyet.itest.mjs co o cay dang kiem nhung chua co o merge-base 9800c11163d8f602a71baede719044028793b82c — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_da7_do && DATABASE_URL=<DB-thu-local>/oneinvest_da7_do node pipeline/scripts/do-noi-s06.mjs: bo qua baseline: tep pipeline/scripts/do-noi-s06.mjs co o cay dang kiem nhung chua co o merge-base 9800c11163d8f602a71baede719044028793b82c — eval moi, chay tren code cu khong phan biet gi
- node pipeline/scripts/noi-s06-ranh-gioi.mjs && { node pipeline/scripts/noi-s06-ranh-gioi.mjs --doi-chung; test $? -eq 1; }: bo qua baseline: tep pipeline/scripts/noi-s06-ranh-gioi.mjs co o cay dang kiem nhung chua co o merge-base 9800c11163d8f602a71baede719044028793b82c — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval chạy một lần, xác định, không có pass_rate lẫn.

## Iterations

Round 1: BLOCKED — lệnh suite pipeline_that chạy quá 30 phút chưa xong, chưa có kết quả. Cần khai long_running cho eval pipeline_that hoặc cho chờ thêm rồi chạy lại.

## Ghi chú M5 (người chấm, ngoài kit)

- E7 trong lượt này chạy trên bản chép DB máy thu 13/12 (`oneinvest_may_thu`, chép 2026-12-13T07:27:50Z). Bản chép này có thể khác DB máy thu ngày 18/12: trên máy thu có 504 mã từ 10 tin trở lên, 23 mã trên tờ, 139 nút đúc, 341 mã cũ giữ nút. Số thật theo dòng `tay-r0-E7-20261218T021057Z` của run-log.
- Lệnh suite pipeline_that bị BLOCKED vì kit cho lệnh suite không có eval trỏ tới mức chờ 0 phút (mặc định 30 phút trong prompt), trong khi lệnh này mất 71–74 phút trên M5. Đây không phải mã đỏ.
