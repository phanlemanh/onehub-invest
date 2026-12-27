---
schema_version: 2
feature_slug: gia-tot-khong-lap-can
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 69d8df62c89a6850fe52cc8829913d6f38563725
human_signoff: Mạnh 2026-12-27
---

# Evidence Report: gia-tot-khong-lap-can

lệnh eval chạy với môi trường của phiên chấm — kho chưa khai feature_loop.eval_blank_env

còn 1 mục trong hợp đồng chưa định đoạt — người quyết ở Cổng Bằng chứng

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-6 | ui-check | PASS |
| E8 | AC-7 | test | PASS |
| E9 | AC-7 | ui-check | PASS |
| E10 | AC-8 | script | PASS |
| E11 | AC-9 | script | PASS |
| E12 | AC-10 | script | PASS |
| E13 | AC-6 | test | PASS |
| E14 | AC-5 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-gia-tot-khong-lap-can-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: pipeline/scripts/nhom-cung-can.test.mjs
  verified_at: 2026-12-27T07:03:39Z
  output: |
    ℹ duration_ms 106.772833
    __EXIT=0

- eval: E2
  run_id: minted-gia-tot-khong-lap-can-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: pipeline/scripts/nhom-cung-can.test.mjs
  verified_at: 2026-12-27T07:03:39Z
  output: |
    ℹ duration_ms 70.509375
    __EXIT=0

- eval: E3
  run_id: minted-gia-tot-khong-lap-can-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/gia-tot-khong-lap-can/probes/dem-that.sh
  verified_at: 2026-12-27T07:03:39Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

- eval: E4
  run_id: minted-gia-tot-khong-lap-can-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/gia-tot-khong-lap-can/probes/doc-tay.mjs
  verified_at: 2026-12-27T07:03:39Z
  output: |
    XANH: đọc tay
    __EXIT=0

- eval: E5
  run_id: minted-gia-tot-khong-lap-can-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/gia-tot-khong-lap-can/probes/ghi-hai-lan.sh
  verified_at: 2026-12-27T07:03:39Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

- eval: E6
  run_id: r1-l6-1-20261227070339
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-27T07:03:39Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

- eval: E7
  run_id: minted-gia-tot-khong-lap-can-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/gia-tot-khong-lap-can/probes/man.sh
  verified_at: 2026-12-27T07:03:39Z
  screenshot: evidence/E7-step1.png
  observed: |
    sha 69d8df62c89a6850fe52cc8829913d6f38563725, url http://localhost:3471.
    E7-step1.png (1440x1000, sáng): trang Ops «Căn giá tốt», tab Tất cả 7, bảng đủ 7 dòng (1–7 / 7). Dòng đầu (Căn hộ 60 m² 2PN, «T2 · Phường Thử», 2,4 tỷ, −31,6%, Người Thử Một, S03) có dòng phụ «3 tin · 2 người rao», đọc trọn, không bị cắt; chữ này chỉ xuất hiện một lần. Dòng 2 (S06, Người Thử Năm) ghi «2 tin». Năm dòng còn lại (Người Thử Ba «T5 · Phường Thử» và bốn căn chưa có tên) không có chữ số tin.
    E7-step2.png (375x812, sáng): cùng trang ở khổ điện thoại; dòng đầu ghi «T2 · Phường Thử» và «3 tin · 2 người rao» trọn trên một dòng, không bị cắt; dòng thứ hai ghi «2 tin»; khung chỉ thấy hai dòng đầu, không thấy dòng nào khác ghi «3 tin · 2 người rao». Dòng căn một tin nằm ngoài khung 375 nên việc không có chữ này được kiểm bằng ảnh 1440 và bằng số đếm DOM (soTin chỉ hai mục trên 7 hàng). Cột «Giảm so thước» và các cột sau nằm ngoài bề rộng hiển thị (bảng cuộn ngang), không liên quan tiêu chí.
  network_observed: n-a (driver)
  output: |
    PASS: E7-step1.png (1440 sáng) và E7-step2.png (375 sáng) đúng như Expected, chữ không bị cắt
    url của lượt chụp: http://localhost:3471 (app dùng một lần do man.sh dựng; không tự dựng máy chủ hay DB, không mở 3456)
    Frame đã lưu: evidence/E7-step1.png ; evidence/E7-step2.png

- eval: E8
  run_id: minted-gia-tot-khong-lap-can-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-27T07:03:39Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

