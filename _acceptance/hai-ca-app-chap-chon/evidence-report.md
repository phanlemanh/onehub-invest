---
schema_version: 2
feature_slug: hai-ca-app-chap-chon
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 1a9fb09ef531457731eb4126b688d458c87ce479
human_signoff: Mạnh 2026-12-24
---

# Evidence Report: hai-ca-app-chap-chon

Vòng 2 chạy lại chín lệnh suite hồi quy và cả chín đều đạt. Sáu eval không chạy lại, được chuyển tiếp từ vòng 1.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS (mang từ vòng 1) |
| E2 | AC-1 | script | PASS (mang từ vòng 1) |
| E3 | AC-2 | script | PASS (mang từ vòng 1) |
| E4 | AC-3 | script | PASS (mang từ vòng 1) |
| E5 | AC-3 | test | PASS (mang từ vòng 1) |
| E6 | AC-3 | test | PASS (mang từ vòng 1) |

Giờ ở các dòng `verified_at` là giờ gọi lượt chấm, không phải giờ riêng của từng lệnh: eval chuyển tiếp mang giờ của vòng 1, lệnh suite mang giờ gọi vòng 2 (`invokedAt` trong `s4-args.json`).

Đuôi đầu ra được lưu của các lệnh suite chỉ có dòng xuất xứ máy và mã thoát, không có dòng tổng kết; của E3, E5, E6 (vòng 1) cũng vậy. Vì thế báo cáo này không xác nhận bằng chữ số ca đã chạy, tên từng ca test hay các dòng `expected` như «nua-dem: ĐẠT 5/5», cũng không xác nhận lệnh `suite-neu-doi` đã chạy suite hay tự bỏ qua. Kết luận của các lệnh đó dựa trên mã thoát.

## Evidence

- eval: E1
  run_id: minted-hai-ca-app-chap-chon-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/hai-ca-app-chap-chon/rang/dau-ra-tre.mjs
  verified_at: 2026-12-23T20:17:10Z
  carried_from_round: 1
  note: carry-forward tu round 1 — delta khong cham paths cua eval
  output: |
    dau-ra-tre: ĐẠT 4/4
    __EXIT=0

- eval: E2
  run_id: minted-hai-ca-app-chap-chon-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/hai-ca-app-chap-chon/rang/than-ca.mjs
  verified_at: 2026-12-23T20:17:10Z
  carried_from_round: 1
  note: carry-forward tu round 1 — delta khong cham paths cua eval
  output: |
    than-ca: ĐẠT, bắt 5/5 bản làm hỏng
    __EXIT=0

- eval: E3
  run_id: minted-hai-ca-app-chap-chon-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-23T20:17:10Z
  carried_from_round: 1
  note: carry-forward tu round 1 — delta khong cham paths cua eval
  output: |
    may-phu-xuat-xu: M5-3 phu-3
    __EXIT=0

- eval: E4
  run_id: minted-hai-ca-app-chap-chon-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/hai-ca-app-chap-chon/rang/pham-vi.sh
  verified_at: 2026-12-23T20:17:10Z
  carried_from_round: 1
  note: carry-forward tu round 1 — delta khong cham paths cua eval
  output: |
    app/tests/do-lam-giau.test.tsx
    __EXIT=0

- eval: E5
  run_id: minted-hai-ca-app-chap-chon-E5-r1
  exit_code: 0
  baseline: green
  verifier: config:executors.suite.app
  verified_at: 2026-12-23T20:17:10Z
  carried_from_round: 1
  note: carry-forward tu round 1 — delta khong cham paths cua eval
  output: |
    may-phu-xuat-xu: M5-3 phu-3
    __EXIT=0

- eval: E6
  run_id: minted-hai-ca-app-chap-chon-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.app_ui
  verified_at: 2026-12-23T20:17:10Z
  carried_from_round: 1
  note: carry-forward tu round 1 — delta khong cham paths cua eval
  output: |
    may-phu-xuat-xu: M5-3 phu-3
    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-hai-ca-app-chap-chon-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-23T21:21:03Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-hai-ca-app-chap-chon-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-23T21:21:03Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-hai-ca-app-chap-chon-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-23T21:21:03Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-hai-ca-app-chap-chon-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-23T21:21:03Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-hai-ca-app-chap-chon-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-23T21:21:03Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-hai-ca-app-chap-chon-SUITE-test_that-r2
  exit_code: 0
  verified_at: 2026-12-23T21:21:03Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-hai-ca-app-chap-chon-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-23T21:21:03Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-hai-ca-app-chap-chon-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-23T21:21:03Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-hai-ca-app-chap-chon-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2026-12-23T21:21:03Z

## Known limits

## Ngoài hợp đồng

Còn các mục ngoài hợp đồng chờ người quyết ở Cổng Bằng chứng, ghi trong `review-findings.md`.

## Analyst

Vòng 2 không chạy lại eval nào nên không có eval không phân biệt mới. Số liệu đối chứng dưới đây là của vòng 1:

- E5 (`node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'`): xanh cả trên nhánh lẫn baseline. Đây là rào hồi quy của AC-3, không chứng minh hành vi mới.
- E1, E2, E3, E4, E6 không đo được trên baseline, nên báo cáo không nói chúng đỏ trên code cũ.

### Baseline khong do

- E1, E2, E3, E4: tệp phép đo có ở cây đang kiểm nhưng chưa có ở merge-base 277de7f6e51fdb70063d4d5a4593dae43fc9eeef (eval mới, chạy trên code cũ không phân biệt gì).
- E6: baseline vượt trần 180 giây mỗi lệnh, đã dừng cả cây tiến trình; đây là giới hạn hạ tầng, không phải kết quả của code cũ.

## Variance

none — không eval nào chạy nhiều lần.

## Iterations

Round 1: cả sáu eval đạt; REJECT vì lệnh suite pipeline_b có 1 test đỏ (`pipeline/scripts/thu-duoi-moc-symlink.test.mjs`, ca 2611-23 «moc.json thiếu»), ngoài các tệp nhánh đã đổi.

Round 2: chín lệnh suite đều đạt, gồm pipeline_b; sáu eval chuyển tiếp từ vòng 1. Ca đỏ ở vòng 1 không được sửa trong vòng này (sổ quyết định `d-20261223T211950Z-12`). Nguyên nhân ghi ở đó, hai lượt chạy cùng lúc trên một máy trùng tên thư mục tạm đặt theo `Date.now()`, là suy luận chứ chưa quan sát trực tiếp, nên ca ấy vẫn có thể đỏ ngẫu nhiên.
