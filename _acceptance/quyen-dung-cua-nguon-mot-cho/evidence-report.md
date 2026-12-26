---
schema_version: 2
feature_slug: quyen-dung-cua-nguon-mot-cho
verdict: PENDING-JUDGMENT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 8cb1dd8305c30104720e9aa33e9b237d3291d8dc
human_signoff:
---

# Evidence Report: quyen-dung-cua-nguon-mot-cho

còn 1 mục trong hợp đồng chưa định đoạt — người quyết ở Cổng Bằng chứng

Vòng 2: mười ba eval và chín lệnh suite đều đạt. Kết luận còn chờ người. Phần soát mã có các mục sau, chi tiết ở `review-findings.md`:

- **Một lỗi trong hợp đồng (AC-9), mức vừa**: bảng đường đọc xếp tin rao vào nhóm «lọc theo sổ», nhưng số tổng hợp suy từ tin (đếm tin ở API, giá trên mỗi mét vuông) vẫn ra cổng và API khi sổ đã tắt, còn bộ kiểm `--check` vẫn xanh. E10 đạt vì không đo các đường này.
- **Bảy mục ngoài hợp đồng**: người quyết ở Cổng 2. Hai mục trong số đó nói về phép đo chiều đỏ của một hồ sơ đã ký khác (liên hệ người bán) không chạy được nữa.

Giờ ở các trường `verified_at` lấy từ dấu lượt chấm `20261226122222`; không có giờ riêng cho từng lệnh.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | test | PASS |
| E8 | AC-7 | ui-check | PASS |
| E9 | AC-8 | script | PASS |
| E10 | AC-9 | test | PASS |
| E11 | AC-10 | script | PASS |
| E12 | AC-7 | script | PASS |
| E13 | AC-6 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-quyen-dung-cua-nguon-mot-cho-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh
  verified_at: 2026-12-26T12:22:22Z
  output: |
    $ bash _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh so
    ℹ duration_ms 4540.58025

    __EXIT=0

- eval: E2
  run_id: minted-quyen-dung-cua-nguon-mot-cho-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh
  verified_at: 2026-12-26T12:22:22Z
  output: |
    $ bash _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh cong
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E3
  run_id: minted-quyen-dung-cua-nguon-mot-cho-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh
  verified_at: 2026-12-26T12:22:22Z
  output: |
    $ bash _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh api
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E4
  run_id: minted-quyen-dung-cua-nguon-mot-cho-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh
  verified_at: 2026-12-26T12:22:22Z
  output: |
    $ bash _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh chua-khai
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E5
  run_id: minted-quyen-dung-cua-nguon-mot-cho-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh
  verified_at: 2026-12-26T12:22:22Z
  output: |
    $ bash _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh anh
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E6
  run_id: minted-quyen-dung-cua-nguon-mot-cho-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh
  verified_at: 2026-12-26T12:22:22Z
  output: |
    $ bash _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh that
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E7
  run_id: minted-quyen-dung-cua-nguon-mot-cho-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh
  verified_at: 2026-12-26T12:22:22Z
  output: |
    $ bash _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh trang
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E8
  run_id: 20261226122222
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.ui_check
  verified_at: 2026-12-26T12:22:22Z
  screenshot: evidence/E8-step1.png
  observed: |
    Đã mở bằng Read từng frame.
    E8-step1 (1280x720, sáng): trang Nguồn dữ liệu, chip 17 mã nguồn; bảng «Quyền dùng của nguồn» ngay dưới tiêu đề, thấy S01 đến S09; S02 Tin rao = «Chỉ hiệu chuẩn»; cột cuối bị cắt, phải cuộn trong bảng.
    E8-step1b (khung cao, bổ sung): đủ 17 hàng S01-S17; S16 Thông tin dự án = «Cổng và API», Giá, quỹ căn CĐT = «Chỉ nội bộ»; bên dưới là bảng danh mục, tên thật (giả) đã bị che đen.
    E8-step2 (375, tối): nền tối, chữ trắng và xám đọc được; tiêu đề, bảng quyền với cột Mã và Vai trò S01-S10; không thấy tràn ngang ở cấp trang.
    E8-step3 (375, tối, đã cuộn trong bảng 300px): cột Mã vẫn ở mép trái, cột Vai trò đã trượt đi, lộ cột Ảnh tin («Chỉ cổng», «Cổng và API», «Chỉ nội bộ»).
    E8-step4 (chua-khai): chip 18 mã nguồn; hàng S99 «Nguồn mới / Không lên cổng, không ra API» với các ô «Chưa khai».
    E8-step5 (may-chu, khung 900): chip «Chỉ quản trị ở máy thu», bảng quyền vẫn hiện; cột Vai trò toàn «—».
    E8-step5b (may-chu, khung cao, bổ sung): đủ bảng quyền S01-S17 và hộp thông báo «Nguồn dữ liệu chỉ quản trị ở máy thu»; không còn bảng danh mục.
    E8-step6 (/ops/collections): ô «Bản ghi 24h» = 555, «Nhiều nhất: S06 (555) · không tính S02»; không thấy 777.
    E8-step6b (cuộn tới bảng nguồn, bổ sung): hàng S02 ở ba cột số là «Xem Chất lượng», hàng S06 có 555; không thấy 777.
  network_observed: clean
  output: |
    Dọn: man.sh may-thu rồi xoa EXIT=0 («đã dọn»); cổng 3467 không còn ai nghe; git status sạch.
    Frame (đều ở .acceptance-runs/quyen-dung-cua-nguon-mot-cho/s4-ui/20261226122222/): E8-step1.png, E8-step1b.png, E8-step2.png, E8-step3.png, E8-step4.png, E8-step5.png, E8-step5b.png, E8-step6.png, E8-step6b.png. Chụp bằng capture.ui (scripts/ui-capture.sh), riêng step3 và step6b bằng playwright-cli trực tiếp vì cần cuộn.
    Ghi chú ngoài tiêu chí: ở cảnh máy chủ cột Vai trò hiện «—» ở mọi hàng. Bản chạy của man.sh vẫn đọc một số trạng thái thật của máy (danh sách nhóm ở /ops/sources, nhật ký tác vụ ở /ops/collections), chỉ xem, không bấm gì.

