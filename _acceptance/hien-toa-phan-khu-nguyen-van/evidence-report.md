---
schema_version: 2
feature_slug: hien-toa-phan-khu-nguyen-van
verdict: BLOCKED
failed_evals: []
reason: |
  Hai lệnh suite chưa có kết quả cuối, verifier không chạy hết được.
  (1) node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test': interim: run still in progress.
  (2) node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that': lệnh chạy quá 30 phút chưa xong (long_running: 30 là mặc định vàng, chưa đọc được evals.yaml để xác nhận). Tiến trình node scripts/suite-neu-doi.mjs pipeline_that (PID 2332) vẫn chạy trong worktree cham-pl37; chưa dừng, cần xem tiếp hoặc dừng bằng TaskStop nếu không còn cần. Chạy lại với timeout dài hơn, không phải lỗi mã.
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: f69ae679ad61fde8f2a323715000dfe93587723b
human_signoff:
---

# Evidence Report: hien-toa-phan-khu-nguyen-van

Round 1. Verdict BLOCKED: mọi eval của tính năng (E1 đến E11) đều xanh trên máy, nhưng hai lệnh suite hồi quy (app_ui, pipeline_that) chưa kết thúc, và hai lệnh suite khác (pipeline_a, pipeline_b) thất bại mà không gắn eval nào (xem mục Lệnh suite).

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
| E10 | AC-10 | ui-check | PASS |
| E11 | AC-5 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-hien-toa-phan-khu-nguyen-van-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl37_db
  verified_at: 2026-12-02T08:55:30Z
  output: |
    ℹ duration_ms 106370.978708

- eval: E2
  run_id: minted-hien-toa-phan-khu-nguyen-van-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl37_db
  verified_at: 2026-12-02T08:55:30Z
  output: |
    ℹ duration_ms 106370.978708

- eval: E3
  run_id: minted-hien-toa-phan-khu-nguyen-van-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl37_db
  verified_at: 2026-12-02T08:55:30Z
  output: |
    ℹ duration_ms 106370.978708

- eval: E4
  run_id: minted-hien-toa-phan-khu-nguyen-van-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl37_sync
  verified_at: 2026-12-02T08:55:30Z
  output: |
    ℹ duration_ms 299.263875

- eval: E5
  run_id: minted-hien-toa-phan-khu-nguyen-van-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl37_app
  verified_at: 2026-12-02T08:55:30Z
  output: |
    ℹ duration_ms 1984.538208

- eval: E6
  run_id: minted-hien-toa-phan-khu-nguyen-van-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl37_app
  verified_at: 2026-12-02T08:55:30Z
  output: |
    ℹ duration_ms 1984.538208

- eval: E7
  run_id: minted-hien-toa-phan-khu-nguyen-van-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl37_app
  verified_at: 2026-12-02T08:55:30Z
  output: |
    ℹ duration_ms 1984.538208

- eval: E8
  run_id: minted-hien-toa-phan-khu-nguyen-van-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl37_app
  verified_at: 2026-12-02T08:55:30Z
  output: |
    ℹ duration_ms 1984.538208

- eval: E9
  run_id: minted-hien-toa-phan-khu-nguyen-van-E9-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pl37_dem_may_thu
  verified_at: 2026-12-02T08:55:30Z
  output: |
    mẫu 40/40 đạt · dải ngưỡng: SỐNG (≥ 1.000) · đối chứng đỏ lệch (đúng)

- eval: E10
  run_id: minted-hien-toa-phan-khu-nguyen-van-E10-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.ui-check
  verified_at: 2026-12-02T08:55:30Z
  screenshot: evidence/E10-step1.png
  observed: |
    Đã mở cả 5 khung bằng Read.
    step1 (1280 sáng, offer_d59c…): khối «Thông số» có «Toà · theo tin đăng» = M2, cạnh Dự án Vinhomes Ocean Park 1, Phường Gia Lâm. Không có dòng Phân khu. Khớp.
    step2 (1280 sáng, offer_da76…): «Thông số» có «Phân khu · theo tin đăng» = The Glory, Phường Bình Dương. Không có dòng Toà. Khớp.
    step3 (390 sáng/tối, offer_aa1a…): giao diện tối, một cột. Có «Toà · theo tin đăng» = GH2 và «Phân khu · theo tin đăng» = Glory Heights, mỗi cái một dòng. Không thấy hai dòng toà. Không thấy cuộn ngang, scrollWidth bằng clientWidth (390). Khớp. Dòng Dự án bị nút «1 Insight» của công cụ dev che một phần, là nút của công cụ dev chứ không phải lỗi của app.
    step4 (1280 sáng, offer_c810…): «Thông số» chỉ có Loại hình, Diện tích, Phòng ngủ, Thị trường. Không có Toà hay Phân khu. Khớp.
    step5 (1280 sáng, offer_c97d…): «Toà» = R1.05, không có chữ «theo tin đăng», nằm cạnh Dự án Vinhomes Ocean Park 1 và Phường Gia Lâm. Khớp.
  network_observed: n-a (driver)

