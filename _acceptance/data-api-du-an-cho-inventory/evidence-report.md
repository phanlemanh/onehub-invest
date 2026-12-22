---
schema_version: 2
feature_slug: data-api-du-an-cho-inventory
verdict: REJECT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 0559e43f7a83d44f80cb487ac4e8e804e4d9d5cc
human_signoff:
---

# Evidence Report: data-api-du-an-cho-inventory

lệnh eval chạy với môi trường của phiên chấm — kho chưa khai feature_loop.eval_blank_env

REJECT vì một lệnh suite hồi quy không gắn eval đỏ: `pipeline_b` (`cd pipeline && npm run test:b`). Không eval nào đỏ nên `failed_evals` rỗng. E14 (judgment, hợp đồng T3) còn chờ người chốt.

Ca đỏ là VL-AC-5 (`pipeline/scripts/vocab-lint.test.mjs`): `pipeline/lam-tuoi-so-du-an.mjs:138` viết tay giá trị `merged`, `retired` của `registry_status`, ngoài sổ ngoại lệ.

Giờ `verified_at` lấy từ dấu giờ trong `run_id` của các làn (`20261222175818`); múi giờ không được ghi.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-2 | test | PASS |
| E2 | AC-3 | test | PASS |
| E3 | AC-4 | test | PASS |
| E4 | AC-1 | test | PASS |
| E5 | AC-1 | test | PASS |
| E6 | AC-5 | test | PASS |
| E7 | AC-5 | test | PASS |
| E8 | AC-5 | test | PASS |
| E9 | AC-6 | test | PASS |
| E10 | AC-7 | test | PASS |
| E11 | AC-8 | test | PASS |
| E12 | AC-9 | test | PASS |
| E13 | AC-9 | test | PASS |
| E14 | AC-10 | judgment | PASS (đề xuất của panel, chờ người) |
| E15 | AC-10 | test | PASS |
| E16 | AC-5 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-data-api-du-an-cho-inventory-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/data-api-du-an-cho-inventory/rang/chay.sh
  verified_at: 2026-12-22T17:58:18Z
  output: |
    chay.sh vong-doi: ĐẠT 7 ca

- eval: E2
  run_id: minted-data-api-du-an-cho-inventory-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/data-api-du-an-cho-inventory/rang/chay.sh
  verified_at: 2026-12-22T17:58:18Z
  output: |
    chay.sh gio-doi: ĐẠT 5 ca

- eval: E3
  run_id: minted-data-api-du-an-cho-inventory-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/data-api-du-an-cho-inventory/rang/chay.sh
  verified_at: 2026-12-22T17:58:18Z
  output: |
    chay.sh ten-khac: ĐẠT 6 ca

- eval: E4
  run_id: r1-l4-1-20261222175818
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/data-api-du-an-cho-inventory/rang/chay.sh
  verified_at: 2026-12-22T17:58:18Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

- eval: E5
  run_id: minted-data-api-du-an-cho-inventory-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/data-api-du-an-cho-inventory/rang/chay.sh
  verified_at: 2026-12-22T17:58:18Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

- eval: E6
  run_id: minted-data-api-du-an-cho-inventory-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/data-api-du-an-cho-inventory/rang/chay.sh
  verified_at: 2026-12-22T17:58:18Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

- eval: E7
  run_id: minted-data-api-du-an-cho-inventory-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/data-api-du-an-cho-inventory/rang/chay.sh
  verified_at: 2026-12-22T17:58:18Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

- eval: E8
  run_id: minted-data-api-du-an-cho-inventory-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/data-api-du-an-cho-inventory/rang/chay.sh
  verified_at: 2026-12-22T17:58:18Z
  output: |
    chay.sh tac-vu: ĐẠT 5 ca

- eval: E9
  run_id: r1-l9-1-20261222175818
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/data-api-du-an-cho-inventory/rang/chay.sh
  verified_at: 2026-12-22T17:58:18Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

- eval: E10
  run_id: r1-l10-1-20261222175818
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/data-api-du-an-cho-inventory/rang/chay.sh
  verified_at: 2026-12-22T17:58:18Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

