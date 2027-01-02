---
schema_version: 2
feature_slug: gom-tin-thue-cung-can
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 81808e1a99ff9f43e40070613d91c6e003d48154
human_signoff: Mạnh 2027-01-02
---

# Evidence Report: gom-tin-thue-cung-can

còn 1 mục trong hợp đồng chưa định đoạt — người quyết ở Cổng Bằng chứng

Vòng chấm 3. Tám eval và các lệnh suite đều đạt. Người ký đọc `review-findings.md` trước khi quyết: có một phát hiện trong hợp đồng ở AC-2 (hai căn thuê khác số viết kiểu «S5.03-1208» vẫn bị gom khi chung ảnh) và hai phát hiện ngoài hợp đồng.

Giờ `verified_at` trong các khối dưới lấy theo dấu giờ nằm trong mã lượt chạy của vòng này (20270102080521).

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-6 | ui-check | PASS |
| E8 | AC-7 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-gom-tin-thue-cung-can-E1-r3
  exit_code: 0
  baseline: n-a
  verifier: pipeline/scripts/nhom-cung-can-thue.test.mjs
  verified_at: 2027-01-02T08:05:21Z
  output: |
    ℹ duration_ms 170.420209
    __EXIT=0

- eval: E2
  run_id: minted-gom-tin-thue-cung-can-E2-r3
  exit_code: 0
  baseline: n-a
  verifier: pipeline/scripts/nhom-cung-can-thue.test.mjs
  verified_at: 2027-01-02T08:05:21Z
  output: |
    ℹ duration_ms 1848.424333
    __EXIT=0

- eval: E3
  run_id: r3-l3-1-20270102080521
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/gom-tin-thue-cung-can/probes/dem-that.sh
  verified_at: 2027-01-02T08:05:21Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

- eval: E4
  run_id: minted-gom-tin-thue-cung-can-E4-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/gom-tin-thue-cung-can/probes/doc-tay.mjs
  verified_at: 2027-01-02T08:05:21Z
  output: |
    XANH: đọc tay
    __EXIT=0

- eval: E5
  run_id: r3-l5-1-20270102080521
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/gom-tin-thue-cung-can/probes/ghi-hai-lan.sh
  verified_at: 2027-01-02T08:05:21Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

- eval: E6
  run_id: r3-l6-1-20270102080521
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2027-01-02T08:05:21Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

- eval: E7
  run_id: 20270102080521
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.ui_check
  verified_at: 2027-01-02T08:05:21Z
  screenshot: evidence/E7-step1.png
  observed: |
    step1 (1440 sáng): /ops «Căn giá tốt», đang chọn «Cho thuê», bảng 7 hàng (1–7 / 7). Chỉ hàng đầu (Căn hộ · 2PN, Phường Thử, 8 tr, Người Thử Một) có dòng «3 tin · 2 người rao», hiện đủ chữ; sáu hàng còn lại không có dòng số tin.
    step2 (375 sáng): mục Cho thuê, hàng đầu ghi đủ «3 tin · 2 người rao», không bị cắt; hàng thứ hai không có dòng này. Khung chỉ thấy hai hàng đầu; số một dòng trên cả bảng lấy từ ban-chay.json (soDong3=1).
    step3 (1440 sáng): sheet «Căn hộ · 2PN · Phường Thử», mục «Tin cùng căn» ghi «3 tin · 2 người rao», câu «Máy gom theo mã, ảnh hoặc chữ bài giống nhau, chưa ai gọi xác minh.» đọc rõ. Ba dòng: Người Thử Một (Đang xem) 8 tr; Người Thử Một 8 tr; Người Thử Hai Có Tên Khá Dài Để Soát Chỗ Hẹp 8,1 tr; đều thấy lần cuối 2027-01-01.
    step4 (1440 tối): cùng nội dung sheet trên nền tối, câu giải thích màu xám vẫn đọc được, đủ ba dòng.
    step5 (375 sáng): sheet chiếm trọn màn, câu giải thích xuống hai dòng và đọc đủ, ba dòng tin; tên dài của dòng ba bị rút thành «Người Thử Hai Có Tên Khá …».
    step6 (375 tối): giống step5 trên nền tối, câu giải thích đọc được, ba dòng, tên dài cũng rút bằng «…».
    step7 (1440 tối): danh sách 7 hàng, chỉ hàng đầu ghi «3 tin · 2 người rao».
    step8 (375 tối): hàng đầu ghi đủ «3 tin · 2 người rao», không bị cắt.
  network_observed: n-a (driver)
  output: |
    PASS đọc 8 khung bằng Read, khớp Expected (chi tiết ở observed)
    Ghi chú, không tính là trượt: ở 375 trong sheet, tên người rao dài «Người Thử Hai Có Tên Khá Dài Để Soát Chỗ Hẹp» bị rút bằng dấu «…» (sáng và tối). Yêu cầu «chữ không bị cắt» ở bước 2 là cho dòng danh sách, dòng đó hiện đủ.
    Khung đã lưu: evidence/E7-step1.png (danh sách 1440 sáng), E7-step2.png (danh sách 375 sáng), E7-step3.png (sheet 1440 sáng), E7-step4.png (sheet 1440 tối), E7-step5.png (sheet 375 sáng), E7-step6.png (sheet 375 tối), E7-step7.png (danh sách 1440 tối), E7-step8.png (danh sách 375 tối).