- eval: E11
  run_id: minted-hien-toa-phan-khu-nguyen-van-E11-r1
  exit_code: 0
  baseline: green
  verifier: config:executors.suite.app
  verified_at: 2026-12-02T08:55:30Z
  output: |
    Typecheck và lint của app xanh.

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-hien-toa-phan-khu-nguyen-van-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-02T08:55:30Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-hien-toa-phan-khu-nguyen-van-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-02T08:55:30Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-hien-toa-phan-khu-nguyen-van-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-02T08:55:30Z

Các lệnh suite không xanh (không gắn eval nào, ghi rõ để người quyết):

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-hien-toa-phan-khu-nguyen-van-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  ket_qua: chưa chạy xong (interim: run still in progress), không có kết luận pass hay fail
  verified_at: 2026-12-02T08:55:30Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-hien-toa-phan-khu-nguyen-van-SUITE-test_a-r1
  ket_qua: thất bại, mã thoát khác không; không gắn eval nào. Đuôi log: lỗi Postgres 42P16 «cannot drop columns from view» (checkViewColumns) ở scripts/kiem-do-sau-070.test.mjs, ca KD-AC-3, qua lib/nap-070.mjs
  verified_at: 2026-12-02T08:55:30Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-hien-toa-phan-khu-nguyen-van-SUITE-test_b-r1
  ket_qua: thất bại, mã thoát khác không; không gắn eval nào. Đuôi log: cùng lỗi Postgres 42P16 «cannot drop columns from view» ở scripts/so-ghep-s06.test.mjs, ca SG-AC-5
  verified_at: 2026-12-02T08:55:30Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-hien-toa-phan-khu-nguyen-van-SUITE-test_that-r1
  ket_qua: chạy quá 30 phút chưa xong (PID 2332 còn sống ở worktree cham-pl37, tệp output rỗng, chưa có dòng kết thúc); không suy ra pass hay fail
  verified_at: 2026-12-02T08:55:30Z

## Known limits

## Ngoài hợp đồng

## Analyst

Eval không phân biệt (xanh cả trên code mới lẫn baseline):

- E11 (node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'): xanh trên cả hai phía, là kiểm tra chung chứ không đo hành vi mới.

Baseline khong do:

- bash db/db-thu.sh oneinvest_suite_pl37 --chay agent/node_modules/.bin/tsx --test --test-concurrency=1 pipeline/lib/nguyen-van-theo-tin.test.mjs pipeline/tests/nguyen-van-theo-tin.itest.mjs: bo qua baseline: tep pipeline/lib/nguyen-van-theo-tin.test.mjs co o cay dang kiem nhung chua co o merge-base 4fa073a06dbaf5bbed159d47a2ae952c3bdc1c53 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_pl37s --chay-trong node --test pipeline/sync-cloud-nguyen-van.test.mjs: bo qua baseline: tep pipeline/sync-cloud-nguyen-van.test.mjs co o cay dang kiem nhung chua co o merge-base 4fa073a06dbaf5bbed159d47a2ae952c3bdc1c53 — eval moi, chay tren code cu khong phan biet gi
- cd app && bash ../db/db-thu.sh oneinvest_suite_pl37a --chay node --import tsx --test --test-concurrency=1 tests/hien-toa-phan-khu-nguyen-van.test.tsx: bo qua baseline: tep app/tests/hien-toa-phan-khu-nguyen-van.test.tsx co o cay dang kiem nhung chua co o merge-base 4fa073a06dbaf5bbed159d47a2ae952c3bdc1c53 — eval moi, chay tren code cu khong phan biet gi
- cd app && node --import tsx ../_acceptance/hien-toa-phan-khu-nguyen-van/probes/do-may-thu.mts: bo qua baseline: tep _acceptance/hien-toa-phan-khu-nguyen-van/probes/do-may-thu.mts co o cay dang kiem nhung chua co o merge-base 4fa073a06dbaf5bbed159d47a2ae952c3bdc1c53 — eval moi, chay tren code cu khong phan biet gi

Judge panels: hợp đồng không đề xuất panel nào cho vòng này; không có mục cần human_override.

## Variance

none — every multi-run eval is uniform (mọi eval chạy một lần, xác định)

## Iterations

Round 1: mọi eval E1 đến E11 xanh; BLOCKED vì app_ui và pipeline_that chưa kết thúc, pipeline_a và pipeline_b thất bại ngoài eval (lỗi view 42P16). Cần chạy lại suite với timeout dài hơn và soi hai lỗi view trước khi ký.
