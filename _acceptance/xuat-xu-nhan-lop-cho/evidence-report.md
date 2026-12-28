---
schema_version: 2
feature_slug: xuat-xu-nhan-lop-cho
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 094412e537964701b279de7e925b1872d7cf9051
human_signoff: Mạnh 2026-12-28
---

# Evidence Report: xuat-xu-nhan-lop-cho

lệnh eval chạy với môi trường của phiên chấm — kho chưa khai feature_loop.eval_blank_env

còn 1 mục trong hợp đồng chưa định đoạt — người quyết ở Cổng Bằng chứng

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
| E9 | AC-8 | script | PASS |
| E10 | AC-9 | test | PASS |
| E11 | AC-9 | script | PASS |

## Evidence

Về giờ: chỉ có một mốc giờ có nguồn cho lượt chấm này, là mốc nằm trong mã lượt của E9 (2026-12-28T06:23:01Z). Giờ riêng của từng lệnh không ghi được; mọi dòng verified_at dưới đây dùng chung mốc đó.

Về đầu ra: đuôi đầu ra thu được của mỗi lệnh chỉ có dòng máy phụ và mã kết thúc, không có số ca test hay số đếm.

- eval: E1
  run_id: minted-xuat-xu-nhan-lop-cho-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/xuat-xu-nhan-lop-cho/rang/do.sh
  verified_at: 2026-12-28T06:23:01Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E2
  run_id: minted-xuat-xu-nhan-lop-cho-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/xuat-xu-nhan-lop-cho/rang/do.sh
  verified_at: 2026-12-28T06:23:01Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E3
  run_id: minted-xuat-xu-nhan-lop-cho-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/xuat-xu-nhan-lop-cho/rang/do.sh
  verified_at: 2026-12-28T06:23:01Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E4
  run_id: minted-xuat-xu-nhan-lop-cho-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/xuat-xu-nhan-lop-cho/rang/do.sh
  verified_at: 2026-12-28T06:23:01Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E5
  run_id: minted-xuat-xu-nhan-lop-cho-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/xuat-xu-nhan-lop-cho/rang/do.sh
  verified_at: 2026-12-28T06:23:01Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E6
  run_id: minted-xuat-xu-nhan-lop-cho-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/xuat-xu-nhan-lop-cho/rang/do.sh
  verified_at: 2026-12-28T06:23:01Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E7
  run_id: minted-xuat-xu-nhan-lop-cho-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/xuat-xu-nhan-lop-cho/rang/do.sh
  verified_at: 2026-12-28T06:23:01Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E8
  run_id: minted-xuat-xu-nhan-lop-cho-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/xuat-xu-nhan-lop-cho/rang/do.sh
  verified_at: 2026-12-28T06:23:01Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E9
  run_id: r1-l9-1-20261228062301
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/xuat-xu-nhan-lop-cho/rang/so-that.sh
  verified_at: 2026-12-28T06:23:01Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E10
  run_id: minted-xuat-xu-nhan-lop-cho-E10-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/xuat-xu-nhan-lop-cho/rang/do.sh
  verified_at: 2026-12-28T06:23:01Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E11
  run_id: minted-xuat-xu-nhan-lop-cho-E11-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/xuat-xu-nhan-lop-cho/rang/ho-so-ap.sh
  verified_at: 2026-12-28T06:23:01Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

### Lệnh suite (hồi quy)

Đuôi đầu ra của các lệnh chạy qua suite-neu-doi không cho biết suite đã chạy thật hay được bỏ qua vì không có tệp liên quan đổi.

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-xuat-xu-nhan-lop-cho-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-28T06:23:01Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-xuat-xu-nhan-lop-cho-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-28T06:23:01Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-xuat-xu-nhan-lop-cho-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-28T06:23:01Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-xuat-xu-nhan-lop-cho-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-28T06:23:01Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-xuat-xu-nhan-lop-cho-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-28T06:23:01Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-xuat-xu-nhan-lop-cho-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-28T06:23:01Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-xuat-xu-nhan-lop-cho-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-28T06:23:01Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-xuat-xu-nhan-lop-cho-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-28T06:23:01Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-xuat-xu-nhan-lop-cho-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-28T06:23:01Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — không eval nào được ghi là xanh trên cả nhánh lẫn mã cũ. Tuy vậy, baseline của mọi eval đều là n-a, nên lượt này chưa có bằng chứng A/B rằng eval phân biệt được mã mới với mã cũ.

### Baseline khong do

