---
schema_version: 2
feature_slug: phan-khu-thay-cum
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 3796546ba2ed26cd5fbff0896e18d64f4bd253b0
human_signoff: Mạnh 2026-12-25
---

# Evidence Report: phan-khu-thay-cum

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-2 | test | PASS |
| E2 | AC-3 | test | PASS |
| E3 | AC-4 | test | PASS |
| E4 | AC-1 | test | PASS |
| E5 | AC-4 | test | PASS |
| E6 | AC-5 | test | PASS |
| E7 | AC-6 | test | PASS |
| E8 | AC-7 | test | PASS |
| E9 | AC-8 | script | PASS |
| E10 | AC-1 | ui-check | PASS |
| E11 | AC-6 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-phan-khu-thay-cum-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/phan-khu-thay-cum/rang/chay.sh
  verified_at: 2026-12-24T20:38:01Z
  output: |
    chay.sh luat: ĐẠT 6 ca

    __EXIT=0

- eval: E2
  run_id: minted-phan-khu-thay-cum-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/phan-khu-thay-cum/rang/chay.sh
  verified_at: 2026-12-24T20:38:01Z
  output: |
    chay.sh ba-ban: ĐẠT 4 ca

    __EXIT=0

- eval: E3
  run_id: minted-phan-khu-thay-cum-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/phan-khu-thay-cum/rang/chay.sh
  verified_at: 2026-12-24T20:38:01Z
  output: |
    chay.sh so: ĐẠT 6 ca

    __EXIT=0

- eval: E4
  run_id: minted-phan-khu-thay-cum-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/phan-khu-thay-cum/rang/chay.sh
  verified_at: 2026-12-24T20:38:01Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E5
  run_id: minted-phan-khu-thay-cum-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/phan-khu-thay-cum/rang/chay.sh
  verified_at: 2026-12-24T20:38:01Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E6
  run_id: minted-phan-khu-thay-cum-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/phan-khu-thay-cum/rang/chay.sh
  verified_at: 2026-12-24T20:38:01Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E7
  run_id: minted-phan-khu-thay-cum-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/phan-khu-thay-cum/rang/chay.sh
  verified_at: 2026-12-24T20:38:01Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E8
  run_id: minted-phan-khu-thay-cum-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/phan-khu-thay-cum/rang/chay.sh
  verified_at: 2026-12-24T20:38:01Z
  output: |
    chay.sh tai-lieu: ĐẠT 13 ca

    __EXIT=0

- eval: E9
  run_id: minted-phan-khu-thay-cum-E9-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/phan-khu-thay-cum/rang/chay.sh
  verified_at: 2026-12-24T20:38:01Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E10
  run_id: 20261224203801
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.ui_check
  verified_at: 2026-12-24T20:38:01Z
  screenshot: evidence/E10-step1.png
  observed: |
    step1 (Ocean Park 1, 1280 px, sáng): tiêu đề «Vinhomes Ocean Park 1»; thẻ «Thông tin dự án», dòng «Phân khu» có 13 tên: Biển Hồ, Hải Âu, Hải Đăng, Ngọc Trai, San Hô, Sao Biển, The Beverly, The London, The Paris, The Pavilion, The Sapphire, The Zenpark, The Zurich. Dòng này không có S1, S2, R1, TMDV, Parking zone, Technopark. Thẻ «Toà» bên cạnh (149 toà) vẫn có các mã toà S1, S2, Techno Park Tower, TECHNOPARK; đó là danh sách toà, không phải dòng «Phân khu».
    step2 (Grand Park, 1280 px, sáng): dòng «Phân khu» có 11 tên: 7 LO CN, Rainbow, The Beverly Solari, The Beverly Solari - The Oasis, The Beverly Solari - The Tropical, The Glory Heights, The Manhattan, The Manhattan Glory, The Opus One, The Origami, The Rainbow. Không có tên nào trong sáu tên cấm. Ghi nhận thêm, ngoài Expected: «Rainbow» và «The Rainbow» cùng xuất hiện.
    step3 (Ocean Park 1, 390 px, tối): nền tối, một cột; cắt phần đầu ảnh thấy dòng «Phân khu» đúng 13 tên như step1, xuống dòng gọn, không tràn ngang. Phép đo gốc trang: scrollWidth/clientWidth = 390/390.
    step4 (trang tin offer_4a82a85483e14779, 1280 px, sáng): «Căn hộ · 48 m² · 1 PN»; thẻ «Thông số» ghi «Phân khu» The Sapphire, «Dự án» Vinhomes Ocean Park 1, «Toà · theo tin đăng» S1. Trong cả bốn ảnh có huy hiệu «N» của Next dev chồng lên mép trái (chỉ có ở bản chạy dev).
  network_observed: n-a (driver)
  output: |
    Assertion: HTTP 200 cho ba trang = PASS. «Phân khu» OP1 = 13 tên (HTML SSR và ảnh) = PASS. Grand Park = 11 tên = PASS. Không có S1, S2, R1, TMDV, Parking zone, Technopark trong dòng «Phân khu» của hai trang = PASS. Trang tin «Phân khu» = The Sapphire = PASS. be-rong.sh 390x844: scrollWidth/clientWidth = 390/390, đối chứng khối 2000 px = 2000/390, thoát 0 = PASS.
    Nhật ký máy chủ: 0 dòng khớp error. git status sau lượt chỉ còn _acceptance/phan-khu-thay-cum/s4-args.json (có sẵn trước lượt).
    Frame: E10-step1.png, E10-step2.png, E10-step3.png, E10-step4.png; HTML: E10-page1.html, E10-page2.html, E10-page3.html; tất cả trong /Users/manhphan/dev/onehub-invest/.claude/worktrees/phan-khu-thay-cum/_acceptance/phan-khu-thay-cum/evidence/

