---
schema_version: 2
feature_slug: openapi-servers-dia-chi-cong-khai
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: ef58a1a4c39e61b8c49d112f5bdd2956ad66580d
human_signoff: Mạnh 2026-12-12
---

# Evidence Report: openapi-servers-dia-chi-cong-khai

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | test | PASS |
| E8 | AC-8 | script | PASS |
| E9 | AC-9 | script | PASS |
| E10 | AC-8 | test | PASS |
| E11 | AC-8 | test | PASS |
| E12 | AC-8 | test | PASS |
| E13 | AC-8 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-openapi-servers-dia-chi-cong-khai-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb27_openapi
  verified_at: 2026-12-12T05:09:43Z
  output: |
    cmd: cd data-api && node --import tsx --test --test-reporter=spec test/openapi-tai-lieu.test.ts
    ℹ duration_ms 272.396792

- eval: E2
  run_id: minted-openapi-servers-dia-chi-cong-khai-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb27_openapi
  verified_at: 2026-12-12T05:09:43Z
  output: |
    cmd: cd data-api && node --import tsx --test --test-reporter=spec test/openapi-tai-lieu.test.ts
    ℹ duration_ms 272.396792

- eval: E3
  run_id: minted-openapi-servers-dia-chi-cong-khai-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb27_openapi
  verified_at: 2026-12-12T05:09:43Z
  output: |
    cmd: cd data-api && node --import tsx --test --test-reporter=spec test/openapi-tai-lieu.test.ts
    ℹ duration_ms 272.396792

- eval: E4
  run_id: minted-openapi-servers-dia-chi-cong-khai-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb27_openapi
  verified_at: 2026-12-12T05:09:43Z
  output: |
    cmd: cd data-api && node --import tsx --test --test-reporter=spec test/openapi-tai-lieu.test.ts
    ℹ duration_ms 272.396792

- eval: E5
  run_id: minted-openapi-servers-dia-chi-cong-khai-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb27_openapi
  verified_at: 2026-12-12T05:09:43Z
  output: |
    cmd: cd data-api && node --import tsx --test --test-reporter=spec test/openapi-tai-lieu.test.ts
    ℹ duration_ms 272.396792

- eval: E6
  run_id: minted-openapi-servers-dia-chi-cong-khai-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb27_openapi
  verified_at: 2026-12-12T05:09:43Z
  output: |
    cmd: cd data-api && node --import tsx --test --test-reporter=spec test/openapi-tai-lieu.test.ts
    ℹ duration_ms 272.396792

- eval: E7
  run_id: minted-openapi-servers-dia-chi-cong-khai-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb27_openapi
  verified_at: 2026-12-12T05:09:43Z
  output: |
    cmd: cd data-api && node --import tsx --test --test-reporter=spec test/openapi-tai-lieu.test.ts
    ℹ duration_ms 272.396792

- eval: E8
  run_id: minted-openapi-servers-dia-chi-cong-khai-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb27_ranh_gioi
  verified_at: 2026-12-12T05:09:43Z
  output: |
    ranh giới đúng (6 tệp data-api đổi so với 7fd8fd3ff756)

- eval: E9
  run_id: minted-openapi-servers-dia-chi-cong-khai-E9-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb27_readme
  verified_at: 2026-12-12T05:09:43Z
  output: |
    README và lộ trình khớp

- eval: E10
  run_id: minted-openapi-servers-dia-chi-cong-khai-E10-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb27_dapi_all
  verified_at: 2026-12-12T05:09:43Z
  output: |
    typecheck data-api và toàn bộ test/*.test.ts trên DB thử oneinvest_suite_pb27
    ℹ duration_ms 473931.691292

- eval: E11
  run_id: minted-openapi-servers-dia-chi-cong-khai-E11-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_a
  verified_at: 2026-12-12T05:09:43Z
  output: |
    cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
    ℹ duration_ms 553183.384167

- eval: E12
  run_id: minted-openapi-servers-dia-chi-cong-khai-E12-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_b
  verified_at: 2026-12-12T05:09:43Z
  output: |
    cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
    ℹ duration_ms 123307.882458

- eval: E13
  run_id: minted-openapi-servers-dia-chi-cong-khai-E13-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-12T05:09:43Z
  output: |
    suite-neu-doi: bỏ qua pipeline_that: không đổi vùng pipeline (bộ bọc tính «không chạy»)

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-openapi-servers-dia-chi-cong-khai-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-12T05:09:43Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-openapi-servers-dia-chi-cong-khai-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-12T05:09:43Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-openapi-servers-dia-chi-cong-khai-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-12T05:09:43Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-openapi-servers-dia-chi-cong-khai-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-12T05:09:43Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-openapi-servers-dia-chi-cong-khai-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-12T05:09:43Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-openapi-servers-dia-chi-cong-khai-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-12T05:09:43Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval chấm được baseline đều red (E11, E12, E13); các eval còn lại không đo baseline (xem dưới), không có eval nào green trên cả hai phía.

Baseline không đo:
- cd data-api && node --import tsx --test --test-reporter=spec test/openapi-tai-lieu.test.ts: bo qua baseline: tep data-api/test/openapi-tai-lieu.test.ts co o cay dang kiem nhung chua co o merge-base 7fd8fd3ff7569629177f6a9d732cda6da6eaef0e — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/openapi-servers-dia-chi-cong-khai/probes/ranh-gioi.mjs --tu-kiem: bo qua baseline: tep _acceptance/openapi-servers-dia-chi-cong-khai/probes/ranh-gioi.mjs co o cay dang kiem nhung chua co o merge-base 7fd8fd3ff7569629177f6a9d732cda6da6eaef0e — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/openapi-servers-dia-chi-cong-khai/probes/readme-lo-trinh.mjs --tu-kiem: bo qua baseline: tep _acceptance/openapi-servers-dia-chi-cong-khai/probes/readme-lo-trinh.mjs co o cay dang kiem nhung chua co o merge-base 7fd8fd3ff7569629177f6a9d732cda6da6eaef0e — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_pb27 --chay sh -c 'cd data-api && npm run typecheck && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/*.test.ts': baseline vuot tran 180 giay/lenh — da dung ca cay tien trinh; BLOCKED ha tang, khong phai ket qua cua code cu

## Variance

none — mọi eval chạy một lần, xác định, không có eval nhiều lượt.

## Iterations

Round 1: mọi eval E1–E13 và các lệnh suite đều đạt. Không eval nào hỏng, không có mục chờ người phán.

### Re-pin lần 1 — 2026-12-12, do lấy main 2178931d + sửa CKNG-1
run_id: repin-20261212T061228Z-78502
sha: ef58a1a4c39e61b8c49d112f5bdd2956ad66580d · suites: 9 lệnh exit 0 · evals: 13/13 eval máy đạt kỳ vọng
