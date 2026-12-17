---
schema_version: 2
feature_slug: khach-api-bon-bang-va-quyen
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 7b62ddc892b2f475966c594d525567529737b682
human_signoff: Mạnh 2026-12-01
---

# Evidence Report: khach-api-bon-bang-va-quyen

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | script | PASS |
| E5b | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-5 | script | PASS |
| E9 | AC-5 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-khach-api-bon-bang-va-quyen-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb13
  verified_at: 2026-11-30T14:21:06Z
  output: |
    ℹ duration_ms 180.371084

- eval: E2
  run_id: minted-khach-api-bon-bang-va-quyen-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb13
  verified_at: 2026-11-30T14:21:06Z
  output: |
    ℹ duration_ms 180.371084

- eval: E3
  run_id: minted-khach-api-bon-bang-va-quyen-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb13
  verified_at: 2026-11-30T14:21:06Z
  output: |
    ℹ duration_ms 180.371084

- eval: E4
  run_id: minted-khach-api-bon-bang-va-quyen-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb13
  verified_at: 2026-11-30T14:21:06Z
  output: |
    ℹ duration_ms 180.371084

- eval: E5
  run_id: minted-khach-api-bon-bang-va-quyen-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb13_mau
  verified_at: 2026-11-30T14:21:06Z
  output: |
    mau: áp hai lần không đổi lược đồ; lược đồ mẫu đủ 4 bảng khớp migration (33 cột, cùng tập ràng buộc và chỉ mục theo danh sách viết trước: 22 ràng buộc, 6 chỉ mục), 4 bảng rỗng

- eval: E5b
  run_id: minted-khach-api-bon-bang-va-quyen-E5b-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.script.dapi_smp_route
  verified_at: 2026-11-30T14:21:06Z
  output: |
    moi-route: đạt

- eval: E6
  run_id: minted-khach-api-bon-bang-va-quyen-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb13_pha
  verified_at: 2026-11-30T14:21:06Z
  output: |
    pha: đủ 8 ô; cây nguồn không đổi

- eval: E7
  run_id: minted-khach-api-bon-bang-va-quyen-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb13_pham_vi
  verified_at: 2026-11-30T14:21:06Z
  output: |
    pham-vi: nền 14a852d3f; 24 tệp đổi, đều trong ranh giới; không chạm sync-cloud/supabase, không gọi Supabase; đầu 141 đủ số, mục đích, lời áp cloud, cách lùi; lùi sạch trên DB thử (bảng, policy, quy

- eval: E8
  run_id: minted-khach-api-bon-bang-va-quyen-E8-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-11-30T14:21:06Z
  output: |
    ℹ duration_ms 2985438.3375

- eval: E9
  run_id: minted-khach-api-bon-bang-va-quyen-E9-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb13_dong_thoi
  verified_at: 2026-11-30T14:21:06Z
  output: |
    dong-thoi: 3 lệnh đồng thời đều thoát 0; cụm dùng chung không còn role onehub_data_api

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-khach-api-bon-bang-va-quyen-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-11-30T14:21:06Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-khach-api-bon-bang-va-quyen-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-11-30T14:21:06Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-khach-api-bon-bang-va-quyen-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-11-30T14:21:06Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-khach-api-bon-bang-va-quyen-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-11-30T14:21:06Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-khach-api-bon-bang-va-quyen-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-11-30T14:21:06Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-khach-api-bon-bang-va-quyen-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-11-30T14:21:06Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-khach-api-bon-bang-va-quyen-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-11-30T14:21:06Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — moi eval feature deu red tren baseline (co phan biet)

Baseline khong do
- bash db/db-thu.sh oneinvest_suite_pb13 --chay-trong node --test --test-reporter=spec --test-concurrency=1 _acceptance/khach-api-bon-bang-va-quyen/probes/luoc-do.test.mjs: bo qua baseline: tep _acceptance/khach-api-bon-bang-va-quyen/probes/luoc-do.test.mjs co o cay dang kiem nhung chua co o merge-base 14a852d3fdcf5aebf0fbb25a437c8f8410935c99 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_pb13mau --chay-trong node _acceptance/khach-api-bon-bang-va-quyen/probes/mau.mjs: bo qua baseline: tep _acceptance/khach-api-bon-bang-va-quyen/probes/mau.mjs co o cay dang kiem nhung chua co o merge-base 14a852d3fdcf5aebf0fbb25a437c8f8410935c99 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/khach-api-bon-bang-va-quyen/probes/pha.mjs: bo qua baseline: tep _acceptance/khach-api-bon-bang-va-quyen/probes/pha.mjs co o cay dang kiem nhung chua co o merge-base 14a852d3fdcf5aebf0fbb25a437c8f8410935c99 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/khach-api-bon-bang-va-quyen/probes/pham-vi.mjs: bo qua baseline: tep _acceptance/khach-api-bon-bang-va-quyen/probes/pham-vi.mjs co o cay dang kiem nhung chua co o merge-base 14a852d3fdcf5aebf0fbb25a437c8f8410935c99 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/khach-api-bon-bang-va-quyen/probes/dong-thoi.mjs: bo qua baseline: tep _acceptance/khach-api-bon-bang-va-quyen/probes/dong-thoi.mjs co o cay dang kiem nhung chua co o merge-base 14a852d3fdcf5aebf0fbb25a437c8f8410935c99 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: chấm-1 vòng 1 đỏ ở E9 vì «tuple concurrently updated» khi ba lệnh cùng dùng một cụm; trả về triển khai (đổi sang cụm dùng một lần cho mỗi lệnh).
Round 2: E1-E9 và bảy lệnh suite đều xanh trên cây 05d7a054cc084c9cd15b6537c1112f716675ca84; không có mục judgment, không có mục chờ người.

### Re-pin lần 1 — 2026-12-02, do lấy main vào nhánh PB13 (450b2a7c) + E9 so trước/sau role trên cụm dùng chung (GS phán 02/12)
run_id: repin-20261202T181707Z-48198
sha: 898d8ac5d7b01de938c9f2910570f4a9047a0e4b · suites: 8 lệnh exit 0 · evals: 10/10 eval máy đạt kỳ vọng · chập chờn (đỏ lần đầu, đạt khi chạy lại): khach-api-bon-bang-va-quyen E9

### Re-pin lần 2 — 2026-12-06, do hoá cũ do lấy main vào nhánh (GS 06/12, main e736850e, #662)
run_id: repin-20261206T013759Z-17594
sha: 7b62ddc892b2f475966c594d525567529737b682 · suites: 8 lệnh exit 0 · evals: 10/10 eval máy đạt kỳ vọng
