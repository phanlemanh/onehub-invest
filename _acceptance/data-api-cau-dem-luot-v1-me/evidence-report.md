---
schema_version: 2
feature_slug: data-api-cau-dem-luot-v1-me
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 1c89d9c641ef6b43a05cae742754774554c6f4d7
human_signoff:
---

# Evidence Report: data-api-cau-dem-luot-v1-me

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-4 | test | PASS |
| E6 | AC-4 | script | PASS |
| E7 | AC-5 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-data-api-cau-dem-luot-v1-me-E1-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.test.pb28_me
  verified_at: 2026-12-12T23:30:54Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_pb28 --chay-trong sh -c 'cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/v1-me.test.ts'
    ℹ duration_ms 800.932625
    __EXIT=0

- eval: E2
  run_id: minted-data-api-cau-dem-luot-v1-me-E2-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.test.pb28_me
  verified_at: 2026-12-12T23:30:54Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_pb28 --chay-trong sh -c 'cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/v1-me.test.ts'
    ℹ duration_ms 800.932625
    __EXIT=0

- eval: E3
  run_id: minted-data-api-cau-dem-luot-v1-me-E3-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.test.pb28_me
  verified_at: 2026-12-12T23:30:54Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_pb28 --chay-trong sh -c 'cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/v1-me.test.ts'
    ℹ duration_ms 800.932625
    __EXIT=0

- eval: E4
  run_id: minted-data-api-cau-dem-luot-v1-me-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dapi_khoa_toan
  verified_at: 2026-12-12T23:30:54Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_dapi --chay sh -c 'cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/*.test.ts'
    ℹ duration_ms 529934.837959
    __EXIT=0

- eval: E5
  run_id: minted-data-api-cau-dem-luot-v1-me-E5-r1
  exit_code: 0
  baseline: green
  verifier: config:executors.test.data_api
  verified_at: 2026-12-12T23:30:54Z
  output: |
    cmd: cd data-api && npm run typecheck
    __EXIT=0

- eval: E6
  run_id: minted-data-api-cau-dem-luot-v1-me-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb35_pham_vi
  verified_at: 2026-12-12T23:30:54Z
  output: |
    cmd: node _acceptance/data-api-cau-dem-luot-v1-me/probes/pham-vi.mjs
    PB35 phạm vi: xanh
    __EXIT=0

- eval: E7
  run_id: minted-data-api-cau-dem-luot-v1-me-E7-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.test.pb28_me
  verified_at: 2026-12-12T23:30:54Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_pb28 --chay-trong sh -c 'cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/v1-me.test.ts'
    ℹ duration_ms 800.932625
    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-data-api-cau-dem-luot-v1-me-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-12T23:30:54Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-data-api-cau-dem-luot-v1-me-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-12T23:30:54Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-data-api-cau-dem-luot-v1-me-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-12T23:30:54Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-data-api-cau-dem-luot-v1-me-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-12T23:30:54Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-data-api-cau-dem-luot-v1-me-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-12T23:30:54Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-data-api-cau-dem-luot-v1-me-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-12T23:30:54Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-data-api-cau-dem-luot-v1-me-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-12T23:30:54Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-data-api-cau-dem-luot-v1-me-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-12T23:30:54Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-data-api-cau-dem-luot-v1-me-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-12T23:30:54Z

## Known limits

## Ngoài hợp đồng

## Analyst

Eval không phân biệt (xanh trên cả HEAD lẫn baseline): E5 (cd data-api && npm run typecheck) — regression-guard có chủ ý, tsc xanh cả hai phía.

Baseline không đo:
- bash db/db-thu.sh oneinvest_suite_dapi --chay sh -c 'cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/*.test.ts': baseline vuot tran 180 giay/lenh — da dung ca cay tien trinh; BLOCKED ha tang, khong phai ket qua cua code cu
- node _acceptance/data-api-cau-dem-luot-v1-me/probes/pham-vi.mjs: bo qua baseline: tep _acceptance/data-api-cau-dem-luot-v1-me/probes/pham-vi.mjs co o cay dang kiem nhung chua co o merge-base 049e228b633aea0424439c1f915016456eace86c — eval moi, chay tren code cu khong phan biet gi

Lưu ý về lệnh suite pipeline_that: lệnh kết thúc thành công nhưng suite-neu-doi đã bỏ qua suite vì không có thay đổi trong pipeline/, nên suite thật không chạy. Kết quả này không phải bằng chứng PASS của pipeline_that. Tương tự ui_lint_rules và portal_static bị bỏ qua vì không đổi app/** hay db/**; thay đổi của feature chỉ nằm trong data-api/ và _acceptance/.

Judge panels: không có eval judgment nào trong hợp đồng này, không có panel để chấm.

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: E1 đến E7 đều xanh; E1, E2, E3, E7 đỏ trên baseline (có phân biệt); verdict PASS.
