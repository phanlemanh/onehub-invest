---
schema_version: 2
feature_slug: data-api-du-an-cho-inventory
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 81cd057c9d3da54e2b28721c098504d5a551b7aa
human_signoff: Mạnh 2026-12-23
---

# Evidence Report: data-api-du-an-cho-inventory

lệnh eval chạy với môi trường của phiên chấm — kho chưa khai feature_loop.eval_blank_env

Vòng 3: mọi lệnh máy chạy ở vòng này đều xanh. Còn chờ người: E14 (judgment, hợp đồng T3), panel đề xuất PASS và `human_override` để trống.

E7, E9, E10, E11, E12, E13, E15 và các lệnh suite chạy ở vòng 3. E1, E2, E3, E4, E5, E8 mang từ vòng 2; E6, E16 mang từ vòng 1, vì phần đổi không chạm `paths` của chúng.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-2 | test | PASS (mang từ vòng 2) |
| E2 | AC-3 | test | PASS (mang từ vòng 2) |
| E3 | AC-4 | test | PASS (mang từ vòng 2) |
| E4 | AC-1 | test | PASS (mang từ vòng 2) |
| E5 | AC-1 | test | PASS (mang từ vòng 2) |
| E6 | AC-5 | test | PASS (mang từ vòng 1) |
| E7 | AC-5 | test | PASS |
| E8 | AC-5 | test | PASS (mang từ vòng 2) |
| E9 | AC-6 | test | PASS |
| E10 | AC-7 | test | PASS |
| E11 | AC-8 | test | PASS |
| E12 | AC-9 | test | PASS |
| E13 | AC-9 | test | PASS |
| E14 | AC-10 | judgment | PASS (đề xuất của panel, chờ người) |
| E15 | AC-10 | test | PASS |
| E16 | AC-5 | test | PASS (mang từ vòng 1) |

## Evidence

- eval: E1
  run_id: minted-data-api-du-an-cho-inventory-E1-r2
  exit_code: 0
  verifier: _acceptance/data-api-du-an-cho-inventory/rang/chay.sh
  verified_at: 2026-12-22T20:25:37Z
  carried_from_round: 2
  output: |
    carry-forward từ round 2 — delta không chạm paths của eval

- eval: E2
  run_id: minted-data-api-du-an-cho-inventory-E2-r2
  exit_code: 0
  verifier: _acceptance/data-api-du-an-cho-inventory/rang/chay.sh
  verified_at: 2026-12-22T20:25:37Z
  carried_from_round: 2
  output: |
    carry-forward từ round 2 — delta không chạm paths của eval

- eval: E3
  run_id: minted-data-api-du-an-cho-inventory-E3-r2
  exit_code: 0
  verifier: _acceptance/data-api-du-an-cho-inventory/rang/chay.sh
  verified_at: 2026-12-22T20:25:37Z
  carried_from_round: 2
  output: |
    carry-forward từ round 2 — delta không chạm paths của eval

- eval: E4
  run_id: r2-l4-1-20261222202537
  exit_code: 0
  verifier: _acceptance/data-api-du-an-cho-inventory/rang/chay.sh
  verified_at: 2026-12-22T20:25:37Z
  carried_from_round: 2
  output: |
    carry-forward từ round 2 — delta không chạm paths của eval

- eval: E5
  run_id: r2-l5-1-20261222202537
  exit_code: 0
  verifier: _acceptance/data-api-du-an-cho-inventory/rang/chay.sh
  verified_at: 2026-12-22T20:25:37Z
  carried_from_round: 2
  output: |
    carry-forward từ round 2 — delta không chạm paths của eval

- eval: E6
  run_id: minted-data-api-du-an-cho-inventory-E6-r1
  exit_code: 0
  verifier: _acceptance/data-api-du-an-cho-inventory/rang/chay.sh
  verified_at: 2026-12-22T17:58:18Z
  carried_from_round: 1
  output: |
    carry-forward từ round 1 — delta không chạm paths của eval

- eval: E7
  run_id: r3-l1-1-20261223022313
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/data-api-du-an-cho-inventory/rang/chay.sh
  verified_at: 2026-12-23T02:23:13Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

