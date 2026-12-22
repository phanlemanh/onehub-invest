---
schema_version: 2
feature_slug: ops-cloud-hien-s03
verdict: REJECT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 06a2c14bd23163960f0661657d37a19733aa72f9
human_signoff:
---

# Evidence Report: ops-cloud-hien-s03

REJECT: chín eval E1–E9 đạt, nhưng một lệnh hồi quy không gắn eval nào bị đỏ: `node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'`.

Phần cuối đầu ra cho thấy một phép so danh sách lệch: thực tế có `src/components/ops/collections/cloud-attention.ts` và `src/components/ops/review-content.tsx`, mong đợi chỉ có `review-content.tsx`. Đọc mã thì phép so này khớp ca «ON12-AC-1 danh sách tệp quét thiếu một tệp» ở `app/tests/ops-nhan-theo-context.test.tsx`. Tệp mới `cloud-attention.ts` của vòng này không có trong `SCAN_FILES` ở `app/tests/ops-nhan/visible-strings.ts`. Đầu ra được giữ lại chỉ là phần đuôi, nên chưa biết trong bộ test còn ca nào khác đỏ.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | test | PASS |
| E8 | AC-8 | script | PASS |
| E9 | AC-9 | ui-check | PASS |

## Evidence

- eval: E1
  run_id: minted-ops-cloud-hien-s03-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ops-cloud-hien-s03/rang/chay.sh
  verified_at: 2026-12-22T15:07:16Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3
    __EXIT=0

- eval: E2
  run_id: minted-ops-cloud-hien-s03-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ops-cloud-hien-s03/rang/chay.sh
  verified_at: 2026-12-22T15:07:16Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3
    __EXIT=0

- eval: E3
  run_id: minted-ops-cloud-hien-s03-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ops-cloud-hien-s03/rang/chay.sh
  verified_at: 2026-12-22T15:07:16Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3
    __EXIT=0

- eval: E4
  run_id: minted-ops-cloud-hien-s03-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ops-cloud-hien-s03/rang/chay.sh
  verified_at: 2026-12-22T15:07:16Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3
    __EXIT=0

- eval: E5
  run_id: minted-ops-cloud-hien-s03-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ops-cloud-hien-s03/rang/chay.sh
  verified_at: 2026-12-22T15:07:16Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3
    __EXIT=0

- eval: E6
  run_id: minted-ops-cloud-hien-s03-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ops-cloud-hien-s03/rang/chay.sh
  verified_at: 2026-12-22T15:07:16Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3
    __EXIT=0

- eval: E7
  run_id: minted-ops-cloud-hien-s03-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ops-cloud-hien-s03/rang/chay.sh
  verified_at: 2026-12-22T15:07:16Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3
    __EXIT=0

- eval: E8
  run_id: minted-ops-cloud-hien-s03-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ops-cloud-hien-s03/rang/may-thu-khong-doi.sh
  verified_at: 2026-12-22T15:07:16Z
  output: |
    5/5 giống hệt
    __EXIT=0

- eval: E9
  run_id: 20261222150716
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.ui_check
  verified_at: 2026-12-22T15:07:16Z
  screenshot: evidence/E9-step1.png
  observed: |
    Đã mở từng frame bằng Read.
    ST-vh3-dut: step1 (1280 sáng) «Cần chú ý» nằm ngay dưới hàng 4 ô số; 8 việc, có «Kênh S03 · Cộng đồng đứt», nhãn đỏ «Đứt», «đứt từ 2026-12-22 21:23 (GMT+7) · đăng nhập lại ở cổng Ops trên máy thu». step2 cuộn tới «Cần chú ý», cùng nội dung. step3 khung «Ống S03»: nhãn đỏ «Kênh đứt», «Thời gian sống 24h 25%», Alert đỏ «Kênh S03 · Cộng đồng đứt từ 2026-12-22 21:23». step2b là toàn trang (khung nhìn cao 3400). step4, step5 (tối) cùng nội dung, chữ đọc rõ. step6 (390) đầu trang, ô số xếp dọc. step7 (390) «Cần chú ý» có mục «Đứt» kèm giờ, phần sau giờ bị cắt bằng «…» (câu hướng dẫn đầy đủ có ở Alert khung ống). step8 (390) khung ống nhãn đỏ xuống dòng, Alert đọc đủ. step8b toàn trang 390.
    ST-vh3-noi: step9 (sáng) «Cần chú ý» 7 việc, không có mục kênh S03. step10 khung ống nhãn xanh «Kênh kết nối», «Tín hiệu sống cuối 2026-12-22 22:04», 100%, không Alert. step9b toàn trang. step11, step12 (tối) tương ứng, đọc rõ.
    ST-vh3-do-tre: step13 nhãn vàng «Dò trễ» (không xanh), Alert vàng «Dò trễ». step13b «Cần chú ý» 8 việc, có «Dò kênh S03 · Cộng đồng trễ», nhãn «Trễ», giờ tín hiệu cuối 21:45.
    ST-vh3-cu: step14b có Alert vàng «Máy thu không đẩy số từ 2026-12-22 21:25 (GMT+7)», thanh màu ô số chuyển xám trừ «Hỏng». step14, step16 «Cần chú ý» ghi «chưa đo được: mọi phần, vì số đã cũ», không mục kênh S03. step15, step17 (sáng, tối) nhãn «Kênh kết nối» trung tính viền xám, không xanh; nhãn «Ổn», «Hoạt động» cũng không xanh.
    ST-vh3-thieu: step18 và step19 (1280; hai ảnh cùng một khung nhìn) khung «Ống S03» nhãn viền xám «Chưa có tín hiệu sống», «Tín hiệu sống cuối — · tin cuối qua cổng —», Alert «Phần còn lại…» kể cả «Cần chú ý». step18b toàn trang: ô số «—», không có vùng «Cần chú ý». step20, step21 (390; cùng một khung nhìn) thấy đủ khung ống và Alert, chữ xuống dòng đúng.
    Thấy thêm (không do vòng này): ở 1280, biểu tượng sắp xếp của tiêu đề cột đè sát/lên chữ cột kế trong bảng «Nhóm S03» («Thấy (nhật ký)»/«Qua cổng», «Vào bảng thô»/«Tài khoản») và bảng «Luồng 7 ngày qua». Tệp bảng components/ops/collections-tables.tsx không nằm trong diff so với gốc chung với main. Các vùng vòng này thêm («Cần chú ý», «Ống S03») không có chữ đè. Huy hiệu «N» của Next dev che một phần góc trái dưới (chỉ có ở dev). Người ký nên biết chỗ đè chữ ở hai bảng cũ.
  network_observed: clean
  output: |
    - PASS nền tối đọc rõ (dut, noi, cu).
    - Network: 10 phiên, 20 request XHR /api/v1/ops/change-requests đều 200; console 0 error, 1 warning preload font mỗi phiên.
    Frame: .acceptance-runs/ops-cloud-hien-s03/s4-ui/20261222150716 (E9-step*.png, E9-dom.txt, E9-network.txt)

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-ops-cloud-hien-s03-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-22T15:07:16Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-ops-cloud-hien-s03-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-22T15:07:16Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-ops-cloud-hien-s03-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 1
  verified_at: 2026-12-22T15:07:16Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-ops-cloud-hien-s03-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-22T15:07:16Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-ops-cloud-hien-s03-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-22T15:07:16Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: r1-l14-1-20261222150716
  exit_code: 0
  verified_at: 2026-12-22T15:07:16Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-ops-cloud-hien-s03-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-22T15:07:16Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-ops-cloud-hien-s03-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-22T15:07:16Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-ops-cloud-hien-s03-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-22T15:07:16Z

