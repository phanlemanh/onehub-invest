---
schema_version: 2
feature_slug: bo-lich-s16-khoi-canh-bao
verdict: BLOCKED
failed_evals: []
reason: "node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that' — lenh dai CHUA XONG — tac tu dung cho o __CHUA_XONG, chua co dong __EXIT="
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 27f01cf128a3ff7d040668120eabebc898beee9b
human_signoff:
---

# Evidence Report: bo-lich-s16-khoi-canh-bao

Bốn eval của hợp đồng đều đạt. Vòng này vẫn BLOCKED vì lệnh suite `pipeline_that` chưa chạy xong, nên chưa có kết quả đạt hay trượt cho lệnh đó. Việc cần làm là chạy lại lệnh ấy tới khi xong.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-bo-lich-s16-khoi-canh-bao-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bo-lich-s16-khoi-canh-bao/rang/ca.sh
  verified_at: 2026-12-27T01:00:48Z
  output: |
    ĐẠT bang

    __EXIT=0

- eval: E2
  run_id: minted-bo-lich-s16-khoi-canh-bao-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bo-lich-s16-khoi-canh-bao/rang/may-thu.sh
  verified_at: 2026-12-27T01:00:48Z
  output: |
    ĐẠT may-thu

    __EXIT=0

- eval: E3
  run_id: minted-bo-lich-s16-khoi-canh-bao-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bo-lich-s16-khoi-canh-bao/rang/ca.sh
  verified_at: 2026-12-27T01:00:48Z
  output: |
    ĐẠT bat-lai

    __EXIT=0

- eval: E4
  run_id: minted-bo-lich-s16-khoi-canh-bao-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bo-lich-s16-khoi-canh-bao/rang/pham-vi.sh
  verified_at: 2026-12-27T01:00:48Z
  output: |
    ĐẠT pham-vi

    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-bo-lich-s16-khoi-canh-bao-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-27T01:00:48Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-bo-lich-s16-khoi-canh-bao-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-27T01:00:48Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-bo-lich-s16-khoi-canh-bao-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-27T01:00:48Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-bo-lich-s16-khoi-canh-bao-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-27T01:00:48Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-bo-lich-s16-khoi-canh-bao-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-27T01:00:48Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: r1-l10-1-20261227010048
  trạng thái: BLOCKED — chưa xong, chưa có mã thoát
  verified_at: 2026-12-27T01:00:48Z
  output: |
    chay-that: vai may-phat-trien — bỏ qua 1 ca chỉ máy thu
    chay-that: tối đa 3 thợ — vai may-phat-trien, DB lượt oneinvest_suite_pipeline_that_70811
    chay-that: thợ 2 sẵn sàng trên oneinvest_suite_pipeline_that_p2_71349
    chay-that: bớt thợ — cụm đã có 4 DB pipeline_that đang sống (trần 4); chạy với 2 thợ

    __CHUA_XONG

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-bo-lich-s16-khoi-canh-bao-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-27T01:00:48Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-bo-lich-s16-khoi-canh-bao-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-27T01:00:48Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-bo-lich-s16-khoi-canh-bao-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-27T01:00:48Z

## Known limits

## Ngoài hợp đồng

Có 3 mục ngoài hợp đồng (mức thấp) chờ người quyết, chi tiết ở review-findings.md.

## Analyst

none — không eval nào được ghi là xanh ở cả hai phía. Baseline của E1–E4 không đo (n-a), nên vòng này chưa chứng được bằng so sánh A/B rằng các eval phân biệt được code cũ với code mới.

### Baseline khong do

- bash _acceptance/bo-lich-s16-khoi-canh-bao/rang/ca.sh bang: bo qua baseline: tep _acceptance/bo-lich-s16-khoi-canh-bao/rang/ca.sh co o cay dang kiem nhung chua co o merge-base 56a1c7958199e4345d1198a6449b819466f4817c — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bo-lich-s16-khoi-canh-bao/rang/may-thu.sh: bo qua baseline: tep _acceptance/bo-lich-s16-khoi-canh-bao/rang/may-thu.sh co o cay dang kiem nhung chua co o merge-base 56a1c7958199e4345d1198a6449b819466f4817c — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bo-lich-s16-khoi-canh-bao/rang/ca.sh bat-lai: bo qua baseline: tep _acceptance/bo-lich-s16-khoi-canh-bao/rang/ca.sh co o cay dang kiem nhung chua co o merge-base 56a1c7958199e4345d1198a6449b819466f4817c — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bo-lich-s16-khoi-canh-bao/rang/pham-vi.sh: bo qua baseline: tep _acceptance/bo-lich-s16-khoi-canh-bao/rang/pham-vi.sh co o cay dang kiem nhung chua co o merge-base 56a1c7958199e4345d1198a6449b819466f4817c — eval moi, chay tren code cu khong phan biet gi

## Variance

none — không eval nào chạy nhiều lần.

## Iterations

Round 1: BLOCKED — E1–E4 đạt; lệnh suite `pipeline_that` chưa xong khi tác tử dừng chờ. Cần chạy lại lệnh này tới khi xong.

Ghi chú về giờ: `verified_at` lấy từ dấu giờ trong run_id của lượt `pipeline_that` (20261227010048, không ghi múi giờ), dùng chung cho cả vòng; giờ riêng của từng lệnh không ghi được.
