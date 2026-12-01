---
schema_version: 2
feature_slug: can-cung-tieu-chi-gom-tin-suy-ra
verdict: BLOCKED
failed_evals: [E1, E3, E4, E5, E6, E9]
reason: "Probe AC-2 (E2) chạy xong nhưng lỗi là thiếu môi trường, không phải assertion: pipeline/scripts/gia-tot-du-an-fixture.itest.mjs import package 'pg' và worktree can-cung-tieu-chi-gom-tin-suy-ra không có pipeline/node_modules (tsx chỉ tìm thấy pg qua app/node_modules của checkout chính). Cả hai test CG22-AC-2 dừng ở ERR_MODULE_NOT_FOUND nên không có kết quả thật. Cần cài dependency (npm install trong pipeline/ của worktree) rồi chạy lại."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: fb6a16a7f69e79a6dcabc64b6e26ee5e63f89ed2
human_signoff:
---

# Evidence Report: can-cung-tieu-chi-gom-tin-suy-ra

Round 1. Cùng một nguyên nhân gốc (không tìm thấy package pg trong worktree, vì thiếu pipeline/node_modules) làm đỏ E1, E3, E4, E5, E6, E9 và chặn E2; hai lệnh suite pipeline_a, pipeline_b cũng đỏ vì cùng lỗi. Chỉ E7 và E8 xanh.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | FAIL |
| E2 | AC-2 | script | BLOCKED |
| E3 | AC-3 | script | FAIL |
| E4 | AC-4 | script | FAIL |
| E5 | AC-5 | script | FAIL |
| E6 | AC-6 | script | FAIL |
| E7 | AC-4 | script | PASS |
| E8 | AC-4 | script | PASS |
| E9 | AC-4 | test | FAIL |

## Evidence

- eval: E1
  run_id: minted-can-cung-tieu-chi-gom-tin-suy-ra-E1-r1
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doc.sh
  verified_at: 2026-12-01T17:41:17Z
  output: |
    CG22-AC-1 tập đổi giữa lượt: tab khớp số trên dòng đọc lại — ERR_MODULE_NOT_FOUND
    CG22-AC-1 đột biến bỏ cờ suyRa trong getCanCungTieuChi — ERR_MODULE_NOT_FOUND
    Cannot find package 'pg' imported from pipeline/scripts/gia-tot-du-an-fixture.itest.mjs

- eval: E2
  run_id: minted-can-cung-tieu-chi-gom-tin-suy-ra-E2-r1
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doc.sh
  verified_at: 2026-12-01T17:41:17Z
  output: |
    BLOCKED (thiếu môi trường, không phải assertion): pass 0, fail 2, cả hai dừng ở ERR_MODULE_NOT_FOUND
    CG22-AC-2 mở chính một căn suy ra: Cannot find package 'pg'
    CG22-AC-2 đột biến bỏ cờ suyRa: Cannot find package 'pg'

- eval: E3
  run_id: minted-can-cung-tieu-chi-gom-tin-suy-ra-E3-r1
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doc.sh
  verified_at: 2026-12-01T17:41:17Z
  output: |
    pass 0, fail 2
    CG22-AC-3 căn không có căn suy ra cùng tiêu chí giữ nguyên số và danh sách: ERR_MODULE_NOT_FOUND (pg)
    CG22-AC-3 đột biến bỏ diện tích của căn đang xem: ERR_MODULE_NOT_FOUND (pg)

- eval: E4
  run_id: minted-can-cung-tieu-chi-gom-tin-suy-ra-E4-r1
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doc.sh
  verified_at: 2026-12-01T17:41:17Z
  output: |
    pass 0, fail 2
    CG22-AC-4 dòng suy ra trong tab mang khoảng như dòng của bảng: ERR_MODULE_NOT_FOUND (pg)
    CG22-AC-4 đột biến bỏ ganKhoangSuyRa: ERR_MODULE_NOT_FOUND (pg)

- eval: E5
  run_id: minted-can-cung-tieu-chi-gom-tin-suy-ra-E5-r1
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doc.sh
  verified_at: 2026-12-01T17:41:17Z
  output: |
    pass 0, fail 2
    CG22-AC-5 cloud không bảng và bảng rỗng: ERR_MODULE_NOT_FOUND (pg)
    CG22-AC-5 đột biến luôn hợp tin suy ra: ERR_MODULE_NOT_FOUND (pg)

