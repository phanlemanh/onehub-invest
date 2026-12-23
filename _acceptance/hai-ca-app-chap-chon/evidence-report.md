---
schema_version: 2
feature_slug: hai-ca-app-chap-chon
verdict: REJECT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 9b9541743f5dea6888d77197f0a9bb1d30f1f8e7
human_signoff:
---

# Evidence Report: hai-ca-app-chap-chon

Sáu eval của hồ sơ đều đạt. Vòng này vẫn là REJECT vì một lệnh suite hồi quy không gắn eval nào bị đỏ: `node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'` (1 test đỏ, chi tiết ở mục «Lệnh suite (hồi quy)»).

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-1 | script | PASS |
| E3 | AC-2 | script | PASS |
| E4 | AC-3 | script | PASS |
| E5 | AC-3 | test | PASS |
| E6 | AC-3 | test | PASS |

Giờ ở các dòng `verified_at` là giờ gọi lượt chấm (`invokedAt` trong `s4-args.json`), không phải giờ riêng của từng lệnh.

Đuôi đầu ra được lưu của E3, E5, E6 và các lệnh suite xanh chỉ còn dòng xuất xứ máy và mã thoát, không có dòng tổng kết. Vì vậy báo cáo này không xác nhận bằng chữ các dòng `expected` như «nua-dem: ĐẠT 5/5» hay tên từng ca test; kết luận của các lệnh đó dựa trên mã thoát.

## Evidence

- eval: E1
  run_id: minted-hai-ca-app-chap-chon-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/hai-ca-app-chap-chon/rang/dau-ra-tre.mjs
  verified_at: 2026-12-23T20:17:10Z
  output: |
    dau-ra-tre: ĐẠT 4/4
    __EXIT=0

- eval: E2
  run_id: minted-hai-ca-app-chap-chon-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/hai-ca-app-chap-chon/rang/than-ca.mjs
  verified_at: 2026-12-23T20:17:10Z
  output: |
    than-ca: ĐẠT, bắt 5/5 bản làm hỏng
    __EXIT=0

- eval: E3
  run_id: minted-hai-ca-app-chap-chon-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-23T20:17:10Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3
    __EXIT=0

- eval: E4
  run_id: minted-hai-ca-app-chap-chon-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/hai-ca-app-chap-chon/rang/pham-vi.sh
  verified_at: 2026-12-23T20:17:10Z
  output: |
    app/tests/do-lam-giau.test.tsx
    __EXIT=0

- eval: E5
  run_id: minted-hai-ca-app-chap-chon-E5-r1
  exit_code: 0
  baseline: green
  verifier: config:executors.suite.app
  verified_at: 2026-12-23T20:17:10Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3
    __EXIT=0

- eval: E6
  run_id: minted-hai-ca-app-chap-chon-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.app_ui
  verified_at: 2026-12-23T20:17:10Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3
    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-hai-ca-app-chap-chon-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-23T20:17:10Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-hai-ca-app-chap-chon-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-23T20:17:10Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-hai-ca-app-chap-chon-SUITE-test_b-r1
  exit_code: 1
  verified_at: 2026-12-23T20:17:10Z
  output: |
    tests 1180 · pass 1177 · fail 1 · skipped 2
    test at scripts/thu-duoi-moc-symlink.test.mjs:59:1
    ✖ 2611-23 không làm gì cũng KHÔNG im lặng: moc.json thiếu → in JSON lyDo, thoát 0
      Error: ENOENT: no such file or directory, lstat '/var/folders/bp/cf66dm9n18x8q1rcjsylk6ph0000gq/T/mocsym-goc3-/1798059491355/moc.json'
          at rmSync (node:fs:1281:16)
          at pipeline/scripts/thu-duoi-moc-symlink.test.mjs:62:3

  Tệp test đỏ không nằm trong danh sách tệp đổi của nhánh so với `277de7f6e51fdb70063d4d5a4593dae43fc9eeef`. Lỗi ném ở bước dựng cảnh (dòng 62 xoá `moc.json` mà `dung()` vừa ghi), trước khi ca gọi mã được kiểm. Nguyên nhân tệp biến mất chưa xác định. Lệnh này không đo được trên baseline ở lượt chấm này, nên chưa có số nói nó đỏ sẵn hay không.

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-hai-ca-app-chap-chon-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-23T20:17:10Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-hai-ca-app-chap-chon-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-23T20:17:10Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-hai-ca-app-chap-chon-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-23T20:17:10Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-hai-ca-app-chap-chon-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-23T20:17:10Z

## Known limits

## Ngoài hợp đồng

## Analyst

Eval không phân biệt (xanh trên cả nhánh lẫn baseline):

- E5 (`node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'`): typecheck và lint xanh cả hai phía. Đây là rào hồi quy của AC-3, không chứng minh hành vi mới.

### Baseline khong do

- node _acceptance/hai-ca-app-chap-chon/rang/dau-ra-tre.mjs: bo qua baseline: tep _acceptance/hai-ca-app-chap-chon/rang/dau-ra-tre.mjs co o cay dang kiem nhung chua co o merge-base 277de7f6e51fdb70063d4d5a4593dae43fc9eeef — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/hai-ca-app-chap-chon/rang/than-ca.mjs: bo qua baseline: tep _acceptance/hai-ca-app-chap-chon/rang/than-ca.mjs co o cay dang kiem nhung chua co o merge-base 277de7f6e51fdb70063d4d5a4593dae43fc9eeef — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_ht90 --chay node _acceptance/hai-ca-app-chap-chon/rang/nua-dem.mjs: bo qua baseline: tep _acceptance/hai-ca-app-chap-chon/rang/nua-dem.mjs co o cay dang kiem nhung chua co o merge-base 277de7f6e51fdb70063d4d5a4593dae43fc9eeef — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/hai-ca-app-chap-chon/rang/pham-vi.sh: bo qua baseline: tep _acceptance/hai-ca-app-chap-chon/rang/pham-vi.sh co o cay dang kiem nhung chua co o merge-base 277de7f6e51fdb70063d4d5a4593dae43fc9eeef — eval moi, chay tren code cu khong phan biet gi
- node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test': baseline vuot tran 180 giay/lenh — da dung ca cay tien trinh; BLOCKED ha tang, khong phai ket qua cua code cu

## Variance

none — không eval nào chạy nhiều lần.

## Iterations

Round 1: cả sáu eval đạt; REJECT vì lệnh suite pipeline_b có 1 test đỏ (`pipeline/scripts/thu-duoi-moc-symlink.test.mjs`, ca 2611-23 «moc.json thiếu»), ngoài các tệp nhánh đã đổi.
