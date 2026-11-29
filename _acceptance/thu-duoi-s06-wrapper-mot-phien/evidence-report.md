---
schema_version: 2
feature_slug: thu-duoi-s06-wrapper-mot-phien
verdict: REJECT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 1a2392d8bd33824d0920be31300d4f0132009198
human_signoff:
---

# Evidence Report: thu-duoi-s06-wrapper-mot-phien

Round 1. Mọi eval máy đều chạy xong và xanh. Verdict REJECT do phép phân loại phạm vi: ba phát hiện nằm TRONG hợp đồng (AC-9), xem `review-findings.md`. Chúng là đầu dò của hồ sơ HT46 đỏ trên nhánh xếp chồng này, mà HT46 chưa vào origin/main.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E1b | AC-1 | script | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | script | PASS |
| E9a | AC-9 | script | PASS |
| E9b | AC-9 | script | PASS |
| E9c | AC-9 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-thu-duoi-s06-wrapper-mot-phien-E1-r1
  exit_code: 0
  baseline: green
  verifier: config:executors.test.zc27_test
  verified_at: 2026-11-29T01:09:55Z
  output: |
    lệnh: node --test scripts/thu-duoi-s06.test.mjs scripts/install-cron-chi.test.mjs
    ℹ duration_ms 51459.1015

- eval: E1b
  run_id: minted-thu-duoi-s06-wrapper-mot-phien-E1b-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.zc27_hop_dong_co
  verified_at: 2026-11-29T01:09:55Z
  output: |
    HOP-DONG-CO OK

- eval: E2
  run_id: minted-thu-duoi-s06-wrapper-mot-phien-E2-r1
  exit_code: 0
  baseline: green
  verifier: config:executors.test.zc27_test
  verified_at: 2026-11-29T01:09:55Z
  output: |
    lệnh: node --test scripts/thu-duoi-s06.test.mjs scripts/install-cron-chi.test.mjs
    ℹ duration_ms 51459.1015

- eval: E3
  run_id: minted-thu-duoi-s06-wrapper-mot-phien-E3-r1
  exit_code: 0
  baseline: green
  verifier: config:executors.test.zc27_test
  verified_at: 2026-11-29T01:09:55Z
  output: |
    lệnh: node --test scripts/thu-duoi-s06.test.mjs scripts/install-cron-chi.test.mjs
    ℹ duration_ms 51459.1015

- eval: E4
  run_id: minted-thu-duoi-s06-wrapper-mot-phien-E4-r1
  exit_code: 0
  baseline: green
  verifier: config:executors.test.zc27_test
  verified_at: 2026-11-29T01:09:55Z
  output: |
    lệnh: node --test scripts/thu-duoi-s06.test.mjs scripts/install-cron-chi.test.mjs
    ℹ duration_ms 51459.1015

- eval: E5
  run_id: minted-thu-duoi-s06-wrapper-mot-phien-E5-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.test.zc27_e2e
  verified_at: 2026-11-29T01:09:55Z
  output: |
    lệnh: bash db/db-thu.sh oneinvest_suite_zc27 --chay-trong node --test pipeline/scripts/thu-duoi-chon-nap-e2e.test.mjs
    ℹ duration_ms 5321.032625

- eval: E6
  run_id: minted-thu-duoi-s06-wrapper-mot-phien-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.zc27_dot_bien
  verified_at: 2026-11-29T01:09:55Z
  output: |
    DOT-BIEN-ZC27 OK

- eval: E7
  run_id: minted-thu-duoi-s06-wrapper-mot-phien-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.zc27_ap
  verified_at: 2026-11-29T01:09:55Z
  output: |
    AP OK

- eval: E8
  run_id: minted-thu-duoi-s06-wrapper-mot-phien-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.zc27_pham_vi
  verified_at: 2026-11-29T01:09:55Z
  output: |
    PHAM-VI OK

- eval: E9a
  run_id: minted-thu-duoi-s06-wrapper-mot-phien-E9a-r1
  exit_code: 0
  baseline: green
  verifier: config:executors.test.s06tl_dot_bien
  verified_at: 2026-11-29T01:09:55Z
  output: |
    DOT-BIEN OK

- eval: E9b
  run_id: minted-thu-duoi-s06-wrapper-mot-phien-E9b-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.test.zc26_bo_qua
  verified_at: 2026-11-29T01:09:55Z
  output: |
    BO-QUA-HONG OK

