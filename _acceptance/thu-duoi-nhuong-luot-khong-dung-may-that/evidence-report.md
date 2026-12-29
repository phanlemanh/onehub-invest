---
schema_version: 2
feature_slug: thu-duoi-nhuong-luot-khong-dung-may-that
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 4c1f46d6cbf0400c6364d3d946e1b61b4bb57200
human_signoff: Mạnh 2026-11-29
---

# Evidence Report: thu-duoi-nhuong-luot-khong-dung-may-that

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-thu-duoi-nhuong-luot-khong-dung-may-that-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ht46_e2e
  verified_at: 2026-11-29T01:41:53Z
  output: |
    E2E-CACH-LY OK

- eval: E2
  run_id: minted-thu-duoi-nhuong-luot-khong-dung-may-that-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ht46_nhuong
  verified_at: 2026-11-29T01:41:53Z
  output: |
    ℹ duration_ms 663.549125

- eval: E3
  run_id: minted-thu-duoi-nhuong-luot-khong-dung-may-that-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ht46_dot_bien
  verified_at: 2026-11-29T01:41:53Z
  output: |
    DOT-BIEN-NHUONG OK

- eval: E4
  run_id: minted-thu-duoi-nhuong-luot-khong-dung-may-that-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ht46_pham_vi
  verified_at: 2026-11-29T01:41:53Z
  output: |
    PHAM-VI OK

- eval: E5
  run_id: minted-thu-duoi-nhuong-luot-khong-dung-may-that-E5-r1
  exit_code: 0
  verifier: config:executors.test.s06tl_test
  verified_at: 2026-11-29T00:47:02Z
  carried_from_round: 1
  # carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E6
  run_id: minted-thu-duoi-nhuong-luot-khong-dung-may-that-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ht46_soat
  verified_at: 2026-11-29T01:41:53Z
  output: |
    SOAT OK

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-thu-duoi-nhuong-luot-khong-dung-may-that-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-11-29T01:41:53Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-thu-duoi-nhuong-luot-khong-dung-may-that-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-11-29T01:41:53Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-thu-duoi-nhuong-luot-khong-dung-may-that-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-11-29T01:41:53Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-thu-duoi-nhuong-luot-khong-dung-may-that-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-11-29T01:41:53Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-thu-duoi-nhuong-luot-khong-dung-may-that-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-11-29T01:41:53Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-thu-duoi-nhuong-luot-khong-dung-may-that-SUITE-test_that-r2
  exit_code: 0
  verified_at: 2026-11-29T01:41:53Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-thu-duoi-nhuong-luot-khong-dung-may-that-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-11-29T01:41:53Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-thu-duoi-nhuong-luot-khong-dung-may-that-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-11-29T01:41:53Z

Ghi chú phiên chấm M5 (sau lượt, không đổi verdict của kit): vòng 2 (delta) trên 94b1dcfd6f24d417801966755066e31521c1312c bằng kit 2.37.0, --carry-anchor b96e2ff7a (vòng 1); soát M5 job pipeline 1175/1256, 0 đỏ, các job khác dùng lại 7ccbdc7fc. E5 mang từ vòng 1 (tệp không đổi); E1 e2e (DB lượt), E2, E3, E4, E6 chạy lại, đều PASS; mọi suite trong vòng thoát 0, pipeline_that do suite-neu-doi bỏ qua. Không finding mới; ba finding ngoài hợp đồng vòng 1 mang sang. Kit báo runLogWriteFailed — run-log do phiên chấm ghi.

## Known limits

## Ngoài hợp đồng

## Analyst

none — moi eval feature deu red tren baseline (co phan biet)

Baseline khong do
- bash db/db-thu.sh oneinvest_suite_ht46 --chay-trong node _acceptance/thu-duoi-nhuong-luot-khong-dung-may-that/probes/e2e-khi-quet-du-song.mjs: bo qua baseline: tep _acceptance/thu-duoi-nhuong-luot-khong-dung-may-that/probes/e2e-khi-quet-du-song.mjs co o cay dang kiem nhung chua co o merge-base 00c5b5c1cb676ea57784bbe2b8c3e3a13f0882e7 — eval moi, chay tren code cu khong phan biet gi
- node --test pipeline/scripts/thu-duoi-nhuong-luot.test.mjs: bo qua baseline: tep pipeline/scripts/thu-duoi-nhuong-luot.test.mjs co o cay dang kiem nhung chua co o merge-base 00c5b5c1cb676ea57784bbe2b8c3e3a13f0882e7 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/thu-duoi-nhuong-luot-khong-dung-may-that/probes/dot-bien-nhuong.mjs: bo qua baseline: tep _acceptance/thu-duoi-nhuong-luot-khong-dung-may-that/probes/dot-bien-nhuong.mjs co o cay dang kiem nhung chua co o merge-base 00c5b5c1cb676ea57784bbe2b8c3e3a13f0882e7 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/thu-duoi-nhuong-luot-khong-dung-may-that/probes/pham-vi.mjs: bo qua baseline: tep _acceptance/thu-duoi-nhuong-luot-khong-dung-may-that/probes/pham-vi.mjs co o cay dang kiem nhung chua co o merge-base 00c5b5c1cb676ea57784bbe2b8c3e3a13f0882e7 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/thu-duoi-nhuong-luot-khong-dung-may-that/probes/soat.mjs: bo qua baseline: tep _acceptance/thu-duoi-nhuong-luot-khong-dung-may-that/probes/soat.mjs co o cay dang kiem nhung chua co o merge-base 00c5b5c1cb676ea57784bbe2b8c3e3a13f0882e7 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: E5 pass, được mang sang round 2 (carry-forward).
Round 2: E1, E2, E3, E4, E6 chạy lại và pass; E5 mang từ round 1 vì delta không chạm paths của eval. Verdict PASS.

### Re-pin lần 1 — 2026-12-29, do HT99 sửa phép đo cũ đỏ sẵn
run_id: repin-20261229T073812Z-18990
sha: 4c1f46d6cbf0400c6364d3d946e1b61b4bb57200 · suites: 9 lệnh exit 0 · evals: 6/6 eval máy đạt kỳ vọng · chạy lại theo phần đổi: E1 (khoá làn đổi môi trường chạy eval so pin cũ), E2 (khoá làn đổi môi trường chạy eval so pin cũ), E3 (khoá làn đổi môi trường chạy eval so pin cũ), E4 (khoá làn đổi môi trường chạy eval so pin cũ), E5 (khoá làn đổi môi trường chạy eval so pin cũ), E6 (khoá làn đổi môi trường chạy eval so pin cũ)
