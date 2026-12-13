---
schema_version: 2
feature_slug: data-api-doi-ten-vnre
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: f35c141c06c2349885cebd554b8b237c235728b7
human_signoff:
---

# Evidence Report: data-api-doi-ten-vnre

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-4 | test | PASS |
| E6 | AC-5 | test | PASS |
| E7 | AC-6 | script | PASS |
| E8 | AC-6 | test | PASS |
| E9 | AC-7 | script | PASS |
| E10 | AC-8 | script | PASS |
| E11 | AC-9 | script | PASS |
| E12 | AC-9 | ui-check | PASS |

## Evidence

- eval: E1
  run_id: minted-data-api-doi-ten-vnre-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb36_ten
  verified_at: 2026-12-13T20:33:55Z
  output: |
    cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/ten-vnre.test.ts
    ℹ duration_ms 247.69075

- eval: E2
  run_id: minted-data-api-doi-ten-vnre-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb36_ten
  verified_at: 2026-12-13T20:33:55Z
  output: |
    cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/ten-vnre.test.ts
    ℹ duration_ms 247.69075

- eval: E3
  run_id: minted-data-api-doi-ten-vnre-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb36_ten
  verified_at: 2026-12-13T20:33:55Z
  output: |
    cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/ten-vnre.test.ts
    ℹ duration_ms 247.69075

- eval: E4
  run_id: minted-data-api-doi-ten-vnre-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb36_ten
  verified_at: 2026-12-13T20:33:55Z
  output: |
    cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/ten-vnre.test.ts
    ℹ duration_ms 247.69075

- eval: E5
  run_id: minted-data-api-doi-ten-vnre-E5-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.test.pb16
  verified_at: 2026-12-13T20:33:55Z
  output: |
    node _acceptance/ops-khach-api/probes/bay-ca.mjs
    bay-ca: 7/7 đúng tên, skipped 0

- eval: E6
  run_id: minted-data-api-doi-ten-vnre-E6-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.test.pb14
  verified_at: 2026-12-13T20:33:55Z
  output: |
    bash db/db-thu.sh oneinvest_suite_pb14 --chay-trong sh -c 'cd data-api && node --import tsx --test ... test/khoa-khach.test.ts test/auth-dong.test.ts'
    ℹ duration_ms 46712.057834

- eval: E7
  run_id: minted-data-api-doi-ten-vnre-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb36_pham_vi
  verified_at: 2026-12-13T20:33:55Z
  output: |
    node _acceptance/data-api-doi-ten-vnre/probes/pham-vi.mjs
    chiều đỏ: bắt đủ 3/3 lời (dòng logic, chuỗi route, tệp db/)

- eval: E8
  run_id: minted-data-api-doi-ten-vnre-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.data_api
  verified_at: 2026-12-13T20:33:55Z
  output: |
    cd data-api && npm run typecheck
    (không có lỗi kiểu)

- eval: E9
  run_id: minted-data-api-doi-ten-vnre-E9-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb36_duong_day
  verified_at: 2026-12-13T20:33:55Z
  output: |
    AC-7 đường đẩy trỏ https://github.com/phanlemanh/vnre-data-api.git: 2 lệnh đẩy, 0 địa chỉ cũ dưới tools/ và scripts/; chiều đỏ bắt được bản chép cũ

- eval: E10
  run_id: minted-data-api-doi-ten-vnre-E10-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb36_pham_vi
  verified_at: 2026-12-13T20:33:55Z
  output: |
    node _acceptance/data-api-doi-ten-vnre/probes/pham-vi.mjs
    chiều đỏ: bắt đủ 3/3 lời (dòng logic, chuỗi route, tệp db/)

- eval: E11
  run_id: minted-data-api-doi-ten-vnre-E11-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb36_tu_vung
  verified_at: 2026-12-13T20:33:55Z
  output: |
    AC-9 CONTEXT.md: VNRE Data API (Code, _Avoid_ tên cũ), Khoá khách vnre_live_ · 16 ký tự đầu, Khoá thử vnre_test_; chiều đỏ bắt bản chép họ cũ

- eval: E12
  run_id: minted-data-api-doi-ten-vnre-E12-r1
  exit_code: 0
  baseline: n-a
  verifier: ui-check:E12
  verified_at: 2026-12-13T20:33:55Z
  screenshot: evidence/E12-tong-quan.png
  observed: |
    E12-tong-quan.png: thanh đầu «VNRE Data API — Tài liệu», tiêu đề trang «Tổng quan», chân trang «VNRE Data API · phiên bản 0.2.0»; không thấy «OneHub». E12-xac-thuc.png: câu «Khoá có tiền tố vnre_live_ (khoá thật) hoặc vnre_test_ (khoá thử), do VNRE cấp…», đầu trang «VNRE Data API — Tài liệu», chân trang «VNRE Data API · phiên bản 0.2.0»; không thấy «OneHub». Khớp Expected.
  network_observed: n-a (driver)
  output: |
    PASS grep -ci onehub = 0 trong cả hai HTML.
    Frame lưu bằng scripts/ui-capture.sh: E12-tong-quan.png, E12-xac-thuc.png; HTML đã assert: E12-tong-quan.html, E12-xac-thuc.html (thư mục evidence).
    Server đã tắt (cổng 3473 trống).

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-data-api-doi-ten-vnre-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-13T20:33:55Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-data-api-doi-ten-vnre-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-13T20:33:55Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-data-api-doi-ten-vnre-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-13T20:33:55Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-data-api-doi-ten-vnre-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-13T20:33:55Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-data-api-doi-ten-vnre-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-13T20:33:55Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-data-api-doi-ten-vnre-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-13T20:33:55Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-data-api-doi-ten-vnre-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-13T20:33:55Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-data-api-doi-ten-vnre-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-13T20:33:55Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-data-api-doi-ten-vnre-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-13T20:33:55Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — moi eval feature deu red tren baseline (co phan biet) là nói cho các eval đo được baseline (E5, E6); các eval còn lại không đo được baseline, xem bên dưới. Không có eval nào xanh ở cả HEAD lẫn baseline.

Baseline khong do:
- cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/ten-vnre.test.ts: bo qua baseline: tep data-api/test/ten-vnre.test.ts co o cay dang kiem nhung chua co o merge-base ca870d716cf60bbbbdfc4554fc06033f65648e27 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/data-api-doi-ten-vnre/probes/pham-vi.mjs: bo qua baseline: tep _acceptance/data-api-doi-ten-vnre/probes/pham-vi.mjs co o cay dang kiem nhung chua co o merge-base ca870d716cf60bbbbdfc4554fc06033f65648e27 — eval moi, chay tren code cu khong phan biet gi
- cd data-api && npm run typecheck: lenh/script khong ton tai o cho dung (command not found) — HA TANG CHAM, khong phai san pham do
- node _acceptance/data-api-doi-ten-vnre/probes/duong-day.mjs: bo qua baseline: tep _acceptance/data-api-doi-ten-vnre/probes/duong-day.mjs co o cay dang kiem nhung chua co o merge-base ca870d716cf60bbbbdfc4554fc06033f65648e27 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/data-api-doi-ten-vnre/probes/tu-vung.mjs: bo qua baseline: tep _acceptance/data-api-doi-ten-vnre/probes/tu-vung.mjs co o cay dang kiem nhung chua co o merge-base ca870d716cf60bbbbdfc4554fc06033f65648e27 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: mọi eval xanh; không có eval thất bại. Không có mục phán xét cần người chốt.
