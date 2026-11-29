---
schema_version: 2
feature_slug: thu-duoi-nhuong-luot-khong-dung-may-that
verdict: REJECT
failed_evals: [E6]
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: b96e2ff7a9535376af370a3c0cad79d30692b3ba
human_signoff:
---

# Evidence Report: thu-duoi-nhuong-luot-khong-dung-may-that

Round 1. Verdict REJECT: E6 (AC-6) đỏ. Probe soát báo thiếu dòng cho một tệp (`scripts/kev2-ops-local.test.mjs`) trong bảng soát.

Lệnh fail không gắn eval nào khác: không có. Lệnh `node _acceptance/thu-duoi-nhuong-luot-khong-dung-may-that/probes/soat.mjs` chỉ gắn E6.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | script | FAIL |

## Analyst

Eval green trên cả nhánh và baseline (không phân biệt, chỉ là regression-guard có chủ ý hoặc cần viết lại):
- E5 (`node --test scripts/thu-duoi-s06.test.mjs scripts/install-cron-chi.test.mjs`): xanh cả code cũ lẫn mới. Đây là test shim ZC18, giữ vai trò regression-guard cho wrapper không đổi (AC-5), nên chấp nhận như guard có chủ ý.

Baseline khong do:
- bash db/db-thu.sh oneinvest_suite_ht46 --chay-trong node _acceptance/thu-duoi-nhuong-luot-khong-dung-may-that/probes/e2e-khi-quet-du-song.mjs: bo qua baseline: tep _acceptance/thu-duoi-nhuong-luot-khong-dung-may-that/probes/e2e-khi-quet-du-song.mjs co o cay dang kiem nhung chua co o merge-base 00c5b5c1cb676ea57784bbe2b8c3e3a13f0882e7 — eval moi, chay tren code cu khong phan biet gi
- node --test pipeline/scripts/thu-duoi-nhuong-luot.test.mjs: bo qua baseline: tep pipeline/scripts/thu-duoi-nhuong-luot.test.mjs co o cay dang kiem nhung chua co o merge-base 00c5b5c1cb676ea57784bbe2b8c3e3a13f0882e7 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/thu-duoi-nhuong-luot-khong-dung-may-that/probes/dot-bien-nhuong.mjs: bo qua baseline: tep _acceptance/thu-duoi-nhuong-luot-khong-dung-may-that/probes/dot-bien-nhuong.mjs co o cay dang kiem nhung chua co o merge-base 00c5b5c1cb676ea57784bbe2b8c3e3a13f0882e7 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/thu-duoi-nhuong-luot-khong-dung-may-that/probes/pham-vi.mjs: bo qua baseline: tep _acceptance/thu-duoi-nhuong-luot-khong-dung-may-that/probes/pham-vi.mjs co o cay dang kiem nhung chua co o merge-base 00c5b5c1cb676ea57784bbe2b8c3e3a13f0882e7 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/thu-duoi-nhuong-luot-khong-dung-may-that/probes/soat.mjs: bo qua baseline: tep _acceptance/thu-duoi-nhuong-luot-khong-dung-may-that/probes/soat.mjs co o cay dang kiem nhung chua co o merge-base 00c5b5c1cb676ea57784bbe2b8c3e3a13f0882e7 — eval moi, chay tren code cu khong phan biet gi

Judge panels: không có eval judgment nào trong hợp đồng này, nên không có panel và không có mục cần human_override.

## Evidence

- eval: E1
  run_id: minted-thu-duoi-nhuong-luot-khong-dung-may-that-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ht46_e2e
  verified_at: 2026-11-29T00:47:02Z
  output: |
    E2E-CACH-LY OK

- eval: E2
  run_id: minted-thu-duoi-nhuong-luot-khong-dung-may-that-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ht46_nhuong
  verified_at: 2026-11-29T00:47:02Z
  output: |
    ℹ duration_ms 411.381833

- eval: E3
  run_id: minted-thu-duoi-nhuong-luot-khong-dung-may-that-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ht46_dot_bien
  verified_at: 2026-11-29T00:47:02Z
  output: |
    DOT-BIEN-NHUONG OK

- eval: E4
  run_id: minted-thu-duoi-nhuong-luot-khong-dung-may-that-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ht46_pham_vi
  verified_at: 2026-11-29T00:47:02Z
  output: |
    PHAM-VI OK

- eval: E5
  run_id: minted-thu-duoi-nhuong-luot-khong-dung-may-that-E5-r1
  exit_code: 0
  baseline: green
  verifier: config:executors.test.s06tl_test
  verified_at: 2026-11-29T00:47:02Z
  output: |
    ℹ duration_ms 8436.893667

- eval: E6
  run_id: minted-thu-duoi-nhuong-luot-khong-dung-may-that-E6-r1
  exit_code: 1
  baseline: n-a
  verifier: config:executors.test.ht46_soat
  verified_at: 2026-11-29T00:47:02Z
  output: |
    co dong scripts/install-cron.sh
    THIEU DONG scripts/kev2-ops-local.test.mjs
    co dong scripts/lib/ops-local.mjs
    co dong scripts/watchdog-l4d-agentdb/acceptance.mjs
    co dong scripts/zalo-watchdog.sh
    e2e thu duoi: sua trong hang
    tu kiem: tep gia → THIEU DONG (dung)
    SOAT DO (1)

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-thu-duoi-nhuong-luot-khong-dung-may-that-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-11-29T00:47:02Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-thu-duoi-nhuong-luot-khong-dung-may-that-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-11-29T00:47:02Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-thu-duoi-nhuong-luot-khong-dung-may-that-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-11-29T00:47:02Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-thu-duoi-nhuong-luot-khong-dung-may-that-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-11-29T00:47:02Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-thu-duoi-nhuong-luot-khong-dung-may-that-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-11-29T00:47:02Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-thu-duoi-nhuong-luot-khong-dung-may-that-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-11-29T00:47:02Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-thu-duoi-nhuong-luot-khong-dung-may-that-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-11-29T00:47:02Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-thu-duoi-nhuong-luot-khong-dung-may-that-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-11-29T00:47:02Z

Ghi chú phiên chấm M5 (sau lượt, không đổi verdict của kit): vòng 1 trên b96e2ff7a9535376af370a3c0cad79d30692b3ba bằng kit 2.37.0; soát ở 7ccbdc7fc (pipeline, agent, data-api, scripts xanh; app chỉ QV-AC-5), đầu nhánh chỉ thêm một dòng decisions.jsonl. Kit REJECT vì E6 (probes/soat.mjs) đỏ thật: bảng soát thiếu dòng cho scripts/kev2-ops-local.test.mjs → «SOAT DO (1)»; chạy lại tay cho cùng kết quả. Mọi eval khác PASS; pipeline_that do suite-neu-doi bỏ qua (nhánh không chạm vùng). Kit báo runLogWriteFailed — run-log do phiên chấm ghi.

## Known limits

## Ngoài hợp đồng

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: E6 failed — bảng soát thiếu dòng cho scripts/kev2-ops-local.test.mjs (probe soat.mjs báo THIEU DONG). Returned to implementation.
