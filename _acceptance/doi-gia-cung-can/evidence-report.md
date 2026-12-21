---
schema_version: 2
feature_slug: doi-gia-cung-can
verdict: PENDING-JUDGMENT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 79f7ddddb47e09fdbfdd84e88c216cbce1811845
human_signoff:
---

# Evidence Report: doi-gia-cung-can

lệnh eval chạy với môi trường của phiên chấm — kho chưa khai feature_loop.eval_blank_env

còn 1 mục trong hợp đồng chưa định đoạt — người quyết ở Cổng Bằng chứng

Vòng 4. Mọi phép đo máy xanh; verdict là PENDING-JUDGMENT vì còn một lỗi trong hợp đồng (AC-3, nhánh toà + trục không đòi mọi bài ghi tầng) chưa được người quyết, xem `review-findings.md` mục «Trong hợp đồng».

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | script | PASS |
| E9 | AC-9 | script | PASS |
| E10 | AC-10 | test | PASS |
| E11 | AC-9 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-doi-gia-cung-can-E1-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/doi-gia-cung-can/probes/cong-tac.sh
  verified_at: 2026-12-21T12:58:45Z
  output: |
    may-phu-xuat-xu: M5 phu

- eval: E2
  run_id: minted-doi-gia-cung-can-E2-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/doi-gia-cung-can/probes/ham-gom.sh
  verified_at: 2026-12-21T12:58:45Z
  output: |
    XANH: ham-gom

- eval: E3
  run_id: minted-doi-gia-cung-can-E3-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/doi-gia-cung-can/probes/ham-gom.sh
  verified_at: 2026-12-21T12:58:45Z
  output: |
    XANH: ham-gom

- eval: E4
  run_id: minted-doi-gia-cung-can-E4-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/doi-gia-cung-can/probes/lich-su-gia.sh
  verified_at: 2026-12-21T12:58:45Z
  output: |
    XANH: lich-su-gia

- eval: E5
  run_id: minted-doi-gia-cung-can-E5-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/doi-gia-cung-can/probes/lich-su-db.sh
  verified_at: 2026-12-21T12:58:45Z
  output: |
    may-phu-xuat-xu: M5 phu

- eval: E6
  run_id: minted-doi-gia-cung-can-E6-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/doi-gia-cung-can/probes/lich-su-gia.sh
  verified_at: 2026-12-21T12:58:45Z
  output: |
    XANH: lich-su-gia

- eval: E7
  run_id: minted-doi-gia-cung-can-E7-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/doi-gia-cung-can/probes/duong-noi.sh
  verified_at: 2026-12-21T12:58:45Z
  output: |
    may-phu-xuat-xu: M5 phu

- eval: E8
  run_id: minted-doi-gia-cung-can-E8-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/doi-gia-cung-can/probes/chi-so.sh
  verified_at: 2026-12-21T12:58:45Z
  output: |
    may-phu-xuat-xu: M5 phu

- eval: E9
  run_id: minted-doi-gia-cung-can-E9-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/doi-gia-cung-can/probes/hai-luot.sh
  verified_at: 2026-12-21T12:58:45Z
  output: |
    may-phu-xuat-xu: M5 phu

- eval: E10
  run_id: minted-doi-gia-cung-can-E10-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.gt6_vocab
  verified_at: 2026-12-21T12:58:45Z
  output: |
    ℹ duration_ms 2142.075958

- eval: E11
  run_id: minted-doi-gia-cung-can-E11-r4
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-21T12:58:45Z
  output: |
    may-phu-xuat-xu: M5 phu

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-doi-gia-cung-can-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r4
  exit_code: 0
  verified_at: 2026-12-21T12:58:45Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-doi-gia-cung-can-SUITE-lint-r4
  exit_code: 0
  verified_at: 2026-12-21T12:58:45Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-doi-gia-cung-can-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r4
  exit_code: 0
  verified_at: 2026-12-21T12:58:45Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-doi-gia-cung-can-SUITE-test_a-r4
  exit_code: 0
  verified_at: 2026-12-21T12:58:45Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-doi-gia-cung-can-SUITE-test_b-r4
  exit_code: 0
  verified_at: 2026-12-21T12:58:45Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-doi-gia-cung-can-SUITE-test_lint_rules-r4
  exit_code: 0
  verified_at: 2026-12-21T12:58:45Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-doi-gia-cung-can-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r4
  exit_code: 0
  verified_at: 2026-12-21T12:58:45Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-doi-gia-cung-can-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r4
  exit_code: 0
  verified_at: 2026-12-21T12:58:45Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đã đo baseline đều không phân biệt sai; E11 đỏ trên baseline (có phân biệt), E1 đến E10 không đo được baseline vì là eval mới (xem dưới). Lệnh suite xanh cả hai phía là regression-guard bình thường, không liệt kê.

