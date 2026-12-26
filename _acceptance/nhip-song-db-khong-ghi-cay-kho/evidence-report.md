---
schema_version: 2
feature_slug: nhip-song-db-khong-ghi-cay-kho
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: cfab1bead78f1dd791d03d9f72cb95c78cbb1919
human_signoff: Mạnh 2026-12-21
---

# Evidence Report: nhip-song-db-khong-ghi-cay-kho

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-4 | script | PASS |
| E6 | AC-4 | script | PASS |

## Analyst

Eval không-phân-biệt (xanh trên cả HEAD lẫn baseline): E4 (`node --test pipeline/lib/ai-calls.test.mjs`) — regression-guard có chủ ý cho sáu ca cũ, ba ca HT68 mới được chấm đỏ-trước-xanh-sau bằng đột biến tay ở lượt sửa S4-r2.

Baseline không đo:
- bash db/db-thu.sh oneinvest_suite_ht68 --chay bash _acceptance/nhip-song-db-khong-ghi-cay-kho/rang/khong-ghi-cay.sh: bo qua baseline: tep _acceptance/nhip-song-db-khong-ghi-cay-kho/rang/khong-ghi-cay.sh co o cay dang kiem nhung chua co o merge-base 2d8328f73b52e6eff1a8db353b22f94a36216a4c — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_ht68 --chay bash _acceptance/nhip-song-db-khong-ghi-cay-kho/rang/doi-chung.sh: bo qua baseline: tep _acceptance/nhip-song-db-khong-ghi-cay-kho/rang/doi-chung.sh co o cay dang kiem nhung chua co o merge-base 2d8328f73b52e6eff1a8db353b22f94a36216a4c — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_ht68 --chay bash _acceptance/nhip-song-db-khong-ghi-cay-kho/rang/song-song.sh 10: bo qua baseline: tep _acceptance/nhip-song-db-khong-ghi-cay-kho/rang/song-song.sh co o cay dang kiem nhung chua co o merge-base 2d8328f73b52e6eff1a8db353b22f94a36216a4c — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_ht68 --chay node --test pipeline/lib/ops-facts-moc.test.mjs: bo qua baseline: tep pipeline/lib/ops-facts-moc.test.mjs co o cay dang kiem nhung chua co o merge-base 2d8328f73b52e6eff1a8db353b22f94a36216a4c — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_ht68 --chay bash _acceptance/nhip-song-db-khong-ghi-cay-kho/rang/so-app.sh: bo qua baseline: tep _acceptance/nhip-song-db-khong-ghi-cay-kho/rang/so-app.sh co o cay dang kiem nhung chua co o merge-base 2d8328f73b52e6eff1a8db353b22f94a36216a4c — eval moi, chay tren code cu khong phan biet gi

## Evidence

- eval: E1
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-E1-r5
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-21T07:06:46Z
  output: |
    ĐẠT AC-1

- eval: E2
  run_id: r5-l2-1-20261221070646
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-21T07:06:46Z
  output: |
    ĐẠT AC-2

- eval: E3
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-E3-r5
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-21T07:06:46Z
  output: |
    10 / 10 xanh

- eval: E4
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-E4-r5
  exit_code: 0
  baseline: green
  verifier: pipeline/lib/ai-calls.test.mjs
  verified_at: 2026-12-21T07:06:46Z
  output: |
    ℹ duration_ms 45.031792

- eval: E5
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-E5-r5
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-21T07:06:46Z
  output: |
    ℹ duration_ms 2871.631583

- eval: E6
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-E6-r5
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-21T07:06:46Z
  output: |
    ĐẠT AC-4 (so với app)

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r5
  exit_code: 0
  verified_at: 2026-12-21T07:06:46Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-lint-r5
  exit_code: 0
  verified_at: 2026-12-21T07:06:46Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r5
  exit_code: 0
  verified_at: 2026-12-21T07:06:46Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-test_a-r5
  exit_code: 0
  verified_at: 2026-12-21T07:06:46Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-test_b-r5
  exit_code: 0
  verified_at: 2026-12-21T07:06:46Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-test_that-r5
  exit_code: 0
  verified_at: 2026-12-21T07:06:46Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-test_lint_rules-r5
  exit_code: 0
  verified_at: 2026-12-21T07:06:46Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r5
  exit_code: 0
  verified_at: 2026-12-21T07:06:46Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r5
  exit_code: 0
  verified_at: 2026-12-21T07:06:46Z

## Known limits

## Ngoài hợp đồng

## Variance

none — mọi eval chạy một lần, xác định, kết quả đồng nhất.

## Iterations

Round 1-4: lịch sử ở sổ quyết định và run-log của hàng; round 4 để lại các ghi chú ngoài hợp đồng (script đo trước-sửa) chưa sửa.
Round 5: E1-E6 và chín lệnh suite đều xanh trên cfab1bead; Mạnh đã duyệt nới trần SLT-DC-10 (sổ d-20261221T065645Z-26).
