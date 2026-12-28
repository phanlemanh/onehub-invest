---
schema_version: 2
feature_slug: quyen-dung-cua-nguon-mot-cho
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 8d26a269dc9c1189e4b6326bb2041bc8e0add178
human_signoff: Mạnh 2026-12-27
---

# Evidence Report: quyen-dung-cua-nguon-mot-cho

Vòng 3: mười bốn eval và chín lệnh suite đều đạt. Lượt soát mã vòng này không có phát hiện nào trong hợp đồng. Có sáu phát hiện ngoài hợp đồng (một mức vừa, năm mức thấp) để người quyết ở Cổng Bằng chứng, chi tiết ở `review-findings.md`. Mục mức vừa: phép đo chiều đỏ của một hồ sơ đã ký khác (liên hệ người bán trong tin) không cấy lỗi được nữa.

Giờ ở các trường `verified_at` lấy từ dấu lượt chấm `20261226184051`; không có giờ riêng cho từng lệnh.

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
| E14 | AC-3 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-quyen-dung-cua-nguon-mot-cho-E1-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh
  verified_at: 2026-12-26T18:40:51Z
  output: |
    $ bash _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh so
    ℹ duration_ms 3499.572083

    __EXIT=0

- eval: E2
  run_id: minted-quyen-dung-cua-nguon-mot-cho-E2-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh
  verified_at: 2026-12-26T18:40:51Z
  output: |
    $ bash _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh cong
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E3
  run_id: r3-l3-1-20261226184051
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh
  verified_at: 2026-12-26T18:40:51Z
  output: |
    $ bash _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh api
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E4
  run_id: r3-l4-1-20261226184051
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh
  verified_at: 2026-12-26T18:40:51Z
  output: |
    $ bash _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh chua-khai
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E5
  run_id: minted-quyen-dung-cua-nguon-mot-cho-E5-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh
  verified_at: 2026-12-26T18:40:51Z
  output: |
    $ bash _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh anh
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E6
  run_id: minted-quyen-dung-cua-nguon-mot-cho-E6-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh
  verified_at: 2026-12-26T18:40:51Z
  output: |
    $ bash _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh that
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E7
  run_id: minted-quyen-dung-cua-nguon-mot-cho-E7-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh
  verified_at: 2026-12-26T18:40:51Z
  output: |
    $ bash _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh trang
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E8
  run_id: 20261226184051
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.ui_check
  verified_at: 2026-12-26T18:40:51Z
  screenshot: evidence/E8-step1.png
  observed: |
    Đã mở cả sáu frame bằng Read.
    step1 (1280 sáng, /ops/sources): dưới tiêu đề «Nguồn dữ liệu» (17 mã nguồn) là khối «Quyền dùng của nguồn». Bảng có cột Mã, Vai trò, Tin rao, Ảnh tin, Thông tin dự án, Giá quỹ căn CĐT, rồi Chỉ số tổng hợp bị cắt ở mép phải. Frame thấy tới S14; S02 có «Chỉ hiệu chuẩn». Đủ 17 hàng và hàng S16 được xác nhận qua DOM, không thấy trong frame này.
    step2 (375 tối): tiêu đề, khối quyền và cột Mã, Vai trò (S01–S10) đọc được trên nền tối; trang không tràn ngang.
    step3 (375 tối, đã cuộn trong bảng): cột Mã vẫn đứng ở mép trái, cột Vai trò đã trôi đi, hiện cột Ảnh tin («Chỉ cổng», «Cổng và API», «Chỉ nội bộ»), chữ đọc được.
    step4 (chua-khai): 18 mã nguồn; hàng S99 «Nguồn mới — Không lên cổng, không ra API» có «Chưa khai» ở các cột quyền. Hàng S16 có «Cổng và API» ở Thông tin dự án và «Chỉ nội bộ» ở Giá. Danh mục phía dưới đã che cột tên thật.
    step5 (may-chu): bảng quyền S01–S17 vẫn hiện (Vai trò là «—»), bên dưới là thông báo «Nguồn dữ liệu chỉ quản trị ở máy thu», đầu trang có nhãn «Chỉ quản trị ở máy thu».
    step6 (/ops/collections, may-thu): không thấy 777. Ô «Bản ghi 24h» là 555, ghi «Nhiều nhất: S06 (555) · không tính S02». Hàng S02 có «Xem Chất lượng» ở 24h, Staging và Tin rao; hàng S06 có 555.
  network_observed: clean
  output: |
    Cách chụp: step1, 2, 4, 5, 6 bằng capture.ui (scripts/ui-capture.sh, DATABASE_URL trỏ cụm dùng một lần; cao 900 đến 1600 px). step3 và các phép đo DOM bằng playwright-cli trực tiếp, vì capture.ui không cuộn được trong bảng.
    Frame đã lưu trong _acceptance/quyen-dung-cua-nguon-mot-cho/evidence/: E8-step1.png, E8-step2.png, E8-step3.png, E8-step4.png, E8-step5.png, E8-step6.png.
    Sau khi dọn: cổng 3467 không còn ai nghe, git status sạch.

