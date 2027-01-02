---
schema_version: 2
feature_slug: chuan-dau-ra-moi-dem
verdict: PASS
failed_evals: []
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: e20b445007f5d560020837ed125e98635aa7e6d0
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

### Re-pin lần 1 — 2026-12-28, do lấy main có bản sửa CG19-AC-2, sau lượt đỏ repin-20261227T151026Z-71565; trọn làn trên Mac mini vì E10 của BT21 buộc máy thu
run_id: repin-20261228T155523Z-80460
sha: e9aa6bf60f314ca0d10eff758a9a814208d2086b · suites: 9 lệnh exit 0 · evals: 14/14 eval máy đạt kỳ vọng · giữ theo phần đổi từ c85148d (paths không giao phần đổi, không chạy lại): E1←minted-chuan-dau-ra-moi-dem-E1-r3, E2←minted-chuan-dau-ra-moi-dem-E2-r3, E3←minted-chuan-dau-ra-moi-dem-E3-r3, E4←minted-chuan-dau-ra-moi-dem-E4-r3, E5←minted-chuan-dau-ra-moi-dem-E5-r3, E6←c85148d, E7←minted-chuan-dau-ra-moi-dem-E7-r3, E8←minted-chuan-dau-ra-moi-dem-E8-r3, E9←minted-chuan-dau-ra-moi-dem-E9-r3, E11←minted-chuan-dau-ra-moi-dem-E11-r3, E12←minted-chuan-dau-ra-moi-dem-E12-r3 · chạy lại theo phần đổi: E10 (vùng bị chạm: CONTEXT.md), E13 (lệnh trùng một suite chung — suite luôn chạy), E14 (lệnh trùng một suite chung — suite luôn chạy)

### Re-pin lần 2 — 2026-12-30, do BT36 sửa phép đo E11 và ba ca test của C2, Mạnh duyệt phạm vi 29/12
run_id: repin-20261230T101028Z-88322
sha: e20b445007f5d560020837ed125e98635aa7e6d0 · suites: 9 lệnh exit 0 · evals: 14/14 eval máy đạt kỳ vọng · chạy lại theo phần đổi: E1 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/chuan-dau-ra-moi-dem/rang/chuoi-15-phut.mjs), E2 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/chuan-dau-ra-moi-dem/rang/chuoi-15-phut.mjs), E3 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/chuan-dau-ra-moi-dem/rang/chuoi-15-phut.mjs), E4 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/chuan-dau-ra-moi-dem/rang/chuoi-15-phut.mjs), E5 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/chuan-dau-ra-moi-dem/rang/chuoi-15-phut.mjs), E6 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/chuan-dau-ra-moi-dem/rang/chuoi-15-phut.mjs), E7 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/chuan-dau-ra-moi-dem/rang/chuoi-15-phut.mjs), E8 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/chuan-dau-ra-moi-dem/rang/chuoi-15-phut.mjs), E9 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/chuan-dau-ra-moi-dem/rang/chuoi-15-phut.mjs), E10 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/chuan-dau-ra-moi-dem/rang/chuoi-15-phut.mjs), E11 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/chuan-dau-ra-moi-dem/rang/chuoi-15-phut.mjs), E12 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/chuan-dau-ra-moi-dem/rang/chuoi-15-phut.mjs), E13 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/chuan-dau-ra-moi-dem/rang/chuoi-15-phut.mjs), E14 (mã trong thư mục hồ sơ đổi so pin cũ: _acceptance/chuan-dau-ra-moi-dem/rang/chuoi-15-phut.mjs)
