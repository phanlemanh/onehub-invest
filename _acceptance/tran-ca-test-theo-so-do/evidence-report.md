---
schema_version: 2
feature_slug: tran-ca-test-theo-so-do
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 585a453c0f23746a4244958a3a0cd88f78dc9d8d
human_signoff: Mạnh 2026-12-23
---

# Evidence Report: tran-ca-test-theo-so-do

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-tran-ca-test-theo-so-do-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/tran-ca-test-theo-so-do/rang/chay.sh
  verified_at: 2026-12-23T01:37:35Z
  output: |
    E1 xanh — năm ca 1.350 giây, AC-3 và AC-9 900 giây, đủ nguồn số đo; ba bản sao hỏng đỏ đúng chỗ

- eval: E2
  run_id: minted-tran-ca-test-theo-so-do-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/tran-ca-test-theo-so-do/rang/chay.sh
  verified_at: 2026-12-23T01:37:35Z
  output: |
    E2 xanh — bảy lượt con nhận 2.700 giây; trần ca 8.100, 8.100, 2.700 giây; ba bản sao hỏng đỏ đúng chỗ

- eval: E3
  run_id: minted-tran-ca-test-theo-so-do-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/tran-ca-test-theo-so-do/rang/chay.sh
  verified_at: 2026-12-23T01:37:35Z
  output: |
    E3 xanh — máy bận: trần mới xanh, trần cũ đỏ; treo thật: năm ca test-posts và ba ca KDM đỏ vì quá trần, 0 tiến trình còn lại; lỗi thật vẫn báo bằng câu cũ

- eval: E4
  run_id: minted-tran-ca-test-theo-so-do-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/tran-ca-test-theo-so-do/rang/chay.sh
  verified_at: 2026-12-23T01:37:35Z
  output: |
    E4 xanh — a4635e5ae..982b386bd: chỉ số trần, chú thích, khối báo quá trần; 6 bản hỏng đỏ đúng chỗ

- eval: E5
  run_id: minted-tran-ca-test-theo-so-do-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/tran-ca-test-theo-so-do/rang/chay.sh
  verified_at: 2026-12-23T01:37:35Z
  output: |
    E5 xanh — đủ ca, 0 đỏ, 0 bỏ qua; cao nhất lượt con «--thu» 2109 giây (78%), AC-8 973 giây (72%), AC-2 971 giây (72%)

### Lệnh suite (hồi quy)

Đầu ra được giữ lại của tám lệnh `suite-neu-doi` và lệnh DC-AC-1 chỉ có dòng «may-phu-xuat-xu: M5 phu».

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-tran-ca-test-theo-so-do-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-23T01:37:35Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-tran-ca-test-theo-so-do-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-23T01:37:35Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-tran-ca-test-theo-so-do-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-23T01:37:35Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-tran-ca-test-theo-so-do-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-23T01:37:35Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-tran-ca-test-theo-so-do-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-23T01:37:35Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: r1-l11-1-20261223013735
  exit_code: 0
  verified_at: 2026-12-23T01:37:35Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-tran-ca-test-theo-so-do-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-23T01:37:35Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-tran-ca-test-theo-so-do-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-23T01:37:35Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-tran-ca-test-theo-so-do-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-23T01:37:35Z

## Known limits

- AC-5 chạy trên M5 nên không chứng minh cảnh Mac mini bận; cảnh ấy chỉ được kiểm trên bản sao rút ngắn ở AC-3 (hợp đồng, mục Notes).
- E5 đọc đầu ra đã lưu của hai lượt thật trên M5 (`evidence/m5-pipeline-that.txt`, `evidence/m5-kdm.txt`, chạy 2026-12-23T00:08:32Z đến 01:33:41Z); phép đo không tự chạy lại hai lượt ấy.

## Ngoài hợp đồng

Có 8 phát hiện nằm ngoài phạm vi đã duyệt, chưa qua bác bỏ đối kháng, chờ người quyết ở Cổng Bằng chứng. Chi tiết ở `review-findings.md`.

## Analyst

none — không eval nào xanh trên cả nhánh lẫn baseline. Baseline không đo được cho cả năm eval, nên khả năng phân biệt với code cũ chưa được chứng minh bằng lượt A/B; chiều đỏ của từng phép đo dựa vào các bản hỏng nêu trong đầu ra.

Baseline khong do

- bash _acceptance/tran-ca-test-theo-so-do/rang/chay.sh E1: bo qua baseline: tep _acceptance/tran-ca-test-theo-so-do/rang/chay.sh co o cay dang kiem nhung chua co o merge-base a4635e5aed4544d02be5271eef034d7188536cc0 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/tran-ca-test-theo-so-do/rang/chay.sh E2: bo qua baseline: tep _acceptance/tran-ca-test-theo-so-do/rang/chay.sh co o cay dang kiem nhung chua co o merge-base a4635e5aed4544d02be5271eef034d7188536cc0 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/tran-ca-test-theo-so-do/rang/chay.sh E3: bo qua baseline: tep _acceptance/tran-ca-test-theo-so-do/rang/chay.sh co o cay dang kiem nhung chua co o merge-base a4635e5aed4544d02be5271eef034d7188536cc0 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/tran-ca-test-theo-so-do/rang/chay.sh E4: bo qua baseline: tep _acceptance/tran-ca-test-theo-so-do/rang/chay.sh co o cay dang kiem nhung chua co o merge-base a4635e5aed4544d02be5271eef034d7188536cc0 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/tran-ca-test-theo-so-do/rang/chay.sh E5: bo qua baseline: tep _acceptance/tran-ca-test-theo-so-do/rang/chay.sh co o cay dang kiem nhung chua co o merge-base a4635e5aed4544d02be5271eef034d7188536cc0 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval đều chạy một lượt, không có eval ngẫu nhiên.

## Iterations

Round 1: E1–E5 đều đạt, các lệnh suite đều đạt. Mốc `verified_at` lấy theo dấu giờ trong run_id của lượt `pipeline_that`; giờ riêng của từng lệnh không ghi được.
