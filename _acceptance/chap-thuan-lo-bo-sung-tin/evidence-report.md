---
schema_version: 2
feature_slug: chap-thuan-lo-bo-sung-tin
verdict: REJECT
failed_evals: [E11]
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 29baf1019f76e592119580c56327c92c4bcb5441
human_signoff:
---

# Evidence Report: chap-thuan-lo-bo-sung-tin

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
| E9 | AC-9 | test | PASS |
| E10 | AC-10 | test | PASS |
| E11 | AC-10 | ui-check | FAIL |

## Evidence

Giờ ghi ở `verified_at` của eval máy và lệnh suite là giờ gọi lượt chấm (`invokedAt` trong `s4-args.json`); giờ riêng của từng lệnh không ghi được. Giờ của E11 lấy từ dòng cuối nhật ký ui.

- eval: E1
  run_id: minted-chap-thuan-lo-bo-sung-tin-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chap-thuan-lo-bo-sung-tin/rang/do.sh
  verified_at: 2027-01-02T12:45:23Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E2
  run_id: minted-chap-thuan-lo-bo-sung-tin-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chap-thuan-lo-bo-sung-tin/rang/do.sh
  verified_at: 2027-01-02T12:45:23Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E3
  run_id: minted-chap-thuan-lo-bo-sung-tin-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chap-thuan-lo-bo-sung-tin/rang/do.sh
  verified_at: 2027-01-02T12:45:23Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E4
  run_id: minted-chap-thuan-lo-bo-sung-tin-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chap-thuan-lo-bo-sung-tin/rang/do.sh
  verified_at: 2027-01-02T12:45:23Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E5
  run_id: minted-chap-thuan-lo-bo-sung-tin-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chap-thuan-lo-bo-sung-tin/rang/do.sh
  verified_at: 2027-01-02T12:45:23Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E6
  run_id: minted-chap-thuan-lo-bo-sung-tin-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chap-thuan-lo-bo-sung-tin/rang/do.sh
  verified_at: 2027-01-02T12:45:23Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E7
  run_id: minted-chap-thuan-lo-bo-sung-tin-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chap-thuan-lo-bo-sung-tin/rang/do.sh
  verified_at: 2027-01-02T12:45:23Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E8
  run_id: minted-chap-thuan-lo-bo-sung-tin-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chap-thuan-lo-bo-sung-tin/rang/do.sh
  verified_at: 2027-01-02T12:45:23Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E9
  run_id: minted-chap-thuan-lo-bo-sung-tin-E9-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chap-thuan-lo-bo-sung-tin/rang/do.sh
  verified_at: 2027-01-02T12:45:23Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E10
  run_id: minted-chap-thuan-lo-bo-sung-tin-E10-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chap-thuan-lo-bo-sung-tin/rang/do.sh
  verified_at: 2027-01-02T12:45:23Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E11
  run_id: 20270102124523
  exit_code: 1
  baseline: n-a
  verifier: config:executors.design.ui_check
  verified_at: 2027-01-02T12:45:23Z
  screenshot: evidence/E11-step1.png
  observed: |
    Đã mở từng ảnh (48).
    - step1-4 (Từng thẻ): tab «Từng thẻ», «508 thẻ», bảng Thẻ/Loại/Trạng thái/Tạo lúc. Ở 375 bảng bị cắt bên phải trong khung riêng, trang không cuộn ngang.
    - step5-8 (Các lô): 1280 hiện «508 đề xuất, 508 nằm trong lô», năm lô 100 và một lô 8, «Ngoài lô» trống. 375 (chụp sau khi rút u1) còn u2–u6 và «Đã rút lô».
    - step9-12 (soát mở): dòng có «Sai»/«Bỏ đánh», 1280 «Đã soát 0/82 · đánh sai 3» kèm gợi ý phím J K S Enter; 375 nút Sai nằm trong khung.
    - step13-16 (đạt): «Đạt: 1 dòng sai trong 75. Bắt được 7/7 thẻ cài lỗi», 1280 «Chấp thuận 99 đề xuất».
    - step17-20: hộp «Ghi số phòng ngủ cho 99 tin?» (74 người xác nhận + 25 ngoài mẫu).
    - step21-24: «ghi 99 giá trị số phòng ngủ», người quyết che «•••», nút «Rút cả lô».
    - step25-28: hộp «Rút cả lô PN-…?» với hai lý do và ô ghi chú.
    - step29-32: «Đã rút lô», Ngoài lô «Từng ở lô đã rút» 99 (1280) và 198 (375, sau hai lô).
    - step33-36: «Lô bị trả: 4 dòng sai trong 75, ngưỡng là 3».
    - step37-40: «Chưa đủ để chấp thuận: bắt được 0/7 thẻ cài lỗi, cần ít nhất 5», nút «Soát lại», không liệt kê dòng.
    - step41-44: «Không tải được các lô» và nút «Thử lại».
    - step45-48: «Không còn lô nào chờ soát», «Ngoài lô» 508.
    Thanh bên 1280 che email. Không ảnh nào cho khung chờ tải hay trạng thái «thiếu dòng để cài lỗi».
  network_observed: n-a (driver)
  output: |
    KẾT LUẬN: ĐỎ. Script ui.sh tự thoát 0 (log kết thúc «ui: đạt hết · 2027-01-02T12:59:46Z», sha 29baf1019f76e592119580c56327c92c4bcb5441, cụm PostGIS dùng một lần, next dev :3468), nhưng Expected chưa đạt.
    FAIL 1. «Mỗi trạng thái ST-* của đặc tả UX có ảnh ở hai khổ, sáng và tối»: đặc tả (docs/superpowers/specs/2026-12-30-chap-thuan-lo-bo-sung-tin-design.md) khai 9 trạng thái. Có ảnh đủ 4 biến thể cho 7: ST-lo-empty, ST-lo-error, ST-soat-mo, ST-soat-dat, ST-soat-lai, ST-soat-tra, ST-lo-daduyet. KHÔNG có ảnh nào cho ST-lo-loading (khung chờ) và ST-khong-nguon (lô không mở được vì thiếu dòng cài lỗi). Mã có cả hai (cac-lo.tsx: data-lo-cho và reason «khong-nguon»), nhưng ui.mjs không chụp và dữ liệu gieo không đi qua hai trạng thái này ở bước nào. Đây là thiếu bằng chứng; chưa kết luận được hai trạng thái hiển thị đúng hay sai.
    FAIL 2. Bước 4 «làm lại trọn đường bằng bàn phím ở 1280»: lô u3 chỉ dùng bàn phím (J/S/Enter) cho phần đánh sai và sang trang. Mở lô, Chốt soát, Chấp thuận và Rút cả lô vẫn bấm chuột (ui.mjs: moLo và bam trong soat/tronDuong). Đường bàn phím trọn vẹn chưa được kiểm.
    ĐẠT (theo log và ảnh):
    - Mặc định ở tab Từng thẻ.
    - Đầu khung 508 đề xuất, DB có 508.
    - Lô u1, u2, u3: hiện đủ 82 dòng, bắt 7/7 thẻ cài, màn nói ghi 99 giá trị và DB có 99 tin; rút xong còn 0 tin mang số của lô.
    - u4 (4 dòng sai) bị trả.
    - u5 (không đánh dòng nào) phải soát lại, màn không chỉ dòng sót.
    - Thử lại sau lỗi 500 giả lập thì danh sách hiện.
    - Mọi trạng thái đã chụp: không cuộn ngang, không còn email, nút Sai trong khung (1280 và 375, sáng và tối).
    - Tab Từng thẻ: script không chụp ảnh đối chứng của màn cũ. Soát git diff origin/main...HEAD thay thế: khối DataGrid chỉ được chuyển vào biến bangThe, cột không đổi, thêm thanh tab Theo lô/Từng thẻ.
    Ghi chú không tính đỏ:
    - Nền tối: thanh chân của màn Soát lô hiện thành dải đen lệch màu khung (E11-step soat-mo, soat-dat, soat-lai).
    - Bước 1 ghi «chạy trên M5» nhưng lượt này chạy trên Mac mini (mini-m4-01). Script không chạm :5433.
    - Trước lượt này thư mục .acceptance-runs/.../ui đã có kết quả của một lượt khác (12:46Z, cùng sha); script xoá và sinh lại, các frame dưới đây là của lượt này.
    - Sau lượt: cổng 3468 đã trống, app/node_modules trở lại liên kết, git status không đổi. Server :3456 có sẵn không đụng tới.
    FRAME (48 ảnh, cộng nhat-ky.txt, dev.log, E11-frames.txt ánh xạ số sang trạng thái) trong /Users/manhphan/dev/onehub-invest/.claude/worktrees/nb5-chap-thuan-lo/_acceptance/chap-thuan-lo-bo-sung-tin/evidence/ : E11-step1.png … E11-step48.png, theo thứ tự từng cụm 4 (1280 sáng, 1280 tối, 375 sáng, 375 tối): tung-the 1-4, cac-lo 5-8, soat-mo 9-12, soat-dat 13-16, hoi-chap-thuan 17-20, lo-daduyet 21-24, hoi-rut 25-28, lo-rut 29-32, soat-tra 33-36, soat-lai 37-40, lo-error 41-44, lo-empty 45-48.

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-chap-thuan-lo-bo-sung-tin-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2027-01-02T12:45:23Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-chap-thuan-lo-bo-sung-tin-SUITE-lint-r1
  exit_code: 0
  verified_at: 2027-01-02T12:45:23Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-chap-thuan-lo-bo-sung-tin-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2027-01-02T12:45:23Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-chap-thuan-lo-bo-sung-tin-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2027-01-02T12:45:23Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-chap-thuan-lo-bo-sung-tin-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2027-01-02T12:45:23Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: r1-l16-1-20270102124523
  exit_code: 0
  verified_at: 2027-01-02T12:45:23Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-chap-thuan-lo-bo-sung-tin-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2027-01-02T12:45:23Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-chap-thuan-lo-bo-sung-tin-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2027-01-02T12:45:23Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-chap-thuan-lo-bo-sung-tin-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2027-01-02T12:45:23Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — không eval nào xanh ở cả nhánh lẫn baseline. Lưu ý: baseline của mọi eval đều là n-a (không đo), nên lượt này chưa chứng minh bằng A/B rằng eval phân biệt được code cũ với code mới.

