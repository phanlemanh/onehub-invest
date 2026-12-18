---
schema_version: 2
feature_slug: s06-du-an-len-tin-can
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 306bd5d72815ae9413f53b275f394532553a80ae
human_signoff: Mạnh 2026-12-18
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
| E9 | AC-4 | test | PASS |

không chạy theo hồ sơ: E7

## Analyst

none — mọi eval feature đều red trên baseline (có phân biệt). Riêng E9 là suite hồi quy trên bản chép DB máy thu, baseline red ghi nhận ở vòng này; các eval E1–E6, E8 mang từ vòng 2 nên không đo lại baseline ở vòng này.

## Variance

none — mọi eval nhiều lần chạy đều đồng nhất (mọi eval đều deterministic, runs 1).

## Evidence

- eval: E9
  run_id: minted-s06-du-an-len-tin-can-E9-r3
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-18T06:39:56Z
  output: |
    ℹ duration_ms 4465716.819584
    suite pipeline_that chạy xong, 0 fail.

- eval: E1
  run_id: minted-s06-du-an-len-tin-can-E1-r2
  exit_code: 0
  verifier: config:executors.script.ds2_can
  verified_at: 2026-12-18T01:27:41Z
  carried_from_round: 2
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval

- eval: E2
  run_id: minted-s06-du-an-len-tin-can-E2-r2
  exit_code: 0
  verifier: config:executors.script.ds2_can
  verified_at: 2026-12-18T01:27:41Z
  carried_from_round: 2
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval

- eval: E3
  run_id: minted-s06-du-an-len-tin-can-E3-r2
  exit_code: 0
  verifier: config:executors.script.ds2_can
  verified_at: 2026-12-18T01:27:41Z
  carried_from_round: 2
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval

- eval: E4
  run_id: minted-s06-du-an-len-tin-can-E4-r2
  exit_code: 0
  verifier: config:executors.script.ds2_ranh_gioi
  verified_at: 2026-12-18T01:27:41Z
  carried_from_round: 2
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval

- eval: E5
  run_id: minted-s06-du-an-len-tin-can-E5-r2
  exit_code: 0
  verifier: config:executors.script.ds2_kho
  verified_at: 2026-12-18T01:27:41Z
  carried_from_round: 2
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval

- eval: E6
  run_id: minted-s06-du-an-len-tin-can-E6-r2
  exit_code: 0
  verifier: config:executors.script.ds2_can
  verified_at: 2026-12-18T01:27:41Z
  carried_from_round: 2
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval

- eval: E8
  run_id: minted-s06-du-an-len-tin-can-E8-r2
  exit_code: 0
  verifier: config:executors.script.ds2_can
  verified_at: 2026-12-18T01:27:41Z
  carried_from_round: 2
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-s06-du-an-len-tin-can-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 0
  verified_at: 2026-12-18T06:39:56Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-s06-du-an-len-tin-can-SUITE-lint-r3
  exit_code: 0
  verified_at: 2026-12-18T06:39:56Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-s06-du-an-len-tin-can-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r3
  exit_code: 0
  verified_at: 2026-12-18T06:39:56Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-s06-du-an-len-tin-can-SUITE-test_a-r3
  exit_code: 0
  verified_at: 2026-12-18T06:39:56Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-s06-du-an-len-tin-can-SUITE-test_b-r3
  exit_code: 0
  verified_at: 2026-12-18T06:39:56Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-s06-du-an-len-tin-can-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-12-18T06:39:56Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-s06-du-an-len-tin-can-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2026-12-18T06:39:56Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-s06-du-an-len-tin-can-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r3
  exit_code: 0
  verified_at: 2026-12-18T06:39:56Z

## Known limits

## Ngoài hợp đồng

## Iterations

Round 1: lượt đầu, chi tiết ở các vòng cũ của hồ sơ.
Round 2: E1–E6, E8 chạy và đạt; run_id r2 ghi trong run-log.
Round 3: E9 (suite pipeline_that) và các lệnh suite hồi quy chạy lại, đều đạt; E1–E6, E8 mang từ vòng 2 vì delta không chạm paths của chúng.

### Re-pin lần 1 — 2026-12-18, do hoá cũ do lấy main f24e65c83 (E9 không paths)
run_id: repin-20261218T120958Z-37298
sha: 306bd5d72815ae9413f53b275f394532553a80ae · suites: 9 lệnh exit 0 · evals: 8/8 eval máy đạt kỳ vọng · không chạy theo hồ sơ: E7 · AC không có chốt máy: AC-7