- eval: E8
  run_id: minted-data-api-du-an-cho-inventory-E8-r2
  exit_code: 0
  verifier: _acceptance/data-api-du-an-cho-inventory/rang/chay.sh
  verified_at: 2026-12-22T20:25:37Z
  carried_from_round: 2
  output: |
    carry-forward từ round 2 — delta không chạm paths của eval

- eval: E9
  run_id: r3-l2-1-20261223022313
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/data-api-du-an-cho-inventory/rang/chay.sh
  verified_at: 2026-12-23T02:23:13Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

- eval: E10
  run_id: minted-data-api-du-an-cho-inventory-E10-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/data-api-du-an-cho-inventory/rang/chay.sh
  verified_at: 2026-12-23T02:23:13Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

- eval: E11
  run_id: r3-l2-1-20261223022313
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/data-api-du-an-cho-inventory/rang/chay.sh
  verified_at: 2026-12-23T02:23:13Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

- eval: E12
  run_id: minted-data-api-du-an-cho-inventory-E12-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/data-api-du-an-cho-inventory/rang/chay.sh
  verified_at: 2026-12-23T02:23:13Z
  output: |
    chay.sh tai-lieu: ĐẠT 34 ca

- eval: E13
  run_id: minted-data-api-du-an-cho-inventory-E13-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/data-api-du-an-cho-inventory/rang/chay.sh
  verified_at: 2026-12-23T02:23:13Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

- eval: E14
  judged_by: judge-subagent (fresh context)
  verdict: PASS
  rationale: |
    Đề xuất của panel, chờ người chốt (T3). Panel giữ nguyên từ round 2 — inputs không đổi, không chấm lại; rationale xem round đó.
    - domain-correctness: PASS (r2)
    - operational-feasibility: PASS (r2)
    - spec-alignment: PASS (r2)
  human_override: Mạnh 2026-12-23 — Đạt

- eval: E15
  run_id: r3-l6-1-20261223022313
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/data-api-du-an-cho-inventory/rang/chay.sh
  verified_at: 2026-12-23T02:23:13Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

- eval: E16
  run_id: r1-l14-1-20261222175818
  exit_code: 0
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-22T17:58:18Z
  carried_from_round: 1
  output: |
    carry-forward từ round 1 — delta không chạm paths của eval

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-data-api-du-an-cho-inventory-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 0
  verified_at: 2026-12-23T02:23:13Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-data-api-du-an-cho-inventory-SUITE-lint-r3
  exit_code: 0
  verified_at: 2026-12-23T02:23:13Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-data-api-du-an-cho-inventory-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r3
  exit_code: 0
  verified_at: 2026-12-23T02:23:13Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-data-api-du-an-cho-inventory-SUITE-test_a-r3
  exit_code: 0
  verified_at: 2026-12-23T02:23:13Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-data-api-du-an-cho-inventory-SUITE-test_b-r3
  exit_code: 0
  verified_at: 2026-12-23T02:23:13Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-data-api-du-an-cho-inventory-SUITE-test_that-r3
  exit_code: 0
  verified_at: 2026-12-23T02:23:13Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-data-api-du-an-cho-inventory-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-12-23T02:23:13Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-data-api-du-an-cho-inventory-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2026-12-23T02:23:13Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-data-api-du-an-cho-inventory-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r3
  exit_code: 0
  verified_at: 2026-12-23T02:23:13Z

## Known limits

## Ngoài hợp đồng

Phát hiện ngoài hợp đồng chờ người quyết ở Cổng Bằng chứng, xem `review-findings.md`: 4 mục mới ở vòng 3 và 10 mục mang từ vòng trước. Trong 10 mục mang sang, bốn mục (ngày không có thật ở `updatedSince`, lệnh kiểm sau bỏ qua phép thử mà vẫn báo đạt, ghi chú thứ tự triển khai trong tệp tạo bảng cloud, mã việc trong tài liệu) đã được đưa vào phạm vi và sửa trước vòng 3, đo ở E9, E12, E15.

## Analyst