Baseline khong do

- bash _acceptance/chap-thuan-lo-bo-sung-tin/rang/do.sh AC-1: bo qua baseline: tep _acceptance/chap-thuan-lo-bo-sung-tin/rang/do.sh co o cay dang kiem nhung chua co o merge-base 6a11d10e054694298d6930dd0222024a47955141 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/chap-thuan-lo-bo-sung-tin/rang/do.sh AC-2: bo qua baseline: tep _acceptance/chap-thuan-lo-bo-sung-tin/rang/do.sh co o cay dang kiem nhung chua co o merge-base 6a11d10e054694298d6930dd0222024a47955141 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/chap-thuan-lo-bo-sung-tin/rang/do.sh AC-3: bo qua baseline: tep _acceptance/chap-thuan-lo-bo-sung-tin/rang/do.sh co o cay dang kiem nhung chua co o merge-base 6a11d10e054694298d6930dd0222024a47955141 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/chap-thuan-lo-bo-sung-tin/rang/do.sh AC-4: bo qua baseline: tep _acceptance/chap-thuan-lo-bo-sung-tin/rang/do.sh co o cay dang kiem nhung chua co o merge-base 6a11d10e054694298d6930dd0222024a47955141 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/chap-thuan-lo-bo-sung-tin/rang/do.sh AC-5: bo qua baseline: tep _acceptance/chap-thuan-lo-bo-sung-tin/rang/do.sh co o cay dang kiem nhung chua co o merge-base 6a11d10e054694298d6930dd0222024a47955141 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/chap-thuan-lo-bo-sung-tin/rang/do.sh AC-6: bo qua baseline: tep _acceptance/chap-thuan-lo-bo-sung-tin/rang/do.sh co o cay dang kiem nhung chua co o merge-base 6a11d10e054694298d6930dd0222024a47955141 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/chap-thuan-lo-bo-sung-tin/rang/do.sh AC-7: bo qua baseline: tep _acceptance/chap-thuan-lo-bo-sung-tin/rang/do.sh co o cay dang kiem nhung chua co o merge-base 6a11d10e054694298d6930dd0222024a47955141 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/chap-thuan-lo-bo-sung-tin/rang/do.sh AC-8: bo qua baseline: tep _acceptance/chap-thuan-lo-bo-sung-tin/rang/do.sh co o cay dang kiem nhung chua co o merge-base 6a11d10e054694298d6930dd0222024a47955141 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/chap-thuan-lo-bo-sung-tin/rang/do.sh AC-9: bo qua baseline: tep _acceptance/chap-thuan-lo-bo-sung-tin/rang/do.sh co o cay dang kiem nhung chua co o merge-base 6a11d10e054694298d6930dd0222024a47955141 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/chap-thuan-lo-bo-sung-tin/rang/do.sh AC-10: bo qua baseline: tep _acceptance/chap-thuan-lo-bo-sung-tin/rang/do.sh co o cay dang kiem nhung chua co o merge-base 6a11d10e054694298d6930dd0222024a47955141 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: E11 failed — thiếu ảnh cho ST-lo-loading và ST-khong-nguon; đường bàn phím chưa trọn (mở lô, Chốt soát, Chấp thuận, Rút cả lô vẫn bấm chuột). Returned to implementation.