- bash _acceptance/xuat-xu-nhan-lop-cho/rang/do.sh AC-1: bo qua baseline: tep _acceptance/xuat-xu-nhan-lop-cho/rang/do.sh co o cay dang kiem nhung chua co o merge-base da9a729099e1cb34e5472306a1220853a12c50d9 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/xuat-xu-nhan-lop-cho/rang/do.sh AC-2: bo qua baseline: tep _acceptance/xuat-xu-nhan-lop-cho/rang/do.sh co o cay dang kiem nhung chua co o merge-base da9a729099e1cb34e5472306a1220853a12c50d9 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/xuat-xu-nhan-lop-cho/rang/do.sh AC-3: bo qua baseline: tep _acceptance/xuat-xu-nhan-lop-cho/rang/do.sh co o cay dang kiem nhung chua co o merge-base da9a729099e1cb34e5472306a1220853a12c50d9 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/xuat-xu-nhan-lop-cho/rang/do.sh AC-4: bo qua baseline: tep _acceptance/xuat-xu-nhan-lop-cho/rang/do.sh co o cay dang kiem nhung chua co o merge-base da9a729099e1cb34e5472306a1220853a12c50d9 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/xuat-xu-nhan-lop-cho/rang/do.sh AC-5: bo qua baseline: tep _acceptance/xuat-xu-nhan-lop-cho/rang/do.sh co o cay dang kiem nhung chua co o merge-base da9a729099e1cb34e5472306a1220853a12c50d9 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/xuat-xu-nhan-lop-cho/rang/do.sh AC-6: bo qua baseline: tep _acceptance/xuat-xu-nhan-lop-cho/rang/do.sh co o cay dang kiem nhung chua co o merge-base da9a729099e1cb34e5472306a1220853a12c50d9 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/xuat-xu-nhan-lop-cho/rang/do.sh AC-7: bo qua baseline: tep _acceptance/xuat-xu-nhan-lop-cho/rang/do.sh co o cay dang kiem nhung chua co o merge-base da9a729099e1cb34e5472306a1220853a12c50d9 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/xuat-xu-nhan-lop-cho/rang/do.sh AC-8: bo qua baseline: tep _acceptance/xuat-xu-nhan-lop-cho/rang/do.sh co o cay dang kiem nhung chua co o merge-base da9a729099e1cb34e5472306a1220853a12c50d9 — eval moi, chay tren code cu khong phan biet gi
- NB2_TEP_RUT_GON="$HOME/.local/share/onehub/nb2/xuat-xu-rut-gon.csv" NB2_BAM_RUT_GON=737ecb36609b068321f1b0dab8a857566ee9b22354fbd00c1607cfae72b995f2 bash _acceptance/xuat-xu-nhan-lop-cho/rang/so-that.sh: bo qua baseline: tep _acceptance/xuat-xu-nhan-lop-cho/rang/so-that.sh co o cay dang kiem nhung chua co o merge-base da9a729099e1cb34e5472306a1220853a12c50d9 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/xuat-xu-nhan-lop-cho/rang/do.sh AC-9: bo qua baseline: tep _acceptance/xuat-xu-nhan-lop-cho/rang/do.sh co o cay dang kiem nhung chua co o merge-base da9a729099e1cb34e5472306a1220853a12c50d9 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/xuat-xu-nhan-lop-cho/rang/ho-so-ap.sh: bo qua baseline: tep _acceptance/xuat-xu-nhan-lop-cho/rang/ho-so-ap.sh co o cay dang kiem nhung chua co o merge-base da9a729099e1cb34e5472306a1220853a12c50d9 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — không eval nào chạy nhiều lần với kết quả lẫn lộn.

## Iterations

Round 1: E1 đến E11 và các lệnh suite đều đạt, không eval nào trượt. Verdict PENDING-JUDGMENT, chờ người quyết ở Cổng 2.

### Re-pin lần 1 — 2026-12-28, do lấy main 9f5b40e42, sửa ca lùi 188 và ngoại lệ vùng sau chữ ký
run_id: repin-20261228T193658Z-76345
sha: 094412e537964701b279de7e925b1872d7cf9051 · suites: 9 lệnh exit 0 · evals: 11/11 eval máy đạt kỳ vọng · giữ theo phần đổi từ 301582d (paths không giao phần đổi, không chạy lại): E5←minted-xuat-xu-nhan-lop-cho-E5-r1, E6←minted-xuat-xu-nhan-lop-cho-E6-r1, E7←minted-xuat-xu-nhan-lop-cho-E7-r1, E8←minted-xuat-xu-nhan-lop-cho-E8-r1, E10←minted-xuat-xu-nhan-lop-cho-E10-r1, E11←minted-xuat-xu-nhan-lop-cho-E11-r1 · chạy lại theo phần đổi: E1 (vùng bị chạm: app/tests/xuat-xu-nhan.test.tsx), E2 (vùng bị chạm: app/tests/xuat-xu-nhan.test.tsx), E3 (vùng bị chạm: app/tests/xuat-xu-nhan.test.tsx), E4 (vùng bị chạm: app/tests/xuat-xu-nhan.test.tsx), E9 (lệnh mang biến shell — không biết lệnh đọc tệp nào)
