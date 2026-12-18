---
schema_version: 2
feature_slug: khoa-gom-hai-tang
verdict: REJECT
failed_evals: ["E1","E7","E9","E10"]
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: eaa6460c713dcd74f996f20145e73a7d3687575a
human_signoff:
---

# Evidence Report: khoa-gom-hai-tang

Vòng 3. Bốn eval đỏ: E1, E7, E9, E10. Không có lệnh đỏ nào nằm ngoài eval (mọi lệnh đỏ đều gắn một eval ở trên).

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | FAIL |
| E2 | AC-2 | test | PASS (carry-forward từ vòng 2) |
| E3 | AC-3 | test | PASS (carry-forward từ vòng 2) |
| E4 | AC-4 | test | PASS (carry-forward từ vòng 2) |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | script | FAIL |
| E8 | AC-8 | test | PASS (carry-forward từ vòng 2) |
| E9 | AC-9 | script | FAIL |
| E10 | AC-10 | script | FAIL |
| E11a | AC-10 | test | PASS |
| E11b | AC-10 | test | PASS |
| E11c | AC-10 | test | PASS |
| E11d | AC-10 | test | PASS |

## Evidence

- eval: E1
  run_id: r3-l1-1-20261217224243
  exit_code: 2
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/cong-tac.sh
  verified_at: 2026-12-17T22:42:43Z
  output: |
    đường chuẩn: origin/main 9800c11163d8f602a71baede719044028793b82c
    DB thử oneinvest_gt5_ct dựng từ oneinvest_may_thu
    FATAL: terminating connection due to administrator command
    connection to server was lost
    ĐỎ: ANALYZE oneinvest_gt5_ct lỗi
    ĐỎ: không chép được DB thử

- eval: E2
  run_id: minted-khoa-gom-hai-tang-E2-r2
  exit_code: 0
  carried_from_round: 2
  verifier: _acceptance/khoa-gom-hai-tang/probes/ham-gom.sh
  verified_at: 2026-12-04T22:28:12Z
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval

- eval: E3
  run_id: minted-khoa-gom-hai-tang-E3-r2
  exit_code: 0
  carried_from_round: 2
  verifier: _acceptance/khoa-gom-hai-tang/probes/ham-gom.sh
  verified_at: 2026-12-04T22:28:12Z
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval

- eval: E4
  run_id: minted-khoa-gom-hai-tang-E4-r2
  exit_code: 0
  carried_from_round: 2
  verifier: _acceptance/khoa-gom-hai-tang/probes/ham-gom.sh
  verified_at: 2026-12-04T22:28:12Z
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval

- eval: E5
  run_id: r3-l2-1-20261217224243
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/phan-khu.sh
  verified_at: 2026-12-17T22:42:43Z
  output: |
    XANH: phan-khu

- eval: E6
  run_id: minted-khoa-gom-hai-tang-E6-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/ham-gom.sh
  verified_at: 2026-12-17T22:42:43Z
  output: |
    XANH: ham-gom

- eval: E7
  run_id: r3-l4-1-20261217224243
  exit_code: 2
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/duong-noi.sh
  verified_at: 2026-12-17T22:42:43Z
  output: |
    đường chuẩn: origin/main 9800c11163d8f602a71baede719044028793b82c
    ERROR: duplicate key value violates unique constraint "pg_database_datname_index"
    DETAIL: Key (datname)=(oneinvest_gt5_ct) already exists.
    ĐỎ: không chép được DB thử
    ĐỎ: cong-tac.sh không xanh, không đo được đường nối

- eval: E8
  run_id: minted-khoa-gom-hai-tang-E8-r2
  exit_code: 0
  carried_from_round: 2
  verifier: _acceptance/khoa-gom-hai-tang/probes/ham-gom.sh
  verified_at: 2026-12-04T22:28:12Z
  output: |
    carry-forward tu round 2 — delta khong cham paths cua eval

- eval: E9
  run_id: r3-l5-1-20261217224243
  exit_code: 2
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/thuoc.sh
  verified_at: 2026-12-17T22:42:43Z
  output: |
    ĐỎ: không thấy mẫu giữ riêng hay nhãn audit ở research-local của máy thu

- eval: E10
  run_id: r3-l6-1-20261217224243
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/khoa-gom-hai-tang/probes/chay-thu.sh
  verified_at: 2026-12-17T22:42:43Z
  output: |
    chụp 15848 tin · 167805 bài · băm 2721f9ef34a44e9f
    đường nối: 15360 offer_id cũ · 3 nghỉ · 1 không có đường nối
    ĐỎ: offer_id cũ không có đường nối: offer_<che-ma-tin>
    phát lại 16269 tin · một lượt 16269 tin · thành phần lệch 0
    đạt: phát lại theo ngày ra cùng thành phần
    đạt (đột biến bị bắt): thành phần tin khác đường chuẩn
    đạt: không tệp snapshot cũ nào đổi (26 tệp)
    ĐỎ: chay-thu

