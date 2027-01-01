---
schema_version: 2
feature_slug: bieu-do-chuan-dau-ra-theo-ngay
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 1fe785e37698aae1a165702197c051b8a9165daf
human_signoff: Mạnh 2026-12-30
---

# Evidence Report: bieu-do-chuan-dau-ra-theo-ngay

Lượt chấm để lại 2 mục trong hợp đồng; Mạnh chọn ghi giới hạn đã biết cho cả hai ở Cổng Bằng chứng ngày 30/12 (sổ quyết định, hai dòng Trong-1 và Trong-2).

Vòng 2: cả mười eval đạt và chín lệnh suite hồi quy đạt. Kết luận chờ người quyết ở Cổng Bằng chứng; đọc `review-findings.md` trước khi ký.

Giờ `verified_at` trong báo cáo lấy theo mốc ghi trong run_id của lượt ui-check (20261229141710); kết quả máy không ghi giờ riêng cho từng eval.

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
| E9 | AC-9 | ui-check | PASS |
| E10 | AC-10 | script | PASS |

## Số đo của vòng 2

Phiên giữ hồ sơ thêm mục này sau lượt chấm, chép từ đầu ra lệnh. Dấu giờ ở các khối dưới là giờ mở lượt, dùng chung.

- E10 trên DB máy thu, 21:19 giờ VN: 7 trên 7 nguồn có hình, 14 điểm lệch 0, bảng kết quả giữ 7 dòng, bảng users không đổi. Mỗi nguồn hôm nay mới có một ngày đo, nên 14 điểm là hai điểm mỗi nguồn; 60 ngày cũ chỉ có sau lượt ghi ở `ap-may-thu.md`.
- E10 chạy thử lệnh dựng số cũ, không ghi: S01 60 ngày, 4.788 mục · S03 60 ngày, 588.837 · S06 60 ngày, 5.340.406 · S08 58 ngày (9 ngày có bản), 193.266 · S09 46 ngày (11), 37.481 · S10 49 ngày (8), 2.428. 0 bản không đọc được. Số của S02 để trong máy.
- Bộ `app` ở lượt chạy thử ngay trước vòng: 1.747 đạt, 26 bỏ qua có sẵn, 0 đỏ. Bộ `agent`: 589 đạt, 1 bỏ qua. Ca tra tên miền đỏ ở vòng 1 không lặp lại ở hai lượt sau; trần giữ nguyên.
- Vòng 1 không đạt; lý do và cách sửa ở `decisions.jsonl`, dòng 27 tới 30.
- Ảnh E9 chụp trên dữ liệu giả của DB dùng một lần, không phải số thật của nguồn nào.

## Evidence

