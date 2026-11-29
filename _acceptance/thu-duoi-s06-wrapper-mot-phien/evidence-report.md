---
schema_version: 2
feature_slug: thu-duoi-s06-wrapper-mot-phien
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 09ce6e1b53d13c762337c8290589bd2db140573f
human_signoff: Mạnh 2026-11-29
---

# Evidence Report: thu-duoi-s06-wrapper-mot-phien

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
| E9d | AC-9 | script | PASS |
| E9e | AC-9 | script | PASS |
| E9c | AC-9 | test | PASS |

## Evidence

- eval: E5
  run_id: minted-thu-duoi-s06-wrapper-mot-phien-E5-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.test.zc27_e2e
  verified_at: 2026-11-29T01:53:22Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_zc27 --chay-trong node --test pipeline/scripts/thu-duoi-chon-nap-e2e.test.mjs
    ℹ duration_ms 4524.258792

- eval: E7
  run_id: minted-thu-duoi-s06-wrapper-mot-phien-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.zc27_ap
  verified_at: 2026-11-29T01:53:22Z
  output: |
    cmd: node _acceptance/thu-duoi-s06-wrapper-mot-phien/probes/ap.mjs
    AP OK

- eval: E9b
  run_id: minted-thu-duoi-s06-wrapper-mot-phien-E9b-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.test.zc26_bo_qua
  verified_at: 2026-11-29T01:53:22Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_zc26 --chay-trong node _acceptance/s06-thu-duoi-snapshot-hong-khong-chan/probes/bo-qua-hong.mjs
    BO-QUA-HONG OK

- eval: E9d
  run_id: minted-thu-duoi-s06-wrapper-mot-phien-E9d-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ht46_e2e
  verified_at: 2026-11-29T01:53:22Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_ht46 --chay-trong node _acceptance/thu-duoi-nhuong-luot-khong-dung-may-that/probes/e2e-khi-quet-du-song.mjs
    E2E-CACH-LY OK

- eval: E9e
  run_id: minted-thu-duoi-s06-wrapper-mot-phien-E9e-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ht46_dot_bien
  verified_at: 2026-11-29T01:53:22Z
  output: |
    cmd: node _acceptance/thu-duoi-nhuong-luot-khong-dung-may-that/probes/dot-bien-nhuong.mjs
    DOT-BIEN-NHUONG OK

- eval: E9c
  run_id: minted-thu-duoi-s06-wrapper-mot-phien-E9c-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ht46_nhuong
  verified_at: 2026-11-29T01:53:22Z
  output: |
    cmd: node --test pipeline/scripts/thu-duoi-nhuong-luot.test.mjs
    ℹ duration_ms 823.943666

- eval: E1
  run_id: minted-thu-duoi-s06-wrapper-mot-phien-E1-r1
  exit_code: 0
  verifier: config:executors.test.zc27_test
  verified_at: 2026-11-29T01:09:55Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E1b
  run_id: minted-thu-duoi-s06-wrapper-mot-phien-E1b-r1
  exit_code: 0
  verifier: config:executors.test.zc27_hop_dong_co
  verified_at: 2026-11-29T01:09:55Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E2
  run_id: minted-thu-duoi-s06-wrapper-mot-phien-E2-r1
  exit_code: 0
  verifier: config:executors.test.zc27_test
  verified_at: 2026-11-29T01:09:55Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E3
  run_id: minted-thu-duoi-s06-wrapper-mot-phien-E3-r1
  exit_code: 0
  verifier: config:executors.test.zc27_test
  verified_at: 2026-11-29T01:09:55Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E4
  run_id: minted-thu-duoi-s06-wrapper-mot-phien-E4-r1
  exit_code: 0
  verifier: config:executors.test.zc27_test
  verified_at: 2026-11-29T01:09:55Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E6
  run_id: minted-thu-duoi-s06-wrapper-mot-phien-E6-r1
  exit_code: 0
  verifier: config:executors.test.zc27_dot_bien
  verified_at: 2026-11-29T01:09:55Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E8
  run_id: minted-thu-duoi-s06-wrapper-mot-phien-E8-r1
  exit_code: 0
  verifier: config:executors.test.zc27_pham_vi
  verified_at: 2026-11-29T01:09:55Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E9a
  run_id: minted-thu-duoi-s06-wrapper-mot-phien-E9a-r1
  exit_code: 0
  verifier: config:executors.test.s06tl_dot_bien
  verified_at: 2026-11-29T01:09:55Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-thu-duoi-s06-wrapper-mot-phien-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-11-29T01:53:22Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-thu-duoi-s06-wrapper-mot-phien-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-11-29T01:53:22Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-thu-duoi-s06-wrapper-mot-phien-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-11-29T01:53:22Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-thu-duoi-s06-wrapper-mot-phien-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-11-29T01:53:22Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-thu-duoi-s06-wrapper-mot-phien-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-11-29T01:53:22Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-thu-duoi-s06-wrapper-mot-phien-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-11-29T01:53:22Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-thu-duoi-s06-wrapper-mot-phien-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-11-29T01:53:22Z

