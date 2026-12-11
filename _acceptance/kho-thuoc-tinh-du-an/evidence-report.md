---
schema_version: 2
feature_slug: kho-thuoc-tinh-du-an
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: c265dfea4ef6ccfaaad33ead0112b4510ba392ca
human_signoff: Mạnh 2026-12-10
---

# Evidence Report: kho-thuoc-tinh-du-an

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
| E9 | AC-9 | script | PASS |
| E10 | AC-3 | script | PASS |
| E10b | AC-3 | script | PASS |
| E11 | AC-3 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-kho-thuoc-tinh-du-an-E1-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/kho-thuoc-tinh-du-an/probes/test-hang.sh
  verified_at: 2026-12-10T01:49:38Z
  output: |
    test-hang: xanh

- eval: E2
  run_id: minted-kho-thuoc-tinh-du-an-E2-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/kho-thuoc-tinh-du-an/probes/test-hang.sh
  verified_at: 2026-12-10T01:49:38Z
  output: |
    test-hang: xanh

- eval: E3
  run_id: minted-kho-thuoc-tinh-du-an-E3-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/kho-thuoc-tinh-du-an/probes/test-hang.sh
  verified_at: 2026-12-10T01:49:38Z
  output: |
    test-hang: xanh

- eval: E4
  run_id: minted-kho-thuoc-tinh-du-an-E4-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/kho-thuoc-tinh-du-an/probes/test-hang.sh
  verified_at: 2026-12-10T01:49:38Z
  output: |
    test-hang: xanh

- eval: E5
  run_id: minted-kho-thuoc-tinh-du-an-E5-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/kho-thuoc-tinh-du-an/probes/test-hang.sh
  verified_at: 2026-12-10T01:49:38Z
  output: |
    test-hang: xanh

- eval: E6
  run_id: minted-kho-thuoc-tinh-du-an-E6-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/kho-thuoc-tinh-du-an/probes/test-hang.sh
  verified_at: 2026-12-10T01:49:38Z
  output: |
    test-hang: xanh

- eval: E7
  run_id: minted-kho-thuoc-tinh-du-an-E7-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/kho-thuoc-tinh-du-an/probes/test-hang.sh
  verified_at: 2026-12-10T01:49:38Z
  output: |
    test-hang: xanh

- eval: E8
  run_id: minted-kho-thuoc-tinh-du-an-E8-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/kho-thuoc-tinh-du-an/probes/test-hang.sh
  verified_at: 2026-12-10T01:49:38Z
  output: |
    test-hang: xanh

- eval: E9
  run_id: r4-l2-1-20261210014938
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/kho-thuoc-tinh-du-an/probes/ap-thu-ban-chep.sh
  verified_at: 2026-12-10T01:49:38Z
  output: |
    ap-thu-ban-chep: xanh

- eval: E10
  run_id: minted-kho-thuoc-tinh-du-an-E10-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_a
  verified_at: 2026-12-10T01:49:38Z
  output: |
    ℹ duration_ms 575923.043375

- eval: E10b
  run_id: minted-kho-thuoc-tinh-du-an-E10b-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_b
  verified_at: 2026-12-10T01:49:38Z
  output: |
    ℹ duration_ms 122229.104375

- eval: E11
  run_id: minted-kho-thuoc-tinh-du-an-E11-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-10T01:49:38Z
  output: |
    ℹ duration_ms 3142933.201375

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-kho-thuoc-tinh-du-an-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r4
  exit_code: 0
  verified_at: 2026-12-10T01:49:38Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-kho-thuoc-tinh-du-an-SUITE-lint-r4
  exit_code: 0
  verified_at: 2026-12-10T01:49:38Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-kho-thuoc-tinh-du-an-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r4
  exit_code: 0
  verified_at: 2026-12-10T01:49:38Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-kho-thuoc-tinh-du-an-SUITE-test_lint_rules-r4
  exit_code: 0
  verified_at: 2026-12-10T01:49:38Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-kho-thuoc-tinh-du-an-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r4
  exit_code: 0
  verified_at: 2026-12-10T01:49:38Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-kho-thuoc-tinh-du-an-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r4
  exit_code: 0
  verified_at: 2026-12-10T01:49:38Z

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round 2 — baseline khong do lai round nay. Mọi eval ghi baseline n-a vì round này không đo lại (evals.yaml không đổi từ lần baseline cuối).

none — không eval nào được liệt kê là không-phân-biệt.

## Variance

none — mọi eval chạy một lượt, xác định, không có phương sai.

## Iterations

Round 2 (sha 9312bc12, 08/12): E9 chạy lại với migration 171, xanh.
Round 3 (sha 9ae160ff, 09/12): E9 chạy lại, xanh.
Round 4 (f14937f25, 10/12): toàn bộ 12 eval và 6 lệnh suite xanh; verdict PASS.

### Re-pin lần 1 — 2026-12-10, do chồng GC3 04f99613 + lấy main 136a0ee3 (GS, Mac mini), đầu 46f8381c
run_id: repin-20261210T121942Z-88263
sha: 46f8381cb8498dc19ddef2d16b08391397a62044 · suites: 9 lệnh exit 0 · evals: 12/12 eval máy đạt kỳ vọng

### Re-pin lần 2 — 2026-12-10, do P1 sửa bốn ca CI đỏ của #744 (scripts 4 ca + KTT-AC-8 bỏ qua trên CI), đầu c265dfea
run_id: repin-20261210T141007Z-80998
sha: c265dfea4ef6ccfaaad33ead0112b4510ba392ca · suites: 9 lệnh exit 0 · evals: 12/12 eval máy đạt kỳ vọng · chập chờn (đỏ lần đầu, đạt khi chạy lại): kho-thuoc-tinh-du-an E1
