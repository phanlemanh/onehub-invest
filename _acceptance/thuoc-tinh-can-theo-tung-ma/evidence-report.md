---
schema_version: 2
feature_slug: thuoc-tinh-can-theo-tung-ma
verdict: BLOCKED
failed_evals: []
reason: 'node scripts/suite-neu-doi.mjs pipeline_that -- ''cd pipeline && npm run test:that'': lenh chay qua 30 phut chua xong — khai long_running: 30 cho eval trong evals.yaml (_acceptance/thuoc-tinh-can-theo-tung-ma/evals.yaml). Lenh (suite-neu-doi.mjs pipeline_that, npm run test:that) da khoi dong luc 1798174817 va khong co dong __EXIT sau 1802 giay. Log cho thay lan lap "bớt thợ — cụm đã có 4 DB pipeline_that đang sống (trần 4); chạy với 1 thợ", va nhanh ssh toi M5 (may-phu) khong xuat them dau ra sau khoang 19 phut. Da dung tien trinh (pid 69804 va nhanh con) bang TERM theo pid do minh khoi dong; tien trinh bao "dung-cay: dừng lượt — stdin đóng". Chua co PASS/FAIL nao duoc suy ra.'
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: bbe4a0ca22264006776b396942057c94b5873de5
human_signoff:
---

# Evidence Report: thuoc-tinh-can-theo-tung-ma

Vòng này bị chặn vì một lệnh suite chưa chạy xong (`pipeline_that`). Ngoài ra lệnh suite `pipeline_b` chạy xong và không đạt. 11 eval của hợp đồng đều đạt.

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
| E9 | AC-8 | script | PASS |
| E10 | AC-1 | test | PASS |
| E11 | AC-1 | ui-check | PASS |

## Evidence

Về mốc giờ `verified_at`: kết quả máy không ghi giờ riêng cho từng lệnh. Các khối dưới dùng mốc trong mã lần chạy `r1-l1-1-20261225041416`, riêng lệnh `pipeline_that` dùng giờ khởi động ghi trong lý do bị chặn.

Đuôi đầu ra được giữ của các probe chạy qua máy phụ chỉ có dòng xuất xứ và dòng kết thúc, không có các số đo mà `expected` nêu (ví dụ số ô, số giây, trung vị).

- eval: E1
  run_id: r1-l1-1-20261225041416
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-tinh-can-theo-tung-ma/probes/may-thu.sh
  verified_at: 2026-12-25T04:14:16Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

- eval: E2
  run_id: r1-l1-1-20261225041416
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-tinh-can-theo-tung-ma/probes/may-thu.sh
  verified_at: 2026-12-25T04:14:16Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

- eval: E3
  run_id: minted-thuoc-tinh-can-theo-tung-ma-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-tinh-can-theo-tung-ma/probes/db.sh
  verified_at: 2026-12-25T04:14:16Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

- eval: E4
  run_id: minted-thuoc-tinh-can-theo-tung-ma-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-tinh-can-theo-tung-ma/probes/db.sh
  verified_at: 2026-12-25T04:14:16Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

- eval: E5
  run_id: minted-thuoc-tinh-can-theo-tung-ma-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-tinh-can-theo-tung-ma/probes/db.sh
  verified_at: 2026-12-25T04:14:16Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

- eval: E6
  run_id: minted-thuoc-tinh-can-theo-tung-ma-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-tinh-can-theo-tung-ma/probes/db.sh
  verified_at: 2026-12-25T04:14:16Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

- eval: E7
  run_id: minted-thuoc-tinh-can-theo-tung-ma-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-tinh-can-theo-tung-ma/probes/db.sh
  verified_at: 2026-12-25T04:14:16Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

- eval: E8
  run_id: r1-l1-1-20261225041416
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-tinh-can-theo-tung-ma/probes/may-thu.sh
  verified_at: 2026-12-25T04:14:16Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

- eval: E9
  run_id: minted-thuoc-tinh-can-theo-tung-ma-E9-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-tinh-can-theo-tung-ma/probes/tai-lieu.sh
  verified_at: 2026-12-25T04:14:16Z
  output: |
    tai-lieu: ap.md đủ sáu mục, tài liệu quy ước và pipeline/CLAUDE.md nêu luật mới
    __EXIT=0

- eval: E10
  run_id: minted-thuoc-tinh-can-theo-tung-ma-E10-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-tinh-can-theo-tung-ma/probes/app.sh
  verified_at: 2026-12-25T04:14:16Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

- eval: E11
  run_id: minted-thuoc-tinh-can-theo-tung-ma-E11-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.ui_check
  verified_at: 2026-12-25T04:14:16Z
  screenshot: evidence/E11-step1.png
  observed: |
    E11-step1.png (1280x900, sáng): trang «Khu Mẫu Beta» trong Danh bạ. Hàng ô đầu: Phân khu 0, Toà 1, Căn 8, Tin đang rao 0. Hàng sau: «Căn có thuộc tính 8 / 8», «Căn có giá chủ đầu tư 4», «Chưa vào danh bạ 5», chú thích «Căn S16 có thuộc tính mà chưa có căn danh bạ». Dưới là bảng «Toà và căn» (BL1, S16, 8 căn). Email ở thanh bên đã che thành ███@███, nút chỉ báo dev của Next đè một góc ô ấy. Khớp expected bước 1.
    E11-step2.png (rộng 390, viewport cao 1900 để thấy tới ô cần xem): thanh bên gập, các ô xếp một cột. Ô «Chưa vào danh bạ» nằm riêng một hàng với số 5, chú thích nằm trọn trong ô, không tràn, trang không cuộn ngang. Bảng toà cuộn ngang trong khung riêng của nó. Nút chỉ báo dev của Next đè một phần chữ mô tả khối «Căn CĐT đang bán» ở đáy ảnh, không chạm ô cần chấm. Khớp expected bước 2.
  network_observed: unscoped-partial
  output: |
    networkObserved = unscoped-partial vì eval chạy ở origin :3464, còn config dev_server.url khai :3456 (chỉ ghi chú, không có request lỗi).
    Cách chụp: hàm capture() của scripts/ui-capture-login.mjs (thân của capture.ui) kèm thêm một bước che email trong DOM trước khi chụp, vì capture.ui không tự che. Ảnh bước 2 dùng 390x1900 thay vì 390x844, vì ở 844 ô nằm dưới màn hình.
    Dọn: đã dừng tác vụ nền của mình; cổng 3464 trống, container db-thu đã xoá, git status sạch. playwright-cli để lại log trong .playwright-cli/ (gitignored).