- eval: E11a
  run_id: minted-khoa-gom-hai-tang-E11a-r3
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.app_ui
  verified_at: 2026-12-17T22:42:43Z
  output: |
    ℹ duration_ms 5241.687958

- eval: E11b
  run_id: r3-l8-1-20261217224243
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_a
  verified_at: 2026-12-17T22:42:43Z
  output: |
    ℹ duration_ms 676693.17775

- eval: E11c
  run_id: r3-l9-1-20261217224243
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_b
  verified_at: 2026-12-17T22:42:43Z
  output: |
    ℹ duration_ms 242114.546375

- eval: E11d
  run_id: minted-khoa-gom-hai-tang-E11d-r3
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-17T22:42:43Z
  output: |
    ℹ duration_ms 4358885.371708

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-khoa-gom-hai-tang-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 0
  verified_at: 2026-12-17T22:42:43Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-khoa-gom-hai-tang-SUITE-lint-r3
  exit_code: 0
  verified_at: 2026-12-17T22:42:43Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-khoa-gom-hai-tang-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-12-17T22:42:43Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-khoa-gom-hai-tang-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2026-12-17T22:42:43Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-khoa-gom-hai-tang-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r3
  exit_code: 0
  verified_at: 2026-12-17T22:42:43Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — moi eval feature deu red tren baseline (co phan biet)

Ghi chú: E1, E5, E6, E7, E9, E10 có baseline n-a (eval mới, xem mục dưới) nên chưa chứng minh được tính phân biệt bằng A/B; E11a–E11d red trên baseline.

Baseline khong do
- GT5_NGUON=oneinvest_may_thu bash _acceptance/khoa-gom-hai-tang/probes/cong-tac.sh: bo qua baseline: tep _acceptance/khoa-gom-hai-tang/probes/cong-tac.sh co o cay dang kiem nhung chua co o merge-base 9800c11163d8f602a71baede719044028793b82c — eval moi, chay tren code cu khong phan biet gi
- GT5_NGUON=oneinvest_may_thu bash _acceptance/khoa-gom-hai-tang/probes/phan-khu.sh: bo qua baseline: tep _acceptance/khoa-gom-hai-tang/probes/phan-khu.sh co o cay dang kiem nhung chua co o merge-base 9800c11163d8f602a71baede719044028793b82c — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/khoa-gom-hai-tang/probes/ham-gom.sh: bo qua baseline: tep _acceptance/khoa-gom-hai-tang/probes/ham-gom.sh co o cay dang kiem nhung chua co o merge-base 9800c11163d8f602a71baede719044028793b82c — eval moi, chay tren code cu khong phan biet gi
- GT5_NGUON=oneinvest_may_thu bash _acceptance/khoa-gom-hai-tang/probes/duong-noi.sh: bo qua baseline: tep _acceptance/khoa-gom-hai-tang/probes/duong-noi.sh co o cay dang kiem nhung chua co o merge-base 9800c11163d8f602a71baede719044028793b82c — eval moi, chay tren code cu khong phan biet gi
- GT5_NGUON=oneinvest_may_thu bash _acceptance/khoa-gom-hai-tang/probes/thuoc.sh: bo qua baseline: tep _acceptance/khoa-gom-hai-tang/probes/thuoc.sh co o cay dang kiem nhung chua co o merge-base 9800c11163d8f602a71baede719044028793b82c — eval moi, chay tren code cu khong phan biet gi
- GT5_NGUON=oneinvest_may_thu bash _acceptance/khoa-gom-hai-tang/probes/chay-thu.sh: bo qua baseline: tep _acceptance/khoa-gom-hai-tang/probes/chay-thu.sh co o cay dang kiem nhung chua co o merge-base 9800c11163d8f602a71baede719044028793b82c — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Judgment

Không có eval judgment trong vòng này; không có panel nào được chấm và không có mục chờ human_override.

## Iterations

Round 1: BLOCKED — suite pipeline_that quá 90 phút khi chưa khai long_running; đã khai ở E11d.
Round 2: E2, E3, E4, E8 xanh (được carry sang vòng 3); phần còn lại chạy lại ở vòng 3.
Round 3: E1, E7, E9, E10 đỏ — E1 và E7 không chép được DB thử oneinvest_gt5_ct (kết nối bị ngắt rồi tên DB tồn tại sót, E7 phụ thuộc E1); E9 không thấy mẫu giữ riêng hay nhãn audit ở research-local của máy thu; E10 có một offer_id cũ không có đường nối (offer_<che-ma-tin>). Trả về cho khâu cài đặt; cần dọn DB thử sót trước khi chạy lại.
