---
schema_version: 2
feature_slug: giau-ten-tho-khi-chay-dev
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: efcdd087bf35008272d2c9ff6dd6a04b7fd3fb1f
human_signoff: Mạnh 2026-12-25
---

# Evidence Report: giau-ten-tho-khi-chay-dev

lệnh eval chạy với môi trường của phiên chấm — kho chưa khai feature_loop.eval_blank_env

Tám eval đạt và chín lệnh suite hồi quy của vòng 3 đạt. Vòng này không có lỗi nào trong hợp đồng. Các lỗi ngoài hợp đồng nằm ở `review-findings.md` và chờ người quyết.

Người duyệt nên biết:

- Vòng 3 không chạy lại eval nào. E1, E2, E3, E4, E7 mang từ vòng 2; E5, E6, E8 mang từ vòng 1. Lý do máy ghi: phần thay đổi sau đó không chạm `paths` của các eval này. Vòng 3 chỉ chạy các lệnh suite.
- Vòng 2 bị trả về vì hai lệnh `app_ui` và `pipeline_b`. Sổ quyết định dòng 21 ghi nguyên nhân là worktree chấm thiếu thư viện; thư viện đã được dựng đủ, không đổi mã sản phẩm hay phép đo. Vòng 3 cả hai lệnh đạt.
- Phần đuôi thu được của chín lệnh suite chỉ có dòng ghi máy chạy (`may-phu-xuat-xu: M5 phu`) và mã thoát. Từ đó không đọc được số ca đã chạy, cũng không biết lệnh nào được `suite-neu-doi` bỏ qua.
- Phần đuôi thu được của E4 và E7 (từ vòng 2) không chứa dòng `so-chu` và mười chín dòng theo lượt mà hai eval mô tả. Hai eval này đạt theo mã thoát và dòng kết luận chung.
- AC-2: hai lượt được khai là không lọt được ở mã cũ, trong mức tối đa 3 (sổ quyết định dòng 20).

Về giờ ghi ở `verified_at`: các lệnh suite vòng 3 lấy từ dấu giờ trong mã lượt chạy của workflow (`20261224171013`), hiểu là giờ UTC, không phải giờ đo riêng của từng lệnh. Eval mang sang giữ giờ của vòng gốc.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS (mang từ vòng 2) |
| E2 | AC-5 | script | PASS (mang từ vòng 2) |
| E3 | AC-2 | script | PASS (mang từ vòng 2) |
| E4 | AC-6 | script | PASS (mang từ vòng 2) |
| E5 | AC-3 | test | PASS (mang từ vòng 1) |
| E6 | AC-4 | test | PASS (mang từ vòng 1) |
| E7 | AC-2 | script | PASS (mang từ vòng 2) |
| E8 | AC-7 | test | PASS (mang từ vòng 1) |

## Evidence

- eval: E1
  run_id: minted-giau-ten-tho-khi-chay-dev-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/giau-ten-tho-khi-chay-dev/rang/luong.sh
  verified_at: 2026-12-24T11:58:39Z
  carried_from_round: 2
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval
    luong: ĐẠT — sau vòng 0/19 lượt lọt, trước vòng 17/19 lượt lọt, 2 lượt khai không lọt được, chỗ chặn chạy 1 lần

- eval: E2
  run_id: r2-l2-1-20261224115839
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/giau-ten-tho-khi-chay-dev/rang/luong.sh
  verified_at: 2026-12-24T11:58:39Z
  carried_from_round: 2
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval
    luong: ĐẠT — bản sản xuất 0/19 lượt lọt, 19/19 lượt hiện dấu riêng, chỗ chặn chạy 0 lần, 19/19 lượt giống bản trước vòng

- eval: E3
  run_id: minted-giau-ten-tho-khi-chay-dev-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/giau-ten-tho-khi-chay-dev/rang/luat-do.test.mjs
  verified_at: 2026-12-24T11:58:39Z
  carried_from_round: 2
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval

- eval: E4
  run_id: minted-giau-ten-tho-khi-chay-dev-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/giau-ten-tho-khi-chay-dev/rang/luong.sh
  verified_at: 2026-12-24T11:58:39Z
  carried_from_round: 2
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval
    (cùng lệnh E1; phần đuôi thu được ở vòng 2 không chứa dòng 'so-chu')

- eval: E5
  run_id: minted-giau-ten-tho-khi-chay-dev-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/giau-ten-tho-khi-chay-dev/rang/test-app.sh
  verified_at: 2026-12-24T11:16:47Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E6
  run_id: minted-giau-ten-tho-khi-chay-dev-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/giau-ten-tho-khi-chay-dev/rang/test-app.sh
  verified_at: 2026-12-24T11:16:47Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E7
  run_id: minted-giau-ten-tho-khi-chay-dev-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/giau-ten-tho-khi-chay-dev/rang/luong.sh
  verified_at: 2026-12-24T11:58:39Z
  carried_from_round: 2
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval
    (cùng lệnh E1; phần đuôi thu được ở vòng 2 không chứa mười chín dòng theo lượt)

