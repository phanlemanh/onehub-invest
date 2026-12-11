---
schema_version: 2
feature_slug: sync-khong-ket-vi-dai
verdict: REJECT
failed_evals: [E5]
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 505a248214296de7ced06987f069ecf2b0ca6471
human_signoff:
---

# Evidence Report: sync-khong-ket-vi-dai

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | script | FAIL |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | script | PASS |
| E10 | AC-2 | script | PASS |
| E11 | AC-4 | script | PASS |
| E9 | AC-9 | script | PASS |
| E9b | AC-9 | script | PASS |
| E12 | AC-9 | test | PASS |
| E13 | AC-9 | test | PASS |
| E14 | AC-9 | test | PASS |
| E15 | AC-9 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-sync-khong-ket-vi-dai-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht64_db
  verified_at: 2026-12-11T15:10:33Z
  output: |
    ℹ duration_ms 1744.066

- eval: E2
  run_id: minted-sync-khong-ket-vi-dai-E2-r1
  exit_code: 0
  baseline: green
  verifier: config:executors.script.ht64_sync
  verified_at: 2026-12-11T15:10:33Z
  output: |
    ℹ duration_ms 92.033542

- eval: E3
  run_id: minted-sync-khong-ket-vi-dai-E3-r1
  exit_code: 0
  baseline: green
  verifier: config:executors.script.ht64_sync
  verified_at: 2026-12-11T15:10:33Z
  output: |
    ℹ duration_ms 92.033542

- eval: E4
  run_id: minted-sync-khong-ket-vi-dai-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht64_ham
  verified_at: 2026-12-11T15:10:33Z
  output: |
    ℹ duration_ms 33.910708

- eval: E5
  run_id: minted-sync-khong-ket-vi-dai-E5-r1
  exit_code: 2
  baseline: red
  verifier: config:executors.script.gc2_thu_nguoc
  verified_at: 2026-12-11T15:10:33Z
  output: |
    dien-tich-suy-ra-db: nguồn chép oneinvest_may_thu (từ vai-may)
    NOTICE:  database "oneinvest_p2_gc2_tn" does not exist, skipping
    SSL connection has been closed unexpectedly
    FATAL:  terminating connection due to administrator command
    CONTEXT:  COPY stg_<S06>_ads (tên bảng che theo mã nguồn), line 113156
    invalid socket
    connection to server was lost

- eval: E6
  run_id: minted-sync-khong-ket-vi-dai-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht64_ham
  verified_at: 2026-12-11T15:10:33Z
  output: |
    ℹ duration_ms 33.910708

- eval: E7
  run_id: minted-sync-khong-ket-vi-dai-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht64_db
  verified_at: 2026-12-11T15:10:33Z
  output: |
    ℹ duration_ms 1744.066

- eval: E8
  run_id: r1-l5-1-20261211151033
  exit_code: 0
  baseline: red
  verifier: config:executors.script.ht64_man
  verified_at: 2026-12-11T15:10:33Z
  output: |
    dien-tich-suy-ra-db: chiều đỏ đỏ đúng (không chặn → có dải 1533; bỏ vế dải → 0)

- eval: E10
  run_id: minted-sync-khong-ket-vi-dai-E10-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht64_db
  verified_at: 2026-12-11T15:10:33Z
  output: |
    ℹ duration_ms 1744.066

- eval: E11
  run_id: minted-sync-khong-ket-vi-dai-E11-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht64_db
  verified_at: 2026-12-11T15:10:33Z
  output: |
    ℹ duration_ms 1744.066

- eval: E9
  run_id: minted-sync-khong-ket-vi-dai-E9-r1
  exit_code: 0
  baseline: green
  verifier: config:executors.script.ht64_sync
  verified_at: 2026-12-11T15:10:33Z
  output: |
    ℹ duration_ms 92.033542

- eval: E9b
  run_id: minted-sync-khong-ket-vi-dai-E9b-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gc2_test
  verified_at: 2026-12-11T15:10:33Z
  output: |
    ℹ duration_ms 1204.04525