- eval: E9
  run_id: 20261227070339
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/gia-tot-khong-lap-can/probes/man.sh
  verified_at: 2026-12-27T07:03:39Z
  screenshot: evidence/E9-step1.png
  observed: |
    sha=69d8df62c89a6850fe52cc8829913d6f38563725, url=http://localhost:3471.
    step1 (1440 sáng): sheet "Căn hộ · 60 m² · 2PN · Phường Thử", mục "Tin cùng căn", "3 tin · 2 người rao", câu "Máy gom theo mã hoặc chữ bài giống nhau, chưa ai gọi xác minh". Ba dòng: Người Thử Một 2,37 tỷ; Người Thử Một kèm nhãn "Đang xem" 2,4 tỷ (nền dòng được tô); Người Thử Hai Có Tên Khá Dài Để Soát Chỗ Hẹp 2,43 tỷ; cả ba ngày 2026-12-26. Đúng một nhãn "Đang xem".
    step2 (1440 tối): cùng nội dung ba dòng, một nhãn "Đang xem", chữ đọc rõ trên nền tối.
    step3 (375 sáng): ba dòng, nhãn "Đang xem" xuống hàng dưới tên ở dòng giữa; tên dài bị cắt thành "Người Thử Hai Có Tên Kh..."; cột giá và ngày nằm trọn trong khung.
    step4 (375 tối): giống step3, chữ đọc được, giá và ngày không bị đẩy ra ngoài.
    step5 (mo-tin-khac 1440 sáng): trang riêng "Vận hành > Căn giá tốt > Một căn", không còn sheet; huy hiệu 2,4 tỷ, -32.5%, S03; chữ bài "Mã Z12345 g3tu0 ... g3tu11" đúng tin g3 vừa bấm; Gọi ai là Người Thử Một, toà T2.
    step6 (căn S06 1440 sáng): sheet 2/7, nguồn S06, "Tin cùng căn" "2 tin", hai dòng Người Thử Bốn 2,4 tỷ và Người Thử Năm (Đang xem) 2,41 tỷ; không có câu "Máy gom".
    step7 (căn S06 375 sáng): đủ hai dòng như trên, một nhãn "Đang xem", giá và ngày nằm trọn khung, không có câu "Máy gom".
    step8 (bàn phím 1440 sáng): sheet ba dòng, có viền chỗ đang đứng rõ quanh tên "Người Thử Một" của dòng đầu (2,37 tỷ, tin g3 sắp mở); dòng "Đang xem" vẫn là dòng giữa.
  network_observed: n-a (driver)
  output: |
    PASS lượt phim=true: tabToiDong=29 (number), tabToiTin=4 (number), sai=[].
    Frame đã lưu trong .acceptance-runs/gia-tot-khong-lap-can/s4-ui/20261227070339: E9-step1.png đến E9-step8.png.
    Ghi chú, không tính là trượt: ở 375, tên dài ở dòng thứ ba bị cắt bằng dấu ba chấm; giá và ngày vẫn hiện đủ. Trang riêng và đầu sheet làm tròn giá một chữ số thập phân (2,4 tỷ), còn bảng hiện 2,37 tỷ cho cùng tin g3.

- eval: E10
  run_id: minted-gia-tot-khong-lap-can-E10-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/gia-tot-khong-lap-can/probes/khong-dung.sh
  verified_at: 2026-12-27T07:03:39Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

- eval: E11
  run_id: minted-gia-tot-khong-lap-can-E11-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/gia-tot-khong-lap-can/probes/thieu-cot.sh
  verified_at: 2026-12-27T07:03:39Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

- eval: E12
  run_id: minted-gia-tot-khong-lap-can-E12-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/gia-tot-khong-lap-can/probes/lui.sh
  verified_at: 2026-12-27T07:03:39Z
  output: |
    __EXIT=0
    (đuôi đầu ra thu được chỉ có dòng trên, kèm vài thẻ đánh dấu thừa của công cụ đã lược bỏ)

- eval: E13
  run_id: minted-gia-tot-khong-lap-can-E13-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.app_ui
  verified_at: 2026-12-27T07:03:39Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

