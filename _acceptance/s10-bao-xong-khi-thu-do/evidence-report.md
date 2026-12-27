---
schema_version: 2
feature_slug: s10-bao-xong-khi-thu-do
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 09db1ff36facfc00b00630633e936749a1bd4271
human_signoff:
---

# Evidence Report: s10-bao-xong-khi-thu-do

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-1 | script | PASS |
| E3 | AC-2 | script | PASS |
| E4 | AC-3 | script | PASS |

## Evidence

Phần `output` chép đúng đoạn cuối mà bước chạy giữ lại. Đoạn của E1 không chứa dòng đếm ca hỏng hay ca bỏ qua, đoạn của E2 không chứa dòng «ZC39-AC-1 đạt»; hai eval này đạt theo mã thoát của lệnh.

- eval: E1
  run_id: minted-s10-bao-xong-khi-thu-do-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.collector
  verified_at: 2026-12-27T10:37:50Z
  output: |
    ℹ duration_ms 176296.935875

    __EXIT=0

- eval: E2
  run_id: minted-s10-bao-xong-khi-thu-do-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-27T10:37:50Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E3
  run_id: minted-s10-bao-xong-khi-thu-do-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/s10-bao-xong-khi-thu-do/probes/lich.mjs
  verified_at: 2026-12-27T10:37:50Z
  output: |
    ZC39-AC-2 đạt: 8 ca

    __EXIT=0

- eval: E4
  run_id: minted-s10-bao-xong-khi-thu-do-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/s10-bao-xong-khi-thu-do/probes/pham-vi.sh
  verified_at: 2026-12-27T10:37:50Z
  output: |
    ZC39-AC-3 đạt: đúng 2 tệp mã; script trình duyệt không đổi ký tự nào

    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-s10-bao-xong-khi-thu-do-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-27T10:37:50Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-s10-bao-xong-khi-thu-do-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-27T10:37:50Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-s10-bao-xong-khi-thu-do-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-27T10:37:50Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-s10-bao-xong-khi-thu-do-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-27T10:37:50Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-s10-bao-xong-khi-thu-do-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-27T10:37:50Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-s10-bao-xong-khi-thu-do-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-27T10:37:50Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-s10-bao-xong-khi-thu-do-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-27T10:37:50Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-s10-bao-xong-khi-thu-do-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-27T10:37:50Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-s10-bao-xong-khi-thu-do-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-27T10:37:50Z

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round truoc — baseline khong do lai round nay

Danh sách eval không phân biệt: không có mục nào được nêu. Round này không đo baseline, nên mọi khối eval ghi `baseline: n-a` và báo cáo không khẳng định thêm về khả năng phân biệt của từng eval so với mã cũ.

## Variance

none — không eval nào chạy nhiều lần cho tỉ lệ đạt lẫn lộn.

## Iterations

Round 1: E1, E2, E3, E4 đạt; các lệnh suite đạt; không eval nào hỏng.

Ghi chú của phiên điều phối sau lượt chấm: dòng `verifier:` của E1 do phiên điền (bộ sinh ghi «không có nguồn» vì lệnh E1 trỏ tệp đã dựng trong `collector/dist`). Lệnh thật là hai tệp test nêu ở `cmd` của E1 trong run-log, chạy bằng bộ chạy test của collector: 32 ca, 32 đạt, 0 bỏ qua.
