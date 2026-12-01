---
schema_version: 2
feature_slug: trang-tin-nhieu-ten-quet-toan-bang
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: fa40335fd118dc3033b65aba65e769865c2ef8bb
human_signoff: Mạnh 2026-11-29
---

# Evidence Report: trang-tin-nhieu-ten-quet-toan-bang

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | test | PASS |
| E2b | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-4 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-trang-tin-nhieu-ten-quet-toan-bang-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb22_do
  verified_at: 2026-11-29T01:31:45Z
  output: |
    do-truy-van: đạt

- eval: E2
  run_id: minted-trang-tin-nhieu-ten-quet-toan-bang-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb22
  verified_at: 2026-11-29T01:31:45Z
  output: |
    ℹ duration_ms 3040.425583

- eval: E2b
  run_id: minted-trang-tin-nhieu-ten-quet-toan-bang-E2b-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb22_khop
  verified_at: 2026-11-29T01:31:45Z
  output: |
    khop-nen: 12 tin, 65 tin so sánh — đầu ra getPublicOffer và getOfferComps khớp sâu cây nền 8061db367

- eval: E3
  run_id: minted-trang-tin-nhieu-ten-quet-toan-bang-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb22_pha
  verified_at: 2026-11-29T01:31:45Z
  output: |
    pha: đủ 3 ô; cây nguồn app/ không đổi

- eval: E4
  run_id: minted-trang-tin-nhieu-ten-quet-toan-bang-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb22_pham_vi
  verified_at: 2026-11-29T01:31:45Z
  output: |
    pham-vi: nền d982fd923; 18 tệp đổi, chỉ offers-public.ts đổi trong mã app; db.ts không đổi; NHIEU_TEN không còn; 1 tệp sinh nhieu_ten trong app/src, data-api/src, agent/src đều thu hẹp

- eval: E5
  run_id: minted-trang-tin-nhieu-ten-quet-toan-bang-E5-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.app
  verified_at: 2026-11-29T01:31:45Z
  output: |
    typecheck, lint của app xanh

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-trang-tin-nhieu-ten-quet-toan-bang-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-11-29T01:31:45Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-trang-tin-nhieu-ten-quet-toan-bang-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-11-29T01:31:45Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-trang-tin-nhieu-ten-quet-toan-bang-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-11-29T01:31:45Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-trang-tin-nhieu-ten-quet-toan-bang-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-11-29T01:31:45Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-trang-tin-nhieu-ten-quet-toan-bang-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-11-29T01:31:45Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-trang-tin-nhieu-ten-quet-toan-bang-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-11-29T01:31:45Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-trang-tin-nhieu-ten-quet-toan-bang-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-11-29T01:31:45Z

Ghi chú phiên chấm M5 (sau lượt, không đổi verdict của kit): vòng 1 trên fa40335fd118dc3033b65aba65e769865c2ef8bb bằng kit 2.37.0; soát fa40335fd-20261129T010144 theo lời GS (không có trong kho soát của phiên chấm). Mọi eval E1–E5 PASS, mọi suite trong vòng thoát 0; pipeline_that do suite-neu-doi bỏ qua. E1 chạy lại lấy số trên bản chép 08:58Z: trang-tin 165.6 → 64.5 ms (4MB: 163.3 → 73.1 ms, external merge → quicksort), so-sánh 189.8 → 60.2 ms (4MB: 195.0 → 44.4 ms, external merge → quicksort); dòng vào gom nhóm 159322 → 114/396 — evidence/m5-ngoai-vong-r1.txt. E2b khớp sâu 12 tin, 65 tin so sánh. Hai finding TRONG hợp đồng mức low (AC-2: sellerName chỉ kiểm ở nhánh nhiều tên; AC-4: bộ dò nơi sinh nhieu_ten chỉ bắt vài dạng chữ) — kit vẫn ra PASS, người quyết ở Cổng Bằng chứng. Kit báo runLogWriteFailed — run-log do phiên chấm ghi.

## Known limits

## Ngoài hợp đồng

## Analyst

none — moi eval feature deu red tren baseline (co phan biet)

Baseline khong do
- bash db/db-thu.sh oneinvest_suite_pb22do --chay node _acceptance/trang-tin-nhieu-ten-quet-toan-bang/probes/do-truy-van.mjs: bo qua baseline: tep _acceptance/trang-tin-nhieu-ten-quet-toan-bang/probes/do-truy-van.mjs co o cay dang kiem nhung chua co o merge-base d982fd923e34788b2f274537776320e03ba91572 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_pb22 --chay sh -c 'cd app && ONEHUB_SUITE_CHUNG=1 node --import tsx --test --test-reporter=spec --test-concurrency=1 tests/trang-tin-nhieu-ten.test.tsx': bo qua baseline: tep app/tests/trang-tin-nhieu-ten.test.tsx co o cay dang kiem nhung chua co o merge-base d982fd923e34788b2f274537776320e03ba91572 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_pb22khop --chay node _acceptance/trang-tin-nhieu-ten-quet-toan-bang/probes/khop-nen.mjs: bo qua baseline: tep _acceptance/trang-tin-nhieu-ten-quet-toan-bang/probes/khop-nen.mjs co o cay dang kiem nhung chua co o merge-base d982fd923e34788b2f274537776320e03ba91572 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/trang-tin-nhieu-ten-quet-toan-bang/probes/pha.mjs: bo qua baseline: tep _acceptance/trang-tin-nhieu-ten-quet-toan-bang/probes/pha.mjs co o cay dang kiem nhung chua co o merge-base d982fd923e34788b2f274537776320e03ba91572 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/trang-tin-nhieu-ten-quet-toan-bang/probes/pham-vi.mjs: bo qua baseline: tep _acceptance/trang-tin-nhieu-ten-quet-toan-bang/probes/pham-vi.mjs co o cay dang kiem nhung chua co o merge-base d982fd923e34788b2f274537776320e03ba91572 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: E1, E2, E2b, E3, E4, E5 đều đạt, không eval nào hỏng; verdict PASS.
