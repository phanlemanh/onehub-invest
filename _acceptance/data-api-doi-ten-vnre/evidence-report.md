---
schema_version: 2
feature_slug: data-api-doi-ten-vnre
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 906e2705713a2e2baa192908fb193c6c7fd55b21
human_signoff: Mạnh 2026-12-14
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
| E13 | AC-5 | script | PASS |
| E14 | AC-10 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-data-api-doi-ten-vnre-E1-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb36_ten
  verified_at: 2026-12-14T09:39:37Z
  output: |
    cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/ten-vnre.test.ts
    ℹ duration_ms 1654.478541

- eval: E2
  run_id: minted-data-api-doi-ten-vnre-E2-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb36_ten
  verified_at: 2026-12-14T09:39:37Z
  output: |
    cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/ten-vnre.test.ts
    ℹ duration_ms 1654.478541

- eval: E3
  run_id: minted-data-api-doi-ten-vnre-E3-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb36_ten
  verified_at: 2026-12-14T09:39:37Z
  output: |
    cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/ten-vnre.test.ts
    ℹ duration_ms 1654.478541

- eval: E4
  run_id: minted-data-api-doi-ten-vnre-E4-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb36_ten
  verified_at: 2026-12-14T09:39:37Z
  output: |
    cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/ten-vnre.test.ts
    ℹ duration_ms 1654.478541

- eval: E5
  run_id: r3-l2-1-20261214093937
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb16
  verified_at: 2026-12-14T09:39:37Z
  output: |
    node _acceptance/ops-khach-api/probes/bay-ca.mjs
    bay-ca: 7/7 đúng tên, skipped 0

- eval: E6
  run_id: minted-data-api-doi-ten-vnre-E6-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb14
  verified_at: 2026-12-14T09:39:37Z
  output: |
    bash db/db-thu.sh oneinvest_suite_pb14 --chay-trong sh -c 'cd data-api && node --import tsx --test ... test/khoa-khach.test.ts test/auth-dong.test.ts'
    ℹ duration_ms 47117.25275

- eval: E7
  run_id: minted-data-api-doi-ten-vnre-E7-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb36_pham_vi
  verified_at: 2026-12-14T09:39:37Z
  output: |
    node _acceptance/data-api-doi-ten-vnre/probes/pham-vi.mjs
    chiều đỏ: bắt đủ 4/4 lời (dòng logic, chuỗi route, dòng xoá thuần, tệp db/)

- eval: E8
  run_id: minted-data-api-doi-ten-vnre-E8-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.data_api
  verified_at: 2026-12-14T09:39:37Z
  output: |
    cd data-api && npm run typecheck
    (typecheck sạch, không có lỗi)

- eval: E9
  run_id: minted-data-api-doi-ten-vnre-E9-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb36_duong_day
  verified_at: 2026-12-14T09:39:37Z
  output: |
    AC-7 đường đẩy trỏ https://github.com/phanlemanh/vnre-data-api.git: 2 lệnh đẩy, 0 địa chỉ cũ dưới tools/ và scripts/; chiều đỏ bắt được bản chép cũ

- eval: E10
  run_id: minted-data-api-doi-ten-vnre-E10-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb36_pham_vi
  verified_at: 2026-12-14T09:39:37Z
  output: |
    node _acceptance/data-api-doi-ten-vnre/probes/pham-vi.mjs (cùng lệnh E7, phần AC-8)
    chiều đỏ: bắt đủ 4/4 lời (dòng logic, chuỗi route, dòng xoá thuần, tệp db/)

- eval: E11
  run_id: minted-data-api-doi-ten-vnre-E11-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb36_tu_vung
  verified_at: 2026-12-14T09:39:37Z
  output: |
    AC-9 CONTEXT.md: VNRE Data API (Code, _Avoid_ tên cũ), Khoá khách vnre_live_ · 16 ký tự đầu, Khoá thử vnre_test_; chiều đỏ bắt bản chép họ cũ

