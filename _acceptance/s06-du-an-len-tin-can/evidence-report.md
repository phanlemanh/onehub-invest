---
schema_version: 2
feature_slug: s06-du-an-len-tin-can
verdict: REJECT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 334b2ee861d47eaa090ff7e4e5d6474b9d08f367
human_signoff:
---

# Evidence Report: s06-du-an-len-tin-can

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E8 | AC-8 | script | PASS |

không chạy theo hồ sơ: E7

Lý do REJECT: mọi eval của tính năng đều xanh, nhưng một lệnh suite hồi quy không gắn eval nào (pipeline_b) đỏ. Ca đỏ là VL-AC-5 trong scripts/vocab-lint.test.mjs: cây thật còn hai chỗ viết tay ngoài sổ ở pipeline/scripts/do-du-an-can.mjs:17 (assertion_field và enrich_field). Chi tiết ở mục Evidence, phần lệnh suite.

## Evidence

- eval: E1
  run_id: minted-s06-du-an-len-tin-can-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ds2_can
  verified_at: 2026-12-17T22:44:29Z
  output: |
    ℹ duration_ms 4770.412208

- eval: E2
  run_id: minted-s06-du-an-len-tin-can-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ds2_can
  verified_at: 2026-12-17T22:44:29Z
  output: |
    ℹ duration_ms 4770.412208

- eval: E3
  run_id: minted-s06-du-an-len-tin-can-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ds2_can
  verified_at: 2026-12-17T22:44:29Z
  output: |
    ℹ duration_ms 4770.412208

- eval: E4
  run_id: minted-s06-du-an-len-tin-can-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ds2_ranh_gioi
  verified_at: 2026-12-17T22:44:29Z
  output: |
    du-an-can-ranh-gioi --doi-chung: 4/4 bản phá đỏ đúng luật, bản thật xanh

- eval: E5
  run_id: minted-s06-du-an-len-tin-can-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ds2_kho
  verified_at: 2026-12-17T22:44:29Z
  output: |
    do-du-an-can: khớp — mốc, bật, hai lượt, hoàn tác

- eval: E6
  run_id: minted-s06-du-an-len-tin-can-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ds2_can
  verified_at: 2026-12-17T22:44:29Z
  output: |
    ℹ duration_ms 4770.412208

- eval: E8
  run_id: minted-s06-du-an-len-tin-can-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ds2_can
  verified_at: 2026-12-17T22:44:29Z
  output: |
    ℹ duration_ms 4770.412208

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-s06-du-an-len-tin-can-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-17T22:44:29Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-s06-du-an-len-tin-can-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-17T22:44:29Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-s06-du-an-len-tin-can-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-17T22:44:29Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-s06-du-an-len-tin-can-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-17T22:44:29Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-s06-du-an-len-tin-can-SUITE-test_b-r1
  exit_code: 1
  verified_at: 2026-12-17T22:44:29Z
  output: |
    1088 ca, 1085 qua, 1 hỏng, 2 bỏ qua.
    Ca hỏng: scripts/vocab-lint.test.mjs:173 — VL-AC-5 ma trận kiểm kê: cây thật còn chỗ viết tay ngoài sổ.
    Hai mục lạ: pipeline/scripts/do-du-an-can.mjs:17 (assertion_field và enrich_field).

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-s06-du-an-len-tin-can-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-17T22:44:29Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-s06-du-an-len-tin-can-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-17T22:44:29Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-s06-du-an-len-tin-can-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-17T22:44:29Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-s06-du-an-len-tin-can-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-17T22:44:29Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đều red trên baseline (có phân biệt)? Không đo được: cả bảy eval có baseline n-a, nên không có eval nào được xác nhận green-on-both.

Baseline khong do
- bash db/db-thu.sh oneinvest_suite_ds2 --chay-trong node --test --test-concurrency=1 pipeline/tests/du-an-can.itest.mjs: bo qua baseline: tep pipeline/tests/du-an-can.itest.mjs co o cay dang kiem nhung chua co o merge-base 9800c11163d8f602a71baede719044028793b82c — eval moi, chay tren code cu khong phan biet gi
- node pipeline/scripts/du-an-can-ranh-gioi.mjs && { node pipeline/scripts/du-an-can-ranh-gioi.mjs --doi-chung; test $? -eq 1; }: bo qua baseline: tep pipeline/scripts/du-an-can-ranh-gioi.mjs co o cay dang kiem nhung chua co o merge-base 9800c11163d8f602a71baede719044028793b82c — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_ds2_do && DATABASE_URL=<url-db-thu-cung-may>/oneinvest_ds2_do node pipeline/scripts/do-du-an-can.mjs: bo qua baseline: tep pipeline/scripts/do-du-an-can.mjs co o cay dang kiem nhung chua co o merge-base 9800c11163d8f602a71baede719044028793b82c — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval nhiều lượt đều đồng nhất (không eval nào chạy nhiều lần).

## Iterations

Round 1: mọi eval của tính năng xanh, nhưng lệnh suite pipeline_b đỏ ở ca VL-AC-5 (bộ kiểm kê từ vựng thấy hai chỗ viết tay mới ở pipeline/scripts/do-du-an-can.mjs:17, chưa vào sổ). Trả về cho bước triển khai: đưa hai mục vào sổ ngoại lệ hoặc dùng hằng sinh, rồi chấm lại.
