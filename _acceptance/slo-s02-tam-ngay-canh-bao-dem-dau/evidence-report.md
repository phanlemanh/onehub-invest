---
schema_version: 2
feature_slug: slo-s02-tam-ngay-canh-bao-dem-dau
verdict: REJECT
failed_evals: ["E1","E2","E3","E4","E5","E6","E7","E10"]
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 5bf5a3112b04d48c6de9f69e3553726b5a190bbd
human_signoff:
---

# Evidence Report: slo-s02-tam-ngay-canh-bao-dem-dau

Round 1. Tám eval E1–E7 và E10 cùng chạy chung một lệnh `nk_db` và lệnh đó đỏ, nên cả tám đều bị tính là rớt. E8 xanh. E9 là judgment, hội đồng đề xuất PASS, chưa có người chốt.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | FAIL |
| E2 | AC-2 | test | FAIL |
| E3 | AC-3 | test | FAIL |
| E4 | AC-4 | test | FAIL |
| E5 | AC-5 | test | FAIL |
| E6 | AC-6 | test | FAIL |
| E7 | AC-7 | test | FAIL |
| E8 | AC-8 | script | PASS |
| E9 | AC-9 | judgment | PASS (đề xuất, chờ người) |
| E10 | AC-10 | test | FAIL |

## Evidence

Lệnh chung của E1, E2, E3, E4, E5, E6, E7, E10: `bash db/db-thu.sh oneinvest_suite_nk --chay node --test --test-concurrency=1 scripts/so-nguon-kho.test.mjs scripts/check-freshness.test.mjs scripts/freshness-parity.test.mjs`. Lệnh chạy một lần, đỏ, không có biến thiên. Ca đỏ nằm ở `scripts/so-nguon-kho.test.mjs` (dòng 134 và 184): bảng mong đợi báo lệch ở S09 và S17 (`real_name`, `source_ids`), ngoài S06 `cadence_hours` là ca chủ ý. Các ca HT48 trong hai tệp còn lại không có dòng kết quả riêng trong phần đuôi đầu ra đã lưu, nên chưa tách được eval nào đỏ vì lỗi của chính nó.

- eval: E1
  run_id: minted-slo-s02-tam-ngay-canh-bao-dem-dau-E1-r1
  baseline: red
  verifier: config:executors.test.nk_db
  verified_at: 2026-11-29T21:12:53Z
  output: |
    Lệnh chung đỏ. so-nguon-kho.test.mjs: S09 và S17 real_name, source_ids lệch bảng mong đợi.

- eval: E2
  run_id: minted-slo-s02-tam-ngay-canh-bao-dem-dau-E2-r1
  baseline: red
  verifier: config:executors.test.nk_db
  verified_at: 2026-11-29T21:12:53Z
  output: |
    Lệnh chung đỏ. so-nguon-kho.test.mjs: S09 và S17 real_name, source_ids lệch bảng mong đợi.

- eval: E3
  run_id: minted-slo-s02-tam-ngay-canh-bao-dem-dau-E3-r1
  baseline: red
  verifier: config:executors.test.nk_db
  verified_at: 2026-11-29T21:12:53Z
  output: |
    Lệnh chung đỏ. so-nguon-kho.test.mjs: S09 và S17 real_name, source_ids lệch bảng mong đợi.

- eval: E4
  run_id: minted-slo-s02-tam-ngay-canh-bao-dem-dau-E4-r1
  baseline: red
  verifier: config:executors.test.nk_db
  verified_at: 2026-11-29T21:12:53Z
  output: |
    Lệnh chung đỏ. so-nguon-kho.test.mjs: S09 và S17 real_name, source_ids lệch bảng mong đợi.

- eval: E5
  run_id: minted-slo-s02-tam-ngay-canh-bao-dem-dau-E5-r1
  baseline: red
  verifier: config:executors.test.nk_db
  verified_at: 2026-11-29T21:12:53Z
  output: |
    Lệnh chung đỏ. so-nguon-kho.test.mjs: S09 và S17 real_name, source_ids lệch bảng mong đợi.