Ghi chú phiên chấm M5 (sau lượt, không đổi verdict của kit): vòng 2 trên 09ce6e1b53d13c762337c8290589bd2db140573f bằng kit 2.37.0, --carry-anchor 1a2392d8b (vòng 1); soát M5 job pipeline 1176/1257, 0 đỏ. Mang từ vòng 1: E1, E1b, E2, E3, E4, E6, E8, E9a; chạy lại: E5, E9b, E9d (DB lượt, theo lời GS — E5/E9b gỡ khỏi danh sách mang), E7, E9e, E9c — đều PASS; mọi suite trong vòng thoát 0, pipeline_that do suite-neu-doi bỏ qua. Ba finding trong hợp đồng AC-9 của vòng 1 đã hết (pham-vi.mjs của HT46 không chạy theo lời GS phán 01:33Z). Không finding trong hợp đồng; bốn ngoài hợp đồng mới về hồ sơ ap-nap-bu.md. Kit báo runLogWriteFailed — run-log do phiên chấm ghi.

## Known limits

## Ngoài hợp đồng

## Analyst

none — moi eval feature deu red tren baseline (co phan biet)

Baseline khong do:
- node _acceptance/thu-duoi-s06-wrapper-mot-phien/probes/ap.mjs: bo qua baseline: tep _acceptance/thu-duoi-s06-wrapper-mot-phien/probes/ap.mjs co o cay dang kiem nhung chua co o merge-base 00c5b5c1cb676ea57784bbe2b8c3e3a13f0882e7 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_ht46 --chay-trong node _acceptance/thu-duoi-nhuong-luot-khong-dung-may-that/probes/e2e-khi-quet-du-song.mjs: bo qua baseline: tep _acceptance/thu-duoi-nhuong-luot-khong-dung-may-that/probes/e2e-khi-quet-du-song.mjs co o cay dang kiem nhung chua co o merge-base 00c5b5c1cb676ea57784bbe2b8c3e3a13f0882e7 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/thu-duoi-nhuong-luot-khong-dung-may-that/probes/dot-bien-nhuong.mjs: bo qua baseline: tep _acceptance/thu-duoi-nhuong-luot-khong-dung-may-that/probes/dot-bien-nhuong.mjs co o cay dang kiem nhung chua co o merge-base 00c5b5c1cb676ea57784bbe2b8c3e3a13f0882e7 — eval moi, chay tren code cu khong phan biet gi
- node --test pipeline/scripts/thu-duoi-nhuong-luot.test.mjs: bo qua baseline: tep pipeline/scripts/thu-duoi-nhuong-luot.test.mjs co o cay dang kiem nhung chua co o merge-base 00c5b5c1cb676ea57784bbe2b8c3e3a13f0882e7 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: E1, E1b, E2, E3, E4, E6, E8, E9a chay lan dau; ket qua giu lai o round 2 bang carry-forward.
Round 2: them E5, E7, E9b, E9d, E9e, E9c va 7 lenh suite; toan bo xanh, verdict PASS.