- eval: E14
  run_id: r1-l12-1-20261227070339
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_a
  verified_at: 2026-12-27T07:03:39Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-gia-tot-khong-lap-can-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-27T07:03:39Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-gia-tot-khong-lap-can-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-27T07:03:39Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-gia-tot-khong-lap-can-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-27T07:03:39Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-gia-tot-khong-lap-can-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-27T07:03:39Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-gia-tot-khong-lap-can-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-27T07:03:39Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-gia-tot-khong-lap-can-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-27T07:03:39Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-gia-tot-khong-lap-can-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-27T07:03:39Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — không eval nào đạt trên cả HEAD lẫn baseline. Lưu ý: chỉ E14 có baseline red (có phân biệt); các eval còn lại là n-a, tức không đo được trên code cũ, nên khả năng phân biệt của chúng chưa được chứng minh bằng A/B.

Baseline khong do

- cd pipeline && node --test --test-name-pattern=GT19-AC-1 scripts/nhom-cung-can.test.mjs: bo qua baseline: tep pipeline/scripts/nhom-cung-can.test.mjs co o cay dang kiem nhung chua co o merge-base 56a1c7958199e4345d1198a6449b819466f4817c — eval moi, chay tren code cu khong phan biet gi
- cd pipeline && node --test --test-name-pattern=GT19-AC-2 scripts/nhom-cung-can.test.mjs: bo qua baseline: tep pipeline/scripts/nhom-cung-can.test.mjs co o cay dang kiem nhung chua co o merge-base 56a1c7958199e4345d1198a6449b819466f4817c — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/gia-tot-khong-lap-can/probes/dem-that.sh: bo qua baseline: tep _acceptance/gia-tot-khong-lap-can/probes/dem-that.sh co o cay dang kiem nhung chua co o merge-base 56a1c7958199e4345d1198a6449b819466f4817c — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/gia-tot-khong-lap-can/probes/doc-tay.mjs --kiem: bo qua baseline: tep _acceptance/gia-tot-khong-lap-can/probes/doc-tay.mjs co o cay dang kiem nhung chua co o merge-base 56a1c7958199e4345d1198a6449b819466f4817c — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/gia-tot-khong-lap-can/probes/ghi-hai-lan.sh: bo qua baseline: tep _acceptance/gia-tot-khong-lap-can/probes/ghi-hai-lan.sh co o cay dang kiem nhung chua co o merge-base 56a1c7958199e4345d1198a6449b819466f4817c — eval moi, chay tren code cu khong phan biet gi
- cd app && bash ../db/db-thu.sh oneinvest_suite_gt19_man --chay node --import tsx --test tests/deals-nhom-cung-can.test.tsx: bo qua baseline: tep app/tests/deals-nhom-cung-can.test.tsx co o cay dang kiem nhung chua co o merge-base 56a1c7958199e4345d1198a6449b819466f4817c — eval moi, chay tren code cu khong phan biet gi
- cd app && bash ../db/db-thu.sh oneinvest_suite_gt19_sheet --chay node --import tsx --test tests/deals-tin-cung-can.test.tsx: bo qua baseline: tep app/tests/deals-tin-cung-can.test.tsx co o cay dang kiem nhung chua co o merge-base 56a1c7958199e4345d1198a6449b819466f4817c — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/gia-tot-khong-lap-can/probes/khong-dung.sh: bo qua baseline: tep _acceptance/gia-tot-khong-lap-can/probes/khong-dung.sh co o cay dang kiem nhung chua co o merge-base 56a1c7958199e4345d1198a6449b819466f4817c — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/gia-tot-khong-lap-can/probes/thieu-cot.sh: bo qua baseline: tep _acceptance/gia-tot-khong-lap-can/probes/thieu-cot.sh co o cay dang kiem nhung chua co o merge-base 56a1c7958199e4345d1198a6449b819466f4817c — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/gia-tot-khong-lap-can/probes/lui.sh: bo qua baseline: tep _acceptance/gia-tot-khong-lap-can/probes/lui.sh co o cay dang kiem nhung chua co o merge-base 56a1c7958199e4345d1198a6449b819466f4817c — eval moi, chay tren code cu khong phan biet gi
- node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test': baseline vuot tran 180 giay/lenh — da dung ca cay tien trinh; BLOCKED ha tang, khong phai ket qua cua code cu

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: cả 14 eval và các lệnh suite đạt, không eval judgment nào chờ chấm; verdict PENDING-JUDGMENT do workflow tính sẵn. Người ký cần đọc review-findings.md trước: có một lỗi trong hợp đồng (AC-2, dấu loại «hướng» viết có gạch nối hay gạch chéo) mà các eval đạt không bắt được, và bảy mục ngoài hợp đồng. verified_at lấy theo mốc của lượt chấm 20261227070339.
