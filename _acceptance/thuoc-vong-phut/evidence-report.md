---
schema_version: 2
feature_slug: thuoc-vong-phut
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 53fedf22a311092ae5a262abb91571c9c4a61498
human_signoff: Mạnh 2026-12-18
---

# Evidence Report: thuoc-vong-phut

Vòng 2. Nội dung thay trọn bản vòng 1; lịch sử vòng nằm ở mục Iterations.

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
| E9 | AC-8 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-thuoc-vong-phut-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.bt22_e1
  verified_at: 2026-12-16T07:29:43Z
  output: |
    bash db/db-thu.sh oneinvest_suite_bt22 --chay-trong node --test --test-concurrency=1 --test-name-pattern='^E1 ' scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs
    ℹ duration_ms 807.387042

- eval: E2
  run_id: minted-thuoc-vong-phut-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.bt22_e2
  verified_at: 2026-12-16T07:29:43Z
  output: |
    bash db/db-thu.sh oneinvest_suite_bt22 --chay-trong node --test --test-concurrency=1 --test-name-pattern='^E2 ' scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs
    ℹ duration_ms 656.897584

- eval: E3
  run_id: minted-thuoc-vong-phut-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.bt22_e3
  verified_at: 2026-12-16T07:29:43Z
  output: |
    bash db/db-thu.sh oneinvest_suite_bt22 --chay-trong node --test --test-concurrency=1 --test-name-pattern='^E3 ' scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs
    ℹ duration_ms 595.784833

- eval: E4
  run_id: minted-thuoc-vong-phut-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.bt22_e4
  verified_at: 2026-12-16T07:29:43Z
  output: |
    bash db/db-thu.sh oneinvest_suite_bt22 --chay-trong node --test --test-concurrency=1 --test-name-pattern='^E4 ' scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs
    ℹ duration_ms 1022.618917

- eval: E5
  run_id: minted-thuoc-vong-phut-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.bt22_e5
  verified_at: 2026-12-16T07:29:43Z
  output: |
    bash db/db-thu.sh oneinvest_suite_bt22 --chay-trong node --test --test-concurrency=1 --test-name-pattern='^E5 ' scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs
    ℹ duration_ms 602.787834

- eval: E6
  run_id: minted-thuoc-vong-phut-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.bt22_e6
  verified_at: 2026-12-16T07:29:43Z
  output: |
    node --test --test-name-pattern='^E6 ' scripts/thuoc-vong-phut/thuoc-vong-phut.test.mjs
    ℹ duration_ms 336.279084

- eval: E7
  run_id: minted-thuoc-vong-phut-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.bt22_e7
  verified_at: 2026-12-16T07:29:43Z
  output: |
    bash db/db-thu.sh oneinvest_suite_bt22 --chay-trong node --test --test-concurrency=1 --test-name-pattern='^E7 ' scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs
    ℹ duration_ms 1672.229917

- eval: E8
  run_id: minted-thuoc-vong-phut-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.bt22_e8
  verified_at: 2026-12-16T07:29:43Z
  output: |
    node scripts/thuoc-vong-phut/that.mjs
    E8 ĐẠT

- eval: E9
  run_id: minted-thuoc-vong-phut-E9-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-16T07:29:43Z
  output: |
    node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
    ℹ duration_ms 6056475.838958

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-thuoc-vong-phut-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-16T07:29:43Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-thuoc-vong-phut-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-16T07:29:43Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-thuoc-vong-phut-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-16T07:29:43Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-thuoc-vong-phut-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-16T07:29:43Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-thuoc-vong-phut-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-16T07:29:43Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-thuoc-vong-phut-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-16T07:29:43Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-thuoc-vong-phut-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-16T07:29:43Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-thuoc-vong-phut-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2026-12-16T07:29:43Z

## Known limits

Chọn ở Cổng Bằng chứng 2026-12-18; bản đầy đủ ở mục Notes của hợp đồng.

- Ngoài-1 đến Ngoài-7: bảy mục ngoài hợp đồng ghi Known limits (test ngoài glob CI, mã thoát phép thử máy thật, bảng phủ ca, độ nhạy E6, ma trận E2, mốc kẹp E4).
- Ngoài-8: E9 không khai `paths`, mỗi lần main đổi hồ sơ lại cũ và phải ghim lại trên Mac mini trước khi gộp.
- E8: phép thử máy thật xét thiếu chặng cả dòng ngày dở có n 0; lượt ghim sau 00:00 giờ VN khi ngày mới chưa có tin sẽ đỏ dù mã đúng; sửa ở vòng sau.

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đều red trên baseline (có phân biệt) hoặc không đo được baseline vì là eval mới (xem dưới).

