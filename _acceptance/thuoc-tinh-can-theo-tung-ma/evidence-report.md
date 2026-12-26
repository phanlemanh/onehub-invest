---
schema_version: 2
feature_slug: thuoc-tinh-can-theo-tung-ma
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 15f42edd011f0fb3ac55b470cd9e73a1ecabae16
human_signoff: Mạnh 2026-12-26
---

# Evidence Report: thuoc-tinh-can-theo-tung-ma

Vòng 2: 11 eval của hợp đồng đều đạt, các lệnh suite đều đạt, gồm cả `pipeline_b` và `pipeline_that` là hai lệnh chưa đạt ở vòng 1.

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

Về mốc giờ `verified_at`: kết quả máy không ghi giờ riêng cho từng lệnh. Mọi khối dưới dùng mốc nằm trong mã lần chạy của `pipeline_that` ở vòng này (`r2-l14-1-20261225060448`).

Đuôi đầu ra được giữ của các probe chạy qua máy phụ chỉ có dòng xuất xứ và dòng kết thúc, không có các số đo mà `expected` nêu (ví dụ số ô, số giây, trung vị).

- eval: E1
  run_id: minted-thuoc-tinh-can-theo-tung-ma-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-tinh-can-theo-tung-ma/probes/may-thu.sh
  verified_at: 2026-12-25T06:04:48Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

- eval: E2
  run_id: minted-thuoc-tinh-can-theo-tung-ma-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-tinh-can-theo-tung-ma/probes/may-thu.sh
  verified_at: 2026-12-25T06:04:48Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

- eval: E3
  run_id: minted-thuoc-tinh-can-theo-tung-ma-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-tinh-can-theo-tung-ma/probes/db.sh
  verified_at: 2026-12-25T06:04:48Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

- eval: E4
  run_id: minted-thuoc-tinh-can-theo-tung-ma-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-tinh-can-theo-tung-ma/probes/db.sh
  verified_at: 2026-12-25T06:04:48Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

- eval: E5
  run_id: minted-thuoc-tinh-can-theo-tung-ma-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-tinh-can-theo-tung-ma/probes/db.sh
  verified_at: 2026-12-25T06:04:48Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

- eval: E6
  run_id: minted-thuoc-tinh-can-theo-tung-ma-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-tinh-can-theo-tung-ma/probes/db.sh
  verified_at: 2026-12-25T06:04:48Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

- eval: E7
  run_id: minted-thuoc-tinh-can-theo-tung-ma-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-tinh-can-theo-tung-ma/probes/db.sh
  verified_at: 2026-12-25T06:04:48Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

- eval: E8
  run_id: minted-thuoc-tinh-can-theo-tung-ma-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-tinh-can-theo-tung-ma/probes/may-thu.sh
  verified_at: 2026-12-25T06:04:48Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

- eval: E9
  run_id: minted-thuoc-tinh-can-theo-tung-ma-E9-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-tinh-can-theo-tung-ma/probes/tai-lieu.sh
  verified_at: 2026-12-25T06:04:48Z
  output: |
    tai-lieu: ap.md đủ sáu mục, tài liệu quy ước và pipeline/CLAUDE.md nêu luật mới
    __EXIT=0

- eval: E10
  run_id: minted-thuoc-tinh-can-theo-tung-ma-E10-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-tinh-can-theo-tung-ma/probes/app.sh
  verified_at: 2026-12-25T06:04:48Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2
    __EXIT=0

- eval: E11
  run_id: minted-thuoc-tinh-can-theo-tung-ma-E11-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.ui_check
  verified_at: 2026-12-25T06:04:48Z
  screenshot: evidence/E11-step1.png
  observed: |
    Đã mở cả hai tệp bằng Read.
    E11-step1.png (1280, sáng): trang /ops/registry/24, tiêu đề «Khu Mẫu Beta», đường dẫn Vận hành > Danh bạ > Khu Mẫu Beta. Hàng ô thứ hai có «Căn có thuộc tính 8 / 8» (chú thích «Trên căn trong danh bạ · S16 · thu 2026-11-18»), «Căn có giá chủ đầu tư 4» và «Chưa vào danh bạ 5» (chú thích «Căn S16 có thuộc tính mà chưa có căn danh bạ»). Email ở thanh bên đã che bằng khối đen; huy hiệu dev của Next đè một phần vùng đó. Khớp Expected bước 1.
    E11-step2.png (390x844, đã cuộn tới ô): ba ô xếp một cột; «Chưa vào danh bạ 5» cùng chú thích nằm trọn trong khung ô, chữ không tràn, không bị cắt. Bảng «Toà và căn» bên dưới cuộn trong khung riêng, còn trang không cuộn ngang (scrollWidth 390 = innerWidth). Khớp Expected bước 2.
    Con số 5 gồm ba mã chỉ có ở lần thu cũ: nhật ký dựng DB giả in «mã chưa có căn 5, trong đó chỉ ở lần thu cũ 3».
  network_observed: clean
  output: |
    Ghi chú công cụ: chụp bằng playwright-cli trực tiếp (cần bấm và che email), đăng nhập qua loginState của scripts/ui-capture-login.mjs; không dùng nguyên lệnh capture.ui. E11-step2.png là ảnh khung nhìn sau khi cuộn tới ô, vì ảnh full-page không gồm phần trong vùng cuộn.
    Frame: /Users/manhphan/dev/onehub-invest/.claude/worktrees/da80-thuoc-tinh-theo-tung-ma/_acceptance/thuoc-tinh-can-theo-tung-ma/evidence/E11-step1.png ; /Users/manhphan/dev/onehub-invest/.claude/worktrees/da80-thuoc-tinh-theo-tung-ma/_acceptance/thuoc-tinh-can-theo-tung-ma/evidence/E11-step2.png
    Network dump: /Users/manhphan/dev/onehub-invest/.claude/worktrees/da80-thuoc-tinh-theo-tung-ma/_acceptance/thuoc-tinh-can-theo-tung-ma/evidence/E11-network.txt

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-thuoc-tinh-can-theo-tung-ma-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-25T06:04:48Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-thuoc-tinh-can-theo-tung-ma-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-25T06:04:48Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-thuoc-tinh-can-theo-tung-ma-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-25T06:04:48Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-thuoc-tinh-can-theo-tung-ma-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-25T06:04:48Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-thuoc-tinh-can-theo-tung-ma-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-25T06:04:48Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: r2-l14-1-20261225060448
  exit_code: 0
  verified_at: 2026-12-25T06:04:48Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-thuoc-tinh-can-theo-tung-ma-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-25T06:04:48Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-thuoc-tinh-can-theo-tung-ma-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-25T06:04:48Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-thuoc-tinh-can-theo-tung-ma-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2026-12-25T06:04:48Z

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

Round 2: PASS — 11 eval và các lệnh suite đạt tại 15f42edd0, sau khi bộ chặn mức ghi lấy trường từ sổ từ vựng và phép đo được siết.
