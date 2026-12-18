---
schema_version: 2
feature_slug: danh-sach-moi-gioi
verdict: REJECT
failed_evals: [E14]
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 1c9eb966da8bcaa8041cb788ec6acfa8af16a4f1
human_signoff:
---

# Evidence Report: danh-sach-moi-gioi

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
| E9 | AC-9 | script | PASS |
| E10 | AC-9 | ui-check | PASS |
| E11 | AC-9 | script | PASS |
| E12 | AC-9 | script | PASS |
| E13 | AC-7 | test | PASS |
| E14 | AC-3 | script | REJECT |

## Evidence

- eval: E1
  run_id: minted-danh-sach-moi-gioi-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ds_moi_gioi
  verified_at: 2026-12-18T13:45:30Z
  output: |
    cd app && bash ../db/db-thu.sh oneinvest_suite_dsm --chay node --import tsx --test --test-concurrency=1 tests/danh-sach-moi-gioi.test.tsx tests/danh-sach-moi-gioi-sheet.test.tsx
    ℹ duration_ms 6649.132583

- eval: E2
  run_id: minted-danh-sach-moi-gioi-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ds_moi_gioi
  verified_at: 2026-12-18T13:45:30Z
  output: |
    cùng lệnh với E1 (một lượt chạy phủ E1 đến E8)
    ℹ duration_ms 6649.132583

- eval: E3
  run_id: minted-danh-sach-moi-gioi-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ds_moi_gioi
  verified_at: 2026-12-18T13:45:30Z
  output: |
    cùng lệnh với E1 (một lượt chạy phủ E1 đến E8)
    ℹ duration_ms 6649.132583

- eval: E4
  run_id: minted-danh-sach-moi-gioi-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ds_moi_gioi
  verified_at: 2026-12-18T13:45:30Z
  output: |
    cùng lệnh với E1 (một lượt chạy phủ E1 đến E8)
    ℹ duration_ms 6649.132583

- eval: E5
  run_id: minted-danh-sach-moi-gioi-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ds_moi_gioi
  verified_at: 2026-12-18T13:45:30Z
  output: |
    cùng lệnh với E1 (một lượt chạy phủ E1 đến E8)
    ℹ duration_ms 6649.132583

- eval: E6
  run_id: minted-danh-sach-moi-gioi-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ds_moi_gioi
  verified_at: 2026-12-18T13:45:30Z
  output: |
    cùng lệnh với E1 (một lượt chạy phủ E1 đến E8)
    ℹ duration_ms 6649.132583

- eval: E7
  run_id: minted-danh-sach-moi-gioi-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ds_moi_gioi
  verified_at: 2026-12-18T13:45:30Z
  output: |
    cùng lệnh với E1 (một lượt chạy phủ E1 đến E8)
    ℹ duration_ms 6649.132583

- eval: E8
  run_id: minted-danh-sach-moi-gioi-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ds_moi_gioi
  verified_at: 2026-12-18T13:45:30Z
  output: |
    cùng lệnh với E1 (một lượt chạy phủ E1 đến E8)
    ℹ duration_ms 6649.132583

- eval: E9
  run_id: minted-danh-sach-moi-gioi-E9-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.dsm_e9
  verified_at: 2026-12-18T13:45:30Z
  output: |
    cd app && bash ../db/db-thu.sh oneinvest_suite_dsme9 --chay node --import tsx tests/danh-sach-moi-gioi-that.ts --chi-e9
    DSM-AC-9 đạt

- eval: E10
  run_id: e10-20261218T1348Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.ui_check
  verified_at: 2026-12-18T13:45:30Z
  screenshot: evidence/E10-step1.png
  observed: |
    step1 (E10-step1.png, 1280 sang, khong loc): hang so co 5 o 'Moi gioi 7.486', 'Dang hoat dong 6.413', 'San sang goi · so xac minh 6.402', 'San sang goi · so suy ra 374', 'Chua co so 710' - bang dem doc lap --chi-dem (7486/6413/6402/374/710), lech 0; bang xep hang dau 'nghiem hang' 0,977 nhan 'so xac minh'. Thanh ben khong thay email. step2: loc Tan Son Nhi + So xac minh, nam o 683/610/648/2/33, chip 'Xep theo diem theo khu', cot diem kem 'theo khu', nhan 'so xac minh' tren moi hang (Duong Dang Phuc 0,908; NGUYEN VAN TOT 0,838). step3: sheet ben phai 'Duong Dang Phuc S06 · pty_01M65VVSV8CJ5ZBYD9VA87SN5D 1/100', cac o so hoat dong, ban do, the Lien he, nut 'Mo ho so' o chan; co loi bo cuc nho: nhan 'So dien thoai' chong len so dien thoai, chip 'Co the la moi gioi' bi cat. step4: cung phuong, so suy ra: 4 nguoi, nhan tim 'so suy ra', xep theo diem theo khu. step5: dark, doc duoc, tuong phan tot. step6: 390 px, cac o xep doc, khong tran ngang (390=390). step7: viewer, khong co dropdown 'Moi lien he', khong cot diem, ten/so 'An voi vai Nguoi xem' (200 o), nam o van hien 7.486/6.413/6.402/374/710. Khong co email/ngay sinh/gioi tinh/ma Zalo tren cac anh.
  network_observed: clean