- eval: E9
  run_id: minted-quyen-dung-cua-nguon-mot-cho-E9-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh
  verified_at: 2026-12-26T18:40:51Z
  output: |
    $ bash _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh quet
    ℹ duration_ms 1230.14875

    __EXIT=0

- eval: E10
  run_id: minted-quyen-dung-cua-nguon-mot-cho-E10-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh
  verified_at: 2026-12-26T18:40:51Z
  output: |
    $ bash _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh chua-loc
    ℹ duration_ms 6043.910292

    __EXIT=0

- eval: E11
  run_id: minted-quyen-dung-cua-nguon-mot-cho-E11-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh
  verified_at: 2026-12-26T18:40:51Z
  output: |
    $ bash _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh soat-ten
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E12
  run_id: minted-quyen-dung-cua-nguon-mot-cho-E12-r3
  exit_code: 0
  baseline: green
  verifier: config:executors.design.floor
  verified_at: 2026-12-26T18:40:51Z
  output: |
    __EXIT=0

- eval: E13
  run_id: minted-quyen-dung-cua-nguon-mot-cho-E13-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh
  verified_at: 2026-12-26T18:40:51Z
  output: |
    $ bash _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh thu-thap
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

- eval: E14
  run_id: minted-quyen-dung-cua-nguon-mot-cho-E14-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh
  verified_at: 2026-12-26T18:40:51Z
  output: |
    $ bash _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh pha-api
    may-phu-xuat-xu: M5-4 phu-4

    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-quyen-dung-cua-nguon-mot-cho-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 0
  verified_at: 2026-12-26T18:40:51Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-quyen-dung-cua-nguon-mot-cho-SUITE-lint-r3
  exit_code: 0
  verified_at: 2026-12-26T18:40:51Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-quyen-dung-cua-nguon-mot-cho-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r3
  exit_code: 0
  verified_at: 2026-12-26T18:40:51Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-quyen-dung-cua-nguon-mot-cho-SUITE-test_a-r3
  exit_code: 0
  verified_at: 2026-12-26T18:40:51Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-quyen-dung-cua-nguon-mot-cho-SUITE-test_b-r3
  exit_code: 0
  verified_at: 2026-12-26T18:40:51Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-quyen-dung-cua-nguon-mot-cho-SUITE-test_that-r3
  exit_code: 0
  verified_at: 2026-12-26T18:40:51Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-quyen-dung-cua-nguon-mot-cho-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-12-26T18:40:51Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-quyen-dung-cua-nguon-mot-cho-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2026-12-26T18:40:51Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-quyen-dung-cua-nguon-mot-cho-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r3
  exit_code: 0
  verified_at: 2026-12-26T18:40:51Z

## Known limits

## Ngoài hợp đồng

## Analyst

Eval không phân biệt (đạt cả trên nhánh lẫn trên mã nền):

- E12 (bộ kiểm sàn giao diện `design-floor-s4.mjs`): đạt trên cả hai phía, nên nó là lớp giữ hồi quy, không chứng minh tính năng.

### Baseline khong do

