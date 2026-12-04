---
schema_version: 2
feature_slug: thuoc-s09-s07-nguon-kho
verdict: REJECT
failed_evals: [E9, E11]
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 4c8a3edf84946edc064f4dced94b80cfc5b621db
human_signoff:
---

# Evidence Report: thuoc-s09-s07-nguon-kho

Round 1. Hai eval đỏ: E9 (nửa B bộ test pipeline) và E11 (bộ test app). Chín eval còn lại xanh.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | test | PASS |
| E8 | AC-7 | test | PASS |
| E9 | AC-7 | test | FAIL |
| E10 | AC-7 | test | PASS |
| E11 | AC-7 | test | FAIL |

## Evidence

Lệnh chung của E1 đến E7: `bash db/db-thu.sh oneinvest_suite_nk --chay node --test --test-concurrency=1 scripts/so-nguon-kho.test.mjs scripts/check-freshness.test.mjs scripts/freshness-parity.test.mjs` (một lượt, một lần chạy, không có phương sai).

- eval: E1
  run_id: minted-thuoc-s09-s07-nguon-kho-E1-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.test.nk_db
  verified_at: 2026-12-04T03:48:14Z
  output: |
    ℹ duration_ms 8389.927416

- eval: E2
  run_id: minted-thuoc-s09-s07-nguon-kho-E2-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.test.nk_db
  verified_at: 2026-12-04T03:48:14Z
  output: |
    ℹ duration_ms 8389.927416

- eval: E3
  run_id: minted-thuoc-s09-s07-nguon-kho-E3-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.test.nk_db
  verified_at: 2026-12-04T03:48:14Z
  output: |
    ℹ duration_ms 8389.927416

- eval: E4
  run_id: minted-thuoc-s09-s07-nguon-kho-E4-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.test.nk_db
  verified_at: 2026-12-04T03:48:14Z
  output: |
    ℹ duration_ms 8389.927416

- eval: E5
  run_id: minted-thuoc-s09-s07-nguon-kho-E5-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.test.nk_db
  verified_at: 2026-12-04T03:48:14Z
  output: |
    ℹ duration_ms 8389.927416

- eval: E6
  run_id: minted-thuoc-s09-s07-nguon-kho-E6-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.test.nk_db
  verified_at: 2026-12-04T03:48:14Z
  output: |
    ℹ duration_ms 8389.927416

- eval: E7
  run_id: minted-thuoc-s09-s07-nguon-kho-E7-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.test.nk_db
  verified_at: 2026-12-04T03:48:14Z
  output: |
    ℹ duration_ms 8389.927416

- eval: E8
  run_id: minted-thuoc-s09-s07-nguon-kho-E8-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_a
  verified_at: 2026-12-04T03:48:14Z
  output: |
    ℹ duration_ms 268593.807792

- eval: E9
  run_id: minted-thuoc-s09-s07-nguon-kho-E9-r1
  exit_code: 1
  baseline: red
  verifier: config:executors.suite.pipeline_b
  verified_at: 2026-12-04T03:48:14Z
  output: |
    Các ca trong scripts/du-an-tren-tin-s03.test.mjs (DAT-AC-8 đối chứng dương, DAT-thuần: bài thuộc hai tin…) báo AggregateError ETIMEDOUT khi nối 127.0.0.1:5433 (kèm ECONNREFUSED ::1:5433).
    Tức là lượt nửa B không tới được DB :5433; lỗi nằm ở kết nối DB của lượt chạy, chưa thấy dấu hiệu hồi quy do 149.

- eval: E10
  run_id: r1-l4-1-20261204034814
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-04T03:48:14Z
  output: |
    ℹ duration_ms 3622291.045375

- eval: E11
  run_id: minted-thuoc-s09-s07-nguon-kho-E11-r1
  exit_code: 1
  baseline: red
  verifier: config:executors.suite.app_ui
  verified_at: 2026-12-04T03:48:14Z
  output: |
    ℹ tests 1406 · pass 1391 · fail 1 · skipped 14
    ON12-AC-5 (tests/ops-nhan-theo-context.test.tsx) "bảng kiểm chất lượng trên DB local diễn giải đủ": dòng kiểm chưa diễn giải cho hai dòng nguồn gcq1-quy-uoc (run gcq1-2026-12-03…). Dòng này đến từ dữ liệu trên DB local, không thuộc các tệp NK5.

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-thuoc-s09-s07-nguon-kho-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-04T03:48:14Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-thuoc-s09-s07-nguon-kho-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-04T03:48:14Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-thuoc-s09-s07-nguon-kho-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-04T03:48:14Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-thuoc-s09-s07-nguon-kho-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-04T03:48:14Z

Hai lệnh suite đỏ đã gắn eval: nửa B pipeline thuộc E9, bộ test app thuộc E11. Không có lệnh đỏ nào không gắn eval.

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đều red trên baseline (có phân biệt)

## Variance

none — mọi eval chạy một lần, kết quả đồng nhất

## Iterations

Round 1: E9, E11 đỏ. E9 do lượt nửa B không nối được DB :5433 (hết thời gian chờ nối); E11 do một ca ON12-AC-5 của app đọc dòng nguồn gcq1-quy-uoc trên DB local chưa diễn giải. Trả về triển khai để xử lý.


## Ghi chú môi trường của lượt này (ghi theo phán của giám sát đợt)

- E9 đỏ 22/962 ca, cả 22 ở `scripts/du-an-tren-tin-s03.test.mjs`. Tệp này treo 42 phút (CPU 0, kết nối `oneinvest_dbv_dat_32745_trong` nằm im); giám sát đợt dừng PID 32745 bằng SIGTERM lúc 2026-12-04T04:35:57Z, các ca còn lại của tệp vì thế báo hỏng. Không ca nào ngoài tệp đó đỏ. Đây là lỗi treo của môi trường chạy test đang được chữa ở hàng riêng, không do mã NK5. Nhật ký: `.acceptance-runs/thuoc-s09-s07-nguon-kho/s4-lenh-dai/r1-l3-1-20261204034814.log`.
- E11 đỏ 1/1406 ca: ON12-AC-5 gặp dòng kiểm `gcq1-quy-uoc` trên DB chung. Nhánh chính (98ffa91bb, GCQ1) đã thêm dòng đó vào bảng khuôn của `app/tests/ops-nhan-theo-context.test.tsx`; nhánh NK5 đứng trên be9fc94cd nên thiếu. Không do mã NK5; xử bằng gộp nhánh chính vào nhánh.
- Môi trường lượt: tác tử chấm được dặn `export DBV_PG_SERVER=postgres://oneinvest:oneinvest@127.0.0.1:5433` trước mỗi lệnh, mỗi lệnh có trần giờ; lượt chạy khi P4 giữ khoá s4 (03:47Z–~06:00Z).
- Giám sát đợt tính lượt này là một vòng: REJECT vì môi trường, không vì NK5.