- eval: E8
  run_id: minted-giau-ten-tho-khi-chay-dev-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/giau-ten-tho-khi-chay-dev/rang/test-app.sh
  verified_at: 2026-12-24T11:16:47Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-giau-ten-tho-khi-chay-dev-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 0
  verified_at: 2026-12-24T17:10:13Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-giau-ten-tho-khi-chay-dev-SUITE-lint-r3
  exit_code: 0
  verified_at: 2026-12-24T17:10:13Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-giau-ten-tho-khi-chay-dev-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r3
  exit_code: 0
  verified_at: 2026-12-24T17:10:13Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-giau-ten-tho-khi-chay-dev-SUITE-test_a-r3
  exit_code: 0
  verified_at: 2026-12-24T17:10:13Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-giau-ten-tho-khi-chay-dev-SUITE-test_b-r3
  exit_code: 0
  verified_at: 2026-12-24T17:10:13Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: r3-l6-1-20261224171013
  exit_code: 0
  verified_at: 2026-12-24T17:10:13Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-giau-ten-tho-khi-chay-dev-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-12-24T17:10:13Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-giau-ten-tho-khi-chay-dev-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2026-12-24T17:10:13Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-giau-ten-tho-khi-chay-dev-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r3
  exit_code: 0
  verified_at: 2026-12-24T17:10:13Z

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round 2 — baseline khong do lai round nay

none — không eval nào được đo là đạt ở cả hai phía. Cũng chưa eval nào được chứng minh là phân biệt được bằng baseline, vì baseline không đo được cho eval nào (xem dưới). Riêng E1 và E2 có chiều đỏ hoặc bản đối chiếu nằm trong chính lệnh đo.

### Baseline khong do

- bash _acceptance/giau-ten-tho-khi-chay-dev/rang/luong.sh phat-trien: bo qua baseline: tep _acceptance/giau-ten-tho-khi-chay-dev/rang/luong.sh co o cay dang kiem nhung chua co o merge-base dd32358badeaaac9d1b76280fbc38298bd56d022 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/giau-ten-tho-khi-chay-dev/rang/luong.sh san-xuat: bo qua baseline: tep _acceptance/giau-ten-tho-khi-chay-dev/rang/luong.sh co o cay dang kiem nhung chua co o merge-base dd32358badeaaac9d1b76280fbc38298bd56d022 — eval moi, chay tren code cu khong phan biet gi
- node --test _acceptance/giau-ten-tho-khi-chay-dev/rang/luat-do.test.mjs: bo qua baseline: tep _acceptance/giau-ten-tho-khi-chay-dev/rang/luat-do.test.mjs co o cay dang kiem nhung chua co o merge-base dd32358badeaaac9d1b76280fbc38298bd56d022 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — không eval nào chạy nhiều lần với kết quả lẫn lộn.

## Iterations

Round 1: không eval nào trượt; trả về vì ba lệnh suite (app_ui, pipeline_a, pipeline_b) không đạt và một lỗi trong hợp đồng ở AC-2 (lượt lệnh máy chủ không có đối chứng riêng).

Round 2: không eval nào trượt; không còn lỗi trong hợp đồng; pipeline_a đã đạt. Trả về vì hai lệnh suite (app_ui, pipeline_b) không đạt.

Round 3: tám eval mang sang từ vòng 1 và 2; chín lệnh suite đạt, gồm app_ui và pipeline_b sau khi dựng đủ thư viện cho worktree chấm (sổ quyết định dòng 21). Không còn lỗi trong hợp đồng.


### Re-pin lần 1 — 2026-12-25, do lấy main và vá ca AC-3 theo lời Mạnh ở Cổng Bằng chứng
run_id: repin-20261225T013912Z-56033
sha: efcdd087bf35008272d2c9ff6dd6a04b7fd3fb1f · suites: 9 lệnh exit 0 · evals: 8/8 eval máy đạt kỳ vọng · giữ theo phần đổi từ 850d744 (paths không giao phần đổi, không chạy lại): E1←minted-giau-ten-tho-khi-chay-dev-E1-r2, E2←r2-l2-1-20261224115839, E3←minted-giau-ten-tho-khi-chay-dev-E3-r2, E4←minted-giau-ten-tho-khi-chay-dev-E4-r2, E7←minted-giau-ten-tho-khi-chay-dev-E7-r2 · chạy lại theo phần đổi: E5 (vùng bị chạm: app/src/components/ops/collections/collections-content.tsx), E6 (vùng bị chạm: app/src/components/ops/collections/collections-content.tsx), E8 (vùng bị chạm: app/src/components/ops/collections/collections-content.tsx)
