---
schema_version: 2
feature_slug: tong-hop-theo-nguoi
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 95765b07d1187e841345db00702c862c87eb9fbc
human_signoff: Mạnh 2026-12-06
---

# Evidence Report: tong-hop-theo-nguoi

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | script | PASS |
| E9 | AC-9 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-tong-hop-theo-nguoi-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ng1_test
  verified_at: 2026-12-06T05:46:38Z
  output: |
    lệnh: bash db/db-thu.sh oneinvest_suite_ng1 --chay-trong node --test --test-concurrency=1 pipeline/tests/tong-hop-nguoi.itest.mjs
    ℹ duration_ms 5560.665417

- eval: E2
  run_id: minted-tong-hop-theo-nguoi-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ng1_test
  verified_at: 2026-12-06T05:46:38Z
  output: |
    lệnh: bash db/db-thu.sh oneinvest_suite_ng1 --chay-trong node --test --test-concurrency=1 pipeline/tests/tong-hop-nguoi.itest.mjs
    ℹ duration_ms 5560.665417

- eval: E3
  run_id: minted-tong-hop-theo-nguoi-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ng1_test
  verified_at: 2026-12-06T05:46:38Z
  output: |
    lệnh: bash db/db-thu.sh oneinvest_suite_ng1 --chay-trong node --test --test-concurrency=1 pipeline/tests/tong-hop-nguoi.itest.mjs
    ℹ duration_ms 5560.665417

- eval: E4
  run_id: minted-tong-hop-theo-nguoi-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ng1_test
  verified_at: 2026-12-06T05:46:38Z
  output: |
    lệnh: bash db/db-thu.sh oneinvest_suite_ng1 --chay-trong node --test --test-concurrency=1 pipeline/tests/tong-hop-nguoi.itest.mjs
    ℹ duration_ms 5560.665417

- eval: E5
  run_id: minted-tong-hop-theo-nguoi-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ng1_test
  verified_at: 2026-12-06T05:46:38Z
  output: |
    lệnh: bash db/db-thu.sh oneinvest_suite_ng1 --chay-trong node --test --test-concurrency=1 pipeline/tests/tong-hop-nguoi.itest.mjs
    ℹ duration_ms 5560.665417

- eval: E6
  run_id: minted-tong-hop-theo-nguoi-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ng1_test
  verified_at: 2026-12-06T05:46:38Z
  output: |
    lệnh: bash db/db-thu.sh oneinvest_suite_ng1 --chay-trong node --test --test-concurrency=1 pipeline/tests/tong-hop-nguoi.itest.mjs
    ℹ duration_ms 5560.665417

- eval: E7
  run_id: minted-tong-hop-theo-nguoi-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ng1_test
  verified_at: 2026-12-06T05:46:38Z
  output: |
    lệnh: bash db/db-thu.sh oneinvest_suite_ng1 --chay-trong node --test --test-concurrency=1 pipeline/tests/tong-hop-nguoi.itest.mjs
    ℹ duration_ms 5560.665417

- eval: E8
  run_id: minted-tong-hop-theo-nguoi-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ng1_test
  verified_at: 2026-12-06T05:46:38Z
  output: |
    lệnh: bash db/db-thu.sh oneinvest_suite_ng1 --chay-trong node --test --test-concurrency=1 pipeline/tests/tong-hop-nguoi.itest.mjs
    ℹ duration_ms 5560.665417

- eval: E9
  run_id: minted-tong-hop-theo-nguoi-E9-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ng1_doi_chieu
  verified_at: 2026-12-06T05:46:38Z
  output: |
    lệnh: node pipeline/lib/tong-hop-nguoi.mjs --doi-chieu --thu-pha
    tong-hop-nguoi doi-chieu: XANH — 0 ô lệch; thu-pha đỏ đúng

## Suites

Lượt chấm chạy 0 suite (GS phán 06/12 lối 1): suite lấy từ đường soát M5 (`soat-m5`, bản clone sạch, năm job ci-test-local).
Mã chạy trùng `verified_commit` ngoài `_acceptance/`: `0b8367a0..ec5d6908` chỉ đổi `scripts/suite-neu-doi.mjs`, `ec5d6908..95765b07` chỉ đổi
hồ sơ `_acceptance/tong-hop-theo-nguoi/` và bản đồ.