- eval: E11
  run_id: design-gate-3eaf991467
  exit_code: 0
  baseline: red
  verifier: config:executors.design.dsm_gate
  verified_at: 2026-12-18T13:45:30Z
  output: |
    design-gate --jsdom chạy lần lượt trên app/src/app/ops/people/page.tsx và từng tệp people-*.tsx, không tệp nào báo lỗi

- eval: E12
  run_id: minted-danh-sach-moi-gioi-E12-r2
  exit_code: 0
  baseline: green
  verifier: config:executors.design.floor
  verified_at: 2026-12-18T13:45:30Z
  output: |
    design-floor-s4 --root . không báo hex thô mới

- eval: E13
  run_id: minted-danh-sach-moi-gioi-E13-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.test.danh_ba_ops
  verified_at: 2026-12-18T13:45:30Z
  output: |
    cd app && node --import tsx --test tests/danh-ba-nguoi-tren-ops.test.tsx
    ℹ duration_ms 5554.639917

- eval: E14
  run_id: minted-danh-sach-moi-gioi-E14-r2
  exit_code: 1
  baseline: n-a
  verifier: config:executors.script.dsm_e14
  verified_at: 2026-12-18T13:45:30Z
  output: |
    (E14) bản chép: parties 62622 · sale_offer_records 210230 · DB máy thu: không có --goc-url
    (1) lọc phường: trung vị 417 ms (569, 417, 286)
    (2) lọc thị trường: trung vị 1120 ms (1120, 1351, 964) · vượt 500 ms
    (3) lọc phường cùng dự án: trung vị 807 ms (884, 807, 698) · vượt 500 ms
    (4) hàng số không lọc: trung vị 17 ms · hàng số lọc phường: trung vị 545 ms
    (5) mục lọc khu: trung vị 691 ms · mục lọc dự án: trung vị 1813 ms
    (6) xếp điểm × tỉ lệ lọc phường, trang 2: trung vị 250 ms · lọc thị trường, trang 2: trung vị 770 ms
    DSM-AC-3 câu lọc chậm — báo GS
    Hai câu vượt trần 1.000 ms: (2) lọc thị trường 1120 ms và (5) mục lọc dự án 1813 ms.

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-danh-sach-moi-gioi-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-18T13:45:30Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-danh-sach-moi-gioi-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-18T13:45:30Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-danh-sach-moi-gioi-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 1
  verified_at: 2026-12-18T13:45:30Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-danh-sach-moi-gioi-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-18T13:45:30Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-danh-sach-moi-gioi-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-18T13:45:30Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-danh-sach-moi-gioi-SUITE-test_that-r2
  exit_code: 0
  verified_at: 2026-12-18T13:45:30Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-danh-sach-moi-gioi-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-18T13:45:30Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-danh-sach-moi-gioi-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-18T13:45:30Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-danh-sach-moi-gioi-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2026-12-18T13:45:30Z

Lệnh fail không gắn eval: (a) `cd app && bash ../db/db-thu.sh oneinvest_suite_dsme14 --chay node --import tsx tests/danh-sach-moi-gioi-that.ts --chi-e14` là lệnh của E14 (đã nêu ở trên). (b) `node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'` là lệnh suite hồi quy không gắn eval; ở lượt này nó không đạt, đuôi log cho thấy nhiều tệp test báo «test failed» (ví dụ ty-le-listing-gop, viewer-the-duyet, vocab-labels, vong-doi-nguon, yield-dong-tien-von-vay, zalo-media) cạnh ba ca DTD đạt. Chưa xác định nguyên nhân; người chấm cần soi log trọn.

## Known limits

## Ngoài hợp đồng

## Analyst

Eval không phân biệt (xanh cả trên HEAD lẫn baseline): E12 (design-floor-s4) — xanh trên cả hai phía, chỉ chứng minh sàn thiết kế chưa vỡ, là regression-guard.

Baseline không đo:
- cd app && bash ../db/db-thu.sh oneinvest_suite_dsm --chay node --import tsx --test --test-concurrency=1 tests/danh-sach-moi-gioi.test.tsx tests/danh-sach-moi-gioi-sheet.test.tsx: bo qua baseline: tep app/tests/danh-sach-moi-gioi.test.tsx co o cay dang kiem nhung chua co o merge-base f24e65c830ee4366c82280e11f72be3deda8843c — eval moi, chay tren code cu khong phan biet gi
- cd app && bash ../db/db-thu.sh oneinvest_suite_dsme9 --chay node --import tsx tests/danh-sach-moi-gioi-that.ts --chi-e9: bo qua baseline: tep app/tests/danh-sach-moi-gioi-that.ts co o cay dang kiem nhung chua co o merge-base f24e65c830ee4366c82280e11f72be3deda8843c — eval moi, chay tren code cu khong phan biet gi
- cd app && bash ../db/db-thu.sh oneinvest_suite_dsme14 --chay node --import tsx tests/danh-sach-moi-gioi-that.ts --chi-e14: bo qua baseline: tep app/tests/danh-sach-moi-gioi-that.ts co o cay dang kiem nhung chua co o merge-base f24e65c830ee4366c82280e11f72be3deda8843c — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: lịch sử round trước do main loop giữ, không nạp lại ở lượt tổng hợp này.
Round 2: E14 không đạt — hai câu lọc trên bản chép trọn DB máy thu vượt trần 1.000 ms (lọc thị trường 1120 ms, mục lọc dự án 1813 ms). Trả về triển khai: mở hàng tính sẵn người × khu hoặc tối ưu hai câu ấy, rồi chạy lại E14.
