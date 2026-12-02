---
schema_version: 2
feature_slug: bac-b1-chi-khu-cap-phuong
verdict: PENDING-JUDGMENT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: baadeda5dd4942d8e5fe053dde9740d6859fdcb6
human_signoff:
---

# Evidence Report: bac-b1-chi-khu-cap-phuong

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | judgment | PASS (đề xuất của hội đồng, chờ người chốt ở Cổng 2) |
| E9 | AC-8 | script | PASS |
| E10 | AC-7 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-bac-b1-chi-khu-cap-phuong-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh
  verified_at: 2026-12-02T20:38:33Z
  output: |
    ℹ duration_ms 129.933625

- eval: E2
  run_id: minted-bac-b1-chi-khu-cap-phuong-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh
  verified_at: 2026-12-02T20:38:33Z
  output: |
    ℹ duration_ms 145.741667

- eval: E3
  run_id: minted-bac-b1-chi-khu-cap-phuong-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh
  verified_at: 2026-12-02T20:38:33Z
  output: |
    ℹ duration_ms 217.404542

- eval: E4
  run_id: minted-bac-b1-chi-khu-cap-phuong-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh
  verified_at: 2026-12-02T20:38:33Z
  output: |
    ℹ duration_ms 114.227083

- eval: E5
  run_id: minted-bac-b1-chi-khu-cap-phuong-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh
  verified_at: 2026-12-02T20:38:33Z
  output: |
    ℹ duration_ms 216.515542

- eval: E6
  run_id: minted-bac-b1-chi-khu-cap-phuong-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bac-b1-chi-khu-cap-phuong/probes/may-thu.mjs
  verified_at: 2026-12-02T20:38:33Z
  output: |
    KẾT: KHỚP

- eval: E7
  run_id: minted-bac-b1-chi-khu-cap-phuong-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bac-b1-chi-khu-cap-phuong/probes/ba-ben.sh
  verified_at: 2026-12-02T20:38:33Z
  output: |
    ba-ben 146: 171086 tin so, lệch 0 · đối chứng thân 056: lệch 53

- eval: E8
  judged_by: hội đồng ba lens (domain-correctness, operational-feasibility, spec-alignment)
  verdict: PASS (đề xuất)
  rationale: Ba lens cùng đề xuất PASS. README đi đúng thứ tự sao lưu, áp, làm tươi, số chạy thử, lùi, kiểm sau; có điều kiện lùi; so-chay-thu.md ghi 2026-12-02T16:26:39Z và 57 đơn vị về B0; README nêu trước DO1 ngày áp theo lối A. Lệch nhỏ đã ghi: README còn số 56 (mốc 01/12) so với 57 của lần chạy thử, «biên» của ngưỡng lùi chưa có con số, chú thích mốc trong kiem-sau.sql đã cũ.
  votes:
    - domain-correctness: PASS — đúng thứ tự, có điều kiện lùi, số chạy thử có ngày giờ và số đơn vị, có câu về DO1; hai lệch nhỏ (56 so 57, «biên» chưa có số) không đủ để chặn.
    - operational-feasibility: PASS — sao lưu, áp, làm tươi, kiểm sau, lùi bằng 146-lui.sql có bản lược đồ làm đường cuối; lệch 56 so 57 được README dẫn sang so-chay-thu.md.
    - spec-alignment: PASS — đủ thứ tự, điều kiện lùi, số chạy thử có ngày giờ, câu DO1 lối A; hai lệch nhỏ (56 so 57, chú thích mốc trong kiem-sau.sql cũ) không ảnh hưởng điều kiện các bước.
  human_override:  # chi nguoi ghi

- eval: E9
  run_id: minted-bac-b1-chi-khu-cap-phuong-E9-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh
  verified_at: 2026-12-02T20:38:33Z
  output: |
    ℹ duration_ms 290.068875

- eval: E10
  run_id: r2-l9-1-20261202203833
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-02T20:38:33Z
  output: |
    ℹ duration_ms 4208515.8185

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-bac-b1-chi-khu-cap-phuong-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-02T20:38:33Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-bac-b1-chi-khu-cap-phuong-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-02T20:38:33Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-bac-b1-chi-khu-cap-phuong-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-02T20:38:33Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-bac-b1-chi-khu-cap-phuong-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-02T20:38:33Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-bac-b1-chi-khu-cap-phuong-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-02T20:38:33Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-bac-b1-chi-khu-cap-phuong-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-02T20:38:33Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-bac-b1-chi-khu-cap-phuong-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-02T20:38:33Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đo được đều red trên baseline (có phân biệt). Chỉ E10 có baseline red; các eval còn lại là eval mới không đo được trên baseline (xem bên dưới), không phải eval không-phân-biệt.

Baseline không đo:
- bash _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh DA14B-AC-1: bo qua baseline: tep _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh co o cay dang kiem nhung chua co o merge-base a4d90ceaba4cc8f8c2edbef5cf4774cdacda2a51 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh DA14B-AC-2: bo qua baseline: tep _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh co o cay dang kiem nhung chua co o merge-base a4d90ceaba4cc8f8c2edbef5cf4774cdacda2a51 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh DA14B-AC-3: bo qua baseline: tep _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh co o cay dang kiem nhung chua co o merge-base a4d90ceaba4cc8f8c2edbef5cf4774cdacda2a51 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh DA14B-AC-4: bo qua baseline: tep _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh co o cay dang kiem nhung chua co o merge-base a4d90ceaba4cc8f8c2edbef5cf4774cdacda2a51 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh DA14B-AC-5: bo qua baseline: tep _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh co o cay dang kiem nhung chua co o merge-base a4d90ceaba4cc8f8c2edbef5cf4774cdacda2a51 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/bac-b1-chi-khu-cap-phuong/probes/may-thu.mjs --chay-thu: bo qua baseline: tep _acceptance/bac-b1-chi-khu-cap-phuong/probes/may-thu.mjs co o cay dang kiem nhung chua co o merge-base a4d90ceaba4cc8f8c2edbef5cf4774cdacda2a51 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bac-b1-chi-khu-cap-phuong/probes/ba-ben.sh: bo qua baseline: tep _acceptance/bac-b1-chi-khu-cap-phuong/probes/ba-ben.sh co o cay dang kiem nhung chua co o merge-base a4d90ceaba4cc8f8c2edbef5cf4774cdacda2a51 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh DA14B-AC-8: bo qua baseline: tep _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh co o cay dang kiem nhung chua co o merge-base a4d90ceaba4cc8f8c2edbef5cf4774cdacda2a51 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval đều chạy một lần và đồng nhất (không có eval ngẫu nhiên).

## Iterations

Round 1: round đầu — lịch sử chi tiết nằm trong run-log.jsonl.
Round 2: mọi eval máy xanh, E8 là mục judgment hội đồng đề xuất PASS và chờ người ký tại Cổng 2 (human_override để trống); verdict PENDING-JUDGMENT.