## Known limits

- E9, màn 390 px: mục kênh đứt trong «Cần chú ý» bị cắt bằng «…» sau giờ đứt. Câu hướng dẫn đầy đủ đọc được ở Alert của khung «Ống S03».
- E9, màn 1280 px: biểu tượng sắp xếp đè lên tiêu đề cột ở bảng «Nhóm S03» và bảng «Luồng 7 ngày qua». Tệp bảng này không nằm trong diff của vòng.

## Ngoài hợp đồng

- Có 15 phát hiện ngoài hợp đồng chờ người quyết ở Cổng Bằng chứng, chi tiết ở `review-findings.md`.

## Analyst

none — không eval nào được ghi nhận xanh ở cả nhánh lẫn baseline. Baseline của mọi eval là n-a, nên cũng chưa có bằng chứng eval nào đỏ trên code cũ.

### Baseline khong do

- bash _acceptance/ops-cloud-hien-s03/rang/chay.sh AC-1: bo qua baseline: tep _acceptance/ops-cloud-hien-s03/rang/chay.sh co o cay dang kiem nhung chua co o merge-base a1bd67d39a669e2197376b7ea8cf670ea28d76f1 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/ops-cloud-hien-s03/rang/chay.sh AC-2: bo qua baseline: tep _acceptance/ops-cloud-hien-s03/rang/chay.sh co o cay dang kiem nhung chua co o merge-base a1bd67d39a669e2197376b7ea8cf670ea28d76f1 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/ops-cloud-hien-s03/rang/chay.sh AC-3: bo qua baseline: tep _acceptance/ops-cloud-hien-s03/rang/chay.sh co o cay dang kiem nhung chua co o merge-base a1bd67d39a669e2197376b7ea8cf670ea28d76f1 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/ops-cloud-hien-s03/rang/chay.sh AC-4: bo qua baseline: tep _acceptance/ops-cloud-hien-s03/rang/chay.sh co o cay dang kiem nhung chua co o merge-base a1bd67d39a669e2197376b7ea8cf670ea28d76f1 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/ops-cloud-hien-s03/rang/chay.sh AC-5: bo qua baseline: tep _acceptance/ops-cloud-hien-s03/rang/chay.sh co o cay dang kiem nhung chua co o merge-base a1bd67d39a669e2197376b7ea8cf670ea28d76f1 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/ops-cloud-hien-s03/rang/chay.sh AC-6: bo qua baseline: tep _acceptance/ops-cloud-hien-s03/rang/chay.sh co o cay dang kiem nhung chua co o merge-base a1bd67d39a669e2197376b7ea8cf670ea28d76f1 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/ops-cloud-hien-s03/rang/chay.sh AC-7: bo qua baseline: tep _acceptance/ops-cloud-hien-s03/rang/chay.sh co o cay dang kiem nhung chua co o merge-base a1bd67d39a669e2197376b7ea8cf670ea28d76f1 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/ops-cloud-hien-s03/rang/may-thu-khong-doi.sh: bo qua baseline: tep _acceptance/ops-cloud-hien-s03/rang/may-thu-khong-doi.sh co o cay dang kiem nhung chua co o merge-base a1bd67d39a669e2197376b7ea8cf670ea28d76f1 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — không eval nào chạy nhiều lần cho kết quả lẫn lộn.

## Iterations

Round 1: E1–E9 đạt; lệnh hồi quy `app_ui` (`cd app && npm test`) đỏ vì tệp mới `cloud-attention.ts` chưa kê vào `SCAN_FILES`. Trả về bước viết mã. Giờ `verified_at` trong báo cáo là giờ mở vòng (`generated_at` của `s4-args.json`).
