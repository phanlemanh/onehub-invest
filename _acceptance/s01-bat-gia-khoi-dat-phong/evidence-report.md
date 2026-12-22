---
schema_version: 2
feature_slug: s01-bat-gia-khoi-dat-phong
verdict: REJECT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 5d05d7f0f29054c8231742c341b022fed12c89eb
human_signoff:
---

# Evidence Report: s01-bat-gia-khoi-dat-phong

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
| E10 | AC-10 | script | PASS |
| E11 | AC-2 | script | PASS |
| E12 | AC-11 | script | PASS |
| E13 | AC-11 | test | PASS |
| E14 | AC-12 | test | PASS |
| E15 | AC-12 | test | PASS |
| E16 | AC-12 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-s01-bat-gia-khoi-dat-phong-E1-r7
  exit_code: 0
  baseline: red
  verifier: config:executors.test.s01_gia_test
  verified_at: 2026-12-22T17:50:15Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E2
  run_id: minted-s01-bat-gia-khoi-dat-phong-E2-r7
  exit_code: 0
  baseline: red
  verifier: config:executors.test.s01_gia_test
  verified_at: 2026-12-22T17:50:15Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E3
  run_id: minted-s01-bat-gia-khoi-dat-phong-E3-r7
  exit_code: 0
  baseline: red
  verifier: config:executors.test.s01_gia_test
  verified_at: 2026-12-22T17:50:15Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E4
  run_id: minted-s01-bat-gia-khoi-dat-phong-E4-r7
  exit_code: 0
  baseline: red
  verifier: config:executors.test.s01_gia_test
  verified_at: 2026-12-22T17:50:15Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E5
  run_id: minted-s01-bat-gia-khoi-dat-phong-E5-r7
  exit_code: 0
  baseline: red
  verifier: config:executors.test.s01_gia_test
  verified_at: 2026-12-22T17:50:15Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E6
  run_id: minted-s01-bat-gia-khoi-dat-phong-E6-r7
  exit_code: 0
  baseline: red
  verifier: config:executors.test.s01_gia_test
  verified_at: 2026-12-22T17:50:15Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E7
  run_id: minted-s01-bat-gia-khoi-dat-phong-E7-r7
  exit_code: 0
  baseline: red
  verifier: config:executors.test.s01_gia_test
  verified_at: 2026-12-22T17:50:15Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E8
  run_id: minted-s01-bat-gia-khoi-dat-phong-E8-r7
  exit_code: 0
  baseline: red
  verifier: config:executors.test.s01_gia_test
  verified_at: 2026-12-22T17:50:15Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E9
  run_id: minted-s01-bat-gia-khoi-dat-phong-E9-r7
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s01_gia_dot_bien
  verified_at: 2026-12-22T17:50:15Z
  output: |
    DOT-BIEN-GIA OK (21 bản phá: 12 chỗ bắt giá, 9 khoá payload và schemaVersion)
    __EXIT=0

- eval: E10
  run_id: minted-s01-bat-gia-khoi-dat-phong-E10-r7
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s01_gia_do_truoc
  verified_at: 2026-12-22T17:50:15Z
  output: |
    DO-TRUOC OK
    __EXIT=0

- eval: E11
  run_id: minted-s01-bat-gia-khoi-dat-phong-E11-r7
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s01_gia_doi_chieu
  verified_at: 2026-12-22T17:50:15Z
  output: |
    DOI-CHIEU-0812 OK
    __EXIT=0

- eval: E12
  run_id: minted-s01-bat-gia-khoi-dat-phong-E12-r7
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s01_gia_pham_vi
  verified_at: 2026-12-22T17:50:15Z
  output: |
    PHAM-VI OK
    __EXIT=0

- eval: E13
  run_id: minted-s01-bat-gia-khoi-dat-phong-E13-r7
  exit_code: 0
  baseline: green
  verifier: config:executors.test.s01_gia_collector
  verified_at: 2026-12-22T17:50:15Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E14
  run_id: minted-s01-bat-gia-khoi-dat-phong-E14-r7
  exit_code: 0
  baseline: red
  verifier: config:executors.test.s01_gia_test
  verified_at: 2026-12-22T17:50:15Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E15
  run_id: minted-s01-bat-gia-khoi-dat-phong-E15-r7
  exit_code: 0
  baseline: red
  verifier: config:executors.test.s01_gia_test
  verified_at: 2026-12-22T17:50:15Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E16
  run_id: minted-s01-bat-gia-khoi-dat-phong-E16-r7
  exit_code: 0
  baseline: red
  verifier: config:executors.test.s01_gia_hop_dong
  verified_at: 2026-12-22T17:50:15Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-s01-bat-gia-khoi-dat-phong-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r7
  exit_code: 0
  verified_at: 2026-12-22T17:50:15Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-s01-bat-gia-khoi-dat-phong-SUITE-lint-r7
  exit_code: 0
  verified_at: 2026-12-22T17:50:15Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-s01-bat-gia-khoi-dat-phong-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r7
  exit_code: 0
  verified_at: 2026-12-22T17:50:15Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-s01-bat-gia-khoi-dat-phong-SUITE-test_a-r7
  exit_code: 0
  verified_at: 2026-12-22T17:50:15Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-s01-bat-gia-khoi-dat-phong-SUITE-test_b-r7
  exit_code: 0
  verified_at: 2026-12-22T17:50:15Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: r7-l13-1-20261222175015
  exit_code: 0
  verified_at: 2026-12-22T17:50:15Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-s01-bat-gia-khoi-dat-phong-SUITE-test_lint_rules-r7
  exit_code: 0
  verified_at: 2026-12-22T17:50:15Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-s01-bat-gia-khoi-dat-phong-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r7
  exit_code: 0
  verified_at: 2026-12-22T17:50:15Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-s01-bat-gia-khoi-dat-phong-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r7
  exit_code: 0
  verified_at: 2026-12-22T17:50:15Z

