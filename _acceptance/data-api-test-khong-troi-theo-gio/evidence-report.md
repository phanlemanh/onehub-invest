---
schema_version: 2
feature_slug: data-api-test-khong-troi-theo-gio
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 1b69dbe178396298eecae58c3b2c19b208a8ab67
human_signoff: Mạnh 2026-12-01
---

# Evidence Report: data-api-test-khong-troi-theo-gio

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-data-api-test-khong-troi-theo-gio-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dapi_ktg
  verified_at: 2026-11-30T13:41:48Z
  output: |
    ℹ duration_ms 6251.421166

    __EXIT=0

- eval: E2
  run_id: minted-data-api-test-khong-troi-theo-gio-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.dapi_ktg_pha
  verified_at: 2026-11-30T13:41:48Z
  output: |
    pha: đủ 5 ô; bốn ô cấy 1200 tin sát mốc; cây nguồn không đổi

    __EXIT=0

- eval: E3
  run_id: minted-data-api-test-khong-troi-theo-gio-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dapi_ktg_all
  verified_at: 2026-11-30T13:41:48Z
  output: |
    __EXIT=0

    [exited with code 0]

- eval: E4
  run_id: minted-data-api-test-khong-troi-theo-gio-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.dapi_ktg_pham_vi
  verified_at: 2026-11-30T13:41:48Z
  output: |
    pham-vi: nền 14a852d3f; 21 tệp đổi, đều trong ranh giới; khoá config chỉ dapi_ktg*; data-api/src không đổi; typecheck data-api thoát 0

    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-data-api-test-khong-troi-theo-gio-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-11-30T13:41:48Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-data-api-test-khong-troi-theo-gio-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-11-30T13:41:48Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-data-api-test-khong-troi-theo-gio-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-11-30T13:41:48Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-data-api-test-khong-troi-theo-gio-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-11-30T13:41:48Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-data-api-test-khong-troi-theo-gio-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-11-30T13:41:48Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-data-api-test-khong-troi-theo-gio-SUITE-test_that-r2
  exit_code: 0
  verified_at: 2026-11-30T13:41:48Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-data-api-test-khong-troi-theo-gio-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-11-30T13:41:48Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-data-api-test-khong-troi-theo-gio-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-11-30T13:41:48Z

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round 1 — baseline khong do lai round nay

Baseline khong do: evals.yaml khong doi tu lan baseline cuoi (round 1), nen moi eval ghi baseline n-a.

Eval khong-phan-biet: []

## Variance

none — every multi-run eval is uniform (mọi eval chạy một lần, xác định)

## Iterations

Round 1: PB23 vòng 1 đạt 4/4 trên M5 nhưng bị trả lại ở Cổng Bằng chứng, vì lượt đếm «dải còn 0 tin» dùng now() mới hơn mốc đã chốt.
Round 2: vòng 2 (63a9106bd) gắn câu đếm vào mốc đã chốt và thêm ca đối chứng cấy tin ngay ngoài dải; E1–E4 và các lệnh suite đều xanh.

### Re-pin lần 1 — 2026-12-01, do ghim lại lẻ trên main 8d5b77da5 sau gộp main (MM 8ed51ed05)
run_id: repin-20261201T053910Z-83051
sha: 8ed51ed058ea862bbd89805fc6270faa43c5ce3d · suites: 8 lệnh exit 0 · evals: 4/4 eval máy đạt kỳ vọng · chập chờn (đỏ lần đầu, đạt khi chạy lại): suite 4/8

### Re-pin lần 2 — 2026-12-01, do GS gộp PX1 (main a4d90ceab) vào nhánh; ghim lần 3 trong khung M5 yên
run_id: repin-20261201T124538Z-27882
sha: 1b69dbe178396298eecae58c3b2c19b208a8ab67 · suites: 8 lệnh exit 0 · evals: 4/4 eval máy đạt kỳ vọng
