---
schema_version: 2
feature_slug: nhip-song-db-khong-ghi-cay-kho
verdict: BLOCKED
failed_evals: []
reason: "Lệnh suite pipeline_that (node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that') vượt thời lượng khai (long_running): lệnh chờ trả __QUA_HAN, chưa có dòng __EXIT. Không phải lỗi mã; cần chạy lại với thời hạn dài hơn. Lệnh app_ui cũng đỏ nhưng không gắn eval nào (hai ca quá 120 giây ở app/tests)."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: f02bfdef2a21439465f791c5056389c4896947a0
human_signoff:
---

# Evidence Report: nhip-song-db-khong-ghi-cay-kho

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS (mang từ vòng 2) |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-E1-r2
  exit_code: 0
  carried_from_round: 2
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-20T16:41:58Z
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval

- eval: E2
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-E2-r3
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-20T19:11:04Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E3
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-E3-r3
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-20T19:11:04Z
  output: |
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E4
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-E4-r3
  exit_code: 0
  baseline: n-a
  verifier: pipeline/lib/ai-calls.test.mjs
  verified_at: 2026-12-20T19:11:04Z
  output: |
    ℹ duration_ms 50.943041
    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 0
  verified_at: 2026-12-20T19:11:04Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-lint-r3
  exit_code: 0
  verified_at: 2026-12-20T19:11:04Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r3
  exit_code: 1
  verified_at: 2026-12-20T19:11:04Z
  note: lệnh này không gắn eval nào. Hai ca quá 120 giây ở app/tests/s03-len-cong.test.tsx (SL1-AC-8) và app/tests/ty-le-listing-gop.test.tsx (TL-AC-2/3/4/5), ca TL-AC-6 đỏ theo vì phụ thuộc ca trước. Không chạm paths của tính năng; cần người xem có phải do máy phụ chậm hay không.

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-test_a-r3
  exit_code: 0
  verified_at: 2026-12-20T19:11:04Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-test_b-r3
  exit_code: 0
  verified_at: 2026-12-20T19:11:04Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-test_that-r3
  exit_code: 1
  verified_at: 2026-12-20T19:11:04Z
  note: BLOCKED, không phải đỏ mã. Lệnh vượt thời lượng khai (long_running), trả __QUA_HAN, chưa có dòng __EXIT. Đuôi đầu ra ghi máy phụ không gửi báo cáo dừng (ssh thoát 255).

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-12-20T19:11:04Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2026-12-20T19:11:04Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r3
  exit_code: 0
  verified_at: 2026-12-20T19:11:04Z

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round 3 — baseline khong do lai round nay (evals.yaml khong doi tu lan baseline cuoi). Field baseline cua tung eval ghi n-a.

Eval không phân biệt (xanh cả trên HEAD lẫn baseline, chứng minh harness chứ không phải tính năng): E4 (node --test pipeline/lib/ai-calls.test.mjs). Nên viết lại để assert hành vi mới, hoặc xác nhận đây là regression-guard có chủ ý.

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: không có số liệu trong payload của round này.
Round 2: theo nhật ký commit, BLOCKED hạ tầng (E1 đến E4 xanh, suite pipeline_that quá 30 phút); E1 xanh ở round này được mang sang.
Round 3: E2, E3, E4 xanh; suite pipeline_that vượt thời lượng khai nên BLOCKED; suite app_ui có hai ca quá 120 giây, không gắn eval. Cần chạy lại pipeline_that với thời hạn dài hơn.
