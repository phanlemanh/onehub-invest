---
schema_version: 2
feature_slug: chuan-dau-ra-moi-dem
verdict: PASS
failed_evals: []
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: c85148d6b07f9dd7d1b91c5f7f20f66c737cd27d
human_signoff: Mạnh 2026-12-27
---

# Evidence Report: chuan-dau-ra-moi-dem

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
| E10 | AC-9 | test | PASS |
| E11 | AC-6 | test | PASS |
| E12 | AC-10 | script | PASS |
| E13 | AC-9 | test | PASS |
| E14 | AC-6 | test | PASS |

Vòng 3: 14 eval và 7 lệnh suite không gắn eval đều đạt.

## Evidence

Ghi chú về giờ: dữ liệu giao cho bước soạn không có giờ chạy của từng lệnh. Giá trị `verified_at` dưới đây là mốc dưới của vòng 3 (dòng `thuoc-vat` cuối trong `run-log.jsonl`, ghi trước vòng này), không phải giờ chạy riêng của từng eval.

Ghi chú về đầu ra: phần đuôi chụp được của E1–E9, E11, E13 và E14 chỉ có dòng xuất xứ máy phụ và dòng kết thúc. Dòng «E{n} đạt» hay số ca test không nằm trong phần đuôi ấy, nên căn cứ đạt của các eval này là mã thoát.

- eval: E1
  run_id: minted-chuan-dau-ra-moi-dem-E1-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chuan-dau-ra-moi-dem/rang/chay.sh
  verified_at: 2026-12-27T04:33:24Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E2
  run_id: minted-chuan-dau-ra-moi-dem-E2-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chuan-dau-ra-moi-dem/rang/chay.sh
  verified_at: 2026-12-27T04:33:24Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E3
  run_id: minted-chuan-dau-ra-moi-dem-E3-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chuan-dau-ra-moi-dem/rang/chay.sh
  verified_at: 2026-12-27T04:33:24Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E4
  run_id: minted-chuan-dau-ra-moi-dem-E4-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chuan-dau-ra-moi-dem/rang/chay.sh
  verified_at: 2026-12-27T04:33:24Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E5
  run_id: minted-chuan-dau-ra-moi-dem-E5-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chuan-dau-ra-moi-dem/rang/chay.sh
  verified_at: 2026-12-27T04:33:24Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E6
  run_id: c85148d
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chuan-dau-ra-moi-dem/rang/chay.sh
  verified_at: 2026-12-27T04:33:24Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E7
  run_id: minted-chuan-dau-ra-moi-dem-E7-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chuan-dau-ra-moi-dem/rang/chay.sh
  verified_at: 2026-12-27T04:33:24Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E8
  run_id: minted-chuan-dau-ra-moi-dem-E8-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chuan-dau-ra-moi-dem/rang/chay.sh
  verified_at: 2026-12-27T04:33:24Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E9
  run_id: minted-chuan-dau-ra-moi-dem-E9-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chuan-dau-ra-moi-dem/rang/chay.sh
  verified_at: 2026-12-27T04:33:24Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E10
  run_id: minted-chuan-dau-ra-moi-dem-E10-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chuan-dau-ra-moi-dem/rang/chay.sh
  verified_at: 2026-12-27T04:33:24Z
  output: |
    E10 đạt
    __EXIT=0

- eval: E11
  run_id: minted-chuan-dau-ra-moi-dem-E11-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chuan-dau-ra-moi-dem/rang/chay.sh
  verified_at: 2026-12-27T04:33:24Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E12
  run_id: minted-chuan-dau-ra-moi-dem-E12-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chuan-dau-ra-moi-dem/rang/chay.sh
  verified_at: 2026-12-27T04:33:24Z
  output: |
    E12 đạt
    __EXIT=0

- eval: E13
  run_id: minted-chuan-dau-ra-moi-dem-E13-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.app_ui
  verified_at: 2026-12-27T04:33:24Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E14
  run_id: minted-chuan-dau-ra-moi-dem-E14-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_a
  verified_at: 2026-12-27T04:33:24Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-chuan-dau-ra-moi-dem-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 0
  verified_at: 2026-12-27T04:33:24Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-chuan-dau-ra-moi-dem-SUITE-lint-r3
  exit_code: 0
  verified_at: 2026-12-27T04:33:24Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-chuan-dau-ra-moi-dem-SUITE-test_b-r3
  exit_code: 0
  verified_at: 2026-12-27T04:33:24Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-chuan-dau-ra-moi-dem-SUITE-test_that-r3
  exit_code: 0
  verified_at: 2026-12-27T04:33:24Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-chuan-dau-ra-moi-dem-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-12-27T04:33:24Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-chuan-dau-ra-moi-dem-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2026-12-27T04:33:24Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-chuan-dau-ra-moi-dem-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r3
  exit_code: 0
  verified_at: 2026-12-27T04:33:24Z

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round truoc — baseline khong do lai round nay

Baseline khong do: E1–E14 đều ghi `n-a` vì vòng này không đo lại baseline. E13 và E14 được thêm vào `evals.yaml` sau lần đo baseline gần nhất (commit 3c6cc7fa1), nên hai eval này chưa từng được đo trên bản cũ. Cả hai trùng nguyên chuỗi lệnh suite để có hạn chờ dài, không thêm câu kiểm nào ngoài suite.

Eval không phân biệt: danh sách được giao rỗng. Vì không có số đo trên bản cũ, báo cáo không khẳng định eval nào đỏ trên bản cũ.

## Variance

none — không eval nào khai chạy nhiều lần, không có tín hiệu phương sai.

## Iterations

Round 1: E12 không đạt — một trong 80 số không khớp đường tính riêng (S06, độ tươi, hcmc: bước đo ghi 0 giờ, câu tính riêng ra -1 giờ vì bản thu nạp đúng lúc đo); các lệnh suite không chạy. Returned to implementation.

Round 2: E1–E12 đạt. Bị chặn vì `app_ui` và `pipeline_a` không lấy được kết quả; `pipeline_that` đỏ.

Round 3: thêm E13 và E14 cho hai bộ test chạy lâu, sửa ca SLT-DC-7. E1–E14 và 7 lệnh suite đạt.