Baseline không đo:
- bash db/db-thu.sh oneinvest_suite_bt22 --chay-trong node --test --test-concurrency=1 --test-name-pattern='^E1 ' scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs: bo qua baseline: tep scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs co o cay dang kiem nhung chua co o merge-base 143168fb4e0cf91aa01f0ede0253522d30a10fff — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_bt22 --chay-trong node --test --test-concurrency=1 --test-name-pattern='^E2 ' scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs: bo qua baseline: tep scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs co o cay dang kiem nhung chua co o merge-base 143168fb4e0cf91aa01f0ede0253522d30a10fff — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_bt22 --chay-trong node --test --test-concurrency=1 --test-name-pattern='^E3 ' scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs: bo qua baseline: tep scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs co o cay dang kiem nhung chua co o merge-base 143168fb4e0cf91aa01f0ede0253522d30a10fff — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_bt22 --chay-trong node --test --test-concurrency=1 --test-name-pattern='^E4 ' scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs: bo qua baseline: tep scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs co o cay dang kiem nhung chua co o merge-base 143168fb4e0cf91aa01f0ede0253522d30a10fff — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_bt22 --chay-trong node --test --test-concurrency=1 --test-name-pattern='^E5 ' scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs: bo qua baseline: tep scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs co o cay dang kiem nhung chua co o merge-base 143168fb4e0cf91aa01f0ede0253522d30a10fff — eval moi, chay tren code cu khong phan biet gi
- node --test --test-name-pattern='^E6 ' scripts/thuoc-vong-phut/thuoc-vong-phut.test.mjs: bo qua baseline: tep scripts/thuoc-vong-phut/thuoc-vong-phut.test.mjs co o cay dang kiem nhung chua co o merge-base 143168fb4e0cf91aa01f0ede0253522d30a10fff — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_bt22 --chay-trong node --test --test-concurrency=1 --test-name-pattern='^E7 ' scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs: bo qua baseline: tep scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs co o cay dang kiem nhung chua co o merge-base 143168fb4e0cf91aa01f0ede0253522d30a10fff — eval moi, chay tren code cu khong phan biet gi
- node scripts/thuoc-vong-phut/that.mjs: bo qua baseline: tep scripts/thuoc-vong-phut/that.mjs co o cay dang kiem nhung chua co o merge-base 143168fb4e0cf91aa01f0ede0253522d30a10fff — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval nhiều lần chạy đều đồng đều (mọi eval chạy một lần, tất định).

## Iterations

Round 1: lượt chấm đầu bị tác tử chấm ngắt ở suite pipeline_that (E9, quá 30′), chưa có kết luận cho eval này; trả về triển khai để khai long_running và nâng trần chờ.
Round 2: E1–E9 đạt, mọi lệnh suite đạt; không eval nào cần người phán.

### Re-pin lần 1 — 2026-12-16, do lấy main dbe5f0a18: chỉ agent/cong-anh, docs, tệp sinh; E9 không paths
run_id: repin-20261216T112254Z-91179
sha: 7fc9b9776935feed819f33f32e5b01808c784fce · suites: 9 lệnh exit 0 · evals: 9/9 eval máy đạt kỳ vọng

### Re-pin lần 2 — 2026-12-17, do ghim lại sau khi gộp nhánh HT65 aaa88f546 (test agent không theo ngày, giám sát cho) và main 9691936e7; không đổi mã BT22
run_id: repin-20261217T102215Z-59897
sha: 1bbc33513c917fe223e0d4e7d5dc8e036e58c5d3 · suites: 9 lệnh exit 0 · evals: 9/9 eval máy đạt kỳ vọng

### Re-pin lần 3 — 2026-12-18, do ghim lại sau chữ ký và sau khi lấy main 9800c1116 (giám sát cho), vẽ lại tệp sinh, không đổi mã
run_id: repin-20261217T221838Z-84438
sha: 53fedf22a311092ae5a262abb91571c9c4a61498 · suites: 9 lệnh exit 0 · evals: 9/9 eval máy đạt kỳ vọng