- eval: E6
  run_id: minted-can-cung-tieu-chi-gom-tin-suy-ra-E6-r1
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/do-may-thu.sh
  verified_at: 2026-12-01T17:41:17Z
  output: |
    db-thu: oneinvest_cg22_do_36144 dựng xong
    bản chép đã có 121
    Error [ERR_MODULE_NOT_FOUND]: Cannot find package 'pg' imported from pipeline/xep-hang-gia.mjs
    (dừng ở bước chấm xepHangGia, chưa đo được căn nào)

- eval: E7
  run_id: minted-can-cung-tieu-chi-gom-tin-suy-ra-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doc.sh
  verified_at: 2026-12-01T17:41:17Z
  output: |
    DealSimilar vẽ thật trong jsdom, assert theo data-can-id đạt
    duration_ms 2011.296292

- eval: E8
  run_id: design-gate-b278b43c9e
  exit_code: 0
  baseline: red
  verifier: scripts/design-gate.mjs
  verified_at: 2026-12-01T17:41:17Z
  output: |
    design-gate --jsdom app app/src/components/ops/deal-similar.tsx: đạt (a11y, slop, hex thô)

- eval: E9
  run_id: minted-can-cung-tieu-chi-gom-tin-suy-ra-E9-r1
  exit_code: 1
  baseline: red
  verifier: config:executors.suite.app_ui
  verified_at: 2026-12-01T17:41:17Z
  output: |
    tests/thang-bac.test.tsx, thuoc-tinh-can-rut, thuoc-tinh-can, tin-rao-cong-khai, tin-rao-doi-chieu: test failed
    code: 'ERR_MODULE_NOT_FOUND' (Cannot find package 'pg') từ execFileSync trong thang-bac.test.tsx:43

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-can-cung-tieu-chi-gom-tin-suy-ra-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-01T17:41:17Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-can-cung-tieu-chi-gom-tin-suy-ra-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-01T17:41:17Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-can-cung-tieu-chi-gom-tin-suy-ra-SUITE-test_a-r1
  exit_code: 1
  verified_at: 2026-12-01T17:41:17Z
  note: không gắn eval nào; mọi tệp test đỏ ở cấp tệp ('test failed'), cùng gốc thiếu pipeline/node_modules của worktree

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-can-cung-tieu-chi-gom-tin-suy-ra-SUITE-test_b-r1
  exit_code: 1
  verified_at: 2026-12-01T17:41:17Z
  note: không gắn eval nào; mọi tệp test đỏ ở cấp tệp ('test failed'), cùng gốc thiếu pipeline/node_modules của worktree

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-can-cung-tieu-chi-gom-tin-suy-ra-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-01T17:41:17Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-can-cung-tieu-chi-gom-tin-suy-ra-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-01T17:41:17Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-can-cung-tieu-chi-gom-tin-suy-ra-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-01T17:41:17Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đo được đều red trên baseline (có phân biệt)

Baseline khong do:
- bash _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doc.sh AC-1: bo qua baseline: tep _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doc.sh co o cay dang kiem nhung chua co o merge-base e3c375bc752c366723d049c58f5af2adea17023a — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doc.sh AC-2: bo qua baseline: tep _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doc.sh co o cay dang kiem nhung chua co o merge-base e3c375bc752c366723d049c58f5af2adea17023a — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doc.sh AC-3: bo qua baseline: tep _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doc.sh co o cay dang kiem nhung chua co o merge-base e3c375bc752c366723d049c58f5af2adea17023a — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doc.sh AC-4: bo qua baseline: tep _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doc.sh co o cay dang kiem nhung chua co o merge-base e3c375bc752c366723d049c58f5af2adea17023a — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doc.sh AC-5: bo qua baseline: tep _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doc.sh co o cay dang kiem nhung chua co o merge-base e3c375bc752c366723d049c58f5af2adea17023a — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/do-may-thu.sh: bo qua baseline: tep _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/do-may-thu.sh co o cay dang kiem nhung chua co o merge-base e3c375bc752c366723d049c58f5af2adea17023a — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doc.sh AC-4-ve: bo qua baseline: tep _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doc.sh co o cay dang kiem nhung chua co o merge-base e3c375bc752c366723d049c58f5af2adea17023a — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval nhiều lần chạy đều đồng nhất (không eval nào có runs > 1)

## Iterations

Round 1: E1, E3, E4, E5, E6, E9 đỏ và E2 bị chặn — cùng một nguyên nhân: worktree không có pipeline/node_modules nên import 'pg' lỗi ERR_MODULE_NOT_FOUND (các lệnh suite pipeline_a, pipeline_b đỏ cùng gốc). Cần npm install trong pipeline/ của worktree rồi chạy lại; chưa có kết quả assertion thật cho AC-1 đến AC-6.
