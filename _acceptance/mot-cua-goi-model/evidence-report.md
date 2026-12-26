---
schema_version: 2
feature_slug: mot-cua-goi-model
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: b7c4d337092b45dc1822f2e226d3e1e622228de7
human_signoff: Mạnh 2026-12-21
---

# Evidence Report: mot-cua-goi-model

lệnh eval chạy với môi trường của phiên chấm — kho chưa khai feature_loop.eval_blank_env

Mục trong hợp đồng còn mở (AC-10, bộ soát so-truoc-sau) đã được người định đoạt ở Cổng Bằng chứng 2026-12-21: nhận làm hạn chế đã biết (Treo-11, `decisions.jsonl`).

Vòng 2. Mọi eval máy đều xanh; máy trả PENDING-JUDGMENT vì phát hiện AC-10 ấy, người nâng lên PASS khi ký. Chi tiết ở review-findings.md. Không có mục judgment nào.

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
| E9 | AC-9 | script | PASS |
| E10 | AC-10 | script | PASS |
| E11 | AC-6 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-mot-cua-goi-model-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.bt9_e1
  verified_at: 2026-12-21T02:37:06Z
  output: |
    cd agent && node --import tsx --test --test-name-pattern 'BT9-E1 ' tests/cua-mot-loi.test.ts
    ℹ duration_ms 307.941125

- eval: E2
  run_id: minted-mot-cua-goi-model-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.bt9_e2
  verified_at: 2026-12-21T02:37:06Z
  output: |
    cd agent && node --import tsx --test --test-name-pattern 'BT9-E2 |BT9-E5 ' tests/cua-mot-loi.test.ts
    ℹ duration_ms 330.545583

- eval: E3
  run_id: minted-mot-cua-goi-model-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.bt9_e3
  verified_at: 2026-12-21T02:37:06Z
  output: |
    cd agent && node --import tsx --test --test-name-pattern 'BT9-E3 ' tests/cua-mot-loi.test.ts
    ℹ duration_ms 269.572167

- eval: E4
  run_id: minted-mot-cua-goi-model-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.bt9_e4
  verified_at: 2026-12-21T02:37:06Z
  output: |
    cd agent && node --import tsx --test --test-name-pattern 'BT9-E4 |BT9-E6 ' tests/cua-mot-loi.test.ts
    ℹ duration_ms 255.029875

- eval: E5
  run_id: minted-mot-cua-goi-model-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.bt9_e5
  verified_at: 2026-12-21T02:37:06Z
  output: |
    cd agent && node --import tsx --test --test-name-pattern 'BT9-E6 ' tests/cua-mot-loi.test.ts && cd ../pipeline && node --test lib/cua-agent.test.mjs
    ℹ duration_ms 47.828292

- eval: E6
  run_id: minted-mot-cua-goi-model-E6-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.test.bt9_e6
  verified_at: 2026-12-21T02:37:06Z
  output: |
    cd pipeline && node --test scripts/label-nhap-ghep-dang.test.mjs scripts/goi-thang-anthropic.test.mjs scripts/tap-nhan-hai-khu.test.mjs
    ℹ duration_ms 2893.112458

- eval: E7
  run_id: minted-mot-cua-goi-model-E7-r2
  exit_code: 0
  baseline: red
  verifier: db/db-thu.sh
  verified_at: 2026-12-21T02:37:06Z
  output: |
    bash db/db-thu.sh oneinvest_suite_bt9 --chay-trong node --test pipeline/scripts/label-nhap-ghep-ai-calls.itest.mjs
    may-phu-xuat-xu: M5-4 phu-4

- eval: E8
  run_id: minted-mot-cua-goi-model-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-21T02:37:06Z
  output: |
    bash db/db-thu.sh oneinvest_suite_bt9 --chay-trong node _acceptance/mot-cua-goi-model/probes/bench-cua.mjs && cd app && node --import tsx --test --test-name-pattern 'ON12-AC-4 ' tests/ops-nhan-theo-context.test.tsx
    may-phu-xuat-xu: M5-4 phu-4

- eval: E9
  run_id: minted-mot-cua-goi-model-E9-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/mot-cua-goi-model/probes/rao.mjs
  verified_at: 2026-12-21T02:37:06Z
  output: |
    node _acceptance/mot-cua-goi-model/probes/rao.mjs --doi-chung
    rao: đạt

- eval: E10
  run_id: minted-mot-cua-goi-model-E10-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/mot-cua-goi-model/probes/so-truoc-sau.mjs
  verified_at: 2026-12-21T02:37:06Z
  output: |
    node _acceptance/mot-cua-goi-model/probes/so-truoc-sau.mjs --kiem _acceptance/mot-cua-goi-model/evidence
    so-truoc-sau: đạt

- eval: E11
  run_id: minted-mot-cua-goi-model-E11-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-21T02:37:06Z
  output: |
    node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
    may-phu-xuat-xu: M5-4 phu-4

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-mot-cua-goi-model-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-21T02:37:06Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-mot-cua-goi-model-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-21T02:37:06Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-mot-cua-goi-model-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-21T02:37:06Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-mot-cua-goi-model-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-21T02:37:06Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-mot-cua-goi-model-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-21T02:37:06Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-mot-cua-goi-model-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-21T02:37:06Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-mot-cua-goi-model-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-21T02:37:06Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-mot-cua-goi-model-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2026-12-21T02:37:06Z

