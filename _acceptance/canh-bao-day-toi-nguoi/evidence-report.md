---
schema_version: 2
feature_slug: canh-bao-day-toi-nguoi
verdict: REJECT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: c19217c4cedb392703438508d3c5c64c43eb9220
human_signoff:
---

# Evidence Report: canh-bao-day-toi-nguoi

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | script | PASS |
| E9 | AC-9 | test | PASS |
| E10 | AC-10 | test | PASS |
| E11 | AC-9 | script | PASS |

Mọi eval máy đều xanh. Tổng kết là REJECT vì bước rà soát tìm thấy lỗi nằm TRONG hợp đồng (AC-1, AC-5, AC-7, AC-8, AC-10), chi tiết ở review-findings.md mục «Trong hợp đồng».

## Evidence

- eval: E1
  run_id: minted-canh-bao-day-toi-nguoi-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh1_dieu_kien
  verified_at: 2026-11-30T20:28:36Z
  output: |
    ℹ duration_ms 45.499375

- eval: E2
  run_id: minted-canh-bao-day-toi-nguoi-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh1_khu_trung
  verified_at: 2026-11-30T20:28:36Z
  output: |
    ℹ duration_ms 1316.558541

- eval: E3
  run_id: minted-canh-bao-day-toi-nguoi-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh1_vong_doi
  verified_at: 2026-11-30T20:28:36Z
  output: |
    ℹ duration_ms 54.141708

- eval: E4
  run_id: minted-canh-bao-day-toi-nguoi-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh1_noi_dung
  verified_at: 2026-11-30T20:28:36Z
  output: |
    ℹ duration_ms 73.767541

- eval: E5
  run_id: minted-canh-bao-day-toi-nguoi-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh1_soat_tang_a
  verified_at: 2026-11-30T20:28:36Z
  output: |
    ℹ duration_ms 1174.733833

- eval: E6
  run_id: minted-canh-bao-day-toi-nguoi-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh1_auth_fail
  verified_at: 2026-11-30T20:28:36Z
  output: |
    ℹ duration_ms 980.04375

- eval: E7
  run_id: minted-canh-bao-day-toi-nguoi-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.vh1_su_co_1311
  verified_at: 2026-11-30T20:28:36Z
  output: |
    KẾT: đạt

- eval: E8
  run_id: minted-canh-bao-day-toi-nguoi-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.vh1_tuan_khoe
  verified_at: 2026-11-30T20:28:36Z
  output: |
    KẾT: đạt

- eval: E9
  run_id: minted-canh-bao-day-toi-nguoi-E9-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh1_kenh
  verified_at: 2026-11-30T20:28:36Z
  output: |
    ℹ duration_ms 221.939584

- eval: E10
  run_id: minted-canh-bao-day-toi-nguoi-E10-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh1_hong_khong_im
  verified_at: 2026-11-30T20:28:36Z
  output: |
    ℹ duration_ms 2691.55275

- eval: E11
  run_id: bisnyj9cz
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-11-30T20:28:36Z
  output: |
    ℹ duration_ms 3253306.693

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-canh-bao-day-toi-nguoi-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-11-30T20:28:36Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-canh-bao-day-toi-nguoi-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-11-30T20:28:36Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-canh-bao-day-toi-nguoi-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-11-30T20:28:36Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-canh-bao-day-toi-nguoi-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-11-30T20:28:36Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-canh-bao-day-toi-nguoi-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-11-30T20:28:36Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-canh-bao-day-toi-nguoi-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-11-30T20:28:36Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-canh-bao-day-toi-nguoi-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-11-30T20:28:36Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đều red trên baseline hoặc là eval mới không đo được baseline (xem mục dưới); không eval nào được xác nhận là green trên cả hai phía.