- eval: E11
  run_id: r1-l9-1-20261222175818
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/data-api-du-an-cho-inventory/rang/chay.sh
  verified_at: 2026-12-22T17:58:18Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

- eval: E12
  run_id: minted-data-api-du-an-cho-inventory-E12-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/data-api-du-an-cho-inventory/rang/chay.sh
  verified_at: 2026-12-22T17:58:18Z
  output: |
    chay.sh tai-lieu: ĐẠT 32 ca

- eval: E13
  run_id: minted-data-api-du-an-cho-inventory-E13-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/data-api-du-an-cho-inventory/rang/chay.sh
  verified_at: 2026-12-22T17:58:18Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

- eval: E14
  judged_by: judge-subagent (fresh context)
  verdict: PASS
  rationale: |
    Đề xuất của panel, chờ người chốt (T3).
    - domain-correctness: PASS — ap.md có đủ lệnh áp, số chạy thử, sao lưu trước (kể cả trường hợp bảng mới hay rỗng, kèm câu kiểm trước), cách lùi và lệnh kiểm sau cho từng bước B1–B4. Tệp cũng nêu «Bảng trên cloud có đủ dòng trước, mã sau» cùng hai lần chụp mã, và lệnh kiểm sau của B4 được ghi là in `du-an active <API> · sổ <máy thu>` với điều kiện hai số bằng nhau. Script `kiem-sau.sh` nằm ngoài input, nên phần in số này tôi chỉ xác nhận theo mô tả trong ap.md.
    - operational-feasibility: PASS — ap.md có đủ năm thứ cho B1–B4 (ở B1–B3, «sao lưu trước» là phép kiểm hay lý do không có dữ liệu cũ, kèm cách chép sổ trước khi gỡ), nêu rõ bảng cloud phải có đủ dòng trước khi đẩy mã và hai lần chụp mã đã giao ra. Lệnh kiểm sau của B4 được mô tả in `du-an active <API> · sổ <máy thu>`; tôi không mở kiem-sau.sh (ngoài Input) nên phần này dựa trên mô tả trong ap.md.
    - spec-alignment: PASS — ap.md ghi đủ lệnh áp, số chạy thử, sao lưu trước, cách lùi và lệnh kiểm sau cho cả B1–B4 (ở B2 và B3, mục sao lưu nói rõ bảng cloud chưa có hoặc đang rỗng nên không có gì để sao lưu), nêu «bảng trên cloud có đủ dòng trước, mã sau» và hai lần chụp mã (sau A2 và ngay trước lần làm tươi đầu ở B1). Lệnh kiểm sau của B4 được mô tả là in «du-an active <API> · sổ <máy thu>» kèm «ma-mat 0»; tôi chỉ dựa trên lời tả trong ap.md, vì script kiem-sau.sh không thuộc đầu vào.
  human_override:  # chi nguoi ghi

- eval: E15
  run_id: minted-data-api-du-an-cho-inventory-E15-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/data-api-du-an-cho-inventory/rang/chay.sh
  verified_at: 2026-12-22T17:58:18Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

- eval: E16
  run_id: r1-l14-1-20261222175818
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-22T17:58:18Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-data-api-du-an-cho-inventory-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-22T17:58:18Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-data-api-du-an-cho-inventory-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-22T17:58:18Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-data-api-du-an-cho-inventory-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-22T17:58:18Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-data-api-du-an-cho-inventory-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-22T17:58:18Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-data-api-du-an-cho-inventory-SUITE-test_b-r1
  exit_code: 1
  verified_at: 2026-12-22T17:58:18Z
  output: |
    tests 1100 · pass 1097 · fail 1 · skipped 2
    ✖ VL-AC-5 ma trận kiểm kê: sáu tệp đọc hằng sinh, tập ngoại lệ đúng bản ghim
      (pipeline/scripts/vocab-lint.test.mjs:173)
      AssertionError: cây thật còn chỗ viết tay ngoài sổ
      + 'pipeline/lam-tuoi-so-du-an.mjs:138 · registry_status · merged,retired'
    may-phu-xuat-xu: M5-3 phu-3

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-data-api-du-an-cho-inventory-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-22T17:58:18Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-data-api-du-an-cho-inventory-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-22T17:58:18Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-data-api-du-an-cho-inventory-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-22T17:58:18Z