- eval: E9c
  run_id: minted-thu-duoi-s06-wrapper-mot-phien-E9c-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ht46_nhuong
  verified_at: 2026-11-29T01:09:55Z
  output: |
    ℹ duration_ms 389.386959

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-thu-duoi-s06-wrapper-mot-phien-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-11-29T01:09:55Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-thu-duoi-s06-wrapper-mot-phien-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-11-29T01:09:55Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-thu-duoi-s06-wrapper-mot-phien-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-11-29T01:09:55Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-thu-duoi-s06-wrapper-mot-phien-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-11-29T01:09:55Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-thu-duoi-s06-wrapper-mot-phien-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-11-29T01:09:55Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-thu-duoi-s06-wrapper-mot-phien-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-11-29T01:09:55Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-thu-duoi-s06-wrapper-mot-phien-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-11-29T01:09:55Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-thu-duoi-s06-wrapper-mot-phien-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-11-29T01:09:55Z

Ghi chú phiên chấm M5 (sau lượt, không đổi verdict của kit): vòng 1 trên 1a2392d8bd33824d0920be31300d4f0132009198 bằng kit 2.37.0 (xếp chồng trên HT46, chưa gộp main); soát: app chỉ QV-AC-5, pipeline/agent/data-api xanh ở 46dfd11ca, scripts xanh ở 4393bb514 (đầu nhánh khác 4393bb514 chỉ ở _acceptance/). Mọi eval máy E1–E9c thoát 0; kit REJECT vì finding TRONG hợp đồng mức high (AC-9: phép đo HT46 E1 e2e và E4 phạm vi đỏ trên nhánh xếp chồng). pipeline_that do suite-neu-doi bỏ qua. Kit báo runLogWriteFailed — run-log do phiên chấm ghi.

## Known limits

## Ngoài hợp đồng

## Analyst

Eval không phân biệt (xanh trên cả HEAD lẫn baseline), cần viết lại để assert hành vi mới hoặc xác nhận là regression-guard có chủ ý:
- E1, E2, E3, E4 (lệnh `node --test scripts/thu-duoi-s06.test.mjs scripts/install-cron-chi.test.mjs`)
- E9a (lệnh `node _acceptance/s06-thu-duoi-lich-va-chon-snapshot/probes/dot-bien.mjs`)

Baseline không đo:
- node _acceptance/thu-duoi-s06-wrapper-mot-phien/probes/hop-dong-co.mjs: bo qua baseline: tep _acceptance/thu-duoi-s06-wrapper-mot-phien/probes/hop-dong-co.mjs co o cay dang kiem nhung chua co o merge-base 00c5b5c1cb676ea57784bbe2b8c3e3a13f0882e7 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/thu-duoi-s06-wrapper-mot-phien/probes/dot-bien.mjs: bo qua baseline: tep _acceptance/thu-duoi-s06-wrapper-mot-phien/probes/dot-bien.mjs co o cay dang kiem nhung chua co o merge-base 00c5b5c1cb676ea57784bbe2b8c3e3a13f0882e7 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/thu-duoi-s06-wrapper-mot-phien/probes/ap.mjs: bo qua baseline: tep _acceptance/thu-duoi-s06-wrapper-mot-phien/probes/ap.mjs co o cay dang kiem nhung chua co o merge-base 00c5b5c1cb676ea57784bbe2b8c3e3a13f0882e7 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/thu-duoi-s06-wrapper-mot-phien/probes/pham-vi.mjs: bo qua baseline: tep _acceptance/thu-duoi-s06-wrapper-mot-phien/probes/pham-vi.mjs co o cay dang kiem nhung chua co o merge-base 00c5b5c1cb676ea57784bbe2b8c3e3a13f0882e7 — eval moi, chay tren code cu khong phan biet gi
- node --test pipeline/scripts/thu-duoi-nhuong-luot.test.mjs: bo qua baseline: tep pipeline/scripts/thu-duoi-nhuong-luot.test.mjs co o cay dang kiem nhung chua co o merge-base 00c5b5c1cb676ea57784bbe2b8c3e3a13f0882e7 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval chạy một lần (deterministic), không có pass_rate hỗn hợp.

## Iterations

Round 1: mọi eval máy xanh; ba phát hiện trong hợp đồng (AC-9) cho thấy đầu dò phạm vi và đầu dò e2e của HT46 đỏ trên nhánh ZC27 xếp chồng. Trả về triển khai.
