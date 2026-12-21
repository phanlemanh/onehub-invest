---
schema_version: 2
feature_slug: mot-cua-goi-model
verdict: REJECT
failed_evals: [E8]
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 3de14d70d3dfbbced94b9a35f765a30351e0fa9a
human_signoff:
---

# Evidence Report: mot-cua-goi-model

lệnh eval chạy với môi trường của phiên chấm — kho chưa khai feature_loop.eval_blank_env

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | test | PASS |
| E8 | AC-8 | script | FAIL |
| E9 | AC-9 | script | PASS |
| E10 | AC-10 | script | PASS |
| E11 | AC-6 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-mot-cua-goi-model-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: không có nguồn
  verified_at: 2026-12-20T22:47:46Z
  output: |
    ℹ duration_ms 211.782083

- eval: E2
  run_id: minted-mot-cua-goi-model-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: không có nguồn
  verified_at: 2026-12-20T22:47:46Z
  output: |
    ℹ duration_ms 328.125208

- eval: E3
  run_id: minted-mot-cua-goi-model-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: không có nguồn
  verified_at: 2026-12-20T22:47:46Z
  output: |
    ℹ duration_ms 216.370417

- eval: E4
  run_id: minted-mot-cua-goi-model-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: không có nguồn
  verified_at: 2026-12-20T22:47:46Z
  output: |
    ℹ duration_ms 225.371375

- eval: E5
  run_id: minted-mot-cua-goi-model-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: không có nguồn
  verified_at: 2026-12-20T22:47:46Z
  output: |
    ℹ duration_ms 44.090375

- eval: E6
  run_id: minted-mot-cua-goi-model-E6-r1
  exit_code: 0
  baseline: red
  verifier: không có nguồn
  verified_at: 2026-12-20T22:47:46Z
  output: |
    ℹ duration_ms 2735.334

- eval: E7
  run_id: minted-mot-cua-goi-model-E7-r1
  exit_code: 0
  baseline: red
  verifier: db/db-thu.sh
  verified_at: 2026-12-20T22:47:46Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

- eval: E8
  run_id: minted-mot-cua-goi-model-E8-r1
  exit_code: 1
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-20T22:47:46Z
  output: |
    llm lỗi gọi: 2/3 (dừng vì het-tien) · cửa đã chi 0.0001 USD
    llm lỗi gọi: 3/3 · cửa đã chi 0.0000 USD
    CUA THAT: may chu gia nhan 0 loi != 3
    CUA THAT: bench phai dem dung 1 loi (dau ra hong) tren 3
    dung-cay: {"ma":1,"dung":null,"lan":null}

- eval: E9
  run_id: minted-mot-cua-goi-model-E9-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/mot-cua-goi-model/probes/rao.mjs
  verified_at: 2026-12-20T22:47:46Z
  output: |
    rao: đạt

- eval: E10
  run_id: minted-mot-cua-goi-model-E10-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/mot-cua-goi-model/probes/so-truoc-sau.mjs
  verified_at: 2026-12-20T22:47:46Z
  output: |
    so-truoc-sau: đạt

- eval: E11
  run_id: minted-mot-cua-goi-model-E11-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-20T22:47:46Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-mot-cua-goi-model-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-20T22:47:46Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-mot-cua-goi-model-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-20T22:47:46Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-mot-cua-goi-model-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 1
  verified_at: 2026-12-20T22:47:46Z
  note: hai ca quá 120 giây (s03-len-cong SL1-AC-8, ty-le-listing-gop TL-AC-2/3/4/5), ca TL-AC-6 đỏ theo vì phụ thuộc ca trước; chưa gắn eval nào.

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-mot-cua-goi-model-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-20T22:47:46Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-mot-cua-goi-model-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-20T22:47:46Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-mot-cua-goi-model-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-20T22:47:46Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-mot-cua-goi-model-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-20T22:47:46Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-mot-cua-goi-model-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-20T22:47:46Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đã đo baseline đều red trên baseline (có phân biệt).

