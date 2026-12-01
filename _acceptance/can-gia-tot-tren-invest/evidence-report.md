---
schema_version: 2
feature_slug: can-gia-tot-tren-invest
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: fd490d9e8c33d7b9e5fd9858993bf52d83c26140
human_signoff: Mạnh 2026-12-01
---

# Evidence Report: can-gia-tot-tren-invest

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
| E9 | AC-9 | test | PASS |
| E10 | AC-10 | script | PASS |
| E11 | AC-1 | ui-check | PASS |
| E12 | AC-9 | script | PASS |
| E13 | AC-8 | script | PASS |
| E14 | AC-8 | script | PASS |
| E15 | AC-7 | test | PASS |
| E17 | AC-11 | test | PASS |
| E18 | AC-11 | script | PASS |

không chạy theo hồ sơ: E16

## Evidence

- eval: E1
  run_id: minted-can-gia-tot-tren-invest-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.cg7_app
  verified_at: 2026-11-30T14:35:50Z
  output: |
    cd app && bash ../db/db-thu.sh oneinvest_suite_cg7 --chay node --import tsx --test --test-concurrency=1 tests/can-gia-tot-invest.test.tsx
    ℹ duration_ms 3214.170334

- eval: E2
  run_id: minted-can-gia-tot-tren-invest-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.cg7_app
  verified_at: 2026-11-30T14:35:50Z
  output: |
    cùng lệnh với E1 (tests/can-gia-tot-invest.test.tsx)
    ℹ duration_ms 3214.170334

- eval: E3
  run_id: minted-can-gia-tot-tren-invest-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.cg7_app
  verified_at: 2026-11-30T14:35:50Z
  output: |
    cùng lệnh với E1 (tests/can-gia-tot-invest.test.tsx)
    ℹ duration_ms 3214.170334

- eval: E4
  run_id: minted-can-gia-tot-tren-invest-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.cg7_app
  verified_at: 2026-11-30T14:35:50Z
  output: |
    cùng lệnh với E1 (tests/can-gia-tot-invest.test.tsx)
    ℹ duration_ms 3214.170334

- eval: E5
  run_id: minted-can-gia-tot-tren-invest-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.cg7_app
  verified_at: 2026-11-30T14:35:50Z
  output: |
    cùng lệnh với E1 (tests/can-gia-tot-invest.test.tsx)
    ℹ duration_ms 3214.170334

- eval: E6
  run_id: minted-can-gia-tot-tren-invest-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.cg7_app
  verified_at: 2026-11-30T14:35:50Z
  output: |
    cùng lệnh với E1 (tests/can-gia-tot-invest.test.tsx)
    ℹ duration_ms 3214.170334

- eval: E7
  run_id: minted-can-gia-tot-tren-invest-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.cg7_app
  verified_at: 2026-11-30T14:35:50Z
  output: |
    cùng lệnh với E1 (tests/can-gia-tot-invest.test.tsx)
    ℹ duration_ms 3214.170334

- eval: E8
  run_id: minted-can-gia-tot-tren-invest-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.cg7_app
  verified_at: 2026-11-30T14:35:50Z
  output: |
    cùng lệnh với E1 (tests/can-gia-tot-invest.test.tsx)
    ℹ duration_ms 3214.170334

- eval: E9
  run_id: minted-can-gia-tot-tren-invest-E9-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.cg7_app
  verified_at: 2026-11-30T14:35:50Z
  output: |
    cùng lệnh với E1 (tests/can-gia-tot-invest.test.tsx)
    ℹ duration_ms 3214.170334

- eval: E17
  run_id: minted-can-gia-tot-tren-invest-E17-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.cg7_app
  verified_at: 2026-11-30T14:35:50Z
  output: |
    cùng lệnh với E1 (tests/can-gia-tot-invest.test.tsx)
    ℹ duration_ms 3214.170334

- eval: E10
  run_id: r1-l2-1-20261130143550
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cg7_dem_may_thu
  verified_at: 2026-11-30T14:35:50Z
  output: |
    TSX_TSCONFIG_PATH=app/tsconfig.json node --import ./app/node_modules/tsx/dist/esm/index.mjs _acceptance/can-gia-tot-tren-invest/probes/do-may-thu.mts
    KHỚP: lệch 0 ở mọi ô

- eval: E18
  run_id: r1-l2-1-20261130143550
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cg7_dem_may_thu
  verified_at: 2026-11-30T14:35:50Z
  output: |
    cùng lệnh probe với E10 (phần thứ hai, đếm tin mang tên dự án)
    KHỚP: lệch 0 ở mọi ô

- eval: E12
  run_id: minted-can-gia-tot-tren-invest-E12-r1
  exit_code: 0
  baseline: green
  verifier: config:executors.suite.app
  verified_at: 2026-11-30T14:35:50Z
  output: |
    node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
    typecheck và lint sạch

- eval: E13
  run_id: minted-can-gia-tot-tren-invest-E13-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.cg7_gate
  verified_at: 2026-11-30T14:35:50Z
  output: |
    design-gate --jsdom chạy lần lượt trên offer-card.tsx, offer-deal.tsx, offers-explorer.tsx, offer-body.tsx
    kết thúc êm, không P0

- eval: E14
  run_id: minted-can-gia-tot-tren-invest-E14-r1
  exit_code: 0
  baseline: green
  verifier: config:executors.design.floor
  verified_at: 2026-11-30T14:35:50Z
  output: |
    design-floor-s4.mjs --root .
    không báo hex thô mới

- eval: E15
  run_id: r1-l6-1-20261130143550
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.app_ui
  verified_at: 2026-11-30T14:35:50Z
  output: |
    node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
    ℹ duration_ms 638033.764458

