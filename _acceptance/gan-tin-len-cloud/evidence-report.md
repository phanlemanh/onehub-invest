---
schema_version: 2
feature_slug: gan-tin-len-cloud
verdict: BLOCKED
failed_evals: []
reason: "Lệnh pipeline_that (node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that') bị công cụ đẩy sang nền sau 600 giây và chưa xong khi hết thời gian chờ tối đa khoảng 30 phút (mặc định vì không đọc được khai báo long_running trong evals.yaml). Không có dòng __EXIT=<n>, nên không xác định được exit code. Không khai killedByTool vì đây là chuyển sang nền, không phải bị giết. Tiến trình nền bwdgazes8 vẫn đang chạy và chưa bị dừng. Không sửa code, không đổi branch, không chạy lại."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: a949a1d3330a07a86add95922ac2f69b40f53d10
human_signoff:
---

# Evidence Report: gan-tin-len-cloud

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

không chạy theo hồ sơ: E9

Lệnh fail không gắn eval: `node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'` (không eval nào gắn; một ca đỏ, xem khối suite bên dưới). Lệnh `pipeline_that` chưa xong (chuyển nền), là lý do verdict BLOCKED.

## Evidence

- eval: E1
  run_id: minted-gan-tin-len-cloud-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.vt1_dem
  verified_at: 2026-12-01T18:37:07Z
  output: |
    khớp: offer_registry_link = ba view gắn gốc trên cùng snapshot

- eval: E2
  run_id: minted-gan-tin-len-cloud-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.vt1_view
  verified_at: 2026-12-01T18:37:07Z
  output: |
    ℹ duration_ms 181560.407458

- eval: E3
  run_id: minted-gan-tin-len-cloud-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.vt1_view
  verified_at: 2026-12-01T18:37:07Z
  output: |
    ℹ duration_ms 181560.407458

- eval: E4
  run_id: minted-gan-tin-len-cloud-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.vt1_sync
  verified_at: 2026-12-01T18:37:07Z
  output: |
    ℹ duration_ms 52188.694208

- eval: E5
  run_id: minted-gan-tin-len-cloud-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.vt1_sync
  verified_at: 2026-12-01T18:37:07Z
  output: |
    ℹ duration_ms 52188.694208

- eval: E6
  run_id: minted-gan-tin-len-cloud-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.vt1_sync
  verified_at: 2026-12-01T18:37:07Z
  output: |
    ℹ duration_ms 52188.694208

- eval: E7
  run_id: minted-gan-tin-len-cloud-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.vt1_ddl
  verified_at: 2026-12-01T18:37:07Z
  output: |
    ℹ duration_ms 225.928833

- eval: E8
  run_id: minted-gan-tin-len-cloud-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.vt1_kho
  verified_at: 2026-12-01T18:37:07Z
  output: |
    khớp: payload lượt khô = đếm thẳng; 0 mồ côi; 0 tên nguồn

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-gan-tin-len-cloud-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-01T18:37:07Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-gan-tin-len-cloud-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-01T18:37:07Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-gan-tin-len-cloud-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-01T18:37:07Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-gan-tin-len-cloud-SUITE-test_a-r1
  exit_code: 1
  verified_at: 2026-12-01T18:37:07Z
  note: 463 ca, 444 qua, 1 đỏ, 18 bỏ qua. Ca đỏ là CN-1 (scripts/chia-nua.test.mjs:20), nêu tệp scripts/gan-tin-db.test.mjs chưa xếp vào nửa nào trong test-nua.json. Lệnh này không gắn eval nào.

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-gan-tin-len-cloud-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-01T18:37:07Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: bwdgazes8
  exit_code: không xác định (chuyển nền sau 600 giây, chưa có dòng kết thúc; tiến trình vẫn chạy)
  verified_at: 2026-12-01T18:37:07Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-gan-tin-len-cloud-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-01T18:37:07Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-gan-tin-len-cloud-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-01T18:37:07Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — không eval nào được xác định là xanh cả hai phía (năm eval mới đều không đo được baseline, xem dưới).

Baseline không đo:
- bash pipeline/scripts/gan-tin-db.sh dem: bo qua baseline: tep pipeline/scripts/gan-tin-db.sh co o cay dang kiem nhung chua co o merge-base e3c375bc752c366723d049c58f5af2adea17023a — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_vt1 --chay node --test --test-concurrency=1 pipeline/tests/gan-tin-len-cloud.itest.mjs: bo qua baseline: tep pipeline/tests/gan-tin-len-cloud.itest.mjs co o cay dang kiem nhung chua co o merge-base e3c375bc752c366723d049c58f5af2adea17023a — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_vt1s --chay node --test --test-concurrency=1 pipeline/sync-cloud-gan-tin.test.mjs: bo qua baseline: tep pipeline/sync-cloud-gan-tin.test.mjs co o cay dang kiem nhung chua co o merge-base e3c375bc752c366723d049c58f5af2adea17023a — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_vt1d --chay node --test --test-concurrency=1 pipeline/tests/gan-tin-ddl.itest.mjs: bo qua baseline: tep pipeline/tests/gan-tin-ddl.itest.mjs co o cay dang kiem nhung chua co o merge-base e3c375bc752c366723d049c58f5af2adea17023a — eval moi, chay tren code cu khong phan biet gi
- bash pipeline/scripts/gan-tin-db.sh kho: bo qua baseline: tep pipeline/scripts/gan-tin-db.sh co o cay dang kiem nhung chua co o merge-base e3c375bc752c366723d049c58f5af2adea17023a — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval chạy một lần, đều xác định.

## Iterations

Round 1: BLOCKED — lệnh suite pipeline_that chuyển nền sau 600 giây và chưa xong khi hết thời gian chờ (cần chạy lại với thời gian chờ dài hơn, khai long_running trong evals.yaml); ngoài ra suite pipeline_a có một ca đỏ CN-1 (tệp scripts/gan-tin-db.test.mjs chưa xếp vào test-nua.json). Tám eval E1 đến E8 đều qua; E9 không chạy theo hồ sơ.

### Re-pin lần 1 — 2026-12-02, do VT1 vòng 2 ghim trên M5 ở a949a1d (GS 02/12)
run_id: repin-20261202T010558Z-93167
sha: a949a1d3330a07a86add95922ac2f69b40f53d10 · suites: 8 lệnh exit 0 · evals: 9/9 eval máy đạt kỳ vọng · không chạy theo hồ sơ: E9 · AC không có chốt máy: AC-9
