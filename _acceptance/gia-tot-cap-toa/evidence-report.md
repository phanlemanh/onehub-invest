---
schema_version: 2
feature_slug: gia-tot-cap-toa
verdict: BLOCKED
failed_evals: []
reason: "Lệnh suite pipeline_that (node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that') chạy nền từ 03:53 và chưa có dòng kết thúc sau hơn 31 phút (04:24 theo giờ máy), quá mốc 30 phút mặc định; không thấy khai long_running khác trong lời giao. Tệp đầu ra nền vẫn rỗng (0 byte) suốt thời gian chờ nên không có kết quả đạt hay hỏng nào để báo. Không chạy lại, không sửa code, không đổi nhánh. Cần khai long_running cho eval pipeline_that trong evals.yaml hoặc kiểm tiến trình npm/test còn sống không trước khi chấm lại."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: b707de69d7ea29e2fac3fc23a0ee1114dcf14c6a
human_signoff:
---

# Evidence Report: gia-tot-cap-toa

Vòng 1. Toàn bộ mười eval AC (E1–E10) xanh trên máy; verdict tổng là BLOCKED vì lệnh suite pipeline_that chưa ra kết quả trong mốc thời gian (xem frontmatter `reason`).

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | script | PASS |
| E9 | AC-9 | script | PASS |
| E10 | AC-10 | ui-check | PASS |

## Evidence

- eval: E1
  run_id: minted-gia-tot-cap-toa-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cg11_db
  verified_at: 2026-12-01T20:19:33Z
  output: |
    cmd: cd pipeline && bash ../db/db-thu.sh oneinvest_suite_cg11 --chay node --test --test-concurrency=1 scripts/gia-tot-toa.test.mjs tests/so-moc-s03.itest.mjs
    ℹ duration_ms 123751.484666

- eval: E2
  run_id: minted-gia-tot-cap-toa-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cg11_db
  verified_at: 2026-12-01T20:19:33Z
  output: |
    cùng lệnh với E1 (một lượt chạy phủ E1–E5)
    ℹ duration_ms 123751.484666

- eval: E3
  run_id: minted-gia-tot-cap-toa-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cg11_db
  verified_at: 2026-12-01T20:19:33Z
  output: |
    cùng lệnh với E1 (một lượt chạy phủ E1–E5)
    ℹ duration_ms 123751.484666

- eval: E4
  run_id: minted-gia-tot-cap-toa-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cg11_db
  verified_at: 2026-12-01T20:19:33Z
  output: |
    cùng lệnh với E1 (một lượt chạy phủ E1–E5)
    ℹ duration_ms 123751.484666

- eval: E5
  run_id: minted-gia-tot-cap-toa-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cg11_db
  verified_at: 2026-12-01T20:19:33Z
  output: |
    cùng lệnh với E1 (một lượt chạy phủ E1–E5)
    ℹ duration_ms 123751.484666

- eval: E6
  run_id: minted-gia-tot-cap-toa-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cg11_doc
  verified_at: 2026-12-01T20:19:33Z
  output: |
    cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_cg11_doc --chay node --import tsx --test --test-concurrency=1 tests/gia-tot-toa-doc.test.tsx
    ℹ duration_ms 26808.588292

- eval: E7
  run_id: minted-gia-tot-cap-toa-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cg11_doc
  verified_at: 2026-12-01T20:19:33Z
  output: |
    cùng lệnh với E6 (một lượt chạy phủ E6–E7)
    ℹ duration_ms 26808.588292

- eval: E8
  run_id: minted-gia-tot-cap-toa-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cg11_ranh
  verified_at: 2026-12-01T20:19:33Z
  output: |
    cmd: node pipeline/scripts/gia-tot-toa-ranh-gioi.mjs --doi-chung && ... --base origin/main && ca CG10 gia-tot-du-an (pipeline + app) trong cùng lệnh
    ℹ duration_ms 30470.777416

- eval: E9
  run_id: minted-gia-tot-cap-toa-E9-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cg11_do
  verified_at: 2026-12-01T20:19:33Z
  output: |
    cmd: bash pipeline/scripts/gia-tot-toa-db.sh do
    đối chứng hỏng: đỏ đúng (lech > 0)