- eval: E11
  run_id: minted-can-gia-tot-tren-invest-E11-r1
  exit_code: 0
  baseline: n-a
  verifier: config:dev_server.start   # tác tử chấm lái trình duyệt trên bản dev của worktree (:3456); bản tổng hợp ghi khoá executors.ui-check không có trong config — sửa nhãn lúc ký theo tiền lệ của kho
  verified_at: 2026-11-30T14:35:50Z
  screenshot: evidence/E11-step1.png
  observed: |
    step1 (1280 sáng, chế độ thường): header «Tin bán tại Thành phố Hà Nội», dòng «4.837 tin bán · 1.864 tin có số», công tắc «Chỉ căn giá tốt (192)»; thẻ 3,1 tỷ và 3,3 tỷ có Badge xanh «Giá tốt», Badge cam «Chưa xác minh», dòng «So với 620 căn ở Vinhomes Ocean Park 1 · thấp hơn trung vị 14,7%» và «9,1%». step2: công tắc bật, «192 căn giá tốt cấp dự án · 161 căn có số · tin cần xác minh xếp cuối», có công tắc «Ẩn tin cần xác minh», thẻ đầu có «+1 tin tương tự».
    step3: popover «Cùng người bán, cùng dự án, cùng cỡ» với 1 dòng «2,3 tỷ · 48 m²». step4: «Trang 8 / 8», thẻ cuối có thêm Badge đỏ «Cần xác minh». step5: bật «Ẩn tin cần xác minh», tiêu đề «191 căn giá tốt cấp dự án · 160 căn có số», về trang 1. step6 (390x844 tối): Badge xanh, cam, đỏ đọc rõ trên nền tối, chữ số không bị cắt, không có thanh cuộn ngang. step7: Trang tin có khối giá, «Giá tốt», «Chưa xác minh», «So với 487 căn ở Vinhomes Ocean Park 1 · thấp hơn trung vị 33,6%», Thông số, Người đăng, «Tin cùng tiêu chí». Tất cả khớp Expected.
  network_observed: clean

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-can-gia-tot-tren-invest-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-11-30T14:35:50Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-can-gia-tot-tren-invest-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-11-30T14:35:50Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-can-gia-tot-tren-invest-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-11-30T14:35:50Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-can-gia-tot-tren-invest-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-11-30T14:35:50Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-can-gia-tot-tren-invest-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-11-30T14:35:50Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-can-gia-tot-tren-invest-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-11-30T14:35:50Z

## Known limits

## Ngoài hợp đồng

## Analyst

Eval không phân biệt (xanh trên cả HEAD lẫn baseline, là regression-guard có chủ ý, không chứng minh hành vi mới): E12, E14.

Baseline không đo:
- cd app && bash ../db/db-thu.sh oneinvest_suite_cg7 --chay node --import tsx --test --test-concurrency=1 tests/can-gia-tot-invest.test.tsx: bo qua baseline: tep app/tests/can-gia-tot-invest.test.tsx co o cay dang kiem nhung chua co o merge-base bdb17b09f3dbf4ce1fb9d9d34260afd2043452f4 — eval moi, chay tren code cu khong phan biet gi
- TSX_TSCONFIG_PATH=app/tsconfig.json node --import ./app/node_modules/tsx/dist/esm/index.mjs _acceptance/can-gia-tot-tren-invest/probes/do-may-thu.mts: bo qua baseline: tep _acceptance/can-gia-tot-tren-invest/probes/do-may-thu.mts co o cay dang kiem nhung chua co o merge-base bdb17b09f3dbf4ce1fb9d9d34260afd2043452f4 — eval moi, chay tren code cu khong phan biet gi
- for f in app/src/components/listing/offer-card.tsx app/src/components/listing/offer-deal.tsx app/src/components/listing/offers-explorer.tsx app/src/components/listing/offer-body.tsx; do node "${CLAUDE_PLUGIN_ROOT:-$(node $HOME/.claude/plugins/marketplaces/acceptance-gate-kit/feature-loop/scripts/resolve-plugin.mjs --plugin acceptance-gate --require scripts/design-gate.mjs)}/scripts/design-gate.mjs" --jsdom app "$f" || exit $?; done: bo qua baseline: tep app/src/components/listing/offer-deal.tsx co o cay dang kiem nhung chua co o merge-base bdb17b09f3dbf4ce1fb9d9d34260afd2043452f4 — eval moi, chay tren code cu khong phan biet gi
- node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test': baseline vuot tran 180 giay/lenh — da dung ca cay tien trinh; BLOCKED ha tang, khong phai ket qua cua code cu

## Variance

none — mọi eval chạy một lần, xác định, không có pass_rate hỗn hợp.

## Iterations

Round 1: mọi eval xanh (17 eval chạy, E16 không chạy theo hồ sơ), verdict PASS.

### Re-pin lần 1 — 2026-12-01, do hoá cũ do gộp origin/main vào nhánh (727f850c9)
run_id: repin-20261201T060546Z-10173
sha: 727f850c98de440b78f2721649ac38d502d11f9e · suites: 8 lệnh exit 0 · evals: 16/16 eval máy đạt kỳ vọng · không chạy theo hồ sơ: E16 · ngoài làn máy: E11

### Re-pin lần 2 — 2026-12-01, do hoá cũ do gộp main 2fedfce9e (ON26 #595) vào nhánh
run_id: repin-20261201T081556Z-49961
sha: fd490d9e8c33d7b9e5fd9858993bf52d83c26140 · suites: 8 lệnh exit 0 · evals: 16/16 eval máy đạt kỳ vọng · không chạy theo hồ sơ: E16 · ngoài làn máy: E11
