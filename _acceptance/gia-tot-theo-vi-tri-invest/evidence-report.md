---
schema_version: 2
feature_slug: gia-tot-theo-vi-tri-invest
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: c279c84970d74eeb058995009a1e2e004b7939cb
human_signoff: Mạnh 2026-12-05
---

# Evidence Report: gia-tot-theo-vi-tri-invest

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | test | PASS |
| E8 | AC-8 | ui-check | PASS |
| E9 | AC-9 | script | PASS |
| E11 | AC-11 | script | PASS |
| E12 | AC-11 | script | PASS |
| E13 | AC-11 | script | PASS |
| E14 | AC-11 | script | PASS |
| E15 | AC-4 | test | PASS |

không chạy theo hồ sơ: E10

## Evidence

- eval: E1
  run_id: minted-gia-tot-theo-vi-tri-invest-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.cg14_app
  verified_at: 2026-12-04T22:15:30Z
  output: |
    ℹ duration_ms 3699.543583
    (cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_cg14 --chay node --import tsx --test --test-concurrency=1 tests/gia-tot-theo-vi-tri-invest.test.tsx)

- eval: E2
  run_id: minted-gia-tot-theo-vi-tri-invest-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.cg14_app
  verified_at: 2026-12-04T22:15:30Z
  output: |
    ℹ duration_ms 3699.543583
    (cùng lệnh với E1, một lượt chạy phủ E1–E7)

- eval: E3
  run_id: minted-gia-tot-theo-vi-tri-invest-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.cg14_app
  verified_at: 2026-12-04T22:15:30Z
  output: |
    ℹ duration_ms 3699.543583
    (cùng lệnh với E1, một lượt chạy phủ E1–E7)

- eval: E4
  run_id: minted-gia-tot-theo-vi-tri-invest-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.cg14_app
  verified_at: 2026-12-04T22:15:30Z
  output: |
    ℹ duration_ms 3699.543583
    (cùng lệnh với E1, một lượt chạy phủ E1–E7)

- eval: E5
  run_id: minted-gia-tot-theo-vi-tri-invest-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.cg14_app
  verified_at: 2026-12-04T22:15:30Z
  output: |
    ℹ duration_ms 3699.543583
    (cùng lệnh với E1, một lượt chạy phủ E1–E7)

- eval: E6
  run_id: minted-gia-tot-theo-vi-tri-invest-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.cg14_app
  verified_at: 2026-12-04T22:15:30Z
  output: |
    ℹ duration_ms 3699.543583
    (cùng lệnh với E1, một lượt chạy phủ E1–E7)

- eval: E7
  run_id: minted-gia-tot-theo-vi-tri-invest-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.cg14_app
  verified_at: 2026-12-04T22:15:30Z
  output: |
    ℹ duration_ms 3699.543583
    (cùng lệnh với E1, một lượt chạy phủ E1–E7)

- eval: E8
  run_id: minted-gia-tot-theo-vi-tri-invest-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.ui_check
  verified_at: 2026-12-04T22:15:30Z
  screenshot: evidence/E8-step1.png
  observed: |
    step1 (1280 sang): thanh loc co chip «Du an | la | 8x Dam Sen», cong tac «Chi can gia tot (4)» bat; 4 the, the dau «2,2 ty 41,3 tr/m²», badge Gia tot + Chua xac minh, dong ly do "So voi 21 can o 8x Dam Sen · thap hon trung vi 12,8% · do tin cay trung binh" doc ro, so khong cat. step2 (390 toi): nut «Bo loc 1», the dau day du dong ly do, khong cuon ngang (390/390). step3: «Chi can gia tot (0)», khung net dut «Chua co can gia tot o 8x Dam Sen» + nut «Xem moi du an». step4: trang tin 1280 co khoi gia, Gia tot, dong ly do co vế do tin cay. Khop Expected.
  network_observed: n-a (driver)

- eval: E9
  run_id: r1-l2-1-20261204221530
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cg14_dem_may_thu
  verified_at: 2026-12-04T22:15:30Z
  output: |
    KHỚP: lệch 0 mọi dự án, mọi ô