### Lệnh suite (hồi quy)

Hai lệnh cần người để ý.

`pipeline_b` không đạt: 1317 ca, 1314 đạt, 1 không đạt, 2 bỏ qua. Ca đỏ là «VL-AC-5 ma trận kiểm kê: sáu tệp đọc hằng sinh, tập ngoại lệ đúng bản ghim» (`scripts/vocab-lint.test.mjs:173`): còn hai chỗ viết tay ngoài sổ từ vựng ở `pipeline/lib/muc-ghi-thuoc-tinh.mjs` dòng 24 và 25. Lệnh này không gắn eval nào.

`pipeline_that` chưa chạy xong: bị dừng tay sau 30 phút, không suy ra đạt hay không đạt. Mã thoát ghi ở khối của nó là do lượt bị dừng. Đuôi đầu ra: vai may-phat-trien bỏ qua 1 ca chỉ máy thu; «bớt thợ — cụm đã có 4 DB pipeline_that đang sống (trần 4); chạy với 1 thợ»; sau đó «dung-cay: dừng lượt — stdin đóng».

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-thuoc-tinh-can-theo-tung-ma-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-25T04:14:16Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-thuoc-tinh-can-theo-tung-ma-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-25T04:14:16Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-thuoc-tinh-can-theo-tung-ma-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-25T04:14:16Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-thuoc-tinh-can-theo-tung-ma-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-25T04:14:16Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-thuoc-tinh-can-theo-tung-ma-SUITE-test_b-r1
  exit_code: 1
  verified_at: 2026-12-25T04:14:16Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-thuoc-tinh-can-theo-tung-ma-SUITE-test_that-r1
  exit_code: 1
  verified_at: 2026-12-25T04:14:16Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-thuoc-tinh-can-theo-tung-ma-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-25T04:14:16Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-thuoc-tinh-can-theo-tung-ma-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-25T04:14:16Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-thuoc-tinh-can-theo-tung-ma-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-25T04:14:16Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — không eval nào được ghi nhận xanh trên cả nhánh lẫn baseline. Baseline của mọi eval là n-a, nên vòng này chưa chứng minh được eval nào phân biệt code cũ với code mới.

### Baseline khong do

- bash _acceptance/thuoc-tinh-can-theo-tung-ma/probes/may-thu.sh: bo qua baseline: tep _acceptance/thuoc-tinh-can-theo-tung-ma/probes/may-thu.sh co o cay dang kiem nhung chua co o merge-base 2ca95a415801e5be9609ef9a7a47c8320517ecb3 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-tinh-can-theo-tung-ma/probes/db.sh DA80-AC-3: bo qua baseline: tep _acceptance/thuoc-tinh-can-theo-tung-ma/probes/db.sh co o cay dang kiem nhung chua co o merge-base 2ca95a415801e5be9609ef9a7a47c8320517ecb3 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-tinh-can-theo-tung-ma/probes/db.sh DA80-AC-4: bo qua baseline: tep _acceptance/thuoc-tinh-can-theo-tung-ma/probes/db.sh co o cay dang kiem nhung chua co o merge-base 2ca95a415801e5be9609ef9a7a47c8320517ecb3 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-tinh-can-theo-tung-ma/probes/db.sh DA80-AC-5: bo qua baseline: tep _acceptance/thuoc-tinh-can-theo-tung-ma/probes/db.sh co o cay dang kiem nhung chua co o merge-base 2ca95a415801e5be9609ef9a7a47c8320517ecb3 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-tinh-can-theo-tung-ma/probes/db.sh DA80-AC-6: bo qua baseline: tep _acceptance/thuoc-tinh-can-theo-tung-ma/probes/db.sh co o cay dang kiem nhung chua co o merge-base 2ca95a415801e5be9609ef9a7a47c8320517ecb3 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-tinh-can-theo-tung-ma/probes/db.sh DA80-AC-7: bo qua baseline: tep _acceptance/thuoc-tinh-can-theo-tung-ma/probes/db.sh co o cay dang kiem nhung chua co o merge-base 2ca95a415801e5be9609ef9a7a47c8320517ecb3 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-tinh-can-theo-tung-ma/probes/tai-lieu.sh: bo qua baseline: tep _acceptance/thuoc-tinh-can-theo-tung-ma/probes/tai-lieu.sh co o cay dang kiem nhung chua co o merge-base 2ca95a415801e5be9609ef9a7a47c8320517ecb3 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-tinh-can-theo-tung-ma/probes/app.sh DA80-AC-1: bo qua baseline: tep _acceptance/thuoc-tinh-can-theo-tung-ma/probes/app.sh co o cay dang kiem nhung chua co o merge-base 2ca95a415801e5be9609ef9a7a47c8320517ecb3 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: BLOCKED — lệnh suite `pipeline_that` bị dừng sau 30 phút chưa xong; lệnh suite `pipeline_b` không đạt ở ca soát sổ từ vựng VL-AC-5; không eval nào không đạt.