- eval: E11
  run_id: minted-phan-khu-thay-cum-E11-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/phan-khu-thay-cum/rang/chay.sh
  verified_at: 2026-12-24T20:38:01Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-phan-khu-thay-cum-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-24T20:38:01Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-phan-khu-thay-cum-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-24T20:38:01Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-phan-khu-thay-cum-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-24T20:38:01Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-phan-khu-thay-cum-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-24T20:38:01Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-phan-khu-thay-cum-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-24T20:38:01Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-phan-khu-thay-cum-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-24T20:38:01Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-phan-khu-thay-cum-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-24T20:38:01Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-phan-khu-thay-cum-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-24T20:38:01Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-phan-khu-thay-cum-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-24T20:38:01Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — không eval nào được ghi là xanh trên cả nhánh lẫn baseline. Baseline của mọi eval là n-a, nên lượt này không đo được eval nào đỏ trên code cũ; không kết luận gì về khả năng phân biệt từ A/B.

Ghi chú về bằng chứng:
- `verified_at` ở mọi khối là giờ gọi lượt chấm (`invokedAt` trong s4-args.json), không phải giờ riêng của từng lệnh.
- Đuôi đầu ra của E4, E5, E6, E7, E9, E11 chỉ có dòng xuất xứ máy phụ và mã thoát, không có dòng đếm ca.
- E4 và E5 dùng chung một lệnh (`chay.sh that`).

### Baseline khong do

- bash _acceptance/phan-khu-thay-cum/rang/chay.sh luat: bo qua baseline: tep _acceptance/phan-khu-thay-cum/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 1f4b312d6fcaba338af1e375039ce4980f9e51b4 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/phan-khu-thay-cum/rang/chay.sh ba-ban: bo qua baseline: tep _acceptance/phan-khu-thay-cum/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 1f4b312d6fcaba338af1e375039ce4980f9e51b4 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/phan-khu-thay-cum/rang/chay.sh so: bo qua baseline: tep _acceptance/phan-khu-thay-cum/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 1f4b312d6fcaba338af1e375039ce4980f9e51b4 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/phan-khu-thay-cum/rang/chay.sh that: bo qua baseline: tep _acceptance/phan-khu-thay-cum/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 1f4b312d6fcaba338af1e375039ce4980f9e51b4 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/phan-khu-thay-cum/rang/chay.sh api: bo qua baseline: tep _acceptance/phan-khu-thay-cum/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 1f4b312d6fcaba338af1e375039ce4980f9e51b4 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/phan-khu-thay-cum/rang/chay.sh tin: bo qua baseline: tep _acceptance/phan-khu-thay-cum/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 1f4b312d6fcaba338af1e375039ce4980f9e51b4 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/phan-khu-thay-cum/rang/chay.sh tai-lieu: bo qua baseline: tep _acceptance/phan-khu-thay-cum/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 1f4b312d6fcaba338af1e375039ce4980f9e51b4 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/phan-khu-thay-cum/rang/chay.sh khong-cham: bo qua baseline: tep _acceptance/phan-khu-thay-cum/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 1f4b312d6fcaba338af1e375039ce4980f9e51b4 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/phan-khu-thay-cum/rang/chay.sh hoi-quy: bo qua baseline: tep _acceptance/phan-khu-thay-cum/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 1f4b312d6fcaba338af1e375039ce4980f9e51b4 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: mọi eval và lệnh suite đều đạt; không eval nào trượt.

### Re-pin lần 1 — 2026-12-25, do lấy main có PB44, ghép nhật ký API 0.3.2, chồng HT94, ZC36 và DA81
run_id: repin-20261225T025955Z-97083
sha: 3796546ba2ed26cd5fbff0896e18d64f4bd253b0 · suites: 9 lệnh exit 0 · evals: 10/10 eval máy đạt kỳ vọng · ngoài làn máy: E10 · giữ theo phần đổi từ 3b6371d (paths không giao phần đổi, không chạy lại): E1←minted-phan-khu-thay-cum-E1-r1, E2←minted-phan-khu-thay-cum-E2-r1, E3←minted-phan-khu-thay-cum-E3-r1, E4←minted-phan-khu-thay-cum-E4-r1, E5←minted-phan-khu-thay-cum-E5-r1, E6←minted-phan-khu-thay-cum-E6-r1, E7←minted-phan-khu-thay-cum-E7-r1, E11←minted-phan-khu-thay-cum-E11-r1 · chạy lại theo phần đổi: E8 (vùng bị chạm: data-api/src/docs/tham-chieu.ts), E9 (không khai paths)