Baseline khong do
- bash _acceptance/doi-gia-cung-can/probes/cong-tac.sh: bo qua baseline: tep _acceptance/doi-gia-cung-can/probes/cong-tac.sh co o cay dang kiem nhung chua co o merge-base 69343d2d66d685c92e9a5e7bc5d4bfacb950d0e0 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/doi-gia-cung-can/probes/ham-gom.sh: bo qua baseline: tep _acceptance/doi-gia-cung-can/probes/ham-gom.sh co o cay dang kiem nhung chua co o merge-base 69343d2d66d685c92e9a5e7bc5d4bfacb950d0e0 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/doi-gia-cung-can/probes/lich-su-gia.sh: bo qua baseline: tep _acceptance/doi-gia-cung-can/probes/lich-su-gia.sh co o cay dang kiem nhung chua co o merge-base 69343d2d66d685c92e9a5e7bc5d4bfacb950d0e0 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/doi-gia-cung-can/probes/lich-su-db.sh: bo qua baseline: tep _acceptance/doi-gia-cung-can/probes/lich-su-db.sh co o cay dang kiem nhung chua co o merge-base 69343d2d66d685c92e9a5e7bc5d4bfacb950d0e0 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/doi-gia-cung-can/probes/duong-noi.sh: bo qua baseline: tep _acceptance/doi-gia-cung-can/probes/duong-noi.sh co o cay dang kiem nhung chua co o merge-base 69343d2d66d685c92e9a5e7bc5d4bfacb950d0e0 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/doi-gia-cung-can/probes/chi-so.sh: bo qua baseline: tep _acceptance/doi-gia-cung-can/probes/chi-so.sh co o cay dang kiem nhung chua co o merge-base 69343d2d66d685c92e9a5e7bc5d4bfacb950d0e0 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/doi-gia-cung-can/probes/hai-luot.sh: bo qua baseline: tep _acceptance/doi-gia-cung-can/probes/hai-luot.sh co o cay dang kiem nhung chua co o merge-base 69343d2d66d685c92e9a5e7bc5d4bfacb950d0e0 — eval moi, chay tren code cu khong phan biet gi
- cd pipeline && node --test scripts/vocab.test.mjs scripts/doi-gia-reso.test.mjs: bo qua baseline: tep pipeline/scripts/doi-gia-reso.test.mjs co o cay dang kiem nhung chua co o merge-base 69343d2d66d685c92e9a5e7bc5d4bfacb950d0e0 — eval moi, chay tren code cu khong phan biet gi

## Judge

Không có judgment item nào ở vòng này: hội đồng judge không được đề xuất cho eval nào, nên không có phiếu bầu và không có ô human_override cần điền.

## Variance

none — mọi eval chạy một lần, xác định (runs 1), không có pass_rate hỗn hợp, không có eval flaky.

## Iterations

Round 3: bằng chứng vòng 3 bị REJECT dù mọi phép đo xanh, vì bốn điểm phép đo trong hợp đồng. Trả về triển khai (siết mã dạng tên toà chỉ gộp khi cùng tầng, siết bốn phép đo, mở vòng 4 theo lời Mạnh).
Round 4: mọi eval E1 đến E11 và tám lệnh suite xanh trên commit 79f7ddddb; verdict PENDING-JUDGMENT vì còn một lỗi trong hợp đồng ở AC-3 (nhánh toà + trục không đòi mọi bài ghi tầng) chờ người quyết ở Cổng 2.
