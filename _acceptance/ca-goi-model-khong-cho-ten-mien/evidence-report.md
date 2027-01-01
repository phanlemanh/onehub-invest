---
schema_version: 2
feature_slug: ca-goi-model-khong-cho-ten-mien
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 350ec102c4d29eccd8aca93f0aaeff7363a83e31
human_signoff:
---

# Evidence Report: ca-goi-model-khong-cho-ten-mien

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-ca-goi-model-khong-cho-ten-mien-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ca-goi-model-khong-cho-ten-mien/rang/do.mjs
  verified_at: 2026-12-30T01:17:14Z
  output: |
    ĐẠT AC-1

- eval: E2
  run_id: minted-ca-goi-model-khong-cho-ten-mien-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ca-goi-model-khong-cho-ten-mien/rang/do.mjs
  verified_at: 2026-12-30T01:17:14Z
  output: |
    ĐẠT AC-2

- eval: E3
  run_id: minted-ca-goi-model-khong-cho-ten-mien-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ca-goi-model-khong-cho-ten-mien/rang/do.mjs
  verified_at: 2026-12-30T01:17:14Z
  output: |
    ĐẠT AC-3

### Lệnh suite (hồi quy)

Đầu ra giữ lại của mỗi lệnh dưới đây chỉ có dòng xuất xứ «may-phu-xuat-xu: M5 phu», nên báo cáo không nói được suite đã chạy trọn hay được `suite-neu-doi` bỏ qua.

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-ca-goi-model-khong-cho-ten-mien-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-30T01:17:14Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-ca-goi-model-khong-cho-ten-mien-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-30T01:17:14Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-ca-goi-model-khong-cho-ten-mien-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-30T01:17:14Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-ca-goi-model-khong-cho-ten-mien-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-30T01:17:14Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-ca-goi-model-khong-cho-ten-mien-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-30T01:17:14Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-ca-goi-model-khong-cho-ten-mien-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-30T01:17:14Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-ca-goi-model-khong-cho-ten-mien-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-30T01:17:14Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-ca-goi-model-khong-cho-ten-mien-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-30T01:17:14Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-ca-goi-model-khong-cho-ten-mien-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-30T01:17:14Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — không eval nào được đo là xanh ở cả HEAD lẫn baseline. Baseline của E1, E2, E3 là n-a (không đo), nên báo cáo không khẳng định các eval này đỏ trên code cũ.

### Baseline khong do

- node _acceptance/ca-goi-model-khong-cho-ten-mien/rang/do.mjs E1: bo qua baseline: tep _acceptance/ca-goi-model-khong-cho-ten-mien/rang/do.mjs co o cay dang kiem nhung chua co o merge-base b77b045bff07cc8bd4db7aca0f788d3e1eed9d2d — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/ca-goi-model-khong-cho-ten-mien/rang/do.mjs E2: bo qua baseline: tep _acceptance/ca-goi-model-khong-cho-ten-mien/rang/do.mjs co o cay dang kiem nhung chua co o merge-base b77b045bff07cc8bd4db7aca0f788d3e1eed9d2d — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/ca-goi-model-khong-cho-ten-mien/rang/do.mjs E3: bo qua baseline: tep _acceptance/ca-goi-model-khong-cho-ten-mien/rang/do.mjs co o cay dang kiem nhung chua co o merge-base b77b045bff07cc8bd4db7aca0f788d3e1eed9d2d — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: E1, E2, E3 đạt; không eval nào hỏng. Trường verified_at chỉ ghi ngày vì kết quả máy không kèm giờ chạy.
