---
schema_version: 2
feature_slug: job-step-ghi-thoi-luong
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 5b6610027670f2aacef8de347d0dfcda0575f895
human_signoff: Mạnh 2026-11-17
---

# Evidence Report: job-step-ghi-thoi-luong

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
| E9 | AC-9 | test | PASS |
| E10 | AC-10 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-job-step-ghi-thoi-luong-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.jst_unit
  verified_at: 2026-11-16T16:10:40Z
  output: |
    node --test scripts/job-step-thoi-luong.test.mjs
    ℹ duration_ms 11342.490541

- eval: E2
  run_id: minted-job-step-ghi-thoi-luong-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.jst_unit
  verified_at: 2026-11-16T16:10:40Z
  output: |
    node --test scripts/job-step-thoi-luong.test.mjs
    ℹ duration_ms 11342.490541

- eval: E3
  run_id: minted-job-step-ghi-thoi-luong-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.jst_unit
  verified_at: 2026-11-16T16:10:40Z
  output: |
    node --test scripts/job-step-thoi-luong.test.mjs
    ℹ duration_ms 11342.490541

- eval: E4
  run_id: minted-job-step-ghi-thoi-luong-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.jst_unit
  verified_at: 2026-11-16T16:10:40Z
  output: |
    node --test scripts/job-step-thoi-luong.test.mjs
    ℹ duration_ms 11342.490541

- eval: E5
  run_id: minted-job-step-ghi-thoi-luong-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.jst_unit
  verified_at: 2026-11-16T16:10:40Z
  output: |
    node --test scripts/job-step-thoi-luong.test.mjs
    ℹ duration_ms 11342.490541

- eval: E6
  run_id: minted-job-step-ghi-thoi-luong-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.jst_unit
  verified_at: 2026-11-16T16:10:40Z
  output: |
    node --test scripts/job-step-thoi-luong.test.mjs
    ℹ duration_ms 11342.490541

- eval: E7
  run_id: minted-job-step-ghi-thoi-luong-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.jst_unit
  verified_at: 2026-11-16T16:10:40Z
  output: |
    node --test scripts/job-step-thoi-luong.test.mjs
    ℹ duration_ms 11342.490541

- eval: E8
  run_id: minted-job-step-ghi-thoi-luong-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.jst_unit
  verified_at: 2026-11-16T16:10:40Z
  output: |
    node --test scripts/job-step-thoi-luong.test.mjs
    ℹ duration_ms 11342.490541

- eval: E9
  run_id: minted-job-step-ghi-thoi-luong-E9-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.jst_unit
  verified_at: 2026-11-16T16:10:40Z
  output: |
    node --test scripts/job-step-thoi-luong.test.mjs
    ℹ duration_ms 11342.490541

- eval: E10
  run_id: minted-job-step-ghi-thoi-luong-E10-r1
  exit_code: 0
  baseline: green
  verifier: config:executors.test.jst_regress
  verified_at: 2026-11-16T16:10:40Z
  output: |
    node --test scripts/job-exit.test.mjs scripts/s03-nap-nhanh.test.mjs scripts/zalo-import-job.test.mjs scripts/zalo-import-job-nhe.test.mjs scripts/enrich-buoc-job.test.mjs
    ℹ duration_ms 11805.641166

### Lệnh suite (hồi quy)

- cmd: cd agent && npm test
  run_id: minted-job-step-ghi-thoi-luong-SUITE-npm_test__bb6271-r1
  exit_code: 0
  verified_at: 2026-11-16T16:10:40Z

- cmd: cd app && npx tsc --noEmit && npm run lint
  run_id: minted-job-step-ghi-thoi-luong-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-11-16T16:10:40Z

- cmd: cd app && npm test
  run_id: minted-job-step-ghi-thoi-luong-SUITE-npm_test__bd9a35-r1
  exit_code: 0
  verified_at: 2026-11-16T16:10:40Z

- cmd: cd pipeline && npm run test:a
  run_id: minted-job-step-ghi-thoi-luong-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-11-16T16:10:40Z

- cmd: cd pipeline && npm run test:b
  run_id: minted-job-step-ghi-thoi-luong-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-11-16T16:10:40Z

- cmd: cd app && npm run test:lint-rules
  run_id: minted-job-step-ghi-thoi-luong-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-11-16T16:10:40Z

- cmd: node scripts/check-portal-compliance.mjs
  run_id: minted-job-step-ghi-thoi-luong-SUITE-node_scripts_check_portal_compliance_mjs-r1
  exit_code: 0
  verified_at: 2026-11-16T16:10:40Z

## Known limits

## Ngoài hợp đồng

## Analyst

Không phân biệt (xanh cả trên HEAD lẫn baseline): E10 (node --test năm bộ test job). Đây là lưới hồi quy có chủ ý của cross-cutting «dòng cũ không đổi», không phải eval hành vi mới.

Baseline khong do
- node --test scripts/job-step-thoi-luong.test.mjs: bo qua baseline: tep scripts/job-step-thoi-luong.test.mjs co o cay dang kiem nhung chua co o merge-base 775d266148915d3584939a7ce43aa4c452356ea4 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: E1–E10 đều đạt, không eval nào hỏng. Verdict PASS.

### Re-pin lần 1 — 2026-12-21, do lấy main có HT68 (ca nhịp sống không ghi cây kho) và HT27; lượt 19/12 đỏ ở E8f vì ca nhịp sống, lượt 21/12 đỏ vì ca chép check-freshness của main
run_id: repin-20261221T185154Z-65275
sha: 5b6610027670f2aacef8de347d0dfcda0575f895 · suites: 9 lệnh exit 0 · evals: 9/9 eval máy đạt kỳ vọng · không chạy theo hồ sơ: E5 · thay bởi hồ sơ đã ký: E5→job-step-gio-dong-ho#AC-1 · AC không có chốt máy: AC-5 · chập chờn (đỏ lần đầu, đạt khi chạy lại): s03-tran-thoi-gian-luot-nap E8c · chạy lại theo phần đổi: E1 (khoá làn đổi môi trường chạy eval so pin cũ), E2 (khoá làn đổi môi trường chạy eval so pin cũ), E3 (khoá làn đổi môi trường chạy eval so pin cũ), E4 (khoá làn đổi môi trường chạy eval so pin cũ), E6 (khoá làn đổi môi trường chạy eval so pin cũ), E7 (khoá làn đổi môi trường chạy eval so pin cũ), E8 (khoá làn đổi môi trường chạy eval so pin cũ), E9 (khoá làn đổi môi trường chạy eval so pin cũ), E10 (khoá làn đổi môi trường chạy eval so pin cũ)
