---
schema_version: 2
feature_slug: doi-gia-cung-can
verdict: REJECT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: eac0095a600d1e1227e35be22c9f08bb115e7959
human_signoff:
---

# Evidence Report: doi-gia-cung-can

lệnh eval chạy với môi trường của phiên chấm — kho chưa khai feature_loop.eval_blank_env

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | script | PASS |
| E9 | AC-9 | script | PASS |
| E10 | AC-10 | test | PASS |
| E11 | AC-9 | test | PASS |

Ghi chú vòng 3: mọi lệnh máy chạy xong, không eval nào đỏ. Verdict REJECT được tính sẵn từ kết quả phân loại phạm vi: các phát hiện trong hợp đồng (AC-8, AC-4, AC-5, AC-10) cho thấy phép đo của chính hồ sơ có chỗ không bắt được lỗi mà AC hứa, xem `review-findings.md`.

## Evidence

- eval: E1
  run_id: r3-l1-1-20261221065838
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/doi-gia-cung-can/probes/cong-tac.sh
  verified_at: 2026-12-21T06:58:38Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

- eval: E2
  run_id: minted-doi-gia-cung-can-E2-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/doi-gia-cung-can/probes/ham-gom.sh
  verified_at: 2026-12-21T06:58:38Z
  output: |
    XANH: ham-gom

- eval: E3
  run_id: minted-doi-gia-cung-can-E3-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/doi-gia-cung-can/probes/ham-gom.sh
  verified_at: 2026-12-21T06:58:38Z
  output: |
    XANH: ham-gom

- eval: E4
  run_id: minted-doi-gia-cung-can-E4-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/doi-gia-cung-can/probes/lich-su-gia.sh
  verified_at: 2026-12-21T06:58:38Z
  output: |
    XANH: lich-su-gia

- eval: E5
  run_id: r3-l4-1-20261221065838
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/doi-gia-cung-can/probes/lich-su-db.sh
  verified_at: 2026-12-21T06:58:38Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

- eval: E6
  run_id: minted-doi-gia-cung-can-E6-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/doi-gia-cung-can/probes/lich-su-gia.sh
  verified_at: 2026-12-21T06:58:38Z
  output: |
    XANH: lich-su-gia

- eval: E7
  run_id: minted-doi-gia-cung-can-E7-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/doi-gia-cung-can/probes/duong-noi.sh
  verified_at: 2026-12-21T06:58:38Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

- eval: E8
  run_id: minted-doi-gia-cung-can-E8-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/doi-gia-cung-can/probes/chi-so.sh
  verified_at: 2026-12-21T06:58:38Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

- eval: E9
  run_id: r3-l7-1-20261221065838
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/doi-gia-cung-can/probes/hai-luot.sh
  verified_at: 2026-12-21T06:58:38Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

- eval: E10
  run_id: minted-doi-gia-cung-can-E10-r3
  exit_code: 0
  baseline: n-a
  verifier: không có nguồn
  verified_at: 2026-12-21T06:58:38Z
  output: |
    ℹ duration_ms 2193.915334

- eval: E11
  run_id: minted-doi-gia-cung-can-E11-r3
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-21T06:58:38Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-doi-gia-cung-can-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 0
  verified_at: 2026-12-21T06:58:38Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-doi-gia-cung-can-SUITE-lint-r3
  exit_code: 0
  verified_at: 2026-12-21T06:58:38Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-doi-gia-cung-can-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r3
  exit_code: 0
  verified_at: 2026-12-21T06:58:38Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-doi-gia-cung-can-SUITE-test_a-r3
  exit_code: 0
  verified_at: 2026-12-21T06:58:38Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-doi-gia-cung-can-SUITE-test_b-r3
  exit_code: 0
  verified_at: 2026-12-21T06:58:38Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-doi-gia-cung-can-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-12-21T06:58:38Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-doi-gia-cung-can-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2026-12-21T06:58:38Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-doi-gia-cung-can-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r3
  exit_code: 0
  verified_at: 2026-12-21T06:58:38Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đo được đều red trên baseline (có phân biệt). Duy nhất E11 đo được baseline (red); các eval còn lại không đo được baseline vì là eval mới.

Baseline khong do
- bash _acceptance/doi-gia-cung-can/probes/cong-tac.sh: bo qua baseline: tep _acceptance/doi-gia-cung-can/probes/cong-tac.sh co o cay dang kiem nhung chua co o merge-base 2d8328f73b52e6eff1a8db353b22f94a36216a4c — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/doi-gia-cung-can/probes/ham-gom.sh: bo qua baseline: tep _acceptance/doi-gia-cung-can/probes/ham-gom.sh co o cay dang kiem nhung chua co o merge-base 2d8328f73b52e6eff1a8db353b22f94a36216a4c — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/doi-gia-cung-can/probes/lich-su-gia.sh: bo qua baseline: tep _acceptance/doi-gia-cung-can/probes/lich-su-gia.sh co o cay dang kiem nhung chua co o merge-base 2d8328f73b52e6eff1a8db353b22f94a36216a4c — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/doi-gia-cung-can/probes/lich-su-db.sh: bo qua baseline: tep _acceptance/doi-gia-cung-can/probes/lich-su-db.sh co o cay dang kiem nhung chua co o merge-base 2d8328f73b52e6eff1a8db353b22f94a36216a4c — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/doi-gia-cung-can/probes/duong-noi.sh: bo qua baseline: tep _acceptance/doi-gia-cung-can/probes/duong-noi.sh co o cay dang kiem nhung chua co o merge-base 2d8328f73b52e6eff1a8db353b22f94a36216a4c — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/doi-gia-cung-can/probes/chi-so.sh: bo qua baseline: tep _acceptance/doi-gia-cung-can/probes/chi-so.sh co o cay dang kiem nhung chua co o merge-base 2d8328f73b52e6eff1a8db353b22f94a36216a4c — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/doi-gia-cung-can/probes/hai-luot.sh: bo qua baseline: tep _acceptance/doi-gia-cung-can/probes/hai-luot.sh co o cay dang kiem nhung chua co o merge-base 2d8328f73b52e6eff1a8db353b22f94a36216a4c — eval moi, chay tren code cu khong phan biet gi
- cd pipeline && node --test scripts/vocab.test.mjs scripts/doi-gia-reso.test.mjs: bo qua baseline: tep pipeline/scripts/doi-gia-reso.test.mjs co o cay dang kiem nhung chua co o merge-base 2d8328f73b52e6eff1a8db353b22f94a36216a4c — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval chạy một lần, xác định, đều đồng nhất.

## Iterations

Round 3: mọi eval máy xanh (E1–E11 và tám lệnh suite); verdict REJECT do kết quả phân loại phạm vi, có phát hiện trong hợp đồng ở AC-8 (đếm cặp theo nhóm), AC-4, AC-5, AC-10 — phép đo chưa bắt được lỗi mà AC hứa. Xem review-findings.md.
Round 1–2: nằm ở lịch sử round cũ, không có trong dữ liệu round này.
