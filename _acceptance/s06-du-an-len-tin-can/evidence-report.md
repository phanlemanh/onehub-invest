---
schema_version: 2
feature_slug: s06-du-an-len-tin-can
verdict: BLOCKED
failed_evals: []
reason: "Lệnh suite pipeline_that (node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that', cwd .claude/worktrees/ds2-cham) được chuyển sang nền lúc 10:09 +07 sau trần thời gian 600s của công cụ, vẫn chạy tới 11:25 +07 (khoảng 76 phút) mà chưa in dòng kết thúc. Không phải công cụ giết (killedByTool=false). Các eval pipeline_that trong _acceptance/*/evals.yaml khai long_running 75 (audit-p1-resilience, bai-anh-thanh-tin-s03 E13) hoặc 90 (bac-b1, bang-noi-ma-du-an, bi-danh-toa-con-thieu); chưa xác định eval nào thuộc lệnh này nên không đối chiếu được trần cụ thể. Không chạy lại, không đoán PASS hay FAIL. Cần chạy lại khi trần đã khai rõ cho eval tương ứng."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: e0ba95242f4853dba73aed3f38aaf2cd677e6745
human_signoff:
---

# Evidence Report: s06-du-an-len-tin-can

Round 2. Nội dung thay trọn round cũ; lịch sử round ở mục Iterations.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E8 | AC-8 | script | PASS |

không chạy theo hồ sơ: E7

## Evidence

- eval: E1
  run_id: minted-s06-du-an-len-tin-can-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ds2_can
  verified_at: 2026-12-18T01:27:41Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_ds2 --chay-trong node --test --test-concurrency=1 pipeline/tests/du-an-can.itest.mjs
    ℹ duration_ms 4158.926584
    __EXIT=0

- eval: E2
  run_id: minted-s06-du-an-len-tin-can-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ds2_can
  verified_at: 2026-12-18T01:27:41Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_ds2 --chay-trong node --test --test-concurrency=1 pipeline/tests/du-an-can.itest.mjs
    ℹ duration_ms 4158.926584
    __EXIT=0

- eval: E3
  run_id: minted-s06-du-an-len-tin-can-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ds2_can
  verified_at: 2026-12-18T01:27:41Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_ds2 --chay-trong node --test --test-concurrency=1 pipeline/tests/du-an-can.itest.mjs
    ℹ duration_ms 4158.926584
    __EXIT=0

- eval: E4
  run_id: minted-s06-du-an-len-tin-can-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ds2_ranh_gioi
  verified_at: 2026-12-18T01:27:41Z
  output: |
    cmd: node pipeline/scripts/du-an-can-ranh-gioi.mjs && { node pipeline/scripts/du-an-can-ranh-gioi.mjs --doi-chung; test $? -eq 1; }
    du-an-can-ranh-gioi --doi-chung: 4/4 bản phá đỏ đúng luật, bản thật xanh
    __EXIT=0

- eval: E5
  run_id: minted-s06-du-an-len-tin-can-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ds2_kho
  verified_at: 2026-12-18T01:27:41Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_ds2_do && node pipeline/scripts/do-du-an-can.mjs (DB thử oneinvest_ds2_do)
    do-du-an-can: khớp — mốc, bật, hai lượt, hoàn tác
    __EXIT=0
  ghi_chu: |
    Ghi chú M5: bản chép M5 là 13/12; E5 có thể khác số máy thu 18/12 (12.064 căn, 89 xung đột, 18.816/58.068 tin) vì bản chép cũ hơn; số thật theo dòng tay-r3-E5-20261218T012332Z.

- eval: E6
  run_id: minted-s06-du-an-len-tin-can-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ds2_can
  verified_at: 2026-12-18T01:27:41Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_ds2 --chay-trong node --test --test-concurrency=1 pipeline/tests/du-an-can.itest.mjs
    ℹ duration_ms 4158.926584
    __EXIT=0

- eval: E8
  run_id: minted-s06-du-an-len-tin-can-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ds2_can
  verified_at: 2026-12-18T01:27:41Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_ds2 --chay-trong node --test --test-concurrency=1 pipeline/tests/du-an-can.itest.mjs
    ℹ duration_ms 4158.926584
    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-s06-du-an-len-tin-can-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-18T01:27:41Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-s06-du-an-len-tin-can-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-18T01:27:41Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-s06-du-an-len-tin-can-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-18T01:27:41Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-s06-du-an-len-tin-can-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-18T01:27:41Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-s06-du-an-len-tin-can-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-18T01:27:41Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-s06-du-an-len-tin-can-SUITE-test_that-r2
  ket_qua: chưa có kết quả — lệnh chạy nền tới 11:25 +07 (task b37eppebo), tệp đầu ra còn rỗng, chưa có dòng kết thúc. Không phải công cụ giết. Không đoán PASS hay FAIL; xem reason ở frontmatter.

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-s06-du-an-len-tin-can-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-18T01:27:41Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-s06-du-an-len-tin-can-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-18T01:27:41Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-s06-du-an-len-tin-can-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2026-12-18T01:27:41Z

## Known limits

## Ngoài hợp đồng

## Analyst

carried từ round 1 — baseline không đo lại round này (evals.yaml không đổi từ lần baseline cuối).

Eval không phân biệt (xanh cả HEAD lẫn baseline): none. Lệnh suite xanh cả hai phía là regression-guard bình thường, không liệt kê.

## Variance

none — mọi eval đều deterministic, không eval nào có runs lớn hơn 1.

## Iterations

Round 1: baseline đã đo; chi tiết nằm ở bản round cũ.
Round 2: BLOCKED — bảy eval máy xanh, E7 không chạy theo hồ sơ; lệnh suite pipeline_that chưa có kết quả sau khoảng 76 phút chạy nền (không phải công cụ giết). Cần chạy lại với trần dài hơn, không phải sửa mã.
