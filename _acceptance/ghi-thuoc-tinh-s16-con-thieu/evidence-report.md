---
schema_version: 2
feature_slug: ghi-thuoc-tinh-s16-con-thieu
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 0edd97543f180d45c6318a9a0155a15137a5db52
human_signoff: Mạnh 2026-12-25
---

# Evidence Report: ghi-thuoc-tinh-s16-con-thieu

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E11 | AC-2 | script | PASS |
| E12 | AC-9 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | test | PASS |
| E9 | AC-8 | ui-check | PASS |
| E10 | AC-9 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-ghi-thuoc-tinh-s16-con-thieu-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ghi-thuoc-tinh-s16-con-thieu/probes/may-thu.sh
  verified_at: 2026-12-24T11:29:26Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E11
  run_id: minted-ghi-thuoc-tinh-s16-con-thieu-E11-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ghi-thuoc-tinh-s16-con-thieu/probes/may-thu.sh
  verified_at: 2026-12-24T11:29:26Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E12
  run_id: minted-ghi-thuoc-tinh-s16-con-thieu-E12-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ghi-thuoc-tinh-s16-con-thieu/probes/may-thu.sh
  verified_at: 2026-12-24T11:29:26Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E2
  run_id: minted-ghi-thuoc-tinh-s16-con-thieu-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ghi-thuoc-tinh-s16-con-thieu/probes/db.sh
  verified_at: 2026-12-24T11:29:26Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E3
  run_id: minted-ghi-thuoc-tinh-s16-con-thieu-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ghi-thuoc-tinh-s16-con-thieu/probes/db.sh
  verified_at: 2026-12-24T11:29:26Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E4
  run_id: minted-ghi-thuoc-tinh-s16-con-thieu-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ghi-thuoc-tinh-s16-con-thieu/probes/db.sh
  verified_at: 2026-12-24T11:29:26Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E5
  run_id: minted-ghi-thuoc-tinh-s16-con-thieu-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ghi-thuoc-tinh-s16-con-thieu/probes/db.sh
  verified_at: 2026-12-24T11:29:26Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E6
  run_id: minted-ghi-thuoc-tinh-s16-con-thieu-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ghi-thuoc-tinh-s16-con-thieu/probes/db.sh
  verified_at: 2026-12-24T11:29:26Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E7
  run_id: minted-ghi-thuoc-tinh-s16-con-thieu-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ghi-thuoc-tinh-s16-con-thieu/probes/db.sh
  verified_at: 2026-12-24T11:29:26Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E8
  run_id: minted-ghi-thuoc-tinh-s16-con-thieu-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ghi-thuoc-tinh-s16-con-thieu/probes/app.sh
  verified_at: 2026-12-24T11:29:26Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E9
  run_id: 20261224112926
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.ui_check
  verified_at: 2026-12-24T11:29:26Z
  screenshot: evidence/E9-step1.png
  observed: |
    E9-step1.png (rộng 1280, sáng; email ở thanh bên đã che bằng khối đen): trang Vận hành > Danh bạ > Khu Mẫu Beta, 8/8 căn có thuộc tính, bảng «Toà và căn» đã cuộn ngang tới cột Loại hình, thấy đủ 8 hàng căn. Cột Loại hình từ trên xuống: Chưa chốt loại hình, Chưa chốt loại hình, —, Mặt bằng, Chưa chốt loại hình, Chưa chốt loại hình, Chưa chốt loại hình, Mặt bằng. Nhãn nằm gọn giữa cột Loại hình và cột Giá chủ đầu tư, không tràn, không xuống dòng. Do cuộn ngang nên cột Toà · căn và Bậc nằm ngoài khung; ánh xạ hàng với mã BL1-01..08 lấy từ DOM.

    E9-step2.png (rộng 1280, nền tối): cùng nội dung và thứ tự 8 giá trị như bước 1 (5 nhãn viền «Chưa chốt loại hình», 1 «—», 2 «Mặt bằng»). Chữ đọc được trên nền tối, không tràn cột, email đã che.

    E9-step3.png (390): bảng mở toà BL1, thấy các hàng mau-beta/BL1-01..06, cột Toà · căn và một phần cột Bậc; không có cột Loại hình; trang không tràn ngang.

    E9-step3b.png (390, bảng cuộn ngang trong khung riêng tới cột Giá chủ đầu tư): thấy các cột Diện tích, PN · WC, Giá chủ đầu tư nối liền nhau. Không có cột Hướng, Loại hình, Thuộc tính từ giữa hay cạnh chúng. Khớp Expected.
  network_observed: clean
  output: |
    Cách chụp: dùng playwright-cli qua script tạm ở scratchpad (capture.ui của kho chỉ mở URL, không bấm được); đăng nhập bằng loginState của scripts/ui-capture-login.mjs với tài khoản thử. Cửa sổ cao 1400 ở bước 1, 2 (rộng giữ 1280) để thấy đủ 8 hàng.

    Ghi chú ngoài Expected (không tính fail): (1) ở 1280, cột Loại hình nằm ngoài khung nhìn ban đầu, phải cuộn ngang trong bảng mới thấy. (2) ở 390, cuộn bảng hết cỡ sang phải thì ra vùng trắng; suy đoán là do bề rộng các cột đang ẩn vẫn tính vào bảng. Diff của nhánh tăng cột Loại hình từ 110 lên 150; chưa đo trên main để đối chiếu.

