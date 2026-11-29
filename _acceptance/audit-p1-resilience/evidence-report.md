---
schema_version: 2
feature_slug: audit-p1-resilience
verdict: BLOCKED
failed_evals: ["E5","E9","E10","E11"]
reason: "Lệnh `cd pipeline && npm test` (eval E8, worktree cham-ht45) bị chuyển sang nền sau 600s (task b1bsizaez, tệp đầu ra /private/tmp/claude-503/-Users-manhphan-dev-onehub-invest/83da9ecb-e3b2-4160-8364-44e39867b9c5/tasks/b1bsizaez.output). Polling khoảng 25 phút qua nhiều lượt, tệp đầu ra vẫn rỗng và chưa có dòng __EXIT=<n>, nên chưa biết kết quả. Không phải do công cụ giết lệnh. Cần khai long_running cho E8 trong evals.yaml (mặc định 30 phút) nếu suite vẫn còn chạy. Không chạy lại, không sửa code."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 09682b7a37a36f82f160fc0cd5abe5dc66faf627
human_signoff:
---

# Evidence Report: audit-p1-resilience (round 2)

Round 2 thay trọn nội dung round cũ; lịch sử vòng ở mục Iterations.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | FAIL |
| E6 | AC-6 | script | PASS |
| E7 | AC-1 | script | PASS |
| E8 | AC-6 | test | BLOCKED |
| E9 | AC-7 | script | FAIL |
| E10 | AC-8 | script | FAIL |
| E11 | AC-9 | script | FAIL |

## Evidence

- eval: E1
  run_id: minted-audit-p1-resilience-E1-r2
  exit_code: 0
  baseline: green
  verifier: config:executors.script.zc3_l4b_scan
  verified_at: 2026-11-29T04:45:16Z
  output: |
    L4B-SCAN PASS

- eval: E2
  run_id: minted-audit-p1-resilience-E2-r2
  exit_code: 0
  baseline: green
  verifier: config:executors.script.zc3_gateway
  verified_at: 2026-11-29T04:45:16Z
  output: |
    GATEWAY PASS

- eval: E3
  run_id: minted-audit-p1-resilience-E3-r2
  exit_code: 0
  baseline: green
  verifier: config:executors.script.zc3_l4a_drop
  verified_at: 2026-11-29T04:45:16Z
  output: |
    L4A-DROP PASS

- eval: E4
  run_id: minted-audit-p1-resilience-E4-r2
  exit_code: 0
  baseline: green
  verifier: config:executors.script.zc3_l5b_db
  verified_at: 2026-11-29T04:45:16Z
  output: |
    L5B-DB PASS

- eval: E5
  run_id: minted-audit-p1-resilience-E5-r2
  exit_code: 3
  baseline: red
  verifier: config:executors.script.zc3_import_daily
  verified_at: 2026-11-29T04:45:16Z
  output: |
    KHÔNG XẾP ĐƯỢC: dòng 295: "$ROOT/pipeline/backfill-s03-media-2511.mjs" không xếp được vào lớp nào
    KHÔNG XẾP ĐƯỢC: dòng 296: "$ROOT/pipeline/backfill-s03-media-2511.mjs" không xếp được vào lớp nào
    IMPORT-DAILY: thước không dựng được sandbox cho script hiện tại — thoát 3

- eval: E9
  run_id: minted-audit-p1-resilience-E9-r2
  exit_code: 3
  baseline: red
  verifier: config:executors.script.zc3_import_daily
  verified_at: 2026-11-29T04:45:16Z
  output: |
    (cùng lượt với E5) thước không dựng được sandbox cho script hiện tại — thoát 3; chưa ca nào của AC-7 chạy

- eval: E10
  run_id: minted-audit-p1-resilience-E10-r2
  exit_code: 3
  baseline: red
  verifier: config:executors.script.zc3_import_daily
  verified_at: 2026-11-29T04:45:16Z
  output: |
    (cùng lượt với E5) thước không dựng được sandbox cho script hiện tại — thoát 3; chưa ca nào của AC-8 chạy

- eval: E11
  run_id: minted-audit-p1-resilience-E11-r2
  exit_code: 3
  baseline: red
  verifier: config:executors.script.zc3_import_daily
  verified_at: 2026-11-29T04:45:16Z
  output: |
    (cùng lượt với E5) thước không dựng được sandbox cho script hiện tại — thoát 3; hai dòng $ROOT của bước backfill S03 không xếp được lớp

- eval: E6
  run_id: minted-audit-p1-resilience-E6-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.script.zc3_err_detail
  verified_at: 2026-11-29T04:45:16Z
  output: |
    ERR-DETAIL PASS

- eval: E7
  run_id: minted-audit-p1-resilience-E7-r2
  exit_code: 0
  baseline: green
  verifier: config:executors.script.zc3_syntax
  verified_at: 2026-11-29T04:45:16Z
  output: |
    SYNTAX OK

- eval: E8
  run_id: minted-audit-p1-resilience-E8-r2
  baseline: red
  verifier: config:executors.test.pipeline
  verified_at: 2026-11-29T04:45:16Z
  output: |
    (chưa có: lệnh vẫn chạy nền, tệp đầu ra rỗng sau khoảng 25 phút polling, chưa có dòng kết thúc __EXIT)
  blocked: không phải do công cụ giết lệnh; cần khai long_running cho eval trong evals.yaml

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-audit-p1-resilience-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-11-29T04:45:16Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-audit-p1-resilience-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-11-29T04:45:16Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-audit-p1-resilience-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-11-29T04:45:16Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-audit-p1-resilience-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-11-29T04:45:16Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-audit-p1-resilience-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-11-29T04:45:16Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-audit-p1-resilience-SUITE-test_that-r2
  exit_code: 0
  verified_at: 2026-11-29T04:45:16Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-audit-p1-resilience-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-11-29T04:45:16Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-audit-p1-resilience-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-11-29T04:45:16Z

## Known limits

## Ngoài hợp đồng

## Analyst

Eval không phân biệt (xanh cả trên HEAD lẫn baseline): E1 (l4b-scan), E2 (gateway), E3 (l4a-drop), E4 (l5b-db), E7 (cú pháp). Cần viết lại để assert hành vi mới, hoặc xác nhận là regression-guard có chủ ý.

Baseline không đo: none.

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: lịch sử vòng xem run-log.jsonl và hồ sơ round cũ.
Round 2: E5, E9, E10, E11 đỏ — thước import-daily thoát 3 trên zalo-import-daily.sh của HEAD vì hai dòng $ROOT của bước backfill S03 (từ #561) không xếp được lớp nào; E8 (pipeline npm test) BLOCKED vì lệnh chạy nền quá 25 phút chưa có kết quả. Trả về triển khai: sửa thước thêm lớp cho dạng kiểm tồn tại và gán module, khai long_running cho E8, rồi chạy lại.
