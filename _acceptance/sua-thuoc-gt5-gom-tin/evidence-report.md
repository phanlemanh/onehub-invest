---
schema_version: 2
feature_slug: sua-thuoc-gt5-gom-tin
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: db4fb00ec9c9cca1561fba3611858896fbd7dfe6
human_signoff: Mạnh 2026-12-25
---

# Evidence Report: sua-thuoc-gt5-gom-tin

lệnh eval chạy với môi trường của phiên chấm — kho chưa khai feature_loop.eval_blank_env

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-1 | test | PASS |
| E3 | AC-2 | script | PASS |
| E4 | AC-2 | script | PASS |
| E5 | AC-3 | test | PASS |
| E6 | AC-4 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-sua-thuoc-gt5-gom-tin-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/sua-thuoc-gt5-gom-tin/rang/neo.mjs
  verified_at: 2026-12-24T04:27:55Z
  output: |
    neo: ĐẠT 11/11

- eval: E2
  run_id: minted-sua-thuoc-gt5-gom-tin-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/gt5-cay-dot-bien.test.mjs
  verified_at: 2026-12-24T04:27:55Z
  output: |
    ℹ duration_ms 42.365

- eval: E3
  run_id: main-20261224T044911Z
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/sua-thuoc-gt5-gom-tin/rang/ca-bo.sh
  verified_at: 2026-12-24T04:27:55Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

- eval: E4
  run_id: gt17-20261224T063638Z
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/sua-thuoc-gt5-gom-tin/rang/ca-bo.sh
  verified_at: 2026-12-24T04:27:55Z
  output: |
    may-phu-xuat-xu: M5-4 phu-4

- eval: E5
  run_id: minted-sua-thuoc-gt5-gom-tin-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/gt5-trung-ma.test.mjs
  verified_at: 2026-12-24T04:27:55Z
  output: |
    ℹ duration_ms 138.796042

- eval: E6
  run_id: minted-sua-thuoc-gt5-gom-tin-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/sua-thuoc-gt5-gom-tin/rang/pham-vi.sh
  verified_at: 2026-12-24T04:27:55Z
  output: |
    PHẠM VI ĐẠT (chưa gộp, so với điểm rẽ 93fd5193bb612c34b0cc9c307893b97e782aa148): 8 tệp thước của GT5, 0 tệp sản phẩm, hợp đồng và evals của GT5 không đổi

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-sua-thuoc-gt5-gom-tin-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-24T04:27:55Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-sua-thuoc-gt5-gom-tin-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-24T04:27:55Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-sua-thuoc-gt5-gom-tin-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-24T04:27:55Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-sua-thuoc-gt5-gom-tin-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-24T04:27:55Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-sua-thuoc-gt5-gom-tin-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-24T04:27:55Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-sua-thuoc-gt5-gom-tin-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-24T04:27:55Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-sua-thuoc-gt5-gom-tin-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-24T04:27:55Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-sua-thuoc-gt5-gom-tin-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-24T04:27:55Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-sua-thuoc-gt5-gom-tin-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-24T04:27:55Z

## Known limits

## Ngoài hợp đồng

Có 11 mục ngoài hợp đồng chờ người quyết ở Cổng 2, ghi đủ trong review-findings.md.

## Analyst

none — không eval nào được ghi là xanh ở cả nhánh lẫn baseline. Mọi eval đều có baseline n-a, nên cũng chưa eval nào được chứng là phân biệt bằng phép so A/B.

Đoạn đầu ra lưu lại của E2, E3, E4, E5 chỉ là dòng cuối (thời lượng hoặc xuất xứ máy phụ), không chứa dòng tổng kết mà tiêu chí nêu (ví dụ «XANH: ca-bo … 7/7» ở E3, E4). Kết quả của các eval này trong báo cáo dựa trên mã thoát của lệnh; người ký muốn thấy từng dòng thì đọc nhật ký lượt chạy.

Giờ ở mọi dòng verified_at là giờ gọi lượt chấm (04:27:55Z); máy không ghi giờ xong riêng cho từng lệnh. E3 và E4 bắt đầu lúc 04:49:11Z và 06:36:38Z, theo dấu giờ trong run_id.

