---
schema_version: 2
feature_slug: ca-thu-chia-tran-khong-giet-phien-khac
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 5c847c03133d14b0adbc906350d61922a9141646
human_signoff: Mạnh 2026-12-25
---

# Evidence Report: ca-thu-chia-tran-khong-giet-phien-khac

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-ca-thu-chia-tran-khong-giet-phien-khac-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ca-thu-chia-tran-khong-giet-phien-khac/rang/do.mjs
  verified_at: 2026-12-25T04:28:42Z
  output: |
    ĐẠT

    __EXIT=0

- eval: E2
  run_id: minted-ca-thu-chia-tran-khong-giet-phien-khac-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ca-thu-chia-tran-khong-giet-phien-khac/rang/do.mjs
  verified_at: 2026-12-25T04:28:42Z
  output: |
    ĐẠT

    __EXIT=0

- eval: E3
  run_id: minted-ca-thu-chia-tran-khong-giet-phien-khac-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ca-thu-chia-tran-khong-giet-phien-khac/rang/do.mjs
  verified_at: 2026-12-25T04:28:42Z
  output: |
    ĐẠT

    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-ca-thu-chia-tran-khong-giet-phien-khac-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-25T04:28:42Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-ca-thu-chia-tran-khong-giet-phien-khac-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-25T04:28:42Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-ca-thu-chia-tran-khong-giet-phien-khac-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-25T04:28:42Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-ca-thu-chia-tran-khong-giet-phien-khac-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-25T04:28:42Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-ca-thu-chia-tran-khong-giet-phien-khac-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-25T04:28:42Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-ca-thu-chia-tran-khong-giet-phien-khac-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-25T04:28:42Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-ca-thu-chia-tran-khong-giet-phien-khac-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-25T04:28:42Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-ca-thu-chia-tran-khong-giet-phien-khac-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-25T04:28:42Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-ca-thu-chia-tran-khong-giet-phien-khac-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-25T04:28:42Z

## Known limits

## Ngoài hợp đồng

- Hồ sơ mới chưa có hàng HT101 trong docs/plan/lo-trinh.json, nên bước kiểm trước gộp được báo là đang chặn. Đề xuất của bộ soát: known-limits. Chi tiết ở review-findings.md; người quyết ở Gate 2.

## Analyst

none — không eval nào được ghi là xanh trên cả hai phía. Baseline của cả E1, E2, E3 là n-a, nên lượt này không đo được chiều đỏ của eval trên merge-base. Phép so với bản cũ của tệp test nằm trong chính do.mjs (xem expected ở evals.yaml).

verified_at chỉ ghi ngày: lượt chấm không chuyển xuống giờ chạy.

Khối lệnh suite chỉ ghi mã thoát; phần đuôi đầu ra được chuyển xuống không cho biết từng suite đã chạy thật hay tự bỏ qua qua suite-neu-doi.

### Baseline khong do

- node _acceptance/ca-thu-chia-tran-khong-giet-phien-khac/rang/do.mjs E1: bo qua baseline: tep _acceptance/ca-thu-chia-tran-khong-giet-phien-khac/rang/do.mjs co o cay dang kiem nhung chua co o merge-base 275b1da20dd1666bf35e34bbfa1bb950b38415c1 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/ca-thu-chia-tran-khong-giet-phien-khac/rang/do.mjs E2: bo qua baseline: tep _acceptance/ca-thu-chia-tran-khong-giet-phien-khac/rang/do.mjs co o cay dang kiem nhung chua co o merge-base 275b1da20dd1666bf35e34bbfa1bb950b38415c1 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/ca-thu-chia-tran-khong-giet-phien-khac/rang/do.mjs E3: bo qua baseline: tep _acceptance/ca-thu-chia-tran-khong-giet-phien-khac/rang/do.mjs co o cay dang kiem nhung chua co o merge-base 275b1da20dd1666bf35e34bbfa1bb950b38415c1 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: E1, E2, E3 và các lệnh suite đều đạt.