- eval: E12
  run_id: minted-data-api-doi-ten-vnre-E12-r3
  exit_code: 0
  baseline: n-a
  verifier: scripts/ui-capture.sh
  verified_at: 2026-12-14T09:39:37Z
  screenshot: evidence/E12-tong-quan.png
  observed: |
    E12-tong-quan.png (1280x1252): đầu trang thanh nav hiện «VNRE Data API — Tài liệu», tiêu đề «Tổng quan», đoạn đầu «VNRE Data API trả dữ liệu bất động sản Việt Nam…», chân trang «VNRE Data API · phiên bản 0.2.0» (khớp API_VERSION = 0.2.0). Không thấy «OneHub». E12-xac-thuc.png (1280x1323): nav «VNRE Data API — Tài liệu», câu «Khoá có tiền tố vnre_live_ (khoá thật) hoặc vnre_test_ (khoá thử), do VNRE cấp…», chân trang «VNRE Data API · phiên bản 0.2.0». Không thấy «OneHub». Khớp Expected. Ghi chú: ngoại lệ môi trường — chạy lệnh bản chạy đúng như steps thì thoát vì thiếu DATABASE_URL (import db/client.ts), nên thêm DATABASE_URL giả (không kết nối thật) mới lên được; không sửa code.
  network_observed: n-a (driver)
  output: |
    PASS chân trang 0.2.0 = API_VERSION trong data-api/src/contract/openapi.ts.
    Frame đã lưu: evidence/E12-tong-quan.png, E12-xac-thuc.png, E12-step1.png (= tong-quan), E12-step2.png (= xac-thuc).

- eval: E13
  run_id: minted-data-api-doi-ten-vnre-E13-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb36_dem_khoa_cu
  verified_at: 2026-12-14T09:39:37Z
  output: |
    AC-5 khoá họ cũ còn hiệu lực: máy thu 0 (2026-12-14T09:41:17.420Z) · cloud 0 (2026-12-14T07:28:41Z)

- eval: E14
  run_id: minted-data-api-doi-ten-vnre-E14-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb36_lich_su
  verified_at: 2026-12-14T09:39:37Z
  output: |
    AC-10 chiều đỏ: lịch sử kiểu cũ có 179 dòng khớp trong 40 commit gần nhất chạm data-api/

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-data-api-doi-ten-vnre-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 0
  verified_at: 2026-12-14T09:39:37Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-data-api-doi-ten-vnre-SUITE-lint-r3
  exit_code: 0
  verified_at: 2026-12-14T09:39:37Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-data-api-doi-ten-vnre-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r3
  exit_code: 0
  verified_at: 2026-12-14T09:39:37Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-data-api-doi-ten-vnre-SUITE-test_a-r3
  exit_code: 0
  verified_at: 2026-12-14T09:39:37Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-data-api-doi-ten-vnre-SUITE-test_b-r3
  exit_code: 0
  verified_at: 2026-12-14T09:39:37Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-data-api-doi-ten-vnre-SUITE-test_that-r3
  exit_code: 0
  verified_at: 2026-12-14T09:39:37Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-data-api-doi-ten-vnre-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-12-14T09:39:37Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-data-api-doi-ten-vnre-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2026-12-14T09:39:37Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-data-api-doi-ten-vnre-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r3
  exit_code: 0
  verified_at: 2026-12-14T09:39:37Z

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round 1 — baseline khong do lai round nay

Eval không-phân-biệt: không có.

## Variance

none — mọi eval chạy một lần, xác định, kết quả đồng đều.

## Iterations

Round 1: Cổng Bằng chứng trả lại — sửa năm chỗ đo và Ngoài-2, quay về triển khai.
Round 2: S4 chấm bị từ chối do hạ tầng (thiếu node_modules, thiếu số cloud E13), không phải lỗi tính năng; sửa E13 nạp DB máy thu và số cloud từ tệp khai.
Round 3: mọi eval E1–E14 và các lệnh suite đều qua tại commit 906e2705713a2e2baa192908fb193c6c7fd55b21.