Baseline không đo:
- cd agent && node --import tsx --test --test-name-pattern 'BT9-E1 ' tests/cua-mot-loi.test.ts: bỏ qua baseline: tệp agent/tests/cua-mot-loi.test.ts có ở cây đang kiểm nhưng chưa có ở merge-base a88121cd3fe400d4c08f2b45d98ed7e09f7ea3f1 — eval mới, chạy trên code cũ không phân biệt gì
- cd agent && node --import tsx --test --test-name-pattern 'BT9-E2 |BT9-E5 ' tests/cua-mot-loi.test.ts: bỏ qua baseline: tệp agent/tests/cua-mot-loi.test.ts có ở cây đang kiểm nhưng chưa có ở merge-base a88121cd3fe400d4c08f2b45d98ed7e09f7ea3f1 — eval mới, chạy trên code cũ không phân biệt gì
- cd agent && node --import tsx --test --test-name-pattern 'BT9-E3 ' tests/cua-mot-loi.test.ts: bỏ qua baseline: tệp agent/tests/cua-mot-loi.test.ts có ở cây đang kiểm nhưng chưa có ở merge-base a88121cd3fe400d4c08f2b45d98ed7e09f7ea3f1 — eval mới, chạy trên code cũ không phân biệt gì
- cd agent && node --import tsx --test --test-name-pattern 'BT9-E4 |BT9-E6 ' tests/cua-mot-loi.test.ts: bỏ qua baseline: tệp agent/tests/cua-mot-loi.test.ts có ở cây đang kiểm nhưng chưa có ở merge-base a88121cd3fe400d4c08f2b45d98ed7e09f7ea3f1 — eval mới, chạy trên code cũ không phân biệt gì
- cd agent && node --import tsx --test --test-name-pattern 'BT9-E6 ' tests/cua-mot-loi.test.ts && cd ../pipeline && node --test lib/cua-agent.test.mjs: bỏ qua baseline: tệp agent/tests/cua-mot-loi.test.ts có ở cây đang kiểm nhưng chưa có ở merge-base a88121cd3fe400d4c08f2b45d98ed7e09f7ea3f1 — eval mới, chạy trên code cũ không phân biệt gì
- bash db/db-thu.sh oneinvest_suite_bt9 --chay-trong node _acceptance/mot-cua-goi-model/probes/bench-cua.mjs && cd app && node --import tsx --test tests/ops-nhan-theo-context.test.tsx: bỏ qua baseline: tệp _acceptance/mot-cua-goi-model/probes/bench-cua.mjs có ở cây đang kiểm nhưng chưa có ở merge-base a88121cd3fe400d4c08f2b45d98ed7e09f7ea3f1 — eval mới, chạy trên code cũ không phân biệt gì
- node _acceptance/mot-cua-goi-model/probes/rao.mjs --doi-chung: bỏ qua baseline: tệp _acceptance/mot-cua-goi-model/probes/rao.mjs có ở cây đang kiểm nhưng chưa có ở merge-base a88121cd3fe400d4c08f2b45d98ed7e09f7ea3f1 — eval mới, chạy trên code cũ không phân biệt gì
- node _acceptance/mot-cua-goi-model/probes/so-truoc-sau.mjs --kiem _acceptance/mot-cua-goi-model/evidence: bỏ qua baseline: tệp _acceptance/mot-cua-goi-model/probes/so-truoc-sau.mjs có ở cây đang kiểm nhưng chưa có ở merge-base a88121cd3fe400d4c08f2b45d98ed7e09f7ea3f1 — eval mới, chạy trên code cũ không phân biệt gì

## Variance

none — mọi eval nhiều lần chạy đều đồng đều (mọi eval chạy một lần, xác định).

## Iterations

Round 1: E8 failed — ca nối vòng với tiến trình cửa thật không đếm đúng lỗi (máy chủ giả nhận 0 lời thay vì 3, bench không đếm đúng 1 lỗi đầu ra hỏng trên 3). Lệnh suite app_ui cũng không xanh (hai ca quá 120 giây), chưa gắn eval nào. Returned to implementation.