- eval: E11
  run_id: minted-gia-tot-theo-vi-tri-invest-E11-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.app
  verified_at: 2026-12-04T22:15:30Z
  output: |
    tsc --noEmit và lint của app sạch

- eval: E12
  run_id: design-gate-6f36d9c420
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.cg14_gate
  verified_at: 2026-12-04T22:15:30Z
  output: |
    design gate chạy trên bốn tệp offer-deal, offers-explorer, offers-region, offers-filter-sheet; mỗi lần PASS

- eval: E13
  run_id: minted-gia-tot-theo-vi-tri-invest-E13-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.floor
  verified_at: 2026-12-04T22:15:30Z
  output: |
    design-floor-s4: không báo hex thô mới

- eval: E14
  run_id: minted-gia-tot-theo-vi-tri-invest-E14-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cg14_tu_vung
  verified_at: 2026-12-04T22:15:30Z
  output: |
    SẠCH: CONTEXT.md có hai nghĩa mới, chữ giao diện lấy từ hằng một chỗ

- eval: E15
  run_id: minted-gia-tot-theo-vi-tri-invest-E15-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.app_ui
  verified_at: 2026-12-04T22:15:30Z
  output: |
    ℹ duration_ms 483532.043833

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-gia-tot-theo-vi-tri-invest-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-04T22:15:30Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-gia-tot-theo-vi-tri-invest-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-04T22:15:30Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-gia-tot-theo-vi-tri-invest-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-04T22:15:30Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-gia-tot-theo-vi-tri-invest-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-04T22:15:30Z
  output: |
    BỎ QUA (không phải «đạt»): suite-neu-doi không thấy tệp nào trong vùng pipeline_that đổi — 16 tệp đổi đều ngoài vùng

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-gia-tot-theo-vi-tri-invest-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-04T22:15:30Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-gia-tot-theo-vi-tri-invest-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-04T22:15:30Z

## Bàn đo trên M5

- Chấm trên M5 ở mã 6eeb9abe1faea8f00f22b02f673414cb42814c92, lượt kit `wf_50e278af-861` (vòng 1). Lượt đầu của cùng run_id BLOCKED ở E8 vì lỗi bàn đo của người chấm (dev server chạy webpack, app dùng `@tailwindcss/turbopack` nên CSS không biên dịch); không tính vòng. Lượt chạy lại 01:19Z–01:43Z ngày 05/12, tải lúc mở 5,1 / 9,3 / 8,6, không có suite app_ui nào khác chạy.
- E8: dev server Turbopack của worktree ở :3471, DATABASE_URL là bản chép chỉ đọc `oneinvest_cham1_cg14_ui` (pg_dump từ `oneinvest_may_thu`, bỏ dữ liệu stg_calendar, stg_abnb_nights; default_transaction_read_only=on).
- E9: lệnh của evals.yaml chạy với `CG14_DB_URL` trỏ cùng bản chép chỉ đọc đó (mặc định của probe là DB `oneinvest`, không phải bản chép máy thu).
- E10 không chạy theo hồ sơ (đo cloud sau triển khai).

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round truoc — baseline khong do lai round nay

Non-discriminating evals: none (danh sách rỗng). Lệnh suite xanh cả hai phía là regression-guard bình thường, không liệt kê.

Judge panels: không có judgment item nào trong round này; không có mục nào chờ người.

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: mọi eval chạy máy đều đạt; E10 không chạy theo hồ sơ. Verdict PASS.

### Re-pin lần 1 — 2026-12-05, do hoá cũ do CG11 #661 vào main (ba tệp app/src/app/ops/deals/** trong paths)
run_id: repin-20261205T061030Z-12302
sha: c279c84970d74eeb058995009a1e2e004b7939cb · suites: 8 lệnh exit 0 · evals: 13/13 eval máy đạt kỳ vọng · không chạy theo hồ sơ: E10 · ngoài làn máy: E8 · AC không có chốt máy: AC-8, AC-10
