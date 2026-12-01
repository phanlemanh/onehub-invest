---
schema_version: 2
feature_slug: slo-s02-tam-ngay-canh-bao-dem-dau
verdict: REJECT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 3fc6e006e97abb2dee6863f9b61701231fa771b2
human_signoff:
---

# Evidence Report: slo-s02-tam-ngay-canh-bao-dem-dau

Round 3. Không eval nào gắn AC đỏ, nhưng một lệnh suite không gắn eval (`app_ui`, chạy `cd app && npm test`) thoát khác 0 nên verdict là REJECT. Lệnh này chạy ca kiểm lược đồ `source_registry`: danh sách cột thực tế có 29 cột, danh sách kỳ vọng có 28 cột (lệch một cột).

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS (carry-forward r2) |
| E2 | AC-2 | test | PASS (carry-forward r2) |
| E3 | AC-3 | test | PASS (carry-forward r2) |
| E4 | AC-4 | test | PASS (carry-forward r2) |
| E5 | AC-5 | test | PASS (carry-forward r2) |
| E6 | AC-6 | test | PASS (carry-forward r2) |
| E7 | AC-7 | test | PASS (carry-forward r2) |
| E8 | AC-8 | script | PASS (carry-forward r2) |
| E10 | AC-10 | test | PASS (carry-forward r2) |
| E11 | AC-1 | test | PASS |
| E9 | AC-9 | judgment | PASS (đề xuất của hội đồng, chờ người) |

## Evidence

- eval: E11
  run_id: minted-slo-s02-tam-ngay-canh-bao-dem-dau-E11-r3
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-01T05:26:14Z
  output: |
    ℹ duration_ms 3765648.283292

- eval: E1
  run_id: minted-slo-s02-tam-ngay-canh-bao-dem-dau-E1-r2
  exit_code: 0
  verifier: config:executors.test.nk_db
  verified_at: 2026-11-30T00:21:10Z
  carried_from_round: 2
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval

- eval: E2
  run_id: minted-slo-s02-tam-ngay-canh-bao-dem-dau-E2-r2
  exit_code: 0
  verifier: config:executors.test.nk_db
  verified_at: 2026-11-30T00:21:10Z
  carried_from_round: 2
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval

- eval: E3
  run_id: minted-slo-s02-tam-ngay-canh-bao-dem-dau-E3-r2
  exit_code: 0
  verifier: config:executors.test.nk_db
  verified_at: 2026-11-30T00:21:10Z
  carried_from_round: 2
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval

- eval: E4
  run_id: minted-slo-s02-tam-ngay-canh-bao-dem-dau-E4-r2
  exit_code: 0
  verifier: config:executors.test.nk_db
  verified_at: 2026-11-30T00:21:10Z
  carried_from_round: 2
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval

- eval: E5
  run_id: minted-slo-s02-tam-ngay-canh-bao-dem-dau-E5-r2
  exit_code: 0
  verifier: config:executors.test.nk_db
  verified_at: 2026-11-30T00:21:10Z
  carried_from_round: 2
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval

- eval: E6
  run_id: minted-slo-s02-tam-ngay-canh-bao-dem-dau-E6-r2
  exit_code: 0
  verifier: config:executors.test.nk_db
  verified_at: 2026-11-30T00:21:10Z
  carried_from_round: 2
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval

- eval: E7
  run_id: minted-slo-s02-tam-ngay-canh-bao-dem-dau-E7-r2
  exit_code: 0
  verifier: config:executors.test.nk_db
  verified_at: 2026-11-30T00:21:10Z
  carried_from_round: 2
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval

- eval: E8
  run_id: minted-slo-s02-tam-ngay-canh-bao-dem-dau-E8-r2
  exit_code: 0
  verifier: config:executors.script.ht48_may_thu
  verified_at: 2026-11-30T00:21:10Z
  carried_from_round: 2
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval

- eval: E10
  run_id: minted-slo-s02-tam-ngay-canh-bao-dem-dau-E10-r2
  exit_code: 0
  verifier: config:executors.test.nk_db
  verified_at: 2026-11-30T00:21:10Z
  carried_from_round: 2
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval

- eval: E9
  judged_by: judge panel (fresh context, ba lăng kính)
  verdict: PASS
  rationale: Cả ba tệp nêu hai ngưỡng S02 (nhịp 24 giờ đo thị trường mới nhất cộng 12 giờ ân hạn, SLO 8 ngày đo thị trường cũ nhất) và nói slo_hours để trống nghĩa là SLO bằng nhịp; không còn câu nào nói S02 ≤ 35 ngày.
  panel_votes:
    - domain-correctness: PASS — ba tệp nêu hai ngưỡng S02; tìm các dạng "35 ngày", "35 days", "35d", "≤ 35", "840" không ra kết quả.
    - operational-feasibility: PASS — check-freshness.mjs dòng 10-21, CONTEXT.md dòng 730, SKILL.md dòng 14-18 nêu đủ; các «≤ N ngày» còn lại thuộc S01, S03, S08, S10, S11.
    - spec-alignment: PASS — ba tệp nêu nhịp 36 giờ và SLO 192 giờ, và nói slo_hours để trống nghĩa là SLO bằng nhịp.
  human_override:  # chi nguoi ghi

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-slo-s02-tam-ngay-canh-bao-dem-dau-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 0
  verified_at: 2026-12-01T05:26:14Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-slo-s02-tam-ngay-canh-bao-dem-dau-SUITE-lint-r3
  exit_code: 0
  verified_at: 2026-12-01T05:26:14Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-slo-s02-tam-ngay-canh-bao-dem-dau-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r3
  exit_code: 1
  verified_at: 2026-12-01T05:26:14Z
  note: lệnh này không gắn eval nào; ca kiểm lược đồ source_registry đỏ vì danh sách cột thực tế dài hơn danh sách kỳ vọng một cột (29 so với 28); hàm, trigger, ràng buộc và số dòng audit đầu khớp nhau.

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-slo-s02-tam-ngay-canh-bao-dem-dau-SUITE-test_a-r3
  exit_code: 0
  verified_at: 2026-12-01T05:26:14Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-slo-s02-tam-ngay-canh-bao-dem-dau-SUITE-test_b-r3
  exit_code: 0
  verified_at: 2026-12-01T05:26:14Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-slo-s02-tam-ngay-canh-bao-dem-dau-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-12-01T05:26:14Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-slo-s02-tam-ngay-canh-bao-dem-dau-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2026-12-01T05:26:14Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — moi eval feature deu red tren baseline (co phan biet)

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: xem lịch sử vòng trước.
Round 2: các eval E1-E8, E10 chạy và đạt; được mang sang vòng 3.
Round 3: lệnh suite `app_ui` (không gắn eval) đỏ ở ca kiểm lược đồ source_registry (29 cột thực tế so với 28 cột kỳ vọng). Trả về cho phần triển khai.

