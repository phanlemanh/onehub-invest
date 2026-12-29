---
schema_version: 2
feature_slug: s01-quet-them-giua-tuan
verdict: REJECT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 2f71248abeb822eb2fb7624df77155ff8cc3cceb
human_signoff:
---

# Evidence Report: s01-quet-them-giua-tuan

Vòng 1 bị bác (REJECT). Cả sáu eval E1–E6 đều đạt, nên `failed_evals` để trống. Lý do bác nằm ở một lệnh suite hồi quy không gắn eval nào: `node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'` đỏ, với 590 ca, 588 đạt, 1 hỏng, 1 bỏ qua.

Ca hỏng là «chưa nối được: nhận cổng đóng và tên miền không có; đứt sau khi gửi hay quá giờ thì không», trong `agent/tests/goi-model.test.ts`, assert ở dòng 78. Dòng này hỏi tên miền `khong-co.invalid` có được coi là «chưa nối được» hay không: chờ `true`, nhận `false`. Phỏng đoán là việc phân giải tên miền trên máy chấm gây ra lỗi này; phỏng đoán chưa được kiểm, và ca này chưa được chạy lại trên cây gốc để biết lỗi có sẵn từ trước hay không.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-4 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-s01-quet-them-giua-tuan-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: scripts/s01-giua-tuan.test.mjs
  verified_at: 2026-12-29T15:40:18Z
  output: |
    node --test --test-name-pattern=ZC42-AC-1 scripts/s01-giua-tuan.test.mjs
    ℹ duration_ms 8662.740625

- eval: E2
  run_id: minted-s01-quet-them-giua-tuan-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: scripts/s01-giua-tuan.test.mjs
  verified_at: 2026-12-29T15:40:18Z
  output: |
    node --test --test-name-pattern=ZC42-AC-2 scripts/s01-giua-tuan.test.mjs
    ℹ duration_ms 16063.08825

- eval: E3
  run_id: minted-s01-quet-them-giua-tuan-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: scripts/s01-giua-tuan.test.mjs
  verified_at: 2026-12-29T15:40:18Z
  output: |
    node --test --test-name-pattern=ZC42-AC-3 scripts/s01-giua-tuan.test.mjs
    ℹ duration_ms 13659.089583

- eval: E4
  run_id: minted-s01-quet-them-giua-tuan-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: scripts/s01-giua-tuan.test.mjs
  verified_at: 2026-12-29T15:40:18Z
  output: |
    node --test --test-name-pattern=ZC42-AC-4 scripts/s01-giua-tuan.test.mjs
    ℹ duration_ms 200.72

- eval: E5
  run_id: minted-s01-quet-them-giua-tuan-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: scripts/in-gio-tung-buoc.test.mjs
  verified_at: 2026-12-29T15:40:18Z
  output: |
    node --test scripts/in-gio-tung-buoc.test.mjs && node --test pipeline/scripts/cong-tac-that-v2.test.mjs pipeline/scripts/so-luot-chay-moi-job-thuan.test.mjs && node --test --test-name-pattern=ZC42-AC-5 scripts/s01-giua-tuan.test.mjs
    ℹ duration_ms 64380.922583

- eval: E6
  run_id: minted-s01-quet-them-giua-tuan-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-29T15:40:18Z
  output: |
    bash db/db-thu.sh oneinvest_suite_zc42 --chay-trong node --test --test-concurrency=1 scripts/chuan-dau-ra.test.mjs
    may-phu-xuat-xu: M5-2 phu-2

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-s01-quet-them-giua-tuan-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 1
  verified_at: 2026-12-29T15:40:18Z
  output: |
    ℹ tests 590
    ℹ pass 588
    ℹ fail 1
    ℹ skipped 1
    test at tests/goi-model.test.ts:1:3869
    ✖ chưa nối được: nhận cổng đóng và tên miền không có; đứt sau khi gửi hay quá giờ thì không (5014.661791ms)
      AssertionError [ERR_ASSERTION]: false !== true (agent/tests/goi-model.test.ts:78:12)
    may-phu-xuat-xu: M5-2 phu-2

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-s01-quet-them-giua-tuan-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-29T15:40:18Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-s01-quet-them-giua-tuan-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-29T15:40:18Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-s01-quet-them-giua-tuan-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-29T15:40:18Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-s01-quet-them-giua-tuan-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-29T15:40:18Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: r1-l12-1-20261229154018
  exit_code: 0
  verified_at: 2026-12-29T15:40:18Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-s01-quet-them-giua-tuan-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-29T15:40:18Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-s01-quet-them-giua-tuan-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-29T15:40:18Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-s01-quet-them-giua-tuan-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-29T15:40:18Z

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round truoc — baseline khong do lai round nay

Baseline khong do: round này không đo, nên mọi khối eval ghi `n-a`. Không có eval nào được liệt kê là không phân biệt (danh sách trống). Danh sách trống không có nghĩa là các eval đã được chứng minh đỏ trên cây gốc.

## Variance

none — không eval nào chạy nhiều lần cho kết quả lẫn lộn.

## Iterations

Round 1: E1–E6 đạt; lệnh suite `agent` đỏ một ca (`agent/tests/goi-model.test.ts`, dòng 78), không gắn eval nào. Verdict REJECT, trả về khâu thi công.
