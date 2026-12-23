---
schema_version: 2
feature_slug: ops-cloud-hien-s03
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: cb120c636bb5b706a5d95da04688903cac340079
human_signoff: Mạnh 2026-12-23
---

# Evidence Report: ops-cloud-hien-s03

PASS (vòng 2): chín eval E1–E9 đạt và chín lệnh hồi quy đều xanh. E1–E7 chạy lại trong vòng này. E8 và E9 mang từ vòng 1 vì phần đổi từ vòng 1 không chạm `paths` của hai eval ấy.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | test | PASS |
| E8 | AC-8 | script | PASS (mang từ vòng 1) |
| E9 | AC-9 | ui-check | PASS (mang từ vòng 1) |

## Evidence

- eval: E1
  run_id: minted-ops-cloud-hien-s03-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ops-cloud-hien-s03/rang/chay.sh
  verified_at: 2026-12-22T16:21:20Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3
    __EXIT=0

- eval: E2
  run_id: minted-ops-cloud-hien-s03-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ops-cloud-hien-s03/rang/chay.sh
  verified_at: 2026-12-22T16:21:20Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3
    __EXIT=0

- eval: E3
  run_id: minted-ops-cloud-hien-s03-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ops-cloud-hien-s03/rang/chay.sh
  verified_at: 2026-12-22T16:21:20Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3
    __EXIT=0

- eval: E4
  run_id: minted-ops-cloud-hien-s03-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ops-cloud-hien-s03/rang/chay.sh
  verified_at: 2026-12-22T16:21:20Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3
    __EXIT=0

- eval: E5
  run_id: minted-ops-cloud-hien-s03-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ops-cloud-hien-s03/rang/chay.sh
  verified_at: 2026-12-22T16:21:20Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3
    __EXIT=0

- eval: E6
  run_id: minted-ops-cloud-hien-s03-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ops-cloud-hien-s03/rang/chay.sh
  verified_at: 2026-12-22T16:21:20Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3
    __EXIT=0

- eval: E7
  run_id: minted-ops-cloud-hien-s03-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ops-cloud-hien-s03/rang/chay.sh
  verified_at: 2026-12-22T16:21:20Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3
    __EXIT=0

- eval: E8
  run_id: minted-ops-cloud-hien-s03-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ops-cloud-hien-s03/rang/may-thu-khong-doi.sh
  verified_at: 2026-12-22T15:07:16Z
  carried_from_round: 1
  note: carry-forward tu round 1 — delta khong cham paths cua eval
  output: |
    5/5 giống hệt
    __EXIT=0

- eval: E9
  run_id: 20261222150716
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.ui_check
  verified_at: 2026-12-22T15:07:16Z
  carried_from_round: 1
  note: carry-forward tu round 1 — delta khong cham paths cua eval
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

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-ops-cloud-hien-s03-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-22T16:21:20Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-ops-cloud-hien-s03-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-22T16:21:20Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-ops-cloud-hien-s03-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-22T16:21:20Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-ops-cloud-hien-s03-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-22T16:21:20Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-ops-cloud-hien-s03-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-22T16:21:20Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: r2-l13-1-20261222162120
  exit_code: 0
  verified_at: 2026-12-22T16:21:20Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-ops-cloud-hien-s03-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-22T16:21:20Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-ops-cloud-hien-s03-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-22T16:21:20Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-ops-cloud-hien-s03-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2026-12-22T16:21:20Z

## Known limits

- E9, màn 390 px: mục kênh đứt trong «Cần chú ý» bị cắt bằng «…» sau giờ đứt. Câu hướng dẫn đầy đủ đọc được ở Alert của khung «Ống S03».
- E9, màn 1280 px: biểu tượng sắp xếp đè lên tiêu đề cột ở bảng «Nhóm S03» và bảng «Luồng 7 ngày qua». Tệp bảng này không nằm trong diff của vòng.
- E8 so mã của cây với gốc chung của nhánh và `origin/main`. Sau khi gộp, hai cây trùng nhau nên phép so có thể xanh rỗng.
- E1–E7: đầu ra giữ lại chỉ là phần đuôi, không có các dòng đếm ca.
- Đối chiếu trên dữ liệu thật ở máy chủ (mục «Đường đo» của hợp đồng) chưa làm trong vòng.

## Ngoài hợp đồng

- Có phát hiện ngoài hợp đồng chờ người quyết ở Cổng Bằng chứng: 10 mục mới của vòng 2 và 15 mục mang từ vòng 1 (không chấm lại, một số trùng nội dung với mục mới). Chi tiết ở `review-findings.md`.

## Analyst

carried tu round 1 — baseline khong do lai round nay

none — không eval nào được ghi nhận xanh ở cả nhánh lẫn baseline. Baseline của mọi eval là n-a, nên cũng chưa có bằng chứng eval nào đỏ trên code cũ.

### Baseline khong do

- E1–E8 (ở vòng 1): tệp lệnh `_acceptance/ops-cloud-hien-s03/rang/chay.sh` và `rang/may-thu-khong-doi.sh` chưa có ở merge-base a1bd67d39a669e2197376b7ea8cf670ea28d76f1; eval mới, chạy trên code cũ không phân biệt được gì.
- E9: eval ui-check, không có số đo baseline.

## Variance

none — không eval nào chạy nhiều lần cho kết quả lẫn lộn.

## Iterations

Round 1: E1–E9 đạt; lệnh hồi quy `app_ui` (`cd app && npm test`) đỏ vì tệp mới `cloud-attention.ts` chưa kê vào `SCAN_FILES`. Trả về bước viết mã.

Round 2: E1–E7 chạy lại và đạt; E8, E9 mang từ vòng 1; chín lệnh hồi quy xanh, gồm `app_ui`. Giờ `verified_at` là giờ mở vòng tương ứng (`generated_at` của `s4-args.json`).