| Job | Commit soát | run_id | Kết quả |
|---|---|---|---|
| app | 0b8367a084f00d24c6be24881546890e17999135 | 0b8367a08-20261206T104152 | xanh · 1422/1478 · bỏ qua 11 |
| pipeline | 0b8367a084f00d24c6be24881546890e17999135 | 0b8367a08-20261206T104152 | xanh · 1375/1471 · bỏ qua 34 |
| agent | 0b8367a084f00d24c6be24881546890e17999135 | 0b8367a08-20261206T104152 | xanh · 421/432 · bỏ qua 1 |
| data-api | 0b8367a084f00d24c6be24881546890e17999135 | 0b8367a08-20261206T104152 | xanh |
| scripts | ec5d6908839831c6dcf6913e2aa5fcc848b1ca9c | ec5d69088-20261206T111750 | đỏ 43 · 800/870 — tập 43 ca đỏ trùng khít lượt đối chứng main 5aab68f42ccfd2149082f446c999736593d5edc4 (run_id 5aab68f42-20261206T110858), lỗi môi trường M5 có sẵn, CI GitHub của main xanh |
| pipeline_that | 7d178509214a4b6c37602a874e305d32e71e7430 | ng1-that-20261206T055715Z | xanh · 37/37 · bỏ qua 1 ca chỉ máy thu (ON22-AC-10, vai máy phát triển) · 3131 s |

Lượt `pipeline_that` chạy tay trên M5 theo lời GS 06/12 (tải 1′ 6,2 lúc bắt đầu, 0 làn khác): worktree tách sạch ở
`7d178509` (nhánh, ngoài `_acceptance/` trùng `verified_commit` trừ `pipeline/scripts/danh-ba-vat-the.itest.mjs` của ca
dưới), lệnh `node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'` (suite-neu-doi: «chạy
pipeline_that — đổi db/migrations/151_party_activity_stats.sql (+5 tệp trong vùng)»), DB của lượt chép qua `db/db-thu.sh` từ
`oneinvest_suite_mau` ← `oneinvest_may_thu` (bản chép DB máy thu ngày 2026-12-04 12:37Z, TRƯỚC lượt áp NG0 — 6 người
`merged`). 05:57:33Z → 06:49:44Z, mã 0. Nhật ký trên M5: `~/.local/share/onehub/ng1-that-20261206T055715Z/`.

Ca DBM-AC-6 (`pipeline/scripts/danh-ba-vat-the.itest.mjs`, regex sửa ở `b7e46a0c`, mục Ngoài-2) chạy lại cùng lượt trên M5:
`bash db/db-thu.sh oneinvest_suite_ng1dbv --chay node --test --test-concurrency=1 --test-name-pattern='DBM-AC-6'
pipeline/scripts/danh-ba-vat-the.itest.mjs` → 1/1 đạt, mã 0, 05:57:18Z → 05:57:33Z.

Lượt scripts đầu ở 0b8367a0 đỏ 44: thêm ca S4V-AC-5 (phép đếm độc lập ngoài vùng suite) — sửa ở ec5d6908.

## Known limits

## Ngoài hợp đồng

## Analyst

none — không eval nào đo được trên baseline (cả hai lệnh đều là eval mới, baseline n-a), nên không có eval nào xanh ở cả hai phía.

Baseline khong do:
- bash db/db-thu.sh oneinvest_suite_ng1 --chay-trong node --test --test-concurrency=1 pipeline/tests/tong-hop-nguoi.itest.mjs: bo qua baseline: tep pipeline/tests/tong-hop-nguoi.itest.mjs co o cay dang kiem nhung chua co o merge-base 089f782d591f41914d9c624f185ac4d1bc8b01c3 — eval moi, chay tren code cu khong phan biet gi
- node pipeline/lib/tong-hop-nguoi.mjs --doi-chieu --thu-pha: bo qua baseline: tep pipeline/lib/tong-hop-nguoi.mjs co o cay dang kiem nhung chua co o merge-base 089f782d591f41914d9c624f185ac4d1bc8b01c3 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval chạy một lần, xác định, không có eval nhiều lần.

## Iterations

Round 1: E1–E9 đều đạt. Không có vòng trả lại.