- eval: E12
  run_id: minted-sync-khong-ket-vi-dai-E12-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_a
  verified_at: 2026-12-11T15:10:33Z
  output: |
    ℹ duration_ms 590005.454417

- eval: E13
  run_id: minted-sync-khong-ket-vi-dai-E13-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_b
  verified_at: 2026-12-11T15:10:33Z
  output: |
    ℹ duration_ms 122703.14175

- eval: E14
  run_id: r1-l9-1-20261211151033
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-11T15:10:33Z
  output: |
    ℹ duration_ms 3166367.932792

- eval: E15
  run_id: minted-sync-khong-ket-vi-dai-E15-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.agent
  verified_at: 2026-12-11T15:10:33Z
  output: |
    ℹ duration_ms 284140.2985

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-sync-khong-ket-vi-dai-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-11T15:10:33Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-sync-khong-ket-vi-dai-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-11T15:10:33Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-sync-khong-ket-vi-dai-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-11T15:10:33Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-sync-khong-ket-vi-dai-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-11T15:10:33Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-sync-khong-ket-vi-dai-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-11T15:10:33Z

## Known limits

## Ngoài hợp đồng

## Analyst

Eval không phân biệt (xanh cả trên nhánh lẫn baseline): E2, E3, E9 (lệnh `node --test pipeline/sync-cloud-dai.test.mjs pipeline/sync-cloud.test.mjs`). Cần viết lại để assert hành vi mới, hoặc xác nhận là regression-guard có chủ ý.

Lệnh không gắn eval và lệnh fail không gắn eval: lệnh `bash pipeline/scripts/dien-tich-suy-ra-db.sh thu-nguoc` thất bại, gắn với E5 (đã nêu ở trên).

Baseline không đo:
- bash db/db-thu.sh oneinvest_suite_ht64 --chay-trong node --test --test-concurrency=1 pipeline/tests/dien-tich-suy-ra-so.itest.mjs pipeline/tests/dien-tich-suy-ra.itest.mjs: bo qua baseline: tep pipeline/tests/dien-tich-suy-ra-so.itest.mjs co o cay dang kiem nhung chua co o merge-base ad0a233892cdd759c3ccb4b75c076184525ca332 — eval moi, chay tren code cu khong phan biet gi
- node --test pipeline/lib/dien-tich-suy-ra-chan.test.mjs: bo qua baseline: tep pipeline/lib/dien-tich-suy-ra-chan.test.mjs co o cay dang kiem nhung chua co o merge-base ad0a233892cdd759c3ccb4b75c076184525ca332 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_gc2 --chay-trong node --test --test-concurrency=1 pipeline/tests/dien-tich-suy-ra.itest.mjs: baseline vuot tran 180 giay/lenh — da dung ca cay tien trinh; BLOCKED ha tang, khong phai ket qua cua code cu
- node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a': baseline vuot tran 180 giay/lenh — da dung ca cay tien trinh; BLOCKED ha tang, khong phai ket qua cua code cu
- node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b': baseline vuot tran 108 giay/lenh — da dung ca cay tien trinh; BLOCKED ha tang, khong phai ket qua cua code cu
- node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that': het tran tong 480 giay cua lane baseline truoc khi toi lenh nay — khong chay
- node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test': het tran tong 480 giay cua lane baseline truoc khi toi lenh nay — khong chay

## Variance

none — mọi eval chạy một lần, xác định, không có phương sai.

## Iterations

Round 1: E5 failed — lệnh thu-nguoc dừng khi chép DB máy thu sang DB thử (kết nối bị ngắt giữa lúc chép bảng stg_<S06>_ads (tên bảng che theo mã nguồn), máy chủ báo chấm dứt theo lệnh quản trị), nên bảng thử ngược chưa được in và phép kiểm phát chưa chạy. Returned to implementation (kiểm lại cụm DB rồi chạy lại E5). Có một lỗi trong hợp đồng (AC-4, biên vùng đệm do số thực) nêu ở review-findings.md.
