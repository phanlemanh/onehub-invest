---
schema_version: 2
feature_slug: so-nhom-tieu-de-mo-ta
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: b8769eb582a423a40a7552a32f4e359041a80db8
human_signoff: Mạnh 2026-12-01
---

# Evidence Report: so-nhom-tieu-de-mo-ta

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E2b | AC-2 | test | PASS |
| E2c | AC-2 | test | PASS |
| E2d | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E6b | AC-6 | test | PASS |
| E7 | AC-7 | test | PASS |
| E8 | AC-8 | test | PASS |
| E9 | AC-9 | script | PASS |
| E10 | AC-2 | script | PASS |
| E11 | AC-1 | script | PASS |
| E12 | AC-5 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-so-nhom-tieu-de-mo-ta-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.on19_db
  verified_at: 2026-12-01T05:40:41Z
  output: |
    lệnh: bash db/db-thu.sh oneinvest_suite_on19 --chay-trong node --test --test-concurrency=1 pipeline/scripts/so-nhom-tieu-de.itest.mjs
    ℹ duration_ms 558.781833

- eval: E2
  run_id: minted-so-nhom-tieu-de-mo-ta-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.on19_db
  verified_at: 2026-12-01T05:40:41Z
  output: |
    lệnh: bash db/db-thu.sh oneinvest_suite_on19 --chay-trong node --test --test-concurrency=1 pipeline/scripts/so-nhom-tieu-de.itest.mjs
    ℹ duration_ms 558.781833

- eval: E2d
  run_id: minted-so-nhom-tieu-de-mo-ta-E2d-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.on19_db
  verified_at: 2026-12-01T05:40:41Z
  output: |
    lệnh: bash db/db-thu.sh oneinvest_suite_on19 --chay-trong node --test --test-concurrency=1 pipeline/scripts/so-nhom-tieu-de.itest.mjs
    ℹ duration_ms 558.781833

- eval: E3
  run_id: minted-so-nhom-tieu-de-mo-ta-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.on19_db
  verified_at: 2026-12-01T05:40:41Z
  output: |
    lệnh: bash db/db-thu.sh oneinvest_suite_on19 --chay-trong node --test --test-concurrency=1 pipeline/scripts/so-nhom-tieu-de.itest.mjs
    ℹ duration_ms 558.781833

- eval: E2b
  run_id: r1-l2-1-20261201054041
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/so-nhom-tieu-de-mo-ta/probes/so-nhom-doi-chung.mjs
  verified_at: 2026-12-01T05:40:41Z
  output: |
    SO-NHOM DOI CHUNG OK — nhánh không đỏ thêm ca nào (đỏ sẵn trên nền: 4)

- eval: E2c
  run_id: minted-so-nhom-tieu-de-mo-ta-E2c-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.test.so_nhom_app
  verified_at: 2026-12-01T05:40:41Z
  output: |
    lệnh: cd app && node --import tsx --test tests/so-nhom.test.tsx
    ℹ duration_ms 5567.511875

- eval: E4
  run_id: minted-so-nhom-tieu-de-mo-ta-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.on19_app
  verified_at: 2026-12-01T05:40:41Z
  output: |
    lệnh: bash db/db-thu.sh oneinvest_suite_on19a --chay-trong bash -c 'cd app && node --import tsx --test tests/so-nhom-tieu-de.test.tsx'
    ℹ duration_ms 1157.536833

- eval: E5
  run_id: minted-so-nhom-tieu-de-mo-ta-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.on19_app
  verified_at: 2026-12-01T05:40:41Z
  output: |
    lệnh: bash db/db-thu.sh oneinvest_suite_on19a --chay-trong bash -c 'cd app && node --import tsx --test tests/so-nhom-tieu-de.test.tsx'
    ℹ duration_ms 1157.536833

- eval: E6
  run_id: minted-so-nhom-tieu-de-mo-ta-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.on19_app
  verified_at: 2026-12-01T05:40:41Z
  output: |
    lệnh: bash db/db-thu.sh oneinvest_suite_on19a --chay-trong bash -c 'cd app && node --import tsx --test tests/so-nhom-tieu-de.test.tsx'
    ℹ duration_ms 1157.536833

- eval: E7
  run_id: minted-so-nhom-tieu-de-mo-ta-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.on19_app
  verified_at: 2026-12-01T05:40:41Z
  output: |
    lệnh: bash db/db-thu.sh oneinvest_suite_on19a --chay-trong bash -c 'cd app && node --import tsx --test tests/so-nhom-tieu-de.test.tsx'
    ℹ duration_ms 1157.536833

- eval: E8
  run_id: minted-so-nhom-tieu-de-mo-ta-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.on19_app
  verified_at: 2026-12-01T05:40:41Z
  output: |
    lệnh: bash db/db-thu.sh oneinvest_suite_on19a --chay-trong bash -c 'cd app && node --import tsx --test tests/so-nhom-tieu-de.test.tsx'
    ℹ duration_ms 1157.536833

- eval: E6b
  run_id: minted-so-nhom-tieu-de-mo-ta-E6b-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.test.quyen_bon_vai
  verified_at: 2026-12-01T05:40:41Z
  output: |
    lệnh: cd app && node --import tsx --test tests/quyen-bon-vai.test.tsx
    ℹ duration_ms 43556.0025

- eval: E9
  run_id: minted-so-nhom-tieu-de-mo-ta-E9-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.on19_ap
  verified_at: 2026-12-01T05:40:41Z
  output: |
    ON19-AP OK

