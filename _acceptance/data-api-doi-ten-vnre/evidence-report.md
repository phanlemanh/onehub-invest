---
schema_version: 2
feature_slug: data-api-doi-ten-vnre
verdict: REJECT
failed_evals: ["E13"]
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: eb330d4cc5f3227129d3a0e4b14d211866ccafe6
human_signoff:
---

# Evidence Report: data-api-doi-ten-vnre

Vòng 2. Một eval hỏng: E13 (AC-5). Probe đếm khoá họ cũ không quyết được vì cloud chưa có số. Các eval còn lại xanh. Bốn lệnh suite hồi quy cũng hỏng và không gắn eval nào (xem mục Lệnh suite).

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
| E13 | AC-5 | script | FAIL |
| E14 | AC-10 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-data-api-doi-ten-vnre-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb36_ten
  verified_at: 2026-12-14T05:14:08Z
  output: |
    cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/ten-vnre.test.ts
    ℹ duration_ms 194.622166

- eval: E2
  run_id: minted-data-api-doi-ten-vnre-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb36_ten
  verified_at: 2026-12-14T05:14:08Z
  output: |
    cùng lệnh với E1 (test/ten-vnre.test.ts)
    ℹ duration_ms 194.622166

- eval: E3
  run_id: minted-data-api-doi-ten-vnre-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb36_ten
  verified_at: 2026-12-14T05:14:08Z
  output: |
    cùng lệnh với E1 (test/ten-vnre.test.ts)
    ℹ duration_ms 194.622166

- eval: E4
  run_id: minted-data-api-doi-ten-vnre-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb36_ten
  verified_at: 2026-12-14T05:14:08Z
  output: |
    cùng lệnh với E1 (test/ten-vnre.test.ts)
    ℹ duration_ms 194.622166

- eval: E5
  run_id: minted-data-api-doi-ten-vnre-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb16
  verified_at: 2026-12-14T05:14:08Z
  output: |
    node _acceptance/ops-khach-api/probes/bay-ca.mjs
    bay-ca: 7/7 đúng tên, skipped 0

- eval: E6
  run_id: r2-l3-1-20261214051408
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb14
  verified_at: 2026-12-14T05:14:08Z
  output: |
    bash db/db-thu.sh oneinvest_suite_pb14 --chay-trong sh -c 'cd data-api && node --import tsx --test ... test/khoa-khach.test.ts test/auth-dong.test.ts'
    ℹ duration_ms 47584.796208

- eval: E7
  run_id: minted-data-api-doi-ten-vnre-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb36_pham_vi
  verified_at: 2026-12-14T05:14:08Z
  output: |
    node _acceptance/data-api-doi-ten-vnre/probes/pham-vi.mjs
    chiều đỏ: bắt đủ 4/4 lời (dòng logic, chuỗi route, dòng xoá thuần, tệp db/)

- eval: E8
  run_id: minted-data-api-doi-ten-vnre-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.data_api
  verified_at: 2026-12-14T05:14:08Z
  output: |
    cd data-api && npm run typecheck
    (không có lỗi kiểu)

- eval: E9
  run_id: minted-data-api-doi-ten-vnre-E9-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb36_duong_day
  verified_at: 2026-12-14T05:14:08Z
  output: |
    AC-7 đường đẩy trỏ https://github.com/phanlemanh/vnre-data-api.git: 2 lệnh đẩy, 0 địa chỉ cũ dưới tools/ và scripts/; chiều đỏ bắt được bản chép cũ

- eval: E10
  run_id: minted-data-api-doi-ten-vnre-E10-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb36_pham_vi
  verified_at: 2026-12-14T05:14:08Z
  output: |
    cùng lệnh với E7 (pham-vi.mjs), phần AC-8
    chiều đỏ: bắt đủ 4/4 lời (dòng logic, chuỗi route, dòng xoá thuần, tệp db/)

- eval: E11
  run_id: minted-data-api-doi-ten-vnre-E11-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb36_tu_vung
  verified_at: 2026-12-14T05:14:08Z
  output: |
    AC-9 CONTEXT.md: VNRE Data API (Code, _Avoid_ tên cũ), Khoá khách vnre_live_ · 16 ký tự đầu, Khoá thử vnre_test_; chiều đỏ bắt bản chép họ cũ