- eval: E8
  run_id: minted-gom-tin-thue-cung-can-E8-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/gom-tin-thue-cung-can/probes/gt19-va-lui.sh
  verified_at: 2027-01-02T08:05:21Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-gom-tin-thue-cung-can-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 0
  verified_at: 2027-01-02T08:05:21Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-gom-tin-thue-cung-can-SUITE-lint-r3
  exit_code: 0
  verified_at: 2027-01-02T08:05:21Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-gom-tin-thue-cung-can-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r3
  exit_code: 0
  verified_at: 2027-01-02T08:05:21Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-gom-tin-thue-cung-can-SUITE-test_a-r3
  exit_code: 0
  verified_at: 2027-01-02T08:05:21Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-gom-tin-thue-cung-can-SUITE-test_b-r3
  exit_code: 0
  verified_at: 2027-01-02T08:05:21Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-gom-tin-thue-cung-can-SUITE-test_that-r3
  exit_code: 0
  verified_at: 2027-01-02T08:05:21Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-gom-tin-thue-cung-can-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2027-01-02T08:05:21Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-gom-tin-thue-cung-can-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2027-01-02T08:05:21Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-gom-tin-thue-cung-can-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r3
  exit_code: 0
  verified_at: 2027-01-02T08:05:21Z

## Known limits

- Hợp đồng ghi các kiểu viết mã mà luật còn có thể gom nhầm hoặc tách nhầm, và giới hạn đã biết của GT19 (xem `contract.md`).

## Ngoài hợp đồng

- Hai phát hiện về độ chặt của phép tự kiểm, chờ người quyết ở Cổng Bằng chứng (xem `review-findings.md`).

## Analyst

none — không eval nào đạt trên cả nhánh lẫn baseline. Baseline của mọi eval vòng này là n-a, nên khả năng phân biệt của eval chưa được đo bằng A/B. E7 có baseline n-a và không có lý do đi kèm.

### Baseline khong do

- cd pipeline && node --test --test-name-pattern=GT21-AC-1 scripts/nhom-cung-can-thue.test.mjs: bo qua baseline: tep pipeline/scripts/nhom-cung-can-thue.test.mjs co o cay dang kiem nhung chua co o merge-base 61a7f9a6fda89c7c6ed0514d0fcd42824a34b2c4 — eval moi, chay tren code cu khong phan biet gi
- cd pipeline && node --test --test-name-pattern=GT21-AC-2 scripts/nhom-cung-can-thue.test.mjs: bo qua baseline: tep pipeline/scripts/nhom-cung-can-thue.test.mjs co o cay dang kiem nhung chua co o merge-base 61a7f9a6fda89c7c6ed0514d0fcd42824a34b2c4 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/gom-tin-thue-cung-can/probes/dem-that.sh: bo qua baseline: tep _acceptance/gom-tin-thue-cung-can/probes/dem-that.sh co o cay dang kiem nhung chua co o merge-base 61a7f9a6fda89c7c6ed0514d0fcd42824a34b2c4 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/gom-tin-thue-cung-can/probes/doc-tay.mjs --kiem: bo qua baseline: tep _acceptance/gom-tin-thue-cung-can/probes/doc-tay.mjs co o cay dang kiem nhung chua co o merge-base 61a7f9a6fda89c7c6ed0514d0fcd42824a34b2c4 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/gom-tin-thue-cung-can/probes/ghi-hai-lan.sh: bo qua baseline: tep _acceptance/gom-tin-thue-cung-can/probes/ghi-hai-lan.sh co o cay dang kiem nhung chua co o merge-base 61a7f9a6fda89c7c6ed0514d0fcd42824a34b2c4 — eval moi, chay tren code cu khong phan biet gi
- cd app && bash ../db/db-thu.sh oneinvest_suite_gt21_man --chay node --import tsx --test tests/deals-nhom-thue.test.tsx: bo qua baseline: tep app/tests/deals-nhom-thue.test.tsx co o cay dang kiem nhung chua co o merge-base 61a7f9a6fda89c7c6ed0514d0fcd42824a34b2c4 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/gom-tin-thue-cung-can/probes/gt19-va-lui.sh: bo qua baseline: tep _acceptance/gom-tin-thue-cung-can/probes/gt19-va-lui.sh co o cay dang kiem nhung chua co o merge-base 61a7f9a6fda89c7c6ed0514d0fcd42824a34b2c4 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — không eval nào chạy nhiều lần cho kết quả lẫn lộn.

## Iterations

Round 1: dừng giữa chừng vì chắc chắn đỏ (một ca từ vựng ở pipeline, E8 đỏ vì dòng status đổi khi mở lại GT19, số căn viết liền bị coi là mã môi giới trái AC-2). Quay lại sửa.
Round 2: ở 632d1eae3, dừng giữa chừng (bộ app đỏ vì bản dựng cũ của nhánh khác trong cây chấm; hai lỗi gom ở AC-2 và AC-1, AC-3). Quay lại sửa.
Round 3: tám eval và các lệnh suite đều đạt; vòng cuối của trần ba vòng, phát hiện trong hợp đồng ở AC-2 chuyển người quyết.
