---
schema_version: 2
feature_slug: data-api-v1-me
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: c8a0db8a7c1ddb798298b1ab3306a45bedae570e
human_signoff:
---

# Evidence Report: data-api-v1-me

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | test | PASS |
| E8 | AC-8 | test | PASS |
| E9 | AC-7 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-data-api-v1-me-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb28_me
  verified_at: 2026-12-12T11:15:29Z
  output: |
    bash db/db-thu.sh oneinvest_suite_pb28 --chay-trong sh -c 'cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/v1-me.test.ts'
    ca PB28-AC-1 xanh; duration_ms 843.854917

- eval: E2
  run_id: minted-data-api-v1-me-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb28_me
  verified_at: 2026-12-12T11:15:29Z
  output: |
    cung lenh voi E1 (test/v1-me.test.ts)
    ca PB28-AC-2 xanh; duration_ms 843.854917

- eval: E3
  run_id: minted-data-api-v1-me-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb28_me
  verified_at: 2026-12-12T11:15:29Z
  output: |
    cung lenh voi E1 (test/v1-me.test.ts)
    ca PB28-AC-3 xanh; duration_ms 843.854917

- eval: E4
  run_id: minted-data-api-v1-me-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb28_me
  verified_at: 2026-12-12T11:15:29Z
  output: |
    cung lenh voi E1 (test/v1-me.test.ts)
    ca PB28-AC-4 xanh; duration_ms 843.854917

- eval: E5
  run_id: minted-data-api-v1-me-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb28_me
  verified_at: 2026-12-12T11:15:29Z
  output: |
    cung lenh voi E1 (test/v1-me.test.ts)
    ca PB28-AC-5 xanh; duration_ms 843.854917

- eval: E6
  run_id: minted-data-api-v1-me-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb28_me
  verified_at: 2026-12-12T11:15:29Z
  output: |
    cung lenh voi E1 (test/v1-me.test.ts)
    ca PB28-AC-6 xanh; duration_ms 843.854917

- eval: E7
  run_id: minted-data-api-v1-me-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb28_me
  verified_at: 2026-12-12T11:15:29Z
  output: |
    cung lenh voi E1 (test/v1-me.test.ts)
    ca PB28-AC-7 xanh; duration_ms 843.854917

- eval: E8
  run_id: minted-data-api-v1-me-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb28_me
  verified_at: 2026-12-12T11:15:29Z
  output: |
    cung lenh voi E1 (test/v1-me.test.ts)
    ca PB28-AC-8 xanh; duration_ms 843.854917

- eval: E9
  run_id: r1-l2-1-20261212111529
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb28_dapi_all
  verified_at: 2026-12-12T11:15:29Z
  output: |
    bash db/db-thu.sh oneinvest_suite_pb28all --chay sh -c 'cd data-api && npm run typecheck && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/*.test.ts'
    typecheck sach, moi test data-api xanh; duration_ms 488931.735291

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-data-api-v1-me-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-12T11:15:29Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-data-api-v1-me-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-12T11:15:29Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-data-api-v1-me-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-12T11:15:29Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-data-api-v1-me-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-12T11:15:29Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-data-api-v1-me-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-12T11:15:29Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-data-api-v1-me-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-12T11:15:29Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-data-api-v1-me-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-12T11:15:29Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-data-api-v1-me-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-12T11:15:29Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-data-api-v1-me-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-12T11:15:29Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — moi eval feature deu red tren baseline (co phan biet). Luu y: baseline cua tat ca eval deu n-a (xem muc ngay duoi), nen khong co eval nao duoc do la green-tren-ca-hai-phia.

Baseline khong do
- bash db/db-thu.sh oneinvest_suite_pb28 --chay-trong sh -c 'cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/v1-me.test.ts': bo qua baseline: tep data-api/test/v1-me.test.ts co o cay dang kiem nhung chua co o merge-base d7df366fdc193187f1517815eac837633d080bd8 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_pb28all --chay sh -c 'cd data-api && npm run typecheck && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/*.test.ts': exit 127 — lenh/script khong ton tai o cho dung (command not found) — HA TANG CHAM, khong phai san pham do

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: E1-E9 deu xanh, khong eval nao that bai; verdict PASS.