- bash _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh so: bo qua baseline: tep _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh co o cay dang kiem nhung chua co o merge-base e34b0e507b6a02580e2e33e89a9f825e079f5253 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh cong: bo qua baseline: tep _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh co o cay dang kiem nhung chua co o merge-base e34b0e507b6a02580e2e33e89a9f825e079f5253 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh api: bo qua baseline: tep _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh co o cay dang kiem nhung chua co o merge-base e34b0e507b6a02580e2e33e89a9f825e079f5253 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh chua-khai: bo qua baseline: tep _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh co o cay dang kiem nhung chua co o merge-base e34b0e507b6a02580e2e33e89a9f825e079f5253 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh anh: bo qua baseline: tep _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh co o cay dang kiem nhung chua co o merge-base e34b0e507b6a02580e2e33e89a9f825e079f5253 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh that: bo qua baseline: tep _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh co o cay dang kiem nhung chua co o merge-base e34b0e507b6a02580e2e33e89a9f825e079f5253 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh trang: bo qua baseline: tep _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh co o cay dang kiem nhung chua co o merge-base e34b0e507b6a02580e2e33e89a9f825e079f5253 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh quet: bo qua baseline: tep _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh co o cay dang kiem nhung chua co o merge-base e34b0e507b6a02580e2e33e89a9f825e079f5253 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh chua-loc: bo qua baseline: tep _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh co o cay dang kiem nhung chua co o merge-base e34b0e507b6a02580e2e33e89a9f825e079f5253 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh soat-ten: bo qua baseline: tep _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh co o cay dang kiem nhung chua co o merge-base e34b0e507b6a02580e2e33e89a9f825e079f5253 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh thu-thap: bo qua baseline: tep _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh co o cay dang kiem nhung chua co o merge-base e34b0e507b6a02580e2e33e89a9f825e079f5253 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh pha-api: bo qua baseline: tep _acceptance/quyen-dung-cua-nguon-mot-cho/rang/chay.sh co o cay dang kiem nhung chua co o merge-base e34b0e507b6a02580e2e33e89a9f825e079f5253 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — không eval nào chạy nhiều lần.

## Iterations

Round 1: E1–E13 đạt; bị chặn vì bộ kiểm `app_ui` mất tiến trình, không có kết quả. Bộ kiểm `pipeline_a` còn một ca đỏ ở `scripts/quet-quyen-nguon.mjs` (không gắn eval).

Round 2: E1–E13 đạt; `app_ui` và `pipeline_a` đều đạt. Chờ người quyết vì còn một phát hiện trong hợp đồng (AC-9) và các mục ngoài hợp đồng.

Round 3: E1–E14 đạt, chín lệnh suite đạt; không còn phát hiện nào trong hợp đồng.


### Re-pin lần 1 — 2026-12-27, do lấy main fb61a2538 sau chữ ký
run_id: repin-20261227T222138Z-36438
sha: 8d26a269dc9c1189e4b6326bb2041bc8e0add178 · suites: 9 lệnh exit 0 · evals: 13/13 eval máy đạt kỳ vọng · ngoài làn máy: E8 · giữ theo phần đổi từ d9381d0 (paths không giao phần đổi, không chạy lại): E4←r3-l4-1-20261226184051, E13←minted-quyen-dung-cua-nguon-mot-cho-E13-r3, E14←minted-quyen-dung-cua-nguon-mot-cho-E14-r3 · chạy lại theo phần đổi: E1 (vùng bị chạm: pipeline/mappings.yaml), E2 (vùng bị chạm: pipeline/mappings.yaml), E3 (vùng bị chạm: pipeline/mappings.yaml), E5 (vùng bị chạm: pipeline/mappings.yaml), E6 (vùng bị chạm: db/migrations/185_hang_viec.sql), E7 (vùng bị chạm: pipeline/mappings.yaml), E9 (vùng bị chạm: .github/workflows/ci-test.yml), E10 (vùng bị chạm: db/migrations/185_hang_viec.sql), E11 (vùng bị chạm: CONTEXT.md), E12 (lệnh mang biến shell — không biết lệnh đọc tệp nào)
