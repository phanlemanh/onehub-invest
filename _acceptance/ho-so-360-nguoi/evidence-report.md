---
schema_version: 2
feature_slug: ho-so-360-nguoi
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 27bc230f461143834a21a3e56a8d99f67aa93efe
human_signoff: Mạnh 2026-12-18
---

# Evidence Report: ho-so-360-nguoi

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | test | PASS |
| E8 | AC-8 | test | PASS |
| E9 | AC-9 | script | PASS (carry-forward round 2) |
| E10 | AC-9 | ui-check | PASS (carry-forward round 2) |
| E11 | AC-9 | script | PASS (carry-forward round 2) |
| E12 | AC-9 | script | PASS (carry-forward round 2) |
| E14 | AC-3 | script | PASS (carry-forward round 2) |
| E13 | AC-4 | test | PASS (carry-forward round 2) |

## Evidence

- eval: E1
  run_id: minted-ho-so-360-nguoi-E1-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ho_so_360
  verified_at: 2026-12-18T05:10:58Z
  output: |
    cd app && bash ../db/db-thu.sh oneinvest_suite_ng2 --chay node --import tsx --test --test-concurrency=1 tests/ho-so-360-nguoi.test.tsx
    ℹ duration_ms 1989.375083

- eval: E2
  run_id: minted-ho-so-360-nguoi-E2-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ho_so_360
  verified_at: 2026-12-18T05:10:58Z
  output: |
    cùng lệnh với E1 (một lượt chạy phủ E1–E8)
    ℹ duration_ms 1989.375083

- eval: E3
  run_id: minted-ho-so-360-nguoi-E3-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ho_so_360
  verified_at: 2026-12-18T05:10:58Z
  output: |
    cùng lệnh với E1
    ℹ duration_ms 1989.375083

- eval: E4
  run_id: minted-ho-so-360-nguoi-E4-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ho_so_360
  verified_at: 2026-12-18T05:10:58Z
  output: |
    cùng lệnh với E1
    ℹ duration_ms 1989.375083

- eval: E5
  run_id: minted-ho-so-360-nguoi-E5-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ho_so_360
  verified_at: 2026-12-18T05:10:58Z
  output: |
    cùng lệnh với E1
    ℹ duration_ms 1989.375083

- eval: E6
  run_id: minted-ho-so-360-nguoi-E6-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ho_so_360
  verified_at: 2026-12-18T05:10:58Z
  output: |
    cùng lệnh với E1
    ℹ duration_ms 1989.375083

- eval: E7
  run_id: minted-ho-so-360-nguoi-E7-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ho_so_360
  verified_at: 2026-12-18T05:10:58Z
  output: |
    cùng lệnh với E1
    ℹ duration_ms 1989.375083

- eval: E8
  run_id: minted-ho-so-360-nguoi-E8-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ho_so_360
  verified_at: 2026-12-18T05:10:58Z
  output: |
    cùng lệnh với E1
    ℹ duration_ms 1989.375083

- eval: E9
  run_id: minted-ho-so-360-nguoi-E9-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.hs360_that
  verified_at: 2026-12-18T03:31:21Z
  carried_from_round: 2
  # carry-forward tu round 2 — delta khong cham paths cua eval

- eval: E10
  run_id: e10-verify-20261218T043000Z
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.ui_check
  verified_at: 2026-12-18T03:31:21Z
  carried_from_round: 2
  # carry-forward tu round 2 — delta khong cham paths cua eval
  screenshot: evidence/E10-step1.png
  observed: |
    Step1 (S03 sáng 1280): đủ lưới Số hoạt động (367 / 305 / 24 / 355 / 12 / 1 / 1 / 8/13), bản đồ vùng hoạt động với bảng phường và dự án, thẻ Liên hệ (tên, nguồn, nhãn «Có thể là môi giới · suy luận», số <SĐT che> «trên tin», tài khoản, điểm tiềm năng), Chân dung, Danh sách tin (không cột khoá tin). Step2 (S06 sáng): 11.435 tin; «Số dự án: chưa biết»; thẻ Liên hệ «Số điện thoại: chưa biết»; Chân dung «Dự án chính: chưa biết»; bảng phường; «Chưa có tin đang rao nào gắn được dự án.». Step3 (tối): trang tối, chữ sáng trên nền tối đọc rõ, 7 vùng; bấm tin đầu dẫn tới /ops/deals/offer_<che-ma-tin> mở được. Step4 (390 px, S05): cột đơn, 7 vùng xếp dọc, «Số dự án chưa biết», «Số điện thoại chưa biết», bảng tin cuộn trong khung riêng; scrollWidth=clientWidth=390. Step5 (viewer): Tên chính, Tên khác, Số điện thoại, Tài khoản đều «Ẩn với vai Người xem», số đếm hiện nguyên. Frame xác minh phụ: số và tên «Ẩn với vai Người xem», số đếm 253 / 197 / 253 / 8 phường vẫn hiện.
  network_observed: clean

- eval: E11
  run_id: design-gate-7840c6f581
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.hs360_gate
  verified_at: 2026-12-18T03:31:21Z
  carried_from_round: 2
  # carry-forward tu round 2 — delta khong cham paths cua eval

- eval: E12
  run_id: minted-ho-so-360-nguoi-E12-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.floor
  verified_at: 2026-12-18T03:31:21Z
  carried_from_round: 2
  # carry-forward tu round 2 — delta khong cham paths cua eval

- eval: E14
  run_id: minted-ho-so-360-nguoi-E14-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.hs360_that
  verified_at: 2026-12-18T03:31:21Z
  carried_from_round: 2
  # carry-forward tu round 2 — delta khong cham paths cua eval

- eval: E13
  run_id: minted-ho-so-360-nguoi-E13-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.danh_ba_ops
  verified_at: 2026-12-18T03:31:21Z
  carried_from_round: 2
  # carry-forward tu round 2 — delta khong cham paths cua eval

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-ho-so-360-nguoi-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 0
  verified_at: 2026-12-18T05:10:58Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-ho-so-360-nguoi-SUITE-lint-r3
  exit_code: 0
  verified_at: 2026-12-18T05:10:58Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-ho-so-360-nguoi-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r3
  exit_code: 0
  verified_at: 2026-12-18T05:10:58Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-ho-so-360-nguoi-SUITE-test_a-r3
  exit_code: 0
  verified_at: 2026-12-18T05:10:58Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-ho-so-360-nguoi-SUITE-test_b-r3
  exit_code: 0
  verified_at: 2026-12-18T05:10:58Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-ho-so-360-nguoi-SUITE-test_that-r3
  exit_code: 0
  verified_at: 2026-12-18T05:10:58Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-ho-so-360-nguoi-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-12-18T05:10:58Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-ho-so-360-nguoi-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2026-12-18T05:10:58Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-ho-so-360-nguoi-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r3
  exit_code: 0
  verified_at: 2026-12-18T05:10:58Z

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round 1 — baseline khong do lai round nay. Baseline của mọi eval ghi n-a.

Eval không phân biệt (green trên cả HEAD lẫn baseline): E12 (sàn thiết kế bậc M1, lệnh design-floor-s4.mjs). Đây là regression-guard có chủ ý: nó chứng minh không có hex thô mới, không khẳng định hành vi mới của tính năng.

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: baseline đo một lần cho bộ eval; evals.yaml không đổi từ đó.
Round 2: E9, E10, E11, E12, E13, E14 chạy và có bằng chứng (verified_at 2026-12-18T03:31:21Z).
Round 3: E1–E8 chạy lại, E9–E14 mang từ round 2 (delta không chạm paths của chúng); chín lệnh suite xanh.
