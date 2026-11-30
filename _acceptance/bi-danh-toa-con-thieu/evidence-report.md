---
schema_version: 2
feature_slug: bi-danh-toa-con-thieu
verdict: REJECT
failed_evals: [E8]
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 69615cc0e5816c0cd435795545b3b53f69bcb66e
human_signoff:
---

# Evidence Report: bi-danh-toa-con-thieu

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | judgment | đề xuất PASS (3/3 phiếu), chờ người chốt ở Cổng 2 |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | script | FAIL |
| E9 | AC-5 | test | PASS |

Round 1. Kết luận REJECT vì E8 đỏ: bước diễn tập áp rồi lùi dừng ở lỗi trigger trong bản chép `oneinvest_suite_bdtap`. Lỗi là «field_assertions: subzone_node_id phải là id nút phân khu, nhận «1»», tức trigger 117 từ chối một dòng phát biểu.

## Evidence

- eval: E1
  run_id: minted-bi-danh-toa-con-thieu-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.bdt_ham
  verified_at: 2026-11-30T16:52:50Z
  output: |
    node --test pipeline/scripts/bi-danh-toa/bi-danh-toa.test.mjs
    ℹ duration_ms 59.334792

- eval: E2
  run_id: minted-bi-danh-toa-con-thieu-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.bdt_ham
  verified_at: 2026-11-30T16:52:50Z
  output: |
    node --test pipeline/scripts/bi-danh-toa/bi-danh-toa.test.mjs (cùng lệnh với E1, E3)
    ℹ duration_ms 59.334792

- eval: E3
  run_id: minted-bi-danh-toa-con-thieu-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.bdt_ham
  verified_at: 2026-11-30T16:52:50Z
  output: |
    node --test pipeline/scripts/bi-danh-toa/bi-danh-toa.test.mjs (cùng lệnh với E1, E2)
    ℹ duration_ms 59.334792

- eval: E4
  judged_by: judge-subagent (fresh context), ba lăng kính
  judge_votes:
    - domain-correctness: PASS — Bản đã commit có đủ 30 dòng gồm mã tin, nhóm, dự án, toà và rule_id, kèm hai giá trị sha256 của bản local và thẻ chấm. Cả 30 dòng Mạnh chấm «đúng», kết quả 30/30 và trích lời «E4: đúng cả», vượt ngưỡng 27/30. Không đối chiếu được hai bản local theo băm (giới hạn của phạm vi input).
    - operational-feasibility: PASS — Bản đã commit đủ 30 dòng gồm mã tin, nhóm, dự án, toà, căn cứ rule_id và sha256 của hai bản local. Cả 30 dòng chấm «đúng», 30/30, vượt ngưỡng 27/30. Judge không mở được thẻ local nên chỉ xác nhận trên bản đã commit.
    - spec-alignment: PASS — File ghi đủ 30 dòng gồm mã tin, nhóm, dự án, toà, rule_id hợp lệ và sha256 của bản local. Cột «Mạnh chấm» cả 30 dòng đều «đúng», kết luận 30/30 trích lời Mạnh, vượt ngưỡng 27/30. Judge chỉ đọc file này nên không đối chiếu được với chat hay bản local.
  proposal: PASS
  human_override:  # chi nguoi ghi

- eval: E5
  run_id: minted-bi-danh-toa-con-thieu-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.bdt_that
  verified_at: 2026-11-30T16:52:50Z
  output: |
    node pipeline/scripts/bi-danh-toa/do-that.mjs --chi-doc
    DAT

- eval: E6
  run_id: minted-bi-danh-toa-con-thieu-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.bdt_that
  verified_at: 2026-11-30T16:52:50Z
  output: |
    node pipeline/scripts/bi-danh-toa/do-that.mjs --chi-doc (cùng lệnh với E5)
    DAT

- eval: E7
  run_id: minted-bi-danh-toa-con-thieu-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.bdt_ghi
  verified_at: 2026-11-30T16:52:50Z
  output: |
    bash db/db-thu.sh oneinvest_suite_bdt --chay node --test --test-concurrency=1 pipeline/tests/bi-danh-toa.itest.mjs
    ℹ duration_ms 53148.900083