- eval: E12
  run_id: minted-data-api-doi-ten-vnre-E12-r2
  exit_code: 0
  baseline: n-a
  verifier: scripts/ui-capture.sh
  verified_at: 2026-12-14T05:14:08Z
  screenshot: evidence/E12-tong-quan.png   # khung thứ hai: evidence/E12-xac-thuc.png
  observed: |
    E12-tong-quan.png (1280 px): thanh đầu trang "VNRE Data API — Tài liệu" cùng menu (Tổng quan đang chọn, Bắt đầu nhanh, Xác thực, ...). H1 "Tổng quan"; đoạn mở đầu "VNRE Data API trả dữ liệu bất động sản Việt Nam..."; "Phiên bản API hiện tại: 0.2.0". Chân trang "VNRE Data API · phiên bản 0.2.0". Không thấy "OneHub". Tab title (từ HTML) "Tổng quan — VNRE Data API". Khớp Expected.
    E12-xac-thuc.png (1280 px): thanh đầu trang "VNRE Data API — Tài liệu", mục Xác thực được chọn. H1 "Xác thực"; câu đầu "Khoá có tiền tố vnre_live_ (khoá thật) hoặc vnre_test_ (khoá thử), do VNRE cấp theo thoả thuận với tổ chức của bạn." Chân trang "VNRE Data API · phiên bản 0.2.0". Không thấy "OneHub". Tab title (từ HTML) "Xác thực — VNRE Data API". Khớp Expected.
  network_observed: n-a (driver)
  output: |
    Ghi chú: ui-capture.sh in "bề rộng: không đo được" (không đo được bề rộng, nhưng ảnh rộng 1280 px). HTML thô lưu kèm: E12-tong-quan.html, E12-xac-thuc.html. Driver là curl+grep và capture, không có network browser tool nên không có E12-network.txt.

- eval: E13
  run_id: minted-data-api-doi-ten-vnre-E13-r2
  exit_code: 2
  baseline: n-a
  verifier: config:executors.script.pb36_dem_khoa_cu
  verified_at: 2026-12-14T05:14:08Z
  output: |
    node _acceptance/data-api-doi-ten-vnre/probes/dem-khoa-cu.mjs
    AC-5 đối chứng câu đếm: bảng tạm cấy 6 dòng → 2 khoá họ cũ còn hiệu lực (đúng); bản bỏ thoát dấu gạch dưới ra 3 (bị bắt)
    AC-5 khoá họ cũ còn hiệu lực: máy thu 0 (2026-12-14T05:19:27.378Z) · cloud chưa có số (không ghi)
    AC-5 thiếu số — chưa quyết được

- eval: E14
  run_id: minted-data-api-doi-ten-vnre-E14-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb36_lich_su
  verified_at: 2026-12-14T05:14:08Z
  output: |
    AC-10 chiều đỏ: lịch sử kiểu cũ có 179 dòng khớp trong 40 commit gần nhất chạm data-api/

### Lệnh suite (hồi quy)

Bốn lệnh đầu (agent, app_ui, pipeline_a, pipeline_b) hỏng và không gắn eval nào. Đầu ra cho thấy nhiều tệp test hỏng ngay lúc nạp (`test failed` ở dòng 1:1, trong vài chục mili giây). Việc này chưa được phân tích nguyên nhân ở vòng này.

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-data-api-doi-ten-vnre-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 1
  verified_at: 2026-12-14T05:14:08Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-data-api-doi-ten-vnre-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-14T05:14:08Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-data-api-doi-ten-vnre-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 1
  verified_at: 2026-12-14T05:14:08Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-data-api-doi-ten-vnre-SUITE-test_a-r2
  exit_code: 1
  verified_at: 2026-12-14T05:14:08Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-data-api-doi-ten-vnre-SUITE-test_b-r2
  exit_code: 1
  verified_at: 2026-12-14T05:14:08Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-data-api-doi-ten-vnre-SUITE-test_that-r2
  exit_code: 0
  verified_at: 2026-12-14T05:14:08Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-data-api-doi-ten-vnre-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-14T05:14:08Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-data-api-doi-ten-vnre-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-14T05:14:08Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-data-api-doi-ten-vnre-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2026-12-14T05:14:08Z

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round 1 — baseline khong do lai round nay. Moi eval ghi baseline n-a (round nay khong do).

Eval không-phân-biệt: không có.

Lệnh fail không gắn eval (ghi để người quyết): bốn lệnh suite (agent, app_ui, pipeline_a, pipeline_b) ở mục Lệnh suite, cộng lệnh của E13 (đã tính vào failed_evals).

## Variance

none — mọi eval đều chạy một lần (deterministic), không có pass_rate hỗn hợp.

## Iterations

Round 1: Cổng Bằng chứng trả lại, đã sửa năm chỗ ở commit eb330d4cc (PB36 sửa năm chỗ trả lại ở Cổng Bằng chứng vòng 1; Gate 2 trả lại: sửa bốn chỗ đo và Ngoài-2 rồi chấm vòng 2).
Round 2: E13 hỏng — probe đếm khoá họ cũ: máy thu 0, cloud chưa có số nên không quyết được (thiếu số ở phía cloud, giám sát cần chạy phần Management API chỉ đọc). Bốn lệnh suite hồi quy (agent, app_ui, pipeline_a, pipeline_b) cũng hỏng, không gắn eval. Trả lại cho bước triển khai/giám sát.