- eval: E1
  run_id: minted-bieu-do-chuan-dau-ra-theo-ngay-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh
  verified_at: 2026-12-29T14:17:10Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E2
  run_id: minted-bieu-do-chuan-dau-ra-theo-ngay-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh
  verified_at: 2026-12-29T14:17:10Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E3
  run_id: minted-bieu-do-chuan-dau-ra-theo-ngay-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh
  verified_at: 2026-12-29T14:17:10Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E4
  run_id: minted-bieu-do-chuan-dau-ra-theo-ngay-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh
  verified_at: 2026-12-29T14:17:10Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E5
  run_id: minted-bieu-do-chuan-dau-ra-theo-ngay-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh
  verified_at: 2026-12-29T14:17:10Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E6
  run_id: minted-bieu-do-chuan-dau-ra-theo-ngay-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh
  verified_at: 2026-12-29T14:17:10Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E7
  run_id: minted-bieu-do-chuan-dau-ra-theo-ngay-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh
  verified_at: 2026-12-29T14:17:10Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E8
  run_id: minted-bieu-do-chuan-dau-ra-theo-ngay-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh
  verified_at: 2026-12-29T14:17:10Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E9
  run_id: 20261229141710
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh
  verified_at: 2026-12-29T14:17:10Z
  screenshot: evidence/E9-step1-1280-sang.png
  observed: |
    Đã mở mọi frame bằng Read (frame step2 và step4 còn lại xem qua hai bảng ghép thu nhỏ).

    step1-1280-sang và step1-1280-toi: trang Thu thập, khối «Số thu theo ngày», nút 14/30/60 ngày (60 đang chọn), có chú giải. Thấy S01, S03, S06, S08, S09 đủ hai hình; S10 bị cắt ở mép dưới ảnh. Mỗi hình cột có bốn hàng «Đúng khuôn / Tươi / Đủ / Nhịp, trần». Có đường đứt kèm chữ «trần 600», «trần 150.000», «mức từ 1.000 / 200 / 25.000 / 95% / 100%». S03 có ba dấu X đỏ ở Tươi và Đủ, đường tụt xuống 140 dưới mức 200, một khoảng trống hai ngày. S06 có một «?» và một X đỏ. Bản tối đọc rõ.

    step1-375-sang và toi: hai hình xếp dọc trong một cột, không cắt ngang, chữ không đè, bốn nhãn ngày 14/11, 29/11, 14/12, 29/12.

    step2 (S03, S06, S10 ở hai khổ, hai màu): cùng nội dung như trên. S10 có hai hình, «mức từ 95%», và dòng «Số thu của S02 xem ở trang Chất lượng».

    step3 14, 30, 60 ngày: cột và dấu đổi tại chỗ (14 ngày: trục 17/12–29/12; 30 ngày: 05/12–29/12; 60 ngày: 14/11–29/12). Con trỏ còn nằm trên hình đường của S03 nên có một nhãn ngày hiện kèm.

    step4 rê chuột (cả bốn khổ): nhãn «S03 · 23/12» có số thu 120 bài, 90 lượt; số đo 140, mức từ 200; bốn chuẩn (Đúng khuôn đạt, Tươi lệch 80 giờ / tới 72 giờ, Đủ lệch 140 / từ 200, Nhịp, trần đạt). Ở 375 px nhãn nằm trọn theo chiều ngang; nhãn của hình đường thò xuống dưới mép màn, cuộn là thấy.

    step4 phím mũi tên: nhãn «S03 · 01/11» (ngày chưa đo) ghi số thu, «không có số», «Bốn chuẩn: chưa đo ngày này».

    step4-chat-luong, step5-quality-S02, step5-quality-375-toi: trang Chất lượng có khối S02 · Hiệu chuẩn, hai hình («trần 600», «mức từ 36»), bốn hàng dấu, không cuộn ngang.

    So với bản mẫu (design-pass, hướng A): bố cục khớp, mỗi nguồn một hàng, cột bên trái, đường bên phải, S02 chỉ ở trang Chất lượng.
  network_observed: unscoped-partial
  output: |
    E9-step4-chat-luong.png
    E9-step5-quality-S02.png, E9-step5-quality-375-toi.png
    Kèm E9-network.txt, E9-chay.log, may-chu.log, url.txt.

- eval: E10
  run_id: minted-bieu-do-chuan-dau-ra-theo-ngay-E10-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh
  verified_at: 2026-12-29T14:17:10Z
  output: |
    E10 đạt

    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-bieu-do-chuan-dau-ra-theo-ngay-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-29T14:17:10Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-bieu-do-chuan-dau-ra-theo-ngay-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-29T14:17:10Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-bieu-do-chuan-dau-ra-theo-ngay-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-29T14:17:10Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-bieu-do-chuan-dau-ra-theo-ngay-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-29T14:17:10Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-bieu-do-chuan-dau-ra-theo-ngay-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-29T14:17:10Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: r2-l15-1-20261229141710
  exit_code: 0
  verified_at: 2026-12-29T14:17:10Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-bieu-do-chuan-dau-ra-theo-ngay-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-29T14:17:10Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-bieu-do-chuan-dau-ra-theo-ngay-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-29T14:17:10Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-bieu-do-chuan-dau-ra-theo-ngay-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2026-12-29T14:17:10Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — không eval nào xanh trên cả HEAD lẫn baseline. Baseline không đo được cho eval nào, nên vòng này chưa chứng minh được eval nào phân biệt code mới với code cũ.

### Baseline khong do