- eval: E10
  run_id: minted-ghi-thuoc-tinh-s16-con-thieu-E10-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ghi-thuoc-tinh-s16-con-thieu/probes/tai-lieu.sh
  verified_at: 2026-12-24T11:29:26Z
  output: |
    tai-lieu: ap.md đủ năm mục
    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-ghi-thuoc-tinh-s16-con-thieu-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-24T11:29:26Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-ghi-thuoc-tinh-s16-con-thieu-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-24T11:29:26Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-ghi-thuoc-tinh-s16-con-thieu-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-24T11:29:26Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-ghi-thuoc-tinh-s16-con-thieu-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-24T11:29:26Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-ghi-thuoc-tinh-s16-con-thieu-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-24T11:29:26Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-ghi-thuoc-tinh-s16-con-thieu-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-24T11:29:26Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-ghi-thuoc-tinh-s16-con-thieu-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-24T11:29:26Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-ghi-thuoc-tinh-s16-con-thieu-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-24T11:29:26Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-ghi-thuoc-tinh-s16-con-thieu-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-24T11:29:26Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — không eval nào được ghi là đạt trên cả nhánh lẫn baseline. Lưu ý: cũng không eval nào đo được trên baseline (mọi khối ghi n-a), nên khả năng phân biệt chưa được chứng minh bằng A/B.

Ghi chú về E4: theo sổ quyết định (d-20261224T030742Z-19), ca đo migration 113 của DA40 không chạy trong phép đo này; 17 trong 18 ca của DA40, DA48 vẫn chạy.

### Baseline khong do

- bash _acceptance/ghi-thuoc-tinh-s16-con-thieu/probes/may-thu.sh: bo qua baseline: tep _acceptance/ghi-thuoc-tinh-s16-con-thieu/probes/may-thu.sh co o cay dang kiem nhung chua co o merge-base dd32358badeaaac9d1b76280fbc38298bd56d022 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/ghi-thuoc-tinh-s16-con-thieu/probes/db.sh DA81-AC-2: bo qua baseline: tep _acceptance/ghi-thuoc-tinh-s16-con-thieu/probes/db.sh co o cay dang kiem nhung chua co o merge-base dd32358badeaaac9d1b76280fbc38298bd56d022 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/ghi-thuoc-tinh-s16-con-thieu/probes/db.sh DA81-AC-3: bo qua baseline: tep _acceptance/ghi-thuoc-tinh-s16-con-thieu/probes/db.sh co o cay dang kiem nhung chua co o merge-base dd32358badeaaac9d1b76280fbc38298bd56d022 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/ghi-thuoc-tinh-s16-con-thieu/probes/db.sh DA81-AC-4: bo qua baseline: tep _acceptance/ghi-thuoc-tinh-s16-con-thieu/probes/db.sh co o cay dang kiem nhung chua co o merge-base dd32358badeaaac9d1b76280fbc38298bd56d022 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/ghi-thuoc-tinh-s16-con-thieu/probes/db.sh DA81-AC-5: bo qua baseline: tep _acceptance/ghi-thuoc-tinh-s16-con-thieu/probes/db.sh co o cay dang kiem nhung chua co o merge-base dd32358badeaaac9d1b76280fbc38298bd56d022 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/ghi-thuoc-tinh-s16-con-thieu/probes/db.sh DA81-AC-6: bo qua baseline: tep _acceptance/ghi-thuoc-tinh-s16-con-thieu/probes/db.sh co o cay dang kiem nhung chua co o merge-base dd32358badeaaac9d1b76280fbc38298bd56d022 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/ghi-thuoc-tinh-s16-con-thieu/probes/db.sh DA81-AC-7: bo qua baseline: tep _acceptance/ghi-thuoc-tinh-s16-con-thieu/probes/db.sh co o cay dang kiem nhung chua co o merge-base dd32358badeaaac9d1b76280fbc38298bd56d022 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/ghi-thuoc-tinh-s16-con-thieu/probes/app.sh DA81-AC-8: bo qua baseline: tep _acceptance/ghi-thuoc-tinh-s16-con-thieu/probes/app.sh co o cay dang kiem nhung chua co o merge-base dd32358badeaaac9d1b76280fbc38298bd56d022 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/ghi-thuoc-tinh-s16-con-thieu/probes/tai-lieu.sh: bo qua baseline: tep _acceptance/ghi-thuoc-tinh-s16-con-thieu/probes/tai-lieu.sh co o cay dang kiem nhung chua co o merge-base dd32358badeaaac9d1b76280fbc38298bd56d022 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: mọi eval và lệnh suite đều đạt, không eval nào đỏ.
Về giờ ở verified_at: kết quả máy không ghi giờ riêng cho từng lệnh; mọi khối dùng chung mốc lấy từ run_id của lượt chụp E9.
