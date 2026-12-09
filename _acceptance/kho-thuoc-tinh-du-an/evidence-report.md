---
schema_version: 2
feature_slug: kho-thuoc-tinh-du-an
verdict: REJECT
failed_evals: []
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 9ae160ffd716af8f146a13aed2d80bb9945e1618
human_signoff:
---

# Evidence Report: kho-thuoc-tinh-du-an

Round 3. Mọi eval của hợp đồng (E1 đến E11, gồm E10b) đều xanh trên máy. Verdict tổng là REJECT vì hai lệnh suite hồi quy không gắn eval nào đỏ: suite agent và suite app_ui (chi tiết ở mục Lệnh suite). failed_evals để trống vì không eval nào của hợp đồng đỏ.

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
  run_id: minted-kho-thuoc-tinh-du-an-E1-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/kho-thuoc-tinh-du-an/probes/test-hang.sh
  verified_at: 2026-12-09T12:49:25Z
  output: |
    test-hang: xanh

- eval: E2
  run_id: minted-kho-thuoc-tinh-du-an-E2-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/kho-thuoc-tinh-du-an/probes/test-hang.sh
  verified_at: 2026-12-09T12:49:25Z
  output: |
    test-hang: xanh

- eval: E3
  run_id: minted-kho-thuoc-tinh-du-an-E3-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/kho-thuoc-tinh-du-an/probes/test-hang.sh
  verified_at: 2026-12-09T12:49:25Z
  output: |
    test-hang: xanh

- eval: E4
  run_id: minted-kho-thuoc-tinh-du-an-E4-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/kho-thuoc-tinh-du-an/probes/test-hang.sh
  verified_at: 2026-12-09T12:49:25Z
  output: |
    test-hang: xanh

- eval: E5
  run_id: minted-kho-thuoc-tinh-du-an-E5-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/kho-thuoc-tinh-du-an/probes/test-hang.sh
  verified_at: 2026-12-09T12:49:25Z
  output: |
    test-hang: xanh

- eval: E6
  run_id: minted-kho-thuoc-tinh-du-an-E6-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/kho-thuoc-tinh-du-an/probes/test-hang.sh
  verified_at: 2026-12-09T12:49:25Z
  output: |
    test-hang: xanh

- eval: E7
  run_id: minted-kho-thuoc-tinh-du-an-E7-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/kho-thuoc-tinh-du-an/probes/test-hang.sh
  verified_at: 2026-12-09T12:49:25Z
  output: |
    test-hang: xanh

- eval: E8
  run_id: minted-kho-thuoc-tinh-du-an-E8-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/kho-thuoc-tinh-du-an/probes/test-hang.sh
  verified_at: 2026-12-09T12:49:25Z
  output: |
    test-hang: xanh

- eval: E9
  run_id: minted-kho-thuoc-tinh-du-an-E9-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/kho-thuoc-tinh-du-an/probes/ap-thu-ban-chep.sh
  verified_at: 2026-12-09T12:49:25Z
  output: |
    ap-thu-ban-chep: xanh

- eval: E10
  run_id: r3-l3-1-20261209124925
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_a
  verified_at: 2026-12-09T12:49:25Z
  output: |
    nửa A bộ test pipeline xanh; duration_ms 750938

- eval: E10b
  run_id: r3-l4-1-20261209124925
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_b
  verified_at: 2026-12-09T12:49:25Z
  output: |
    nửa B bộ test pipeline xanh; duration_ms 145625

- eval: E11
  run_id: minted-kho-thuoc-tinh-du-an-E11-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-09T12:49:25Z
  output: |
    suite pipeline_that xanh; duration_ms 3590156

### Lệnh suite (hồi quy)

Hai lệnh đầu không gắn eval nào và đỏ; bốn lệnh sau xanh.

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-kho-thuoc-tinh-du-an-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 1
  verified_at: 2026-12-09T12:49:25Z
  ghi chú: 432 ca, 430 qua, 1 đỏ, 1 bỏ qua. Ca đỏ là tests/ghi-tam.test.ts, ca «E8 AC-8 loại hình ghi tạm không làm căn lên B3; lô đạt thì lên; bậc tin không đổi», dòng 379: «AC-8 lô đạt mà căn không lên B3».

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-kho-thuoc-tinh-du-an-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r3
  exit_code: 1
  verified_at: 2026-12-09T12:49:25Z
  ghi chú: 1505 ca, 1490 qua, 1 đỏ, 14 bỏ qua. Ca đỏ là tests/tin-rao-doi-chieu.test.tsx, «E4b đối chiếu DB máy thu», dòng 96: «tin mang định danh không đọc lại được qua đường công khai».

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-kho-thuoc-tinh-du-an-SUITE-lint-r3
  exit_code: 0
  verified_at: 2026-12-09T12:49:25Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-kho-thuoc-tinh-du-an-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-12-09T12:49:25Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-kho-thuoc-tinh-du-an-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2026-12-09T12:49:25Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-kho-thuoc-tinh-du-an-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r3
  exit_code: 0
  verified_at: 2026-12-09T12:49:25Z

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round 2 — baseline khong do lai round nay (evals.yaml khong doi tu lan baseline cuoi). Baseline khong do: mọi eval ghi baseline n-a vì round này không đo lại.

Eval không phân biệt (xanh cả hai phía): không có.

## Variance

none — mọi eval chạy một lần, xác định; không eval nào có pass_rate lẫn lộn.

## Iterations

Round 1: xem run-log.jsonl của hợp đồng.
Round 2: bị trả ở sha 9312bc12 trên M5, probe ghim sai ca đột biến dạng khoá nút; sửa ở 9ae160ffd.
Round 3: mọi eval của hợp đồng xanh trên 9ae160ffd; hai lệnh suite hồi quy đỏ (agent: ca ghi-tam AC-8 không lên B3; app_ui: ca tin-rao-doi-chieu E4b). Trả lại để triển khai xử lý.
