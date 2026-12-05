---
schema_version: 2
feature_slug: kho-thuoc-tinh-du-an
verdict: REJECT
failed_evals: ["E10"]
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 077183f7948a2fadeca50ee01970b9e93959c657
human_signoff:
---

# Evidence Report: kho-thuoc-tinh-du-an

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | test | PASS |
| E8 | AC-8 | test | PASS |
| E9 | AC-9 | script | PASS |
| E10 | AC-3 | script | REJECT |
| E10b | AC-3 | script | PASS |
| E11 | AC-3 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-kho-thuoc-tinh-du-an-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/kho-thuoc-tinh-du-an/probes/test-hang.sh
  verified_at: 2026-12-05T13:09:40Z
  output: |
    test-hang: xanh

- eval: E2
  run_id: minted-kho-thuoc-tinh-du-an-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/kho-thuoc-tinh-du-an/probes/test-hang.sh
  verified_at: 2026-12-05T13:09:40Z
  output: |
    test-hang: xanh

- eval: E3
  run_id: minted-kho-thuoc-tinh-du-an-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/kho-thuoc-tinh-du-an/probes/test-hang.sh
  verified_at: 2026-12-05T13:09:40Z
  output: |
    test-hang: xanh

- eval: E4
  run_id: minted-kho-thuoc-tinh-du-an-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/kho-thuoc-tinh-du-an/probes/test-hang.sh
  verified_at: 2026-12-05T13:09:40Z
  output: |
    test-hang: xanh

- eval: E5
  run_id: minted-kho-thuoc-tinh-du-an-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/kho-thuoc-tinh-du-an/probes/test-hang.sh
  verified_at: 2026-12-05T13:09:40Z
  output: |
    test-hang: xanh

- eval: E6
  run_id: minted-kho-thuoc-tinh-du-an-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/kho-thuoc-tinh-du-an/probes/test-hang.sh
  verified_at: 2026-12-05T13:09:40Z
  output: |
    test-hang: xanh

- eval: E7
  run_id: minted-kho-thuoc-tinh-du-an-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/kho-thuoc-tinh-du-an/probes/test-hang.sh
  verified_at: 2026-12-05T13:09:40Z
  output: |
    test-hang: xanh

- eval: E8
  run_id: minted-kho-thuoc-tinh-du-an-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/kho-thuoc-tinh-du-an/probes/test-hang.sh
  verified_at: 2026-12-05T13:09:40Z
  output: |
    test-hang: xanh

- eval: E9
  run_id: bkwun2lj5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/kho-thuoc-tinh-du-an/probes/ap-thu-ban-chep.sh
  verified_at: 2026-12-05T13:09:40Z
  output: |
    ap-thu-ban-chep: xanh

- eval: E10
  run_id: minted-kho-thuoc-tinh-du-an-E10-r1
  exit_code: 1
  baseline: red
  verifier: config:executors.suite.pipeline_a
  verified_at: 2026-12-05T13:09:40Z
  output: |
    Lệnh: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
    Ca đỏ: «TV39-AC-6 đối chứng: thêm dòng «Khu đô thị Ocean Park» → đỏ gọi tên tệp và dòng»
    (pipeline/scripts/tu-vung-du-an.test.mjs, dòng 288-291).
    Test kỳ vọng thông báo khớp «TV39-AC-6 CONTEXT.md:1117 khu đô thị không ở nghĩa quy mô»,
    nhưng nhận được «TV39-AC-6 CONTEXT.md:587 khu đô thị không ở nghĩa quy mô».
    Số dòng 587 khác 1117 mà test ghim cứng.

- eval: E10b
  run_id: minted-kho-thuoc-tinh-du-an-E10b-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_b
  verified_at: 2026-12-05T13:09:40Z
  output: |
    Lệnh: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
    ℹ duration_ms 119968.176083

- eval: E11
  run_id: minted-kho-thuoc-tinh-du-an-E11-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-05T13:09:40Z
  output: |
    Lệnh: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
    ℹ duration_ms 3735979.352417

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-kho-thuoc-tinh-du-an-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 1
  verified_at: 2026-12-05T13:09:40Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-kho-thuoc-tinh-du-an-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-05T13:09:40Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-kho-thuoc-tinh-du-an-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 1
  verified_at: 2026-12-05T13:09:40Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-kho-thuoc-tinh-du-an-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-05T13:09:40Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-kho-thuoc-tinh-du-an-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-05T13:09:40Z

Ghi chú các lệnh fail không gắn eval:
- `agent` (npm test của agent): toàn bộ các tệp test của agent báo «test failed» trong đuôi output; đuôi không nêu nguyên nhân gốc nên chưa kết luận do code hay do môi trường worktree.
- `app_ui` (npm test của app): chạy hết và thoát lỗi (lệnh vượt 600 giây nên chuyển nền, đã chờ tới khi có kết quả). Đuôi output cho thấy thiếu package `pg` tại `data-api/src/db/client.ts` của worktree kho-thuoc-tinh-du-an, làm các ca CG9-AC-7 `/v1/deals` và `/api/v1/deals` đỏ. Đây là dấu hiệu lỗi môi trường, chưa chắc do logic code.
- `pipeline_a` fail thuộc E10 (xem khối E10 ở trên).

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đều red trên baseline (có phân biệt)

Baseline không đo:
- bash _acceptance/kho-thuoc-tinh-du-an/probes/test-hang.sh: bo qua baseline: tep _acceptance/kho-thuoc-tinh-du-an/probes/test-hang.sh co o cay dang kiem nhung chua co o merge-base f181dc3edcef277d2a9070bf309d444d7d0396f0 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/kho-thuoc-tinh-du-an/probes/ap-thu-ban-chep.sh: bo qua baseline: tep _acceptance/kho-thuoc-tinh-du-an/probes/ap-thu-ban-chep.sh co o cay dang kiem nhung chua co o merge-base f181dc3edcef277d2a9070bf309d444d7d0396f0 — eval moi, chay tren code cu khong phan biet gi
- node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that': baseline vuot tran 180 giay/lenh — da dung ca cay tien trinh; BLOCKED ha tang, khong phai ket qua cua code cu

## Variance

none — mọi eval nhiều lần chạy đều đồng nhất (mọi eval chạy một lần, xác định)

## Iterations

Round 1: E10 failed — ca TV39-AC-6 đối chứng trong tu-vung-du-an.test.mjs ghim cứng số dòng CONTEXT.md:1117 nhưng bên đọc báo dòng 587. Returned to implementation.
