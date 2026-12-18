---
schema_version: 2
feature_slug: ho-so-360-nguoi
verdict: REJECT
failed_evals: ["E1","E2","E3","E4","E5","E6","E7","E8"]
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 347c722979a96e3b84dd460bde5b41dc62073e34
human_signoff:
---

# Evidence Report: ho-so-360-nguoi (round 2)

Verdict REJECT. Cả tám eval E1–E8 dùng chung một lệnh `tests/ho-so-360-nguoi.test.tsx` và lệnh này thoát khác 0, nên cả tám bị tính là hỏng. Trong đầu ra, tám ca con xanh, chỉ một ca con đỏ: HS-AC-1 (thuộc E1). Nguyên nhân: neo của đối chứng đột biến (`banDot`, dòng 338) không còn khớp mã sau commit 347c72297, nên chốt «HS đột biến lệch mã» đỏ (đếm 1, kỳ vọng 2).

Lệnh hỏng không gắn eval nào: `node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'` thoát khác 0. Cùng ca HS-AC-1 đỏ ở đó, kèm một mẫu `cắt chuỗi mốc` ở `src/components/ops/people/people-text.ts` mà thước kỳ vọng rỗng.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | FAIL |
| E2 | AC-2 | test | FAIL |
| E3 | AC-3 | test | FAIL |
| E4 | AC-4 | test | FAIL |
| E5 | AC-5 | test | FAIL |
| E6 | AC-6 | test | FAIL |
| E7 | AC-7 | test | FAIL |
| E8 | AC-8 | test | FAIL |
| E9 | AC-9 | script | PASS |
| E10 | AC-9 | ui-check | PASS |
| E11 | AC-9 | script | PASS |
| E12 | AC-9 | script | PASS |
| E13 | AC-4 | test | PASS |
| E14 | AC-3 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-ho-so-360-nguoi-E1-r2
  exit_code: 1
  baseline: n-a
  verifier: config:executors.test.ho_so_360
  verified_at: 2026-12-18T03:31:21Z
  output: |
    HS-AC-1 đỏ: AssertionError «HS đột biến lệch mã» tại banDot (app/tests/ho-so-360-nguoi.test.tsx:247), gọi từ dòng 338.
    Neo `so_tren_tin: "trên tin", so_trong_bai: "trong bài",` xuất hiện 1 lần, kỳ vọng 2.
    Tổng 9 ca: 8 xanh, 1 đỏ.

- eval: E2
  run_id: minted-ho-so-360-nguoi-E2-r2
  exit_code: 1
  baseline: n-a
  verifier: config:executors.test.ho_so_360
  verified_at: 2026-12-18T03:31:21Z
  output: |
    Lệnh chung với E1 thoát khác 0. Ca HS-AC-2 trong lệnh này xanh; eval bị tính hỏng vì lệnh hỏng.

- eval: E3
  run_id: minted-ho-so-360-nguoi-E3-r2
  exit_code: 1
  baseline: n-a
  verifier: config:executors.test.ho_so_360
  verified_at: 2026-12-18T03:31:21Z
  output: |
    Lệnh chung với E1 thoát khác 0. Ca HS-AC-3 trong lệnh này xanh; eval bị tính hỏng vì lệnh hỏng.

- eval: E4
  run_id: minted-ho-so-360-nguoi-E4-r2
  exit_code: 1
  baseline: n-a
  verifier: config:executors.test.ho_so_360
  verified_at: 2026-12-18T03:31:21Z
  output: |
    Lệnh chung với E1 thoát khác 0. Ca HS-AC-4 trong lệnh này xanh; eval bị tính hỏng vì lệnh hỏng.

- eval: E5
  run_id: minted-ho-so-360-nguoi-E5-r2
  exit_code: 1
  baseline: n-a
  verifier: config:executors.test.ho_so_360
  verified_at: 2026-12-18T03:31:21Z
  output: |
    Lệnh chung với E1 thoát khác 0. Ca HS-AC-5 trong lệnh này xanh; eval bị tính hỏng vì lệnh hỏng.

