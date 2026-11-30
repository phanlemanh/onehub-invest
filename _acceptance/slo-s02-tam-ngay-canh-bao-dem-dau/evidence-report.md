---
schema_version: 2
feature_slug: slo-s02-tam-ngay-canh-bao-dem-dau
verdict: BLOCKED
failed_evals: []
reason: "Lệnh `node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'` chạy trong worktree /Users/manhphan/dev/onehub-invest/.claude/worktrees/slo-s02-tam-ngay. Tool chuyển lệnh sang nền sau 600s (task bv3bwkf33). Sau khoảng 30 phút theo dõi, file output vẫn chưa có dòng kết thúc __EXIT=, và evals.yaml chưa có cờ long_running đủ để gia hạn. Đây là quá thời gian chờ, không phải kết quả đạt hay hỏng. Cách xử lý: chạy lại với thời gian chờ dài hơn hoặc khai long_running, không phải sửa mã."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: cc28872df657d75aca5676d10530bfdb7a9f8c1a
human_signoff:
---

# Evidence Report: slo-s02-tam-ngay-canh-bao-dem-dau

Round 2. Tất cả eval máy (E1–E8, E10) đạt; E9 là judgment, hội đồng đề xuất PASS, chờ người chốt. Verdict BLOCKED vì lệnh suite `pipeline_that` không kết thúc trong thời gian chờ.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | test | PASS |
| E8 | AC-8 | script | PASS |
| E9 | AC-9 | judgment | đề xuất PASS (chờ người chốt) |
| E10 | AC-10 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-slo-s02-tam-ngay-canh-bao-dem-dau-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.nk_db
  verified_at: 2026-11-30T00:21:10Z
  output: |
    lệnh: bash db/db-thu.sh oneinvest_suite_nk --chay node --test --test-concurrency=1 scripts/so-nguon-kho.test.mjs scripts/check-freshness.test.mjs scripts/freshness-parity.test.mjs
    ℹ duration_ms 5622.635709
    __EXIT=0

- eval: E2
  run_id: minted-slo-s02-tam-ngay-canh-bao-dem-dau-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.nk_db
  verified_at: 2026-11-30T00:21:10Z
  output: |
    cùng lệnh nk_db với E1 (một lần chạy phủ E1–E7, E10)
    __EXIT=0

- eval: E3
  run_id: minted-slo-s02-tam-ngay-canh-bao-dem-dau-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.nk_db
  verified_at: 2026-11-30T00:21:10Z
  output: |
    cùng lệnh nk_db với E1
    __EXIT=0

- eval: E4
  run_id: minted-slo-s02-tam-ngay-canh-bao-dem-dau-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.nk_db
  verified_at: 2026-11-30T00:21:10Z
  output: |
    cùng lệnh nk_db với E1
    __EXIT=0

- eval: E5
  run_id: minted-slo-s02-tam-ngay-canh-bao-dem-dau-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.nk_db
  verified_at: 2026-11-30T00:21:10Z
  output: |
    cùng lệnh nk_db với E1
    __EXIT=0

- eval: E6
  run_id: minted-slo-s02-tam-ngay-canh-bao-dem-dau-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.nk_db
  verified_at: 2026-11-30T00:21:10Z
  output: |
    cùng lệnh nk_db với E1
    __EXIT=0

- eval: E7
  run_id: minted-slo-s02-tam-ngay-canh-bao-dem-dau-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.nk_db
  verified_at: 2026-11-30T00:21:10Z
  output: |
    cùng lệnh nk_db với E1
    __EXIT=0

- eval: E8
  run_id: minted-slo-s02-tam-ngay-canh-bao-dem-dau-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht48_may_thu
  verified_at: 2026-11-30T00:21:10Z
  output: |
    lệnh: bash db/db-thu.sh oneinvest_suite_ht48 --chay node _acceptance/slo-s02-tam-ngay-canh-bao-dem-dau/probes/may-thu.mjs
    DB-CHUNG khong doi
    __EXIT=0

