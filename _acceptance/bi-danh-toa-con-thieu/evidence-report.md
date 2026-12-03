---
schema_version: 2
feature_slug: bi-danh-toa-con-thieu
verdict: REJECT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 04141053bf7da4803eeafb843fcb257ed3442e86
human_signoff:
---

# Evidence Report: bi-danh-toa-con-thieu

Vòng 2. Verdict tổng là REJECT vì một lệnh suite không gắn eval nào (`app_ui`) thoát khác 0. Tất cả eval máy E1–E3, E5–E9 đều xanh. E4 là mục judgment chưa có chữ ký người.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | judgment | UNCERTAIN |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | script | PASS |
| E9 | AC-5 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-bi-danh-toa-con-thieu-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.bdt_ham
  verified_at: 2026-12-03T14:53:20Z
  output: |
    lệnh: node --test pipeline/scripts/bi-danh-toa/bi-danh-toa.test.mjs
    ℹ duration_ms 58.935625

- eval: E2
  run_id: minted-bi-danh-toa-con-thieu-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.bdt_ham
  verified_at: 2026-12-03T14:53:20Z
  output: |
    lệnh: node --test pipeline/scripts/bi-danh-toa/bi-danh-toa.test.mjs
    ℹ duration_ms 58.935625

- eval: E3
  run_id: minted-bi-danh-toa-con-thieu-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.bdt_ham
  verified_at: 2026-12-03T14:53:20Z
  output: |
    lệnh: node --test pipeline/scripts/bi-danh-toa/bi-danh-toa.test.mjs
    ℹ duration_ms 58.935625

- eval: E5
  run_id: minted-bi-danh-toa-con-thieu-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.bdt_that
  verified_at: 2026-12-03T14:53:20Z
  output: |
    lệnh: bash pipeline/scripts/bi-danh-toa/do-that-kiem.sh
    do-that-kiem: ĐẠT

- eval: E6
  run_id: minted-bi-danh-toa-con-thieu-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.bdt_that
  verified_at: 2026-12-03T14:53:20Z
  output: |
    lệnh: bash pipeline/scripts/bi-danh-toa/do-that-kiem.sh
    do-that-kiem: ĐẠT

- eval: E7
  run_id: minted-bi-danh-toa-con-thieu-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.bdt_ghi
  verified_at: 2026-12-03T14:53:20Z
  output: |
    lệnh: bash db/db-thu.sh oneinvest_suite_bdt --chay node --test --test-concurrency=1 pipeline/tests/bi-danh-toa.itest.mjs
    ℹ duration_ms 85452.308334

- eval: E8
  run_id: minted-bi-danh-toa-con-thieu-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.bdt_ap
  verified_at: 2026-12-03T14:53:20Z
  output: |
    lệnh: bash _acceptance/bi-danh-toa-con-thieu/ap-may-thu/dien-tap.sh
    dien-tap: ĐẠT

- eval: E9
  run_id: minted-bi-danh-toa-con-thieu-E9-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-03T14:53:20Z
  output: |
    lệnh: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
    ℹ duration_ms 3440835.498542

### Judgment