- eval: E6
  run_id: minted-ho-so-360-nguoi-E6-r2
  exit_code: 1
  baseline: n-a
  verifier: config:executors.test.ho_so_360
  verified_at: 2026-12-18T03:31:21Z
  output: |
    Lệnh chung với E1 thoát khác 0. Ca HS-AC-6 trong lệnh này xanh; eval bị tính hỏng vì lệnh hỏng.

- eval: E7
  run_id: minted-ho-so-360-nguoi-E7-r2
  exit_code: 1
  baseline: n-a
  verifier: config:executors.test.ho_so_360
  verified_at: 2026-12-18T03:31:21Z
  output: |
    Lệnh chung với E1 thoát khác 0. Ca HS-AC-7 trong lệnh này xanh; eval bị tính hỏng vì lệnh hỏng.

- eval: E8
  run_id: minted-ho-so-360-nguoi-E8-r2
  exit_code: 1
  baseline: n-a
  verifier: config:executors.test.ho_so_360
  verified_at: 2026-12-18T03:31:21Z
  output: |
    Lệnh chung với E1 thoát khác 0. Ca HS-AC-8 trong lệnh này xanh; eval bị tính hỏng vì lệnh hỏng.

- eval: E9
  run_id: minted-ho-so-360-nguoi-E9-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.hs360_that
  verified_at: 2026-12-18T03:31:21Z
  output: |
    HS-AC-9 đạt

- eval: E14
  run_id: minted-ho-so-360-nguoi-E14-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.hs360_that
  verified_at: 2026-12-18T03:31:21Z
  output: |
    Cùng lệnh với E9: HS-AC-9 đạt (lệnh chạy cả hai kịch bản, gồm phép đo thời gian câu phân rã).

- eval: E10
  run_id: e10-verify-20261218T043000Z
  exit_code: 0
  baseline: n-a
  verifier: ui-check:E10
  verified_at: 2026-12-18T03:31:21Z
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
  output: |
    design-gate (a11y/slop) chạy trên từng tệp person-* và trang [partyKey], không dừng giữa chừng.

- eval: E12
  run_id: minted-ho-so-360-nguoi-E12-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.floor
  verified_at: 2026-12-18T03:31:21Z
  output: |
    design-floor-s4 chạy xong, không báo hex thô mới.

- eval: E13
  run_id: minted-ho-so-360-nguoi-E13-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.danh_ba_ops
  verified_at: 2026-12-18T03:31:21Z
  output: |
    Bộ ca danh-ba-nguoi-tren-ops (DBN, CTV, SHS) xanh trên trang mới.

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-ho-so-360-nguoi-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-18T03:31:21Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-ho-so-360-nguoi-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-18T03:31:21Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-ho-so-360-nguoi-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 1
  verified_at: 2026-12-18T03:31:21Z
  note: lệnh hỏng không gắn eval nào. Ca HS-AC-1 đỏ như ở E1, kèm mẫu «cắt chuỗi mốc» ở src/components/ops/people/people-text.ts mà thước kỳ vọng rỗng.

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-ho-so-360-nguoi-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-18T03:31:21Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-ho-so-360-nguoi-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-18T03:31:21Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-ho-so-360-nguoi-SUITE-test_that-r2
  exit_code: 0
  verified_at: 2026-12-18T03:31:21Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-ho-so-360-nguoi-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-18T03:31:21Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-ho-so-360-nguoi-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-18T03:31:21Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-ho-so-360-nguoi-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2026-12-18T03:31:21Z

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round 1 — baseline khong do lai round nay (evals.yaml không đổi từ lần đo baseline cuối). Mọi trường baseline của round này ghi n-a.

Eval không phân biệt (xanh trên cả code mới lẫn baseline, theo kết quả carried):
- E12 (design-floor-s4): xanh ở cả hai phía, chứng minh harness chứ không chứng minh tính năng. Xác nhận là regression-guard có chủ ý hoặc viết lại để assert hành vi mới.

## Variance

none — mọi eval chạy một lần, không có pass_rate pha trộn.

## Iterations

Round 1: lịch sử và nguyên nhân xem bản báo cáo round 1 (không có trong đầu vào round này; baseline đo ở round đó).
Round 2: E1–E8 hỏng vì lệnh chung `ho-so-360-nguoi.test.tsx` thoát khác 0; ca HS-AC-1 đỏ do neo đối chứng đột biến lệch mã sau commit 347c72297. Trả về bước cài đặt.
