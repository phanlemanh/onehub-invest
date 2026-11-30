---
schema_version: 2
feature_slug: khach-api-bon-bang-va-quyen
verdict: BLOCKED
failed_evals: ["E1","E2","E3","E4","E6"]
reason: "E8 (suite pipeline_that, lệnh `cd pipeline && npm run test:that`) vượt thời lượng khai (long_running): lệnh chờ trả __QUA_HAN, chưa có dòng kết thúc __EXIT. Cần chạy lại với thời hạn dài hơn, không phải sửa mã."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 6f4306d6f58985e0a7a83be10a0665370b6efb0a
human_signoff:
---

# Evidence Report: khach-api-bon-bang-va-quyen

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | FAIL |
| E2 | AC-2 | test | FAIL |
| E3 | AC-3 | test | FAIL |
| E4 | AC-4 | test | FAIL |
| E5 | AC-5 | script | PASS |
| E5b | AC-5 | script | PASS |
| E6 | AC-6 | script | FAIL |
| E7 | AC-7 | script | PASS |
| E8 | AC-5 | script | BLOCKED |

Ghi chú: E1 đến E4 cùng chạy một lệnh test PB13; ca «PB13 dọn role sau lượt test» đỏ với lỗi «tuple concurrently updated» khi `ALTER ROLE onehub_data_api NOLOGIN`, và cả bốn ca AC-1 đến AC-4 đều đỏ trong lượt này. E6 đỏ vì ô `goc` của pha.mjs sai (cùng nguyên nhân bên dưới ca test).

## Evidence

- eval: E1
  run_id: minted-khach-api-bon-bang-va-quyen-E1-r1
  exit_code: 1
  baseline: n-a
  verifier: config:executors.test.pb13
  verified_at: 2026-11-30T09:43:26Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_pb13 --chay node --test --test-reporter=spec --test-concurrency=1 _acceptance/khach-api-bon-bang-va-quyen/probes/luoc-do.test.mjs
    ✖ PB13 dọn role sau lượt test
    error: tuple concurrently updated (SQL statement "ALTER ROLE onehub_data_api NOLOGIN")

- eval: E2
  run_id: minted-khach-api-bon-bang-va-quyen-E2-r1
  exit_code: 1
  baseline: n-a
  verifier: config:executors.test.pb13
  verified_at: 2026-11-30T09:43:26Z
  output: |
    cùng lệnh với E1; ca «PB13-AC-2 ràng buộc chặn dòng hỏng» đỏ trong lượt này
    ✖ PB13-AC-2 ràng buộc chặn dòng hỏng

- eval: E3
  run_id: minted-khach-api-bon-bang-va-quyen-E3-r1
  exit_code: 1
  baseline: n-a
  verifier: config:executors.test.pb13
  verified_at: 2026-11-30T09:43:26Z
  output: |
    cùng lệnh với E1; ca «PB13-AC-3 quyền role onehub_data_api» đỏ trong lượt này
    ✖ PB13-AC-3 quyền role onehub_data_api

- eval: E4
  run_id: minted-khach-api-bon-bang-va-quyen-E4-r1
  exit_code: 1
  baseline: n-a
  verifier: config:executors.test.pb13
  verified_at: 2026-11-30T09:43:26Z
  output: |
    cùng lệnh với E1; ca «PB13-AC-4 RLS và khoá Supabase» đỏ trong lượt này
    ✖ PB13-AC-4 RLS và khoá Supabase

- eval: E5
  run_id: minted-khach-api-bon-bang-va-quyen-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb13_mau
  verified_at: 2026-11-30T09:43:26Z
  output: |
    mau: áp hai lần không đổi lược đồ; lược đồ mẫu đủ 4 bảng khớp migration (33 cột, cùng tập ràng buộc và chỉ mục theo danh sách viết trước: 22 ràng buộc, 6 chỉ mục), 4 bảng rỗng

- eval: E5b
  run_id: minted-khach-api-bon-bang-va-quyen-E5b-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.script.dapi_smp_route
  verified_at: 2026-11-30T09:43:26Z
  output: |
    moi-route: đạt

