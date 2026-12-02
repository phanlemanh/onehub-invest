---
schema_version: 2
feature_slug: deals-cloud-tai-cham
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 12b4aec66f330369ad80b2f8f807c3be6d291fdd
human_signoff: Mạnh 2026-12-02
---

# Evidence Report: deals-cloud-tai-cham

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-2 | test | PASS |
| E7 | AC-2 | test | PASS |
| E8 | AC-2 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-deals-cloud-tai-cham-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.cg19_ac1
  verified_at: 2026-12-01T21:20:16Z
  output: |
    cd app && bash ../db/db-thu.sh oneinvest_suite_cg19 --chay-trong node --import tsx --test --test-concurrency=1 --test-name-pattern 'CG19-AC-1 ' tests/deals-cloud-tai-cham.test.tsx
    ℹ duration_ms 2990.582833

- eval: E2
  run_id: minted-deals-cloud-tai-cham-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.cg19_ac2
  verified_at: 2026-12-01T21:20:16Z
  output: |
    cd app && bash ../db/db-thu.sh oneinvest_suite_cg19 --chay-trong node --import tsx --test --test-concurrency=1 --test-name-pattern 'CG19-AC-2 ' tests/deals-cloud-tai-cham.test.tsx
    ℹ duration_ms 3118.69225

- eval: E3
  run_id: minted-deals-cloud-tai-cham-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cg19_khop_khoa
  verified_at: 2026-12-01T21:20:16Z
  output: |
    KẾT: bốn cặp khớp, mọi câu không chậm quá 1,5 lần, crumb chỉ đọc dòng của tin

- eval: E4
  run_id: minted-deals-cloud-tai-cham-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cg19_do_cloud
  verified_at: 2026-12-01T21:20:16Z
  output: |
    KẾT: đạt

- eval: E5
  run_id: minted-deals-cloud-tai-cham-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cg19_chi_doc
  verified_at: 2026-12-01T21:20:16Z
  output: |
    KẾT: đạt

- eval: E6
  run_id: minted-deals-cloud-tai-cham-E6-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.app_ui
  verified_at: 2026-12-01T21:20:16Z
  output: |
    node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
    ℹ duration_ms 657367.395959

- eval: E7
  run_id: minted-deals-cloud-tai-cham-E7-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_a
  verified_at: 2026-12-01T21:20:16Z
  output: |
    node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
    ℹ duration_ms 256445.550417

- eval: E8
  run_id: minted-deals-cloud-tai-cham-E8-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_b
  verified_at: 2026-12-01T21:20:16Z
  output: |
    node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
    ℹ duration_ms 118874.711916

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-deals-cloud-tai-cham-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-01T21:20:16Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-deals-cloud-tai-cham-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-01T21:20:16Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-deals-cloud-tai-cham-SUITE-test_that-r2
  exit_code: 0
  verified_at: 2026-12-01T21:20:16Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-deals-cloud-tai-cham-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-01T21:20:16Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-deals-cloud-tai-cham-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-01T21:20:16Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — moi eval feature deu red tren baseline (co phan biet), tru cac eval E1–E5 la eval moi khong do duoc baseline (xem muc ben duoi); E6–E8 la lenh suite red tren baseline.

Baseline khong do
- cd app && bash ../db/db-thu.sh oneinvest_suite_cg19 --chay-trong node --import tsx --test --test-concurrency=1 --test-name-pattern 'CG19-AC-1 ' tests/deals-cloud-tai-cham.test.tsx: bo qua baseline: tep app/tests/deals-cloud-tai-cham.test.tsx co o cay dang kiem nhung chua co o merge-base a4d90ceaba4cc8f8c2edbef5cf4774cdacda2a51 — eval moi, chay tren code cu khong phan biet gi
- cd app && bash ../db/db-thu.sh oneinvest_suite_cg19 --chay-trong node --import tsx --test --test-concurrency=1 --test-name-pattern 'CG19-AC-2 ' tests/deals-cloud-tai-cham.test.tsx: bo qua baseline: tep app/tests/deals-cloud-tai-cham.test.tsx co o cay dang kiem nhung chua co o merge-base a4d90ceaba4cc8f8c2edbef5cf4774cdacda2a51 — eval moi, chay tren code cu khong phan biet gi
- app/node_modules/.bin/tsx --tsconfig app/tsconfig.json _acceptance/deals-cloud-tai-cham/probes/khop-khoa-can.ts --sau: bo qua baseline: tep _acceptance/deals-cloud-tai-cham/probes/khop-khoa-can.ts co o cay dang kiem nhung chua co o merge-base a4d90ceaba4cc8f8c2edbef5cf4774cdacda2a51 — eval moi, chay tren code cu khong phan biet gi
- app/node_modules/.bin/tsx --tsconfig app/tsconfig.json _acceptance/deals-cloud-tai-cham/probes/do-cloud-sau.ts: bo qua baseline: tep _acceptance/deals-cloud-tai-cham/probes/do-cloud-sau.ts co o cay dang kiem nhung chua co o merge-base a4d90ceaba4cc8f8c2edbef5cf4774cdacda2a51 — eval moi, chay tren code cu khong phan biet gi
- test -z "$(git diff --name-only $(git merge-base HEAD origin/main) -- db/migrations)" && app/node_modules/.bin/tsx --tsconfig app/tsconfig.json _acceptance/deals-cloud-tai-cham/probes/do-cloud-sau.ts --chi-doc: bo qua baseline: tep _acceptance/deals-cloud-tai-cham/probes/do-cloud-sau.ts co o cay dang kiem nhung chua co o merge-base a4d90ceaba4cc8f8c2edbef5cf4774cdacda2a51 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: S4 vòng 1 BLOCKED — lệnh eval qua config, ca AC-2 so bản trước và tin gắn hai căn, probe ghim sha gốc; đã sửa ở commit b83c5b2c4.
Round 2: E1–E8 đều xanh, các lệnh suite xanh; verdict PASS.

### Re-pin lần 1 — 2026-12-02, do hoá cũ do lấy main (VT0, VT1, SD-AC-6); probe E3, E4 ghi ra .acceptance-runs
run_id: repin-20261202T094721Z-75445
sha: 51300e52936732fac6c28ffea1f8bf7b27200c21 · suites: 8 lệnh exit 0 · evals: 8/8 eval máy đạt kỳ vọng

### Re-pin lần 2 — 2026-12-02, do hoá cũ do sửa test bỏ qua khi không có DB (CI) và lấy main
run_id: repin-20261202T130449Z-69267
sha: c89104e0526146ef034d534dbd0a9d467064b03a · suites: 8 lệnh exit 0 · evals: 8/8 eval máy đạt kỳ vọng

### Re-pin lần 3 — 2026-12-02, do hoá cũ do lấy main sau #648 (GT8)
run_id: repin-20261202T145810Z-30481
sha: 12b4aec66f330369ad80b2f8f807c3be6d291fdd · suites: 8 lệnh exit 0 · evals: 8/8 eval máy đạt kỳ vọng
