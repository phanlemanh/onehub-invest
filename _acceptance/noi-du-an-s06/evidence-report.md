---
schema_version: 2
feature_slug: noi-du-an-s06
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 6362d251362ed38bc2dc8973c0ba3c11e6b69321
human_signoff: Mạnh 2026-12-18
---

# Evidence Report: noi-du-an-s06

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
| E10 | AC-8 | test | PASS |

không chạy theo hồ sơ: E9

## Evidence

- eval: E1
  run_id: minted-noi-du-an-s06-E1-r1
  exit_code: 0
  verifier: config:executors.test.da7_de_xuat
  verified_at: 2026-12-18T02:15:28Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E2
  run_id: minted-noi-du-an-s06-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.da7_db
  verified_at: 2026-12-18T08:11:39Z
  output: |
    bash db/db-thu.sh oneinvest_suite_da7 --chay-trong node --test --test-concurrency=1 pipeline/tests/noi-du-an-s06-quyet.itest.mjs
    ℹ duration_ms 10556.355625

- eval: E3
  run_id: minted-noi-du-an-s06-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.da7_db
  verified_at: 2026-12-18T08:11:39Z
  output: |
    cung lenh voi E2 (mot lan chay phu E2-E6)
    ℹ duration_ms 10556.355625

- eval: E4
  run_id: minted-noi-du-an-s06-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.da7_db
  verified_at: 2026-12-18T08:11:39Z
  output: |
    cung lenh voi E2 (mot lan chay phu E2-E6)
    ℹ duration_ms 10556.355625

- eval: E5
  run_id: minted-noi-du-an-s06-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.da7_db
  verified_at: 2026-12-18T08:11:39Z
  output: |
    cung lenh voi E2 (mot lan chay phu E2-E6)
    ℹ duration_ms 10556.355625

- eval: E6
  run_id: minted-noi-du-an-s06-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.da7_db
  verified_at: 2026-12-18T08:11:39Z
  output: |
    cung lenh voi E2 (mot lan chay phu E2-E6)
    ℹ duration_ms 10556.355625

- eval: E7
  run_id: r2-l2-1-20261218081139
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.da7_kho
  verified_at: 2026-12-18T08:11:39Z
  output: |
    bash db/db-thu.sh oneinvest_da7_do && node pipeline/scripts/do-noi-s06.mjs
    do-noi-s06: khớp

- eval: E8
  run_id: minted-noi-du-an-s06-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.da7_ranh_gioi
  verified_at: 2026-12-18T08:11:39Z
  output: |
    noi-s06-ranh-gioi --doi-chung: 4/4 bản phá đỏ đúng luật, bản thật xanh

- eval: E10
  run_id: minted-noi-du-an-s06-E10-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-18T08:11:39Z
  output: |
    node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
    ℹ duration_ms 4482352.258166

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-noi-du-an-s06-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-18T08:11:39Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-noi-du-an-s06-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-18T08:11:39Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-noi-du-an-s06-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-18T08:11:39Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-noi-du-an-s06-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-18T08:11:39Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-noi-du-an-s06-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-18T08:11:39Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-noi-du-an-s06-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-18T08:11:39Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-noi-du-an-s06-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-18T08:11:39Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-noi-du-an-s06-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2026-12-18T08:11:39Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — moi eval feature deu red tren baseline (co phan biet)

Baseline khong do:
- bash db/db-thu.sh oneinvest_suite_da7 --chay-trong node --test --test-concurrency=1 pipeline/tests/noi-du-an-s06-quyet.itest.mjs: bo qua baseline: tep pipeline/tests/noi-du-an-s06-quyet.itest.mjs co o cay dang kiem nhung chua co o merge-base 9800c11163d8f602a71baede719044028793b82c — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_da7_do && DATABASE_URL=<DB-thu-local>/oneinvest_da7_do node pipeline/scripts/do-noi-s06.mjs: bo qua baseline: tep pipeline/scripts/do-noi-s06.mjs co o cay dang kiem nhung chua co o merge-base 9800c11163d8f602a71baede719044028793b82c — eval moi, chay tren code cu khong phan biet gi
- node pipeline/scripts/noi-s06-ranh-gioi.mjs && { node pipeline/scripts/noi-s06-ranh-gioi.mjs --doi-chung; test $? -eq 1; }: bo qua baseline: tep pipeline/scripts/noi-s06-ranh-gioi.mjs co o cay dang kiem nhung chua co o merge-base 9800c11163d8f602a71baede719044028793b82c — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: E1 passed (AC-1 de xuat); cac eval con lai chua chay o round nay.
Round 2: E2-E8 va E10 deu passed, E1 carry-forward tu round 1 — delta khong cham paths cua eval. Verdict PASS.

## Ghi chú M5

- E7 (`config:executors.script.da7_kho`) ở vòng 2 chạy trên M5, trên bản chép DB máy thu ngày 13/12 (`oneinvest_may_thu`), thoát 0 (run_id r2-l2-1-20261218081139). Số trên bản chép có thể khác DB máy thu 18/12; lượt chạy trên máy thu là dòng eval-tay `tay-r1-E7-20261218T080829Z` (sha dd42f22e) trong run-log.
- DB đo `oneinvest_da7_do` do lệnh E7 dựng đã xoá sau lượt chấm.

### Re-pin lần 1 — 2026-12-18, do hoá cũ do lấy main f24e65c83 (E10 không paths)
run_id: repin-20261218T120958Z-44317
sha: 0c2f2a0359df23e3c3edcae8ac21d434edec67b4 · suites: 9 lệnh exit 0 · evals: 9/9 eval máy đạt kỳ vọng · không chạy theo hồ sơ: E9 · AC không có chốt máy: AC-9 · chập chờn (đỏ lần đầu, đạt khi chạy lại): suite 3/9

### Re-pin lần 2 — 2026-12-18, do hoá cũ do lấy main b5d49245c có DS2 (E10 không paths)
run_id: repin-20261218T153246Z-47841
sha: 6362d251362ed38bc2dc8973c0ba3c11e6b69321 · suites: 9 lệnh exit 0 · evals: 9/9 eval máy đạt kỳ vọng · không chạy theo hồ sơ: E9 · AC không có chốt máy: AC-9 · chập chờn (đỏ lần đầu, đạt khi chạy lại): suite 4/9