Phiên thợ đọc nhật ký E3 và E4 trên M5 sau lượt chấm (thư mục `main-20261224T044911Z` và `gt17-20261224T063638Z`). Trên cả hai bản mã:

- Bảy thước đều in dòng «XANH», và có đủ hai dòng «đột biến A bị bắt», «đột biến B bị bắt».
- Hai lần `cong-tac` so với mã trước GT5 khi công tắc tắt: 17377 tin, 0 lệch.
- Tách phân khu đúng 117/117 tin đóng băng; gộp nhầm 2/85.
- Sáu dòng bản chép cùng giờ dựng 2026-12-23T07:00:32Z, nên bản chép không bị dựng lại giữa lượt.
- Khi bật GT5: main ra 33755 tin, GT17 ra 21698 tin.

### Baseline không đo

- node _acceptance/sua-thuoc-gt5-gom-tin/rang/neo.mjs: bo qua baseline: tep _acceptance/sua-thuoc-gt5-gom-tin/rang/neo.mjs co o cay dang kiem nhung chua co o merge-base 93fd5193bb612c34b0cc9c307893b97e782aa148 — eval moi, chay tren code cu khong phan biet gi
- node --test _acceptance/khoa-gom-hai-tang/probes/gt5-cay-dot-bien.test.mjs: bo qua baseline: tep _acceptance/khoa-gom-hai-tang/probes/gt5-cay-dot-bien.test.mjs co o cay dang kiem nhung chua co o merge-base 93fd5193bb612c34b0cc9c307893b97e782aa148 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/sua-thuoc-gt5-gom-tin/rang/ca-bo.sh main: bo qua baseline: tep _acceptance/sua-thuoc-gt5-gom-tin/rang/ca-bo.sh co o cay dang kiem nhung chua co o merge-base 93fd5193bb612c34b0cc9c307893b97e782aa148 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/sua-thuoc-gt5-gom-tin/rang/ca-bo.sh gt17: bo qua baseline: tep _acceptance/sua-thuoc-gt5-gom-tin/rang/ca-bo.sh co o cay dang kiem nhung chua co o merge-base 93fd5193bb612c34b0cc9c307893b97e782aa148 — eval moi, chay tren code cu khong phan biet gi
- node --test _acceptance/khoa-gom-hai-tang/probes/gt5-trung-ma.test.mjs: bo qua baseline: tep _acceptance/khoa-gom-hai-tang/probes/gt5-trung-ma.test.mjs co o cay dang kiem nhung chua co o merge-base 93fd5193bb612c34b0cc9c307893b97e782aa148 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/sua-thuoc-gt5-gom-tin/rang/pham-vi.sh: bo qua baseline: tep _acceptance/sua-thuoc-gt5-gom-tin/rang/pham-vi.sh co o cay dang kiem nhung chua co o merge-base 93fd5193bb612c34b0cc9c307893b97e782aa148 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — không eval nào chạy nhiều lượt cho kết quả lẫn lộn.

## Iterations

Round 1: E1 đến E6 và các lệnh suite đều đạt.


### Re-pin lần 1 — 2026-12-24, do lấy main 1f4b312d6 đã có GT17; thước GT5 đã sửa ở HT89; chạy trên M5
run_id: repin-20261224T152658Z-44999
sha: db4fb00ec9c9cca1561fba3611858896fbd7dfe6 · suites: 9 lệnh exit 0 · evals: 6/6 eval máy đạt kỳ vọng · chạy lại theo phần đổi: E1 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/sua-thuoc-gt5-gom-tin/rang/ca-bo.sh), E2 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/sua-thuoc-gt5-gom-tin/rang/ca-bo.sh), E3 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/sua-thuoc-gt5-gom-tin/rang/ca-bo.sh), E4 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/sua-thuoc-gt5-gom-tin/rang/ca-bo.sh), E5 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/sua-thuoc-gt5-gom-tin/rang/ca-bo.sh), E6 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/sua-thuoc-gt5-gom-tin/rang/ca-bo.sh)