- eval: E10
  run_id: r1-l7-1-20261201054041
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-01T05:40:41Z
  output: |
    lệnh: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
    ℹ duration_ms 3740782.525416

- eval: E11
  run_id: minted-so-nhom-tieu-de-mo-ta-E11-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/so-nhom-tieu-de-mo-ta/probes/dot-bien-db.mjs
  verified_at: 2026-12-01T05:40:41Z
  output: |
    DOT BIEN DB OK — 5 đột biến làm đúng ca đỏ với thông điệp ghim

- eval: E12
  run_id: minted-so-nhom-tieu-de-mo-ta-E12-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/so-nhom-tieu-de-mo-ta/probes/dot-bien-app.mjs
  verified_at: 2026-12-01T05:40:41Z
  output: |
    DOT BIEN APP OK — 7 đột biến làm ca đỏ

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-so-nhom-tieu-de-mo-ta-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-01T05:40:41Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-so-nhom-tieu-de-mo-ta-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-01T05:40:41Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-so-nhom-tieu-de-mo-ta-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-01T05:40:41Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-so-nhom-tieu-de-mo-ta-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-01T05:40:41Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-so-nhom-tieu-de-mo-ta-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-01T05:40:41Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-so-nhom-tieu-de-mo-ta-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-01T05:40:41Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-so-nhom-tieu-de-mo-ta-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-01T05:40:41Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — moi eval feature deu red tren baseline (co phan biet)

Ghi chú: E2c, E6b, E10 đỏ trên baseline (có phân biệt). Các eval còn lại không đo được baseline (xem dưới); không eval nào xanh cả hai phía.

Baseline khong do
- bash db/db-thu.sh oneinvest_suite_on19 --chay-trong node --test --test-concurrency=1 pipeline/scripts/so-nhom-tieu-de.itest.mjs: bo qua baseline: tep pipeline/scripts/so-nhom-tieu-de.itest.mjs co o cay dang kiem nhung chua co o merge-base 8d5b77da5a8c1ccd4efca04e861a066c33584729 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_on19s --chay-trong node _acceptance/so-nhom-tieu-de-mo-ta/probes/so-nhom-doi-chung.mjs: bo qua baseline: tep _acceptance/so-nhom-tieu-de-mo-ta/probes/so-nhom-doi-chung.mjs co o cay dang kiem nhung chua co o merge-base 8d5b77da5a8c1ccd4efca04e861a066c33584729 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_on19a --chay-trong bash -c 'cd app && node --import tsx --test tests/so-nhom-tieu-de.test.tsx': bo qua baseline: tep app/tests/so-nhom-tieu-de.test.tsx co o cay dang kiem nhung chua co o merge-base 8d5b77da5a8c1ccd4efca04e861a066c33584729 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/so-nhom-tieu-de-mo-ta/probes/ap.mjs: bo qua baseline: tep _acceptance/so-nhom-tieu-de-mo-ta/probes/ap.mjs co o cay dang kiem nhung chua co o merge-base 8d5b77da5a8c1ccd4efca04e861a066c33584729 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_on19p --chay-trong node _acceptance/so-nhom-tieu-de-mo-ta/probes/dot-bien-db.mjs: bo qua baseline: tep _acceptance/so-nhom-tieu-de-mo-ta/probes/dot-bien-db.mjs co o cay dang kiem nhung chua co o merge-base 8d5b77da5a8c1ccd4efca04e861a066c33584729 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_on19m --chay-trong node _acceptance/so-nhom-tieu-de-mo-ta/probes/dot-bien-app.mjs: bo qua baseline: tep _acceptance/so-nhom-tieu-de-mo-ta/probes/dot-bien-app.mjs co o cay dang kiem nhung chua co o merge-base 8d5b77da5a8c1ccd4efca04e861a066c33584729 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: mọi eval xanh, verdict PASS. Không có judgment item, không có eval ngẫu nhiên. Các lỗi ngoài hợp đồng nằm ở review-findings.md để người quyết ở Cổng 2.

### Re-pin lần 1 — 2026-12-10, do lấy main d59b8e7c (GS gộp fbbd0534 trên Mac mini), ghim lại sau ký 01/12; lượt 1 vượt trần 80′, GS cho trần 160′; lượt 2 đỏ vì Colima M5 chết 22:12Z, chạy lại sau khi Colima về 23:25Z
run_id: repin-20261209T233618Z-29509
sha: fbbd053437a5f660d001426f195a04726603a44b · suites: 9 lệnh exit 0 · evals: 16/16 eval máy đạt kỳ vọng

### Re-pin lần 2 — 2026-12-10, do lấy main lần hai (GS gộp 1628d9b2 trên Mac mini); main đổi 6 tệp ops-facts/nhịp sống trong paths của ON19
run_id: repin-20261210T010534Z-93490
sha: 1628d9b27782f00eae0cec0108f41784d22c5400 · suites: 9 lệnh exit 0 · evals: 16/16 eval máy đạt kỳ vọng

### Re-pin lần 3 — 2026-12-10, do lấy main lần ba (GS gộp b8769eb5 trên Mac mini, main 82946091); CG12 #672 đổi 26 tệp trong paths của ON19
run_id: repin-20261210T024731Z-69583
sha: b8769eb582a423a40a7552a32f4e359041a80db8 · suites: 9 lệnh exit 0 · evals: 16/16 eval máy đạt kỳ vọng