Baseline khong do
- node --test --test-name-pattern 'VH1-AC-1 ' scripts/canh-bao-day.test.mjs: bo qua baseline: tep scripts/canh-bao-day.test.mjs co o cay dang kiem nhung chua co o merge-base bdb17b09f3dbf4ce1fb9d9d34260afd2043452f4 — eval moi, chay tren code cu khong phan biet gi
- node --test --test-name-pattern 'VH1-AC-2 ' scripts/canh-bao-day.test.mjs: bo qua baseline: tep scripts/canh-bao-day.test.mjs co o cay dang kiem nhung chua co o merge-base bdb17b09f3dbf4ce1fb9d9d34260afd2043452f4 — eval moi, chay tren code cu khong phan biet gi
- node --test --test-name-pattern 'VH1-AC-3 ' scripts/canh-bao-day.test.mjs: bo qua baseline: tep scripts/canh-bao-day.test.mjs co o cay dang kiem nhung chua co o merge-base bdb17b09f3dbf4ce1fb9d9d34260afd2043452f4 — eval moi, chay tren code cu khong phan biet gi
- node --test --test-name-pattern 'VH1-AC-4 ' scripts/canh-bao-day.test.mjs: bo qua baseline: tep scripts/canh-bao-day.test.mjs co o cay dang kiem nhung chua co o merge-base bdb17b09f3dbf4ce1fb9d9d34260afd2043452f4 — eval moi, chay tren code cu khong phan biet gi
- node --test --test-name-pattern 'VH1-AC-5 ' scripts/canh-bao-day.test.mjs: bo qua baseline: tep scripts/canh-bao-day.test.mjs co o cay dang kiem nhung chua co o merge-base bdb17b09f3dbf4ce1fb9d9d34260afd2043452f4 — eval moi, chay tren code cu khong phan biet gi
- node --test --test-name-pattern 'VH1-AC-6 ' scripts/canh-bao-day.test.mjs: bo qua baseline: tep scripts/canh-bao-day.test.mjs co o cay dang kiem nhung chua co o merge-base bdb17b09f3dbf4ce1fb9d9d34260afd2043452f4 — eval moi, chay tren code cu khong phan biet gi
- node scripts/canh-bao-day/acceptance.mjs su-co-1311: bo qua baseline: tep scripts/canh-bao-day/acceptance.mjs co o cay dang kiem nhung chua co o merge-base bdb17b09f3dbf4ce1fb9d9d34260afd2043452f4 — eval moi, chay tren code cu khong phan biet gi
- node scripts/canh-bao-day/acceptance.mjs tuan-khoe: bo qua baseline: tep scripts/canh-bao-day/acceptance.mjs co o cay dang kiem nhung chua co o merge-base bdb17b09f3dbf4ce1fb9d9d34260afd2043452f4 — eval moi, chay tren code cu khong phan biet gi
- node --test --test-name-pattern 'VH1-AC-9 ' scripts/canh-bao-day.test.mjs: bo qua baseline: tep scripts/canh-bao-day.test.mjs co o cay dang kiem nhung chua co o merge-base bdb17b09f3dbf4ce1fb9d9d34260afd2043452f4 — eval moi, chay tren code cu khong phan biet gi
- node --test --test-name-pattern 'VH1-AC-10 ' scripts/canh-bao-day.test.mjs: bo qua baseline: tep scripts/canh-bao-day.test.mjs co o cay dang kiem nhung chua co o merge-base bdb17b09f3dbf4ce1fb9d9d34260afd2043452f4 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval nhiều lần chạy đều đồng nhất (mọi eval chạy một lần, không eval nào phương sai).

## Iterations

Round 1: mọi eval máy xanh nhưng rà soát tìm 8 lỗi trong hợp đồng — AC-10 (thiếu DATABASE_URL tắt model-hong không WARN; log heartbeat vắng cùng dòng L6 cũ mở s03 giả), AC-1 (nguồn vắng làm issue đang mở bị đóng như đã hồi; job-fail thiếu ca hồi), AC-8 (E8 đạt khi không có dòng AUTH FAIL [S02]), AC-7 (E7 không đo giờ đóng và giờ nhắc từng mốc), AC-5 (ca đầu-cuối dùng tên viết tay). Trả về triển khai.