none — không eval nào được ghi là xanh trên cả HEAD lẫn baseline. Baseline của các eval máy chạy lượt này là n-a, nên lượt này chưa chứng minh được eval nào phân biệt code mới với code cũ.

Baseline khong do

- bash _acceptance/data-api-du-an-cho-inventory/rang/chay.sh ddl-cloud: bo qua baseline: tep _acceptance/data-api-du-an-cho-inventory/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 1c389fe40e3bce8f4ecc5f8b799ed32e693b8dfb — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/data-api-du-an-cho-inventory/rang/chay.sh api: bo qua baseline: tep _acceptance/data-api-du-an-cho-inventory/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 1c389fe40e3bce8f4ecc5f8b799ed32e693b8dfb — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/data-api-du-an-cho-inventory/rang/chay.sh ban-sao: bo qua baseline: tep _acceptance/data-api-du-an-cho-inventory/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 1c389fe40e3bce8f4ecc5f8b799ed32e693b8dfb — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/data-api-du-an-cho-inventory/rang/chay.sh tai-lieu: bo qua baseline: tep _acceptance/data-api-du-an-cho-inventory/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 1c389fe40e3bce8f4ecc5f8b799ed32e693b8dfb — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/data-api-du-an-cho-inventory/rang/chay.sh ban-mau: bo qua baseline: tep _acceptance/data-api-du-an-cho-inventory/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 1c389fe40e3bce8f4ecc5f8b799ed32e693b8dfb — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/data-api-du-an-cho-inventory/rang/chay.sh lenh-kiem-sau: bo qua baseline: tep _acceptance/data-api-du-an-cho-inventory/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 1c389fe40e3bce8f4ecc5f8b799ed32e693b8dfb — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: không eval nào đỏ; lệnh suite pipeline_b đỏ ở VL-AC-5 (giá trị `registry_status` viết tay tại `pipeline/lam-tuoi-so-du-an.mjs:138`). Returned to implementation.

Round 2: trạng thái sổ dự án đọc từ hằng sinh của sổ từ vựng (commit 6e7858ffa); mọi eval và lệnh suite chạy ở vòng này đều xanh. Sau đó Mạnh trả lại ở Cổng Bằng chứng, thêm bốn chỗ vào phạm vi (thành vế của AC-7, AC-9, AC-10).

Round 3: sửa bốn chỗ ấy (commit ac3bd5bba); mọi eval và lệnh suite chạy ở vòng này đều xanh. Chờ người chốt E14.

### Re-pin lần 1 — 2026-12-25, do lấy DA83 trả ra phân khu thay cụm và main có PB42, PB43, PB44
run_id: repin-20261225T051553Z-30712
sha: 81cd057c9d3da54e2b28721c098504d5a551b7aa · suites: 9 lệnh exit 0 · evals: 15/15 eval máy đạt kỳ vọng · ngoài làn máy: E14 · diff chạm vật đo ngoài làn máy: E14 — chưa chứng lại, đi vòng S4 delta · giữ theo phần đổi từ e65d4da (paths không giao phần đổi, không chạy lại): E6←minted-data-api-du-an-cho-inventory-E6-r1, E7←r3-l1-1-20261223022313, E13←minted-data-api-du-an-cho-inventory-E13-r3, E15←r3-l6-1-20261223022313 · chạy lại theo phần đổi: E1 (vùng bị chạm: pipeline/lam-tuoi-so-du-an.mjs), E2 (vùng bị chạm: data-api/src/contract/project.ts), E3 (vùng bị chạm: pipeline/lam-tuoi-so-du-an.mjs), E4 (vùng bị chạm: pipeline/lam-tuoi-so-du-an.mjs), E5 (vùng bị chạm: pipeline/lam-tuoi-so-du-an.mjs), E8 (vùng bị chạm: pipeline/lam-tuoi-so-du-an.mjs), E9 (vùng bị chạm: data-api/src/contract/project.ts), E10 (vùng bị chạm: pipeline/lam-tuoi-so-du-an.mjs), E11 (vùng bị chạm: data-api/test/projects.test.ts), E12 (vùng bị chạm: data-api/README.md), E16 (lệnh trùng một suite chung — suite luôn chạy)