## Known limits

- Đoạn đầu ra mà vòng 7 giữ lại của E1–E8, E13–E16 chỉ có dòng xuất xứ máy và mã thoát; tên ca test và số đếm ca nêu trong `expected` không được trích vào báo cáo này. E9–E12 chỉ giữ dòng tổng kết.
- `verified_at` ở mọi khối là giờ gọi vòng chấm (`invokedAt` trong `s4-args.json`), không phải giờ riêng của từng lệnh.
- Chưa có bằng chứng dữ liệu thật cho khoá `payload.pdpBookIt`: theo Coverage của hợp đồng, chưa có bản chi tiết nào ghi `schemaVersion` 17. Đường đọc giá từ khối đặt phòng chỉ được chứng trên fixture và trình duyệt giả.

## Ngoài hợp đồng

## Analyst

- E13 (`cd collector && npm run check && npm test`): xanh trên cả nhánh lẫn bản gốc, không phân biệt tính năng; cần xác nhận đây là lính gác hồi quy có chủ ý.
- Field `baseline` đo theo lệnh: E1–E8, E14 và E15 dùng chung một lệnh nên mang chung một giá trị; phân biệt theo từng ca nằm ở E10.

### Baseline khong do

- node _acceptance/s01-bat-gia-khoi-dat-phong/probes/dot-bien.mjs: bo qua baseline: tep _acceptance/s01-bat-gia-khoi-dat-phong/probes/dot-bien.mjs co o cay dang kiem nhung chua co o merge-base eadfe20335d5aa97ef35bcfa1c644ad2ab0bca41 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/s01-bat-gia-khoi-dat-phong/probes/do-truoc.mjs: bo qua baseline: tep _acceptance/s01-bat-gia-khoi-dat-phong/probes/do-truoc.mjs co o cay dang kiem nhung chua co o merge-base eadfe20335d5aa97ef35bcfa1c644ad2ab0bca41 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/s01-bat-gia-khoi-dat-phong/probes/doi-chieu-0812.mjs: bo qua baseline: tep _acceptance/s01-bat-gia-khoi-dat-phong/probes/doi-chieu-0812.mjs co o cay dang kiem nhung chua co o merge-base eadfe20335d5aa97ef35bcfa1c644ad2ab0bca41 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/s01-bat-gia-khoi-dat-phong/probes/pham-vi.mjs: bo qua baseline: tep _acceptance/s01-bat-gia-khoi-dat-phong/probes/pham-vi.mjs co o cay dang kiem nhung chua co o merge-base eadfe20335d5aa97ef35bcfa1c644ad2ab0bca41 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mỗi eval chạy một lần trong vòng này.

## Iterations

Round 1: 13/13 eval đạt trên sha `2784ca95a3b3f0b58870f54cc681afddf786115d`; phiên chấm nêu hai điểm: `collector/dist/test` còn tệp biên dịch dán, và phép phạm vi đếm cả `run-log.jsonl`.
Round 2: dọn và dựng lại `collector/dist`, sửa phép phạm vi, rebase; 13/13 eval đạt trên `5b938a470c890bb530f566518363276aab7da5a4`.
Round 3: mở lại theo trả lời HỎI `s02-2112-2` (khoá `payload.pdpBookIt`, `schemaVersion` 17, AC-12, E14, E15); 15/15 eval đạt trên `fb8b6262567a27ab2efca964e16d30f3bff6cd2a`.
Round 4: sửa nháy kép thiếu trong `evals.yaml`, thêm phép kiểm khai báo eval; chỉ chạy lại E12, đạt.
Round 5: cấp mã ZC34 và tên gọi việc; chỉ chạy lại E12, đạt.
Round 6: lấy `main` bằng merge (`6c85bd5b8907bbb48d9564dbe1eecb3e4d286a03`); chỉ chạy lại E12, đạt.
Round 7: lấy `main` sau BT3 hợp đồng thu có bản máy kiểm, thêm E16 và sửa bảng khuôn cho `deferredState`; chạy đủ 16 eval và 9 lệnh suite trên `5d05d7f0f29054c8231742c341b022fed12c89eb`, mọi eval và lệnh suite đều đạt. Kết luận REJECT không do eval: phiên soát nêu ba lỗ hổng trong hợp đồng — AC-4 (vế lọc căn tương tự ở cách đọc theo cấu trúc không có ca nào chạm), AC-11 (phép đo không so phần tham số ngày của URL), AC-12 (không eval nào đo luật giá tổng trong DATA-CONTRACT). Chi tiết ở `review-findings.md`. Vòng này đã quá mốc ba vòng, cần đưa lên người quyết.