## Known limits

## Ngoài hợp đồng

10 phát hiện ngoài hợp đồng chờ người quyết ở Cổng Bằng chứng, xem `review-findings.md`.

## Analyst

none — không eval nào được ghi là xanh trên cả HEAD lẫn baseline. Baseline của mọi eval máy là n-a, nên lượt này cũng chưa chứng minh được eval nào phân biệt code mới với code cũ.

Baseline khong do

- bash _acceptance/data-api-du-an-cho-inventory/rang/chay.sh vong-doi: bo qua baseline: tep _acceptance/data-api-du-an-cho-inventory/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 1c389fe40e3bce8f4ecc5f8b799ed32e693b8dfb — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/data-api-du-an-cho-inventory/rang/chay.sh gio-doi: bo qua baseline: tep _acceptance/data-api-du-an-cho-inventory/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 1c389fe40e3bce8f4ecc5f8b799ed32e693b8dfb — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/data-api-du-an-cho-inventory/rang/chay.sh ten-khac: bo qua baseline: tep _acceptance/data-api-du-an-cho-inventory/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 1c389fe40e3bce8f4ecc5f8b799ed32e693b8dfb — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/data-api-du-an-cho-inventory/rang/chay.sh so-du-an-db: bo qua baseline: tep _acceptance/data-api-du-an-cho-inventory/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 1c389fe40e3bce8f4ecc5f8b799ed32e693b8dfb — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/data-api-du-an-cho-inventory/rang/chay.sh so-du-an-that: bo qua baseline: tep _acceptance/data-api-du-an-cho-inventory/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 1c389fe40e3bce8f4ecc5f8b799ed32e693b8dfb — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/data-api-du-an-cho-inventory/rang/chay.sh sync: bo qua baseline: tep _acceptance/data-api-du-an-cho-inventory/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 1c389fe40e3bce8f4ecc5f8b799ed32e693b8dfb — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/data-api-du-an-cho-inventory/rang/chay.sh ddl-cloud: bo qua baseline: tep _acceptance/data-api-du-an-cho-inventory/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 1c389fe40e3bce8f4ecc5f8b799ed32e693b8dfb — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/data-api-du-an-cho-inventory/rang/chay.sh tac-vu: bo qua baseline: tep _acceptance/data-api-du-an-cho-inventory/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 1c389fe40e3bce8f4ecc5f8b799ed32e693b8dfb — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/data-api-du-an-cho-inventory/rang/chay.sh api: bo qua baseline: tep _acceptance/data-api-du-an-cho-inventory/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 1c389fe40e3bce8f4ecc5f8b799ed32e693b8dfb — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/data-api-du-an-cho-inventory/rang/chay.sh ban-sao: bo qua baseline: tep _acceptance/data-api-du-an-cho-inventory/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 1c389fe40e3bce8f4ecc5f8b799ed32e693b8dfb — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/data-api-du-an-cho-inventory/rang/chay.sh tai-lieu: bo qua baseline: tep _acceptance/data-api-du-an-cho-inventory/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 1c389fe40e3bce8f4ecc5f8b799ed32e693b8dfb — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/data-api-du-an-cho-inventory/rang/chay.sh ban-mau: bo qua baseline: tep _acceptance/data-api-du-an-cho-inventory/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 1c389fe40e3bce8f4ecc5f8b799ed32e693b8dfb — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/data-api-du-an-cho-inventory/rang/chay.sh lenh-kiem-sau: bo qua baseline: tep _acceptance/data-api-du-an-cho-inventory/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 1c389fe40e3bce8f4ecc5f8b799ed32e693b8dfb — eval moi, chay tren code cu khong phan biet gi
- node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that': baseline vuot tran 180 giay/lenh — da dung ca cay tien trinh; BLOCKED ha tang, khong phai ket qua cua code cu

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: không eval nào đỏ; lệnh suite pipeline_b đỏ ở VL-AC-5 (giá trị `registry_status` viết tay tại `pipeline/lam-tuoi-so-du-an.mjs:138`). Returned to implementation.
