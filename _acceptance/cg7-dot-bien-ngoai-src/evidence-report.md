---
schema_version: 2
feature_slug: cg7-dot-bien-ngoai-src
verdict: REJECT
failed_evals: [E1, E3]
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 492a2e7597ddca8ecf07fe9728b9386628068182
human_signoff:
---

# Evidence Report: cg7-dot-bien-ngoai-src

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | FAIL |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | FAIL |

## Evidence

- eval: E1
  run_id: r1-l1-1-20261201104700
  exit_code: 1
  baseline: n-a
  verifier: config:executors.script.cg7b_khong_ghi_src
  verified_at: 2026-12-01T10:47:00Z
  output: |
    Probe khong-ghi-src.mjs: phần đối chứng d8cd6079d báo đường lạ 124, trong đó cg7-mut-* 13.
    Phần bản hiện tại bị LỆCH: sinh 54 đường lạ dưới app/src, app/tests (kỳ vọng 0).
    Các đường lạ gồm app/tests/.cgt-*/ban-*.tsx, app/tests/.shs-deals-*/ban-1.tsx,
    app/tests/.pas-dot-*/lay-anh-goc.ts, app/tests/.aso-cu-*.ts,
    app/src/app/api/v1/ops/source-groups/.route-cu-*.ts.
    Các tên này thuộc các test khác trong bộ app chạy cùng lúc (cgt, shs-deals, pas-dot, aso-cu), không mang tiền tố cg7-mut-*.

- eval: E2
  run_id: minted-cg7-dot-bien-ngoai-src-E2-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.test.cg7_app
  verified_at: 2026-12-01T10:47:00Z
  output: |
    Chạy tests/can-gia-tot-invest.test.tsx trên DB oneinvest_suite_cg7 với node --import tsx --test.
    Lệnh kết thúc sạch, thời lượng khoảng 8,2 giây.

- eval: E3
  run_id: minted-cg7-dot-bien-ngoai-src-E3-r1
  exit_code: 1
  baseline: red
  verifier: config:executors.suite.app_ui
  verified_at: 2026-12-01T10:47:00Z
  output: |
    app_ui: 1377 test, 1364 pass, 1 fail, 12 skipped.
    Ca đỏ duy nhất: DC-AC-1 thời gian thật (tests/dong-chay-cloud.test.tsx), 600 chạy 35,4 giây, vượt trần 30 giây.
    Ca này đo thời gian trên DB local trong lúc nhiều suite khác chạy nền.
    Log: .acceptance-runs/cg7-dot-bien-ngoai-src/s4-lenh-dai/r1-l3-1-20261201104700.log

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-cg7-dot-bien-ngoai-src-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-01T10:47:00Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-cg7-dot-bien-ngoai-src-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-01T10:47:00Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-cg7-dot-bien-ngoai-src-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-01T10:47:00Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-cg7-dot-bien-ngoai-src-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-01T10:47:00Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-cg7-dot-bien-ngoai-src-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-01T10:47:00Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-cg7-dot-bien-ngoai-src-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-01T10:47:00Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-cg7-dot-bien-ngoai-src-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-01T10:47:00Z

## Known limits

## Ngoài hợp đồng

## Analyst

Không có lệnh fail nào không gắn eval: hai lệnh fail đều gắn eval (probe khong-ghi-src.mjs gắn E1; suite app_ui gắn E3).

Eval không-phân-biệt: none — mọi eval feature đo được baseline đều red trên baseline (có phân biệt). E1 không đo baseline (xem dưới).

Baseline khong do
- node _acceptance/cg7-dot-bien-ngoai-src/probes/khong-ghi-src.mjs: bo qua baseline: tep _acceptance/cg7-dot-bien-ngoai-src/probes/khong-ghi-src.mjs co o cay dang kiem nhung chua co o merge-base d8cd6079df05c1dbe9e50a287398493a415bf48c — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval nhiều lần chạy đều đồng nhất (mọi eval chạy 1 lần, tất định). Ghi chú: E3 đỏ do một ca đo thời gian (DC-AC-1) vượt trần 30 giây, có dấu hiệu nhạy tải máy, chưa xác nhận là flaky vì chỉ chạy một lần.

## Iterations

Round 1: E1, E3 failed — E1: probe đếm 54 đường lạ dưới app/src và app/tests ở bản hiện tại, lẫn tệp tạm của các test khác chạy cùng lúc; E3: ca DC-AC-1 thời gian thật vượt trần (35,4 giây so với 30 giây) trong bộ app_ui. Returned to implementation.