- eval: E6
  run_id: minted-slo-s02-tam-ngay-canh-bao-dem-dau-E6-r1
  baseline: red
  verifier: config:executors.test.nk_db
  verified_at: 2026-11-29T21:12:53Z
  output: |
    Lệnh chung đỏ. so-nguon-kho.test.mjs: S09 và S17 real_name, source_ids lệch bảng mong đợi.

- eval: E7
  run_id: minted-slo-s02-tam-ngay-canh-bao-dem-dau-E7-r1
  baseline: red
  verifier: config:executors.test.nk_db
  verified_at: 2026-11-29T21:12:53Z
  output: |
    Lệnh chung đỏ. so-nguon-kho.test.mjs: S09 và S17 real_name, source_ids lệch bảng mong đợi.

- eval: E10
  run_id: minted-slo-s02-tam-ngay-canh-bao-dem-dau-E10-r1
  baseline: red
  verifier: config:executors.test.nk_db
  verified_at: 2026-11-29T21:12:53Z
  output: |
    Lệnh chung đỏ. so-nguon-kho.test.mjs: S09 và S17 real_name, source_ids lệch bảng mong đợi.

- eval: E8
  run_id: minted-slo-s02-tam-ngay-canh-bao-dem-dau-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht48_may_thu
  verified_at: 2026-11-29T21:12:53Z
  output: |
    DB-CHUNG khong doi

### Judgment

- eval: E9
  judged_by: hội đồng ba lens (fresh context)
  panel_votes:
    - domain-correctness: PASS — Cả ba tệp nêu hai ngưỡng S02: nhịp 24 giờ đo thị trường mới nhất cộng 12 giờ ân hạn (quá 36 giờ là lỡ nhịp), và SLO 8 ngày (192 giờ) đo thị trường cũ nhất; `slo_hours` để trống nghĩa là SLO bằng nhịp. Số 35 còn lại trong CONTEXT.md là ngưỡng giá 35% của Tin cần xác minh, không liên quan S02.
    - operational-feasibility: PASS — Cả ba tệp nêu hai ngưỡng S02 và nói `slo_hours` để trống là SLO bằng nhịp. Tìm «35 ngày», «35d», «≤ 35» thì không ra câu nào trong ba tệp.
    - spec-alignment: PASS — Cả ba tệp nêu hai ngưỡng S02 và nói `slo_hours` để trống là SLO bằng nhịp, mọi mã trừ S02. Không còn câu nào nói S02 ≤ 35 ngày.
  verdict: PASS (đề xuất)
  human_override:  # chi nguoi ghi

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-slo-s02-tam-ngay-canh-bao-dem-dau-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-11-29T21:12:53Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-slo-s02-tam-ngay-canh-bao-dem-dau-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-11-29T21:12:53Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-slo-s02-tam-ngay-canh-bao-dem-dau-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-11-29T21:12:53Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-slo-s02-tam-ngay-canh-bao-dem-dau-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-11-29T21:12:53Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-slo-s02-tam-ngay-canh-bao-dem-dau-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-11-29T21:12:53Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-slo-s02-tam-ngay-canh-bao-dem-dau-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-11-29T21:12:53Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-slo-s02-tam-ngay-canh-bao-dem-dau-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-11-29T21:12:53Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-slo-s02-tam-ngay-canh-bao-dem-dau-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-11-29T21:12:53Z

Lệnh fail không gắn eval: không có. Lệnh duy nhất đỏ là lệnh nk_db nêu ở trên, đã gắn cho tám eval.

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature deu red tren baseline (co phan biet), trừ E8 không đo được baseline.

Baseline khong do
- bash db/db-thu.sh oneinvest_suite_ht48 --chay node _acceptance/slo-s02-tam-ngay-canh-bao-dem-dau/probes/may-thu.mjs: bo qua baseline: tep _acceptance/slo-s02-tam-ngay-canh-bao-dem-dau/probes/may-thu.mjs co o cay dang kiem nhung chua co o merge-base 7656c31d2b0d3166dae7d859afd25d35e1a49358 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval nhiều lần chạy đều đồng đều (mọi eval chạy một lần, tất định)

## Iterations

Round 1: E1, E2, E3, E4, E5, E6, E7, E10 failed — lệnh nk_db chung đỏ vì so-nguon-kho.test.mjs báo bảng mong đợi lệch ở S09 và S17 (real_name, source_ids). Returned to implementation.