- eval: E4
  judged_by: judge-subagent (fresh context)
  verdict: UNCERTAIN
  rationale: Hai trong ba thấu kính (domain-correctness, operational-feasibility) không kiểm được độc lập: tệp mẫu chỉ tự khai 30/30 dòng «đúng» cùng câu «E4: đúng cả» của Mạnh, còn thẻ chấm local, đoạn chữ bài và băm sha256 không nằm trong input. Thấu kính spec-alignment thấy bản commit đủ 30 dòng và ngưỡng 27/30 đạt trên giấy.
  panel đề xuất (kèm lý do từng thấu kính):
    - domain-correctness: UNCERTAIN — tệp ghi 30/30 dòng «đúng» là lời tự khai; thẻ local và đoạn chữ bài không nằm trong input nên không kiểm được từng dòng.
    - operational-feasibility: UNCERTAIN — số liệu khớp ngưỡng 27/30 nhưng không đọc được thẻ chấm local và băm của nó; lời Mạnh chỉ được trích lại, không có bản gốc.
    - spec-alignment: PASS — bản commit đủ 30 dòng, mỗi dòng có mã tin, nhóm, dự án, toà và rule_id căn cứ; cột «Mạnh chấm» ghi «đúng» ở cả 30 dòng; tuy nhiên lời chấm trong chat và hai giá trị băm không kiểm được.
  required_evidence:
    - Bản local .acceptance-runs/bi-danh-toa-con-thieu/mau-moi-gan.md (sha256 e6bdb4d2cdfc21e1c92f827dea9345829b92d97ef511aebfbae5d4932a1b1a05) hoặc the-cham-mau.html, trên máy thu, để đối chiếu từng dòng toà gắn với đoạn chữ bài ±30 ký tự.
    - Trích nguyên văn lời Mạnh «E4: đúng cả» trong chat phiên P1 ngày 2026-11-30, có nguồn xác minh được (ghi chú phiên hoặc log chat), vì tệp chỉ tự khai.
    - Mạnh trực tiếp xác nhận (human sign-off) bảng 30 dòng ở Cổng Bằng chứng. Eval này thuộc phán đoán của người nên cần chữ ký người.
    - Chứng thực máy thu về băm: chạy `shasum -a 256` trên `.acceptance-runs/bi-danh-toa-con-thieu/the-cham-mau.html` và `mau-moi-gan.md`, đính kèm đầu ra; hai băm phải khớp bf341654... và e6bdb4d2... ghi trong tệp evidence.
  human_override:  # chi nguoi ghi

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-bi-danh-toa-con-thieu-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-03T14:53:20Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-bi-danh-toa-con-thieu-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-03T14:53:20Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-bi-danh-toa-con-thieu-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 1
  verified_at: 2026-12-03T14:53:20Z
  ghi chú: lệnh này không gắn eval nào và là nguyên nhân duy nhất của REJECT. Cuối đầu ra thấy lỗi ERR_MODULE_NOT_FOUND «Cannot find package 'pg'» khi nạp data-api/src/db/client.ts từ worktree bi-danh-toa-con-thieu, làm đỏ các ca CG9-AC-7 trong app/tests/hang-gia-doc.test.tsx (ca /v1/deals của data-api và /api/v1/deals của app). Dấu hiệu là môi trường worktree thiếu node_modules của data-api, chưa kết luận là lỗi mã của nhánh; cần chạy lại sau khi sửa môi trường hoặc xác nhận lỗi này có sẵn ở diffBase.

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-bi-danh-toa-con-thieu-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-03T14:53:20Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-bi-danh-toa-con-thieu-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-03T14:53:20Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-bi-danh-toa-con-thieu-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-03T14:53:20Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-bi-danh-toa-con-thieu-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-03T14:53:20Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — không eval nào xanh trên cả hai phía (E9 red trên baseline, có phân biệt). Bảy eval còn lại không đo được baseline vì tệp eval mới, xem dưới.

Lệnh fail không gắn eval: `node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'` (không eval nào gắn; xem khối suite ở trên).

Baseline khong do
- node --test pipeline/scripts/bi-danh-toa/bi-danh-toa.test.mjs: bo qua baseline: tep pipeline/scripts/bi-danh-toa/bi-danh-toa.test.mjs co o cay dang kiem nhung chua co o merge-base 798a7c7344b9432d0799c001b77b32c7e15128cf — eval moi, chay tren code cu khong phan biet gi
- bash pipeline/scripts/bi-danh-toa/do-that-kiem.sh: bo qua baseline: tep pipeline/scripts/bi-danh-toa/do-that-kiem.sh co o cay dang kiem nhung chua co o merge-base 798a7c7344b9432d0799c001b77b32c7e15128cf — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_bdt --chay node --test --test-concurrency=1 pipeline/tests/bi-danh-toa.itest.mjs: bo qua baseline: tep pipeline/tests/bi-danh-toa.itest.mjs co o cay dang kiem nhung chua co o merge-base 798a7c7344b9432d0799c001b77b32c7e15128cf — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bi-danh-toa-con-thieu/ap-may-thu/dien-tap.sh: bo qua baseline: tep _acceptance/bi-danh-toa-con-thieu/ap-may-thu/dien-tap.sh co o cay dang kiem nhung chua co o merge-base 798a7c7344b9432d0799c001b77b32c7e15128cf — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: kết quả không có trong đầu vào lượt này (run-log.jsonl có dòng round 1 ngày 2026-11-30).
Round 2: các eval máy E1–E3, E5–E9 xanh; E4 chờ người chấm; lệnh suite app_ui thoát khác 0 (thiếu gói pg ở data-api trong worktree) nên verdict là REJECT. Trả về triển khai/môi trường.