- bash _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh E1: bo qua baseline: tep _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 9f5b40e429f99a1cb8fd898f82bb9fa45f6d933b — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh E2: bo qua baseline: tep _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 9f5b40e429f99a1cb8fd898f82bb9fa45f6d933b — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh E3: bo qua baseline: tep _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 9f5b40e429f99a1cb8fd898f82bb9fa45f6d933b — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh E4: bo qua baseline: tep _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 9f5b40e429f99a1cb8fd898f82bb9fa45f6d933b — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh E5: bo qua baseline: tep _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 9f5b40e429f99a1cb8fd898f82bb9fa45f6d933b — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh E6: bo qua baseline: tep _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 9f5b40e429f99a1cb8fd898f82bb9fa45f6d933b — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh E7: bo qua baseline: tep _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 9f5b40e429f99a1cb8fd898f82bb9fa45f6d933b — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh E8: bo qua baseline: tep _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 9f5b40e429f99a1cb8fd898f82bb9fa45f6d933b — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh E10: bo qua baseline: tep _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 9f5b40e429f99a1cb8fd898f82bb9fa45f6d933b — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval chạy một lượt, không có kết quả lẫn lộn.

## Iterations

Round 1: lượt đầu bị giám sát dừng trước khi có phán quyết (phép đo E10 đặt lại mật khẩu tài khoản ops thử trên DB máy thu; phép đo đã sửa, kết quả E10 của lượt đó không dùng làm bằng chứng). Chạy lại: E1–E10 đạt; hai lệnh suite hồi quy (`agent`, `app`) đỏ, và một phát hiện trong hợp đồng ở AC-7 (S02 tạm dừng mà hình không mất). Trả về khâu viết mã.

Round 2: chạy trên commit aae05a3d7 (sửa hình S02 khi tạm dừng, đường «đủ» không trộn đơn vị, siết phép đo). E1–E10 đạt, chín lệnh suite hồi quy đạt. Chờ người quyết ở Cổng Bằng chứng.

### Re-pin lần 1 — 2026-12-30, do lấy main 40ac6d3e4 và sửa địa chỉ DB giả trong test sau chữ ký
run_id: repin-20261230T083441Z-83441
sha: edb85083808953c71ea1ca5bb2815e914db0926a · suites: 9 lệnh exit 0 · evals: 9/9 eval máy đạt kỳ vọng · ngoài làn máy: E9 · AC không có chốt máy: AC-9 · chập chờn (đỏ lần đầu, đạt khi chạy lại): bieu-do-chuan-dau-ra-theo-ngay E1 · chạy lại theo phần đổi: E1 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh), E2 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh), E3 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh), E4 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh), E5 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh), E6 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh), E7 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh), E8 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh), E10 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/bieu-do-chuan-dau-ra-theo-ngay/rang/chay.sh)

### Re-pin lần 2 — 2026-12-30, do BT38 sửa hai chữ đã hứa ở chữ ký
run_id: repin-20261230T113713Z-33838
sha: 1fe785e37698aae1a165702197c051b8a9165daf · suites: 9 lệnh exit 0 · evals: 9/9 eval máy đạt kỳ vọng · ngoài làn máy: E9 · diff chạm vật đo ngoài làn máy: E9 — chưa chứng lại, đi vòng S4 delta · AC không có chốt máy: AC-9 · chạy lại theo phần đổi: E1 (vùng bị chạm: app/src/components/ops/collections/so-thu-hinh.tsx), E2 (vùng bị chạm: app/src/components/ops/collections/so-thu-hinh.tsx), E3 (vùng bị chạm: app/src/components/ops/collections/so-thu-hinh.tsx), E4 (vùng bị chạm: app/src/components/ops/collections/so-thu-hinh.tsx), E5 (vùng bị chạm: app/src/lib/so-thu-theo-ngay.ts), E6 (vùng bị chạm: app/src/components/ops/collections/so-thu-hinh.tsx), E7 (vùng bị chạm: app/src/components/ops/collections/so-thu-hinh.tsx), E8 (vùng bị chạm: app/src/components/ops/collections/so-thu-hinh.tsx), E10 (vùng bị chạm: app/src/components/ops/collections/so-thu-hinh.tsx)
