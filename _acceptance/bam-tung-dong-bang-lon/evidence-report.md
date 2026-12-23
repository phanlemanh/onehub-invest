---
schema_version: 2
feature_slug: bam-tung-dong-bang-lon
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 65aecd041ab071663dad06a5c8325ceacfdc6755
human_signoff: Mạnh 2026-12-23
---

# Evidence Report: bam-tung-dong-bang-lon

còn 4 mục trong hợp đồng chưa định đoạt — người quyết ở Cổng Bằng chứng

Định đoạt 23/12: Mạnh ký kèm giới hạn; bốn mục AC-4 nằm ở Known limits của hợp đồng.

Sửa tay 23/12, Mạnh đồng ý: dòng `verifier` của E1 từ «không có nguồn» thành `db/db-thu.sh`. Lệnh E1 mở bằng `cd agent && bash ../db/db-thu.sh …`
nên bộ dò của kit không lần ra tệp; lệnh đủ và mã 0 nằm ở `run-log.jsonl`, `run_id` r1-l1-1-20261222144119.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |

## Evidence

- eval: E1
  run_id: r1-l1-1-20261222144119
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-22T14:41:19Z
  output: |
    ok   ca AC-5 của cham-bong: mã 0, đạt 1, đỏ 0, bỏ 0

    __EXIT=0

- eval: E2
  run_id: minted-bam-tung-dong-bang-lon-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-22T14:41:19Z
  output: |
    ok   chiều đỏ, cùng bảng: khuôn cũ báo «54000 out of memory»

    __EXIT=0

- eval: E3
  run_id: minted-bam-tung-dong-bang-lon-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bam-tung-dong-bang-lon/rang/do.mjs
  verified_at: 2026-12-22T14:41:19Z
  output: |
    ok   chiều đỏ: nới một phép so trong test thì bị nêu

    __EXIT=0

- eval: E4
  run_id: minted-bam-tung-dong-bang-lon-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-22T14:41:19Z
  output: |
    ok   chiều đỏ: field_assertions 1.020 GiB, 102.0% thì bị nêu

    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-bam-tung-dong-bang-lon-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-22T14:41:19Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-bam-tung-dong-bang-lon-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-22T14:41:19Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-bam-tung-dong-bang-lon-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-22T14:41:19Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-bam-tung-dong-bang-lon-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-22T14:41:19Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-bam-tung-dong-bang-lon-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-22T14:41:19Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-bam-tung-dong-bang-lon-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-22T14:41:19Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-bam-tung-dong-bang-lon-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-22T14:41:19Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-bam-tung-dong-bang-lon-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-22T14:41:19Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-bam-tung-dong-bang-lon-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-22T14:41:19Z

Ba lệnh suite pipeline_that, ui_lint_rules và portal_static được suite-neu-doi bỏ qua vì diff không chạm vùng của chúng; mã đạt của ba khối đó không phải là kết quả chạy test.

## Known limits

## Ngoài hợp đồng

## Analyst

Eval không phân biệt (xanh trên cả nhánh lẫn baseline): không có eval nào được đo là như vậy. Baseline của cả bốn eval E1–E4 là n-a, nên phép so A/B chưa chứng minh được eval nào đỏ trên mã cũ. Chiều đỏ mà E1, E2, E3, E4 tự dựng là phép đối chứng riêng trong từng eval, không phải baseline.

### Baseline khong do

- cd agent && bash ../db/db-thu.sh oneinvest_suite_ht80 --chay node ../_acceptance/bam-tung-dong-bang-lon/rang/do.mjs E1: bo qua baseline: tep _acceptance/bam-tung-dong-bang-lon/rang/do.mjs co o cay dang kiem nhung chua co o merge-base a1bd67d39a669e2197376b7ea8cf670ea28d76f1 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_ht80_e2 --chay-trong node _acceptance/bam-tung-dong-bang-lon/rang/do.mjs E2: bo qua baseline: tep _acceptance/bam-tung-dong-bang-lon/rang/do.mjs co o cay dang kiem nhung chua co o merge-base a1bd67d39a669e2197376b7ea8cf670ea28d76f1 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/bam-tung-dong-bang-lon/rang/do.mjs E3: bo qua baseline: tep _acceptance/bam-tung-dong-bang-lon/rang/do.mjs co o cay dang kiem nhung chua co o merge-base a1bd67d39a669e2197376b7ea8cf670ea28d76f1 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_ht80_e4 --chay node _acceptance/bam-tung-dong-bang-lon/rang/do.mjs E4: bo qua baseline: tep _acceptance/bam-tung-dong-bang-lon/rang/do.mjs co o cay dang kiem nhung chua co o merge-base a1bd67d39a669e2197376b7ea8cf670ea28d76f1 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — không eval nào chạy nhiều lượt cho kết quả lẫn lộn.

## Iterations

Round 1: E1–E4 và các lệnh suite đều đạt, không eval nào đỏ. Review nêu các phát hiện thuộc AC-4 (phép quét và danh sách bảng của E4 còn sót), xem review-findings.md; người quyết đọc trước khi ký. Giờ ghi ở verified_at lấy từ run_id của E1; giờ riêng của từng eval và từng lệnh suite không ghi được.
