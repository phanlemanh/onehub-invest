---
schema_version: 2
feature_slug: nhip-song-db-khong-ghi-cay-kho
verdict: BLOCKED
failed_evals: []
reason: "Lenh `node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'` chay qua 30 phut chua xong, chua co dong __EXIT. Lenh da duoc tool chuyen sang nen (ID bba3rj4da), khong bi cong cu giet; output file /private/tmp/claude-503/-Users-manhphan-dev-onehub-invest--claude-worktrees-zc29-job-step-gio/8dff63a4-d157-4a3d-8843-118b85a80e88/tasks/bba3rj4da.output van chua co dong __EXIT. Khong tim thay khai bao long_running cho eval pipeline_that trong _acceptance/nhip-song-db-khong-ghi-cay-kho/evals.yaml (mac dinh 30 phut). Can khai long_running cho eval trong evals.yaml, hoac kiem tien trinh nen bba3rj4da truoc khi ket luan."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 4cdc107cd3af65a37140c4858a390f8eb44973c6
human_signoff:
---

# Evidence Report: nhip-song-db-khong-ghi-cay-kho

Round 2. Bốn eval của hợp đồng (E1–E4) đều xanh. Verdict BLOCKED vì lệnh suite `pipeline_that` chưa ra mã thoát sau hơn 30 phút, và lệnh suite `app_ui` đỏ một ca hết giờ (không gắn eval nào).

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-3 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-20T16:41:58Z
  output: |
    ĐẠT AC-1

- eval: E2
  run_id: r2-l2-1-20261220164158
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-20T16:41:58Z
  output: |
    ĐẠT AC-2

- eval: E3
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-20T16:41:58Z
  output: |
    10 / 10 xanh

- eval: E4
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-E4-r2
  exit_code: 0
  baseline: green
  verifier: pipeline/lib/ai-calls.test.mjs
  verified_at: 2026-12-20T16:41:58Z
  output: |
    node --test pipeline/lib/ai-calls.test.mjs xanh (9/9 theo expected)

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-20T16:41:58Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-20T16:41:58Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 1
  verified_at: 2026-12-20T16:41:58Z
  note: 1612 ca, 1586 pass, 0 fail, 1 cancelled (ca SL1-AC-8 trong tests/s03-len-cong.test.tsx hết giờ sau 120 giây), 25 skipped. Lệnh này không gắn eval nào.

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-20T16:41:58Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-20T16:41:58Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-test_that-r2
  exit_code: không có (lệnh chưa xong sau hơn 30 phút, chuyển sang nền ID bba3rj4da)
  verified_at: 2026-12-20T16:41:58Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-20T16:41:58Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-20T16:41:58Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2026-12-20T16:41:58Z

## Known limits

## Ngoài hợp đồng

## Analyst

Eval không phân biệt (xanh cả trên HEAD lẫn baseline):
- node --test pipeline/lib/ai-calls.test.mjs (E4)

Baseline không đo:
- bash db/db-thu.sh oneinvest_suite_ht68 --chay bash _acceptance/nhip-song-db-khong-ghi-cay-kho/rang/khong-ghi-cay.sh: bo qua baseline: tep _acceptance/nhip-song-db-khong-ghi-cay-kho/rang/khong-ghi-cay.sh co o cay dang kiem nhung chua co o merge-base 94f2948783a0ba747c49ccac12808437ea566b38 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_ht68 --chay bash _acceptance/nhip-song-db-khong-ghi-cay-kho/rang/doi-chung.sh: bo qua baseline: tep _acceptance/nhip-song-db-khong-ghi-cay-kho/rang/doi-chung.sh co o cay dang kiem nhung chua co o merge-base 94f2948783a0ba747c49ccac12808437ea566b38 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_ht68 --chay bash _acceptance/nhip-song-db-khong-ghi-cay-kho/rang/song-song.sh 10: bo qua baseline: tep _acceptance/nhip-song-db-khong-ghi-cay-kho/rang/song-song.sh co o cay dang kiem nhung chua co o merge-base 94f2948783a0ba747c49ccac12808437ea566b38 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: E3 đạt 8/10 (chập chờn aiCalls có từ VH2) — REJECT, trả về implementation (commit 4cdc107cd).
Round 2: E1–E4 xanh; BLOCKED vì suite pipeline_that chưa xong sau hơn 30 phút (cần khai long_running hoặc kiểm tiến trình nền bba3rj4da); suite app_ui có một ca hết giờ không gắn eval.