- eval: E9
  run_id: minted-quyen-dung-cua-nguon-mot-cho-E9-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh
  verified_at: 2026-12-26T12:22:22Z
  output: |
    $ bash _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh quet
    ℹ duration_ms 1563.504125

    __EXIT=0

- eval: E10
  run_id: minted-quyen-dung-cua-nguon-mot-cho-E10-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh
  verified_at: 2026-12-26T12:22:22Z
  output: |
    $ bash _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh chua-loc
    ℹ duration_ms 7458.110709

    __EXIT=0

- eval: E11
  run_id: minted-quyen-dung-cua-nguon-mot-cho-E11-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh
  verified_at: 2026-12-26T12:22:22Z
  output: |
    $ bash _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh soat-ten
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E12
  run_id: minted-quyen-dung-cua-nguon-mot-cho-E12-r2
  exit_code: 0
  baseline: green
  verifier: config:executors.design.floor
  verified_at: 2026-12-26T12:22:22Z
  output: |
    __EXIT=0

- eval: E13
  run_id: minted-quyen-dung-cua-nguon-mot-cho-E13-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh
  verified_at: 2026-12-26T12:22:22Z
  output: |
    $ bash _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh thu-thap
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-quyen-dung-cua-nguon-mot-cho-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-26T12:22:22Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-quyen-dung-cua-nguon-mot-cho-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-26T12:22:22Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-quyen-dung-cua-nguon-mot-cho-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-26T12:22:22Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-quyen-dung-cua-nguon-mot-cho-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-26T12:22:22Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-quyen-dung-cua-nguon-mot-cho-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-26T12:22:22Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-quyen-dung-cua-nguon-mot-cho-SUITE-test_that-r2
  exit_code: 0
  verified_at: 2026-12-26T12:22:22Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-quyen-dung-cua-nguon-mot-cho-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-26T12:22:22Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-quyen-dung-cua-nguon-mot-cho-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-26T12:22:22Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-quyen-dung-cua-nguon-mot-cho-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2026-12-26T12:22:22Z

## Known limits

## Ngoài hợp đồng

## Analyst

Eval không phân biệt (đạt cả trên nhánh lẫn trên mã nền):

- E12 (bộ kiểm sàn giao diện `design-floor-s4.mjs`): đạt trên cả hai phía, nên nó là lớp giữ hồi quy, không chứng minh tính năng.

### Baseline khong do

- bash _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh so: bo qua baseline: tep _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 39f0e333a2f68e064c8a8c4ae55c81b6af0cb2fe — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh cong: bo qua baseline: tep _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 39f0e333a2f68e064c8a8c4ae55c81b6af0cb2fe — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh api: bo qua baseline: tep _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 39f0e333a2f68e064c8a8c4ae55c81b6af0cb2fe — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh chua-khai: bo qua baseline: tep _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 39f0e333a2f68e064c8a8c4ae55c81b6af0cb2fe — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh anh: bo qua baseline: tep _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 39f0e333a2f68e064c8a8c4ae55c81b6af0cb2fe — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh that: bo qua baseline: tep _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 39f0e333a2f68e064c8a8c4ae55c81b6af0cb2fe — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh trang: bo qua baseline: tep _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 39f0e333a2f68e064c8a8c4ae55c81b6af0cb2fe — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh quet: bo qua baseline: tep _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 39f0e333a2f68e064c8a8c4ae55c81b6af0cb2fe — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh chua-loc: bo qua baseline: tep _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 39f0e333a2f68e064c8a8c4ae55c81b6af0cb2fe — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh soat-ten: bo qua baseline: tep _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 39f0e333a2f68e064c8a8c4ae55c81b6af0cb2fe — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh thu-thap: bo qua baseline: tep _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 39f0e333a2f68e064c8a8c4ae55c81b6af0cb2fe — eval moi, chay tren code cu khong phan biet gi

## Variance

none — không eval nào chạy nhiều lần.

## Iterations

Round 1: E1–E13 đạt; bị chặn vì bộ kiểm `app_ui` mất tiến trình, không có kết quả. Bộ kiểm `pipeline_a` còn một ca đỏ ở `scripts/quet-quyen-nguon.mjs` (không gắn eval).

Round 2: E1–E13 đạt; `app_ui` và `pipeline_a` đều đạt. Chờ người quyết vì còn các mục soát mã ở `review-findings.md`.