- eval: E8
  run_id: minted-bi-danh-toa-con-thieu-E8-r1
  exit_code: 1
  baseline: n-a
  verifier: config:executors.script.bdt_ap
  verified_at: 2026-11-30T16:52:50Z
  output: |
    hồ sơ: đủ năm mục, đủ bốn rule_id
    sao-luu: 65771 dòng · {"ghep-toa-cot":62660,"ghep-toa-cot-chuan":1743,"ghep-toa-chu-model":1368,"ghep-toa-model":0}
    ghep-toa: 5504/9637 tin gắn · 54 xung đột · chèn 4629 · rút 2
    roi toa: 0 · roi vung: 0 · moi gan toa: 0
    DAT (do-that)
    lui: chèn 2 · rút 4629
    lech tap sau lui: 0
    ERROR:  field_assertions: subzone_node_id phải là id nút phân khu, nhận «1»
    CONTEXT:  PL/pgSQL function field_assertions_vat_the_082() line 38 at RAISE
  Ghi chú: lệnh dừng ở lỗi trigger sau bước lùi, nên không in «dien-tap: ĐẠT». Lệnh này không gắn eval nào khác ngoài E8.

- eval: E9
  run_id: minted-bi-danh-toa-con-thieu-E9-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-11-30T16:52:50Z
  output: |
    node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
    ℹ duration_ms 3514273.185041

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-bi-danh-toa-con-thieu-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-11-30T16:52:50Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-bi-danh-toa-con-thieu-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-11-30T16:52:50Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-bi-danh-toa-con-thieu-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 1
  verified_at: 2026-11-30T16:52:50Z
  Ghi chú: lệnh không gắn eval nào. Đỏ ở các ca CG9-AC-7 (hang-gia-doc.test.tsx) do «Cannot find package 'pg'» khi nạp data-api/src/db/client.ts trong worktree. Đây là lỗi môi trường (worktree thiếu node_modules của data-api), không chạm tệp của nhánh này. Cần người xác nhận.

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-bi-danh-toa-con-thieu-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-11-30T16:52:50Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-bi-danh-toa-con-thieu-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-11-30T16:52:50Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-bi-danh-toa-con-thieu-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-11-30T16:52:50Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-bi-danh-toa-con-thieu-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-11-30T16:52:50Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đều red trên baseline (có phân biệt), hoặc không đo được baseline (xem dưới). E9 red trên baseline.

Baseline khong do
- node --test pipeline/scripts/bi-danh-toa/bi-danh-toa.test.mjs: bo qua baseline: tep pipeline/scripts/bi-danh-toa/bi-danh-toa.test.mjs co o cay dang kiem nhung chua co o merge-base bdb17b09f3dbf4ce1fb9d9d34260afd2043452f4 — eval moi, chay tren code cu khong phan biet gi
- node pipeline/scripts/bi-danh-toa/do-that.mjs --chi-doc: bo qua baseline: tep pipeline/scripts/bi-danh-toa/do-that.mjs co o cay dang kiem nhung chua co o merge-base bdb17b09f3dbf4ce1fb9d9d34260afd2043452f4 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_bdt --chay node --test --test-concurrency=1 pipeline/tests/bi-danh-toa.itest.mjs: bo qua baseline: tep pipeline/tests/bi-danh-toa.itest.mjs co o cay dang kiem nhung chua co o merge-base bdb17b09f3dbf4ce1fb9d9d34260afd2043452f4 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bi-danh-toa-con-thieu/ap-may-thu/dien-tap.sh: bo qua baseline: tep _acceptance/bi-danh-toa-con-thieu/ap-may-thu/dien-tap.sh co o cay dang kiem nhung chua co o merge-base bdb17b09f3dbf4ce1fb9d9d34260afd2043452f4 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval nhiều lượt đều đồng nhất (mọi eval chạy một lượt, không có pass_rate hỗn hợp)

## Iterations

Round 1: E8 failed — diễn tập áp rồi lùi dừng ở lỗi trigger 117 (subzone_node_id nhận «1») trên bản chép oneinvest_suite_bdtap; ngoài ra suite app_ui đỏ vì thiếu gói pg trong worktree (lỗi môi trường, không gắn eval). Returned to implementation.