- eval: E10
  run_id: minted-slo-s02-tam-ngay-canh-bao-dem-dau-E10-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.nk_db
  verified_at: 2026-11-30T00:21:10Z
  output: |
    cùng lệnh nk_db với E1
    __EXIT=0

### Judgment

- eval: E9
  judged_by: hội đồng ba góc nhìn (fresh context)
  proposal: PASS
  rationale: |
    - domain-correctness: PASS — ba tệp nói rõ S02 có hai ngưỡng: nhịp 24 giờ đo thị trường mới nhất cộng 12 giờ ân hạn (quá 36 giờ là «lỡ nhịp»), SLO 8 ngày đo thị trường cũ nhất; `slo_hours` trống nghĩa là SLO bằng nhịp. Tìm "35", "840", "≤ 35" không ra câu nào còn nói S02 ≤ 35 ngày.
    - operational-feasibility: PASS — ba tệp nói rõ hai ngưỡng như trên và ý `slo_hours` trống. Tìm "35 ngày", "35 ngay", "S02 ≤" không ra kết quả.
    - spec-alignment: PASS — ba tệp nêu hai ngưỡng (nhịp 24 giờ + ân hạn 12 giờ; SLO 8 ngày = 192 giờ) và ý `slo_hours` trống. Tìm "35 ngày", "≤ 35" không ra kết quả.
  human_override:  # chi nguoi ghi

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-slo-s02-tam-ngay-canh-bao-dem-dau-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-11-30T00:21:10Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-slo-s02-tam-ngay-canh-bao-dem-dau-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-11-30T00:21:10Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: b36npv718
  exit_code: 1
  verified_at: 2026-11-30T00:21:10Z
  ghi chú: 1323 đạt, 1 hỏng, 9 bỏ qua trên 1333 test. Test hỏng là E4b đối chiếu DB máy thu (app/tests/tin-rao-doi-chieu.test.tsx:78), vn-hcmc rent_lt: total 56861 so với đếm độc lập 56862 (lệch một dòng, số đếm DB máy thu đang đổi). Lệnh này không gắn eval nào của hợp đồng.

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-slo-s02-tam-ngay-canh-bao-dem-dau-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-11-30T00:21:10Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-slo-s02-tam-ngay-canh-bao-dem-dau-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-11-30T00:21:10Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-slo-s02-tam-ngay-canh-bao-dem-dau-SUITE-test_that-r2
  exit_code: 1
  verified_at: 2026-11-30T00:21:10Z
  ghi chú: không có mã thoát thật; lệnh chưa kết thúc sau khoảng 30 phút, chưa có dòng __EXIT=. Đây là chờ quá hạn (BLOCKED), không phải kết quả đạt hay hỏng.

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-slo-s02-tam-ngay-canh-bao-dem-dau-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-11-30T00:21:10Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-slo-s02-tam-ngay-canh-bao-dem-dau-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-11-30T00:21:10Z

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round 1 — baseline khong do lai round nay. Mọi eval ghi `baseline: n-a`. Không có eval không-phân-biệt cần liệt kê. Lệnh suite xanh là regression-guard bình thường.

## Variance

none — mọi eval chạy một lần, deterministic, không có phương sai.

## Iterations

Round 1: E1–E7, E10 hỏng trên Mac mini (commit 6a534adc8) — cùng nguyên nhân là bản chép máy thu và lỗi con ở CLI; đã sửa ở cc28872df (NK-AC-1 bỏ so đúng hai cột tầng A, AC-10 ghim lỗi con). Returned to implementation.
Round 2: E1–E8, E10 đạt; E9 đề xuất PASS chờ người; suite `pipeline_that` chưa kết thúc sau khoảng 30 phút nên BLOCKED. Ngoài ra suite `app_ui` hỏng ở E4b đối chiếu DB máy thu (lệch một dòng), không gắn eval nào. Cần chạy lại `pipeline_that` với thời gian chờ dài hơn rồi xem lại `app_ui`.