## Known limits

Năm eval của hai hồ sơ đã ký bị vòng này thay, chép từ mục «Hạn chế đã biết» của hợp đồng (lý do từng ô ở đó):

- va-nhap-ghep-luu-dang-tra-loi: E8 (lệnh sẽ đỏ ở lần ghim lại kế), E4, E4b, E1 (lệnh vẫn xanh, lời mô tả đã cũ)
- goi-thang-anthropic: E8 (lệnh vẫn xanh, lời mô tả đã cũ)

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đo được baseline (E6, E7, E11) đều red trên baseline (có phân biệt).

Baseline khong do:
- cd agent && node --import tsx --test --test-name-pattern 'BT9-E1 ' tests/cua-mot-loi.test.ts: bo qua baseline: tep agent/tests/cua-mot-loi.test.ts co o cay dang kiem nhung chua co o merge-base a88121cd3fe400d4c08f2b45d98ed7e09f7ea3f1 — eval moi, chay tren code cu khong phan biet gi
- cd agent && node --import tsx --test --test-name-pattern 'BT9-E2 |BT9-E5 ' tests/cua-mot-loi.test.ts: bo qua baseline: tep agent/tests/cua-mot-loi.test.ts co o cay dang kiem nhung chua co o merge-base a88121cd3fe400d4c08f2b45d98ed7e09f7ea3f1 — eval moi, chay tren code cu khong phan biet gi
- cd agent && node --import tsx --test --test-name-pattern 'BT9-E3 ' tests/cua-mot-loi.test.ts: bo qua baseline: tep agent/tests/cua-mot-loi.test.ts co o cay dang kiem nhung chua co o merge-base a88121cd3fe400d4c08f2b45d98ed7e09f7ea3f1 — eval moi, chay tren code cu khong phan biet gi
- cd agent && node --import tsx --test --test-name-pattern 'BT9-E4 |BT9-E6 ' tests/cua-mot-loi.test.ts: bo qua baseline: tep agent/tests/cua-mot-loi.test.ts co o cay dang kiem nhung chua co o merge-base a88121cd3fe400d4c08f2b45d98ed7e09f7ea3f1 — eval moi, chay tren code cu khong phan biet gi
- cd agent && node --import tsx --test --test-name-pattern 'BT9-E6 ' tests/cua-mot-loi.test.ts && cd ../pipeline && node --test lib/cua-agent.test.mjs: bo qua baseline: tep agent/tests/cua-mot-loi.test.ts co o cay dang kiem nhung chua co o merge-base a88121cd3fe400d4c08f2b45d98ed7e09f7ea3f1 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_bt9 --chay-trong node _acceptance/mot-cua-goi-model/probes/bench-cua.mjs && cd app && node --import tsx --test --test-name-pattern 'ON12-AC-4 ' tests/ops-nhan-theo-context.test.tsx: bo qua baseline: tep _acceptance/mot-cua-goi-model/probes/bench-cua.mjs co o cay dang kiem nhung chua co o merge-base a88121cd3fe400d4c08f2b45d98ed7e09f7ea3f1 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/mot-cua-goi-model/probes/rao.mjs --doi-chung: bo qua baseline: tep _acceptance/mot-cua-goi-model/probes/rao.mjs co o cay dang kiem nhung chua co o merge-base a88121cd3fe400d4c08f2b45d98ed7e09f7ea3f1 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/mot-cua-goi-model/probes/so-truoc-sau.mjs --kiem _acceptance/mot-cua-goi-model/evidence: bo qua baseline: tep _acceptance/mot-cua-goi-model/probes/so-truoc-sau.mjs co o cay dang kiem nhung chua co o merge-base a88121cd3fe400d4c08f2b45d98ed7e09f7ea3f1 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval chạy một lần, xác định, không có phương sai.

## Iterations

Round 1: có phát hiện trong và ngoài hợp đồng, trả về triển khai (xem review-findings.md vòng 1).
Round 2: toàn bộ eval máy xanh; còn một phát hiện trong hợp đồng ở AC-10 (bộ soát so-truoc-sau không so mã bản sau với cây đang chấm) và các mục ngoài hợp đồng chờ người quyết. Verdict PENDING-JUDGMENT.

### Re-pin lần 1 — 2026-12-21, do sua chuoi ket noi gia trong test, gop main 2d8328f73, noi tran SLT-DC-10 da duyet
run_id: repin-20261221T065848Z-91949
sha: ac39933204b2b9eb51fe998e014698659b17e009 · suites: 9 lệnh exit 0 · evals: 11/11 eval máy đạt kỳ vọng

### Re-pin lần 2 — 2026-12-21, do khai lệnh E1–E6 thành khoá config, gộp main có PR 820; ghim một lần trước khi commit chữ ký
run_id: repin-20261221T112313Z-50187
sha: b7c4d337092b45dc1822f2e226d3e1e622228de7 · suites: 9 lệnh exit 0 · evals: 11/11 eval máy đạt kỳ vọng