- eval: E10
  run_id: minted-gia-tot-cap-toa-E10-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.ui-check.cg11_ui
  verified_at: 2026-12-01T20:19:33Z
  screenshot: evidence/E10-step1.png
  observed: |
    step1 (sáng): tiêu đề «Căn giá tốt · Toà PR6 · Vinhomes Ocean Park 1», nhãn tím «Hạng cấp toà», ô «Dải tầng», tab Tất cả 163 / Đủ để gọi 100 / Cần xác minh 0 / Còn thiếu 63, mỗi căn một dòng; cột «Gọi ai» và email đã che. Khớp expected.
    step2 (sáng): cùng tiêu đề toà, dòng «157 căn ẩn vì chưa rõ tầng», ô dải 10-20, nút «Bỏ lọc tầng», bảng 3 căn, phân trang 1–3 / 3. Khớp expected.
    step3 (tối): khối «Hạng cấp toà» với câu «So với 29 căn cùng toà PR6 (Vinhomes Ocean Park 1), cùng loại (căn hộ), cùng 0PN», badge xanh «Giá tốt», nút «Xem căn giá tốt của toà PR6». N=29 khớp bảng, chữ đọc rõ ở nền tối.
    step4 (tối): khối «Hạng cấp phân khu», câu «Toà chưa đủ 10 căn — so với 37 căn cùng phân khu The Beverly», nút «Xem căn giá tốt của phân khu The Beverly». N=37 khớp bảng.
    step5 (sáng): trạng thái trống «Không tìm thấy toà», mô tả mã toà không có trong danh bạ hoặc máy chưa có hạng cấp toà, nút «Bỏ lọc toà». Khớp expected.
    step6 (tối): «Toà S1.07 · Vinhomes Grand Park», trạng thái «Toà chưa đủ căn để xếp hạng», nút «Xem phân khu The Rainbow» và «Xem dự án Vinhomes Grand Park». Đọc được ở nền tối.
    step7 (sáng): toà PR6, ô dải 60-70, trạng thái trống «Không căn nào biết tầng trong dải 60-70», «157 căn ẩn vì chưa rõ tầng», nút «Bỏ lọc tầng».
    step8 (sáng): toà PR6, cảnh báo vàng «Dải tầng không hợp lệ», danh sách không lọc 163 dòng, cột «Gọi ai» đã che.
    step9 (tối): «Căn giá tốt · Phân khu The Rainbow · Vinhomes Grand Park», nhãn tím «Hạng cấp phân khu», tab Tất cả 252, mỗi căn một dòng, cột «Gọi ai» đã che.
    step10 (sáng): khối «Hạng cấp toà chưa có» với câu «Toà và phân khu chưa đủ 10 căn — xem hạng cấp dự án», dưới có thẻ so với dự án. Cả mười khung đọc được ở sáng và tối; số khớp offer_price_rank_toa (n=29, n=37, 163 dòng toà PR6, 252 dòng phân khu, 3 căn trong dải 10-20, 157 căn tầng NULL).
  network_observed: n-a (driver)

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-gia-tot-cap-toa-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-01T20:19:33Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-gia-tot-cap-toa-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-01T20:19:33Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-gia-tot-cap-toa-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-01T20:19:33Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-gia-tot-cap-toa-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-01T20:19:33Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-gia-tot-cap-toa-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-01T20:19:33Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-gia-tot-cap-toa-SUITE-test_that-r1
  trạng thái: chưa có kết quả, BLOCKED (chạy nền từ 03:53, hơn 31 phút chưa có dòng kết thúc, tệp đầu ra rỗng)
  verified_at: 2026-12-01T20:19:33Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-gia-tot-cap-toa-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-01T20:19:33Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-gia-tot-cap-toa-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-01T20:19:33Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đều red trên baseline (có phân biệt)

Baseline không đo (cả bốn lệnh đều ghi n-a):
- cd pipeline && bash ../db/db-thu.sh oneinvest_suite_cg11 --chay node --test --test-concurrency=1 scripts/gia-tot-toa.test.mjs tests/so-moc-s03.itest.mjs: bo qua baseline: tep pipeline/scripts/gia-tot-toa.test.mjs co o cay dang kiem nhung chua co o merge-base e3c375bc752c366723d049c58f5af2adea17023a — eval moi, chay tren code cu khong phan biet gi
- cd app && bash ../db/db-thu.sh oneinvest_suite_cg11_doc --chay node --import tsx --test --test-concurrency=1 tests/gia-tot-toa-doc.test.tsx: bo qua baseline: tep app/tests/gia-tot-toa-doc.test.tsx co o cay dang kiem nhung chua co o merge-base e3c375bc752c366723d049c58f5af2adea17023a — eval moi, chay tren code cu khong phan biet gi
- node pipeline/scripts/gia-tot-toa-ranh-gioi.mjs --doi-chung && node pipeline/scripts/gia-tot-toa-ranh-gioi.mjs --base origin/main && cd pipeline && bash ../db/db-thu.sh oneinvest_suite_cg11_ranh --chay node --test --test-concurrency=1 scripts/gia-tot-du-an.test.mjs && cd ../app && bash ../db/db-thu.sh oneinvest_suite_cg11_ranh_doc --chay node --import tsx --test --test-concurrency=1 tests/gia-tot-du-an-doc.test.tsx: bo qua baseline: tep pipeline/scripts/gia-tot-toa-ranh-gioi.mjs co o cay dang kiem nhung chua co o merge-base e3c375bc752c366723d049c58f5af2adea17023a — eval moi, chay tren code cu khong phan biet gi
- bash pipeline/scripts/gia-tot-toa-db.sh do: bo qua baseline: tep pipeline/scripts/gia-tot-toa-db.sh co o cay dang kiem nhung chua co o merge-base e3c375bc752c366723d049c58f5af2adea17023a — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval nhiều lượt đều đồng đều (mọi eval chạy một lượt, tất định)

## Iterations

Round 1: BLOCKED — lệnh suite pipeline_that quá mốc 30 phút chưa có kết quả; mười eval AC xanh. Cần khai long_running hoặc kiểm tiến trình rồi chấm lại, không phải sửa code.