- eval: E6
  run_id: minted-khach-api-bon-bang-va-quyen-E6-r1
  exit_code: 1
  baseline: n-a
  verifier: config:executors.script.pb13_pha
  verified_at: 2026-11-30T09:43:26Z
  output: |
    {"o":"goc","test_rc":1,"mau_rc":0,"dat":false}
    ✖ PB13-AC-1 đến PB13-AC-4 và «PB13 dọn role sau lượt test» đều đỏ ở ô goc
    pha: ô goc sai

- eval: E7
  run_id: minted-khach-api-bon-bang-va-quyen-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb13_pham_vi
  verified_at: 2026-11-30T09:43:26Z
  output: |
    pham-vi: nền 14a852d3f; 20 tệp đổi, đều trong ranh giới; không chạm sync-cloud/supabase, không gọi Supabase; đầu 141 đủ số, mục đích, lời áp cloud, cách lùi; lùi sạch trên DB thử

- eval: E8
  run_id: minted-khach-api-bon-bang-va-quyen-E8-r1
  exit_code: 1
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-11-30T09:43:26Z
  output: |
    BLOCKED: vượt thời lượng khai (long_running); lệnh trả __QUA_HAN, chưa có dòng kết thúc
    ✖ pipeline/scripts/transform-zalo-loai-tin-doi-chieu.test.mjs
    'Promise resolution is still pending but the event loop has already resolved'

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-khach-api-bon-bang-va-quyen-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-11-30T09:43:26Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-khach-api-bon-bang-va-quyen-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-11-30T09:43:26Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-khach-api-bon-bang-va-quyen-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-11-30T09:43:26Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-khach-api-bon-bang-va-quyen-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-11-30T09:43:26Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-khach-api-bon-bang-va-quyen-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-11-30T09:43:26Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-khach-api-bon-bang-va-quyen-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-11-30T09:43:26Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-khach-api-bon-bang-va-quyen-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-11-30T09:43:26Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — không eval feature nào xanh ở cả hai phía (E5b và E8 là red trên baseline; các eval còn lại không đo được baseline, xem bên dưới).

Lệnh fail không gắn eval nào: không có. Các lệnh fail đều gắn eval (E1 đến E4 chung một lệnh test PB13; E6 là pha.mjs).

Baseline khong do
- bash db/db-thu.sh oneinvest_suite_pb13 --chay node --test --test-reporter=spec --test-concurrency=1 _acceptance/khach-api-bon-bang-va-quyen/probes/luoc-do.test.mjs: bo qua baseline: tep _acceptance/khach-api-bon-bang-va-quyen/probes/luoc-do.test.mjs co o cay dang kiem nhung chua co o merge-base 14a852d3fdcf5aebf0fbb25a437c8f8410935c99 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_pb13mau --chay node _acceptance/khach-api-bon-bang-va-quyen/probes/mau.mjs: bo qua baseline: tep _acceptance/khach-api-bon-bang-va-quyen/probes/mau.mjs co o cay dang kiem nhung chua co o merge-base 14a852d3fdcf5aebf0fbb25a437c8f8410935c99 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/khach-api-bon-bang-va-quyen/probes/pha.mjs: bo qua baseline: tep _acceptance/khach-api-bon-bang-va-quyen/probes/pha.mjs co o cay dang kiem nhung chua co o merge-base 14a852d3fdcf5aebf0fbb25a437c8f8410935c99 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/khach-api-bon-bang-va-quyen/probes/pham-vi.mjs: bo qua baseline: tep _acceptance/khach-api-bon-bang-va-quyen/probes/pham-vi.mjs co o cay dang kiem nhung chua co o merge-base 14a852d3fdcf5aebf0fbb25a437c8f8410935c99 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval chạy một lần (runs 1), không eval nào ngẫu nhiên.

## Iterations

Round 1: E1, E2, E3, E4, E6 đỏ — ca dọn role PB13 lỗi «tuple concurrently updated» khi ALTER ROLE onehub_data_api trong lượt test, kéo theo ô goc của pha.mjs sai; E8 BLOCKED vì lệnh suite pipeline_that vượt thời lượng khai. Trả về phần triển khai (E1 đến E4, E6) và chạy lại E8 với thời hạn dài hơn.
