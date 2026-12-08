---
schema_version: 2
feature_slug: data-api-co-ban-chay
verdict: REJECT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 1c2753976c5bf1be52156371733d557397475f0c
human_signoff:
---

# Evidence Report: data-api-co-ban-chay

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |

không chạy theo hồ sơ: E6, E7

Verdict tổng là REJECT vì ba lệnh suite hồi quy không gắn eval nào đỏ (agent, app tsc+lint, app_ui); năm eval của tính năng đều xanh. Ba lệnh đỏ xem ở mục «Lệnh suite (hồi quy)» bên dưới.

## Evidence

- eval: E1
  run_id: minted-data-api-co-ban-chay-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.dapi_vercel
  verified_at: 2026-12-08T10:58:43Z
  output: |
    kiem-vercel-build: đủ 8 ô (goc, goc-phuc-vu, do-phien-ban, do-cau-hinh, do-mo, do-runtime, do-framework, do-loi-vao)

- eval: E2
  run_id: minted-data-api-co-ban-chay-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.dapi_vercel
  verified_at: 2026-12-08T10:58:43Z
  output: |
    kiem-vercel-build: đủ 8 ô (goc, goc-phuc-vu, do-phien-ban, do-cau-hinh, do-mo, do-runtime, do-framework, do-loi-vao)

- eval: E3
  run_id: minted-data-api-co-ban-chay-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.dapi_vercel
  verified_at: 2026-12-08T10:58:43Z
  output: |
    kiem-vercel-build: đủ 8 ô (goc, goc-phuc-vu, do-phien-ban, do-cau-hinh, do-mo, do-runtime, do-framework, do-loi-vao)

- eval: E4
  run_id: minted-data-api-co-ban-chay-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.dapi_vercel
  verified_at: 2026-12-08T10:58:43Z
  output: |
    kiem-vercel-build: đủ 8 ô (goc, goc-phuc-vu, do-phien-ban, do-cau-hinh, do-mo, do-runtime, do-framework, do-loi-vao)

- eval: E5
  run_id: minted-data-api-co-ban-chay-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.dapi_cbc_pham_vi
  verified_at: 2026-12-08T10:58:43Z
  output: |
    pham-vi: đủ 9 ô

### Lệnh suite (hồi quy)

Ba lệnh đầu đỏ và không gắn eval nào; năm lệnh sau xanh (đều là «bỏ qua» vì không đổi tệp trong vùng).

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-data-api-co-ban-chay-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 1
  verified_at: 2026-12-08T10:58:43Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-data-api-co-ban-chay-SUITE-lint-r1
  exit_code: 1
  verified_at: 2026-12-08T10:58:43Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-data-api-co-ban-chay-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 1
  verified_at: 2026-12-08T10:58:43Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-data-api-co-ban-chay-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-08T10:58:43Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-data-api-co-ban-chay-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-08T10:58:43Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-data-api-co-ban-chay-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-08T10:58:43Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-data-api-co-ban-chay-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-08T10:58:43Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-data-api-co-ban-chay-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-08T10:58:43Z

Ghi chú về ba lệnh đỏ: suite agent và app_ui đỏ ở mọi tệp test ngay dòng 1 (từng tệp «test failed» sau chừng 30ms, dấu hiệu không nạp được môi trường chạy, không phải lỗi logic của tính năng). Suite app đỏ vì `npx tsc` báo «This is not the tsc command you are looking for», tức là thiếu gói typescript trong `app/` của worktree này. Cả ba cùng nghi do thiếu `node_modules` ở worktree; cần cài phụ thuộc rồi chạy lại vòng sau. Tính năng chỉ đổi `data-api/` và `_acceptance/`.

## Known limits

## Ngoài hợp đồng

## Analyst

none — moi eval feature deu red tren baseline (co phan biet)

Lưu ý: không eval nào đo được baseline (xem dưới), nên «red trên baseline» chưa được chứng minh bằng máy cho cả năm eval.

Baseline khong do:
- cd data-api && node scripts/kiem-vercel-build.mjs: bo qua baseline: tep data-api/scripts/kiem-vercel-build.mjs co o cay dang kiem nhung chua co o merge-base b53155a3bf4163f9a25d9ab8dd1410fa7aed1950 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/data-api-co-ban-chay/probes/pham-vi.mjs: bo qua baseline: tep _acceptance/data-api-co-ban-chay/probes/pham-vi.mjs co o cay dang kiem nhung chua co o merge-base b53155a3bf4163f9a25d9ab8dd1410fa7aed1950 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: năm eval E1–E5 xanh; ba lệnh suite hồi quy (agent, app tsc+lint, app_ui) đỏ, không gắn eval nào, nghi do thiếu phụ thuộc ở worktree. Returned to implementation / chạy lại sau khi cài phụ thuộc.
