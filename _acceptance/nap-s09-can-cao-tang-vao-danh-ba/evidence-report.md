---
schema_version: 2
feature_slug: nap-s09-can-cao-tang-vao-danh-ba
verdict: REJECT
failed_evals: [E12]
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: a2a207ecabf209d42ca17698e2825f95a36b3711
human_signoff:
---

# Evidence Report: nap-s09-can-cao-tang-vao-danh-ba

Round 2. Một eval không đạt: E12 (AC-6). Lệnh không gắn eval nào và không đạt: ui-check:E12 (thuộc E12).

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | script | PASS |
| E9 | AC-9 | script | PASS |
| E10 | AC-10 | script | PASS |
| E11 | AC-10 | ui-check | PASS |
| E12 | AC-6 | ui-check | FAIL |
| E13 | AC-8 | test | PASS |

Nguyên nhân E12: thẻ ghép căn của S09 là loại entity_match đang chờ, mà kho /ops/review đóng băng đúng loại này (THE_DONG_BANG_SQL trong app/src/lib/ops/review-dong-bang.ts). Thẻ có trong DB nhưng không hiện trên giao diện, nên Expected (thẻ hiện tên toà và số căn lệch) không đạt.

## Evidence

- eval: E1
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.s09_can_db
  verified_at: 2026-12-03T05:44:30Z
  output: |
    lệnh: node --test --test-concurrency=1 pipeline/scripts/danh-ba-s09-can.itest.mjs
    ℹ duration_ms 26241.350167

- eval: E4
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.s09_can_db
  verified_at: 2026-12-03T05:44:30Z
  output: |
    cùng lệnh với E1 (itest)

- eval: E5
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.s09_can_db
  verified_at: 2026-12-03T05:44:30Z
  output: |
    cùng lệnh với E1 (itest)

- eval: E6
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.s09_can_db
  verified_at: 2026-12-03T05:44:30Z
  output: |
    cùng lệnh với E1 (itest)

- eval: E7
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.s09_can_db
  verified_at: 2026-12-03T05:44:30Z
  output: |
    cùng lệnh với E1 (itest)

- eval: E8
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.s09_can_db
  verified_at: 2026-12-03T05:44:30Z
  output: |
    cùng lệnh với E1 (itest)

- eval: E9
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-E9-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.s09_can_db
  verified_at: 2026-12-03T05:44:30Z
  output: |
    cùng lệnh với E1 (itest)

- eval: E2
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.s09_can_that
  verified_at: 2026-12-03T05:44:30Z
  output: |
    lệnh: node pipeline/scripts/danh-ba-s09-can-that.mjs --tran-phut 40
    danh-ba-s09-can-that: ĐẠT

- eval: E10
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-E10-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.s09_can_that
  verified_at: 2026-12-03T05:44:30Z
  output: |
    cùng lệnh với E2
    danh-ba-s09-can-that: ĐẠT

- eval: E3
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s09_can_ham
  verified_at: 2026-12-03T05:44:30Z
  output: |
    lệnh: node --test pipeline/lib/s09-can-cao-tang.test.mjs
    ℹ duration_ms 57.514416

- eval: E13
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-E13-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-03T05:44:30Z
  output: |
    lệnh: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
    ℹ duration_ms 3735904.835833

- eval: E11
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-E11-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.ui-check
  verified_at: 2026-12-03T05:44:30Z
  screenshot: evidence/E11-tong.png
  observed: |
    E11-tong.png (/ops/registry, đăng nhập ops-test, app cổng 3466 trỏ DB oneinvest_s09canui; không có CSS vì chạy webpack): ô «Căn» = 325.574, chú thích «Ở 863 toà»; Dự án 660, Toà 937. E11-du-an.png (/ops/registry/469 «Vinhomes Times City», nguồn S09): ô «Căn» = 12.410, «424 trục», Toà 23; bảng toà liệt 23 toà mã S09 (vd P1 442 căn, P10 576 căn). Đối chiếu Expected: 325.574 bằng 111.695 (trước dựng) + 213.879 (đúc mới), hai số này lấy từ dòng E10 đã in trong evidence-report.md. Người chấm không chạy lại E10 nên không tự quan sát được hai số đó. Số căn dự án 12.410 bằng SELECT đếm căn của dự án 469 trên cùng DB.
  network_observed: n-a (driver)

- eval: E12
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-E12-r2
  exit_code: 1
  baseline: n-a
  verifier: config:executors.ui-check
  verified_at: 2026-12-03T05:44:30Z
  screenshot: evidence/E12-step1.png
  observed: |
    step1: trang /ops/review dang nhap ops-test@local.test; 'Cho duyet 918', hang muc: Ghep can 0, Gop Nguoi 43, Luat va AI khac nhau 86, Bo sung tin 675, Doi chieu y dinh 55, gia 56, dien tich 3; bang chi toan the Gop Nguoi/Bo sung du lieu, khong co the S09. step2: ?card=216732 -> canh bao 'Khong tim thay the #216732', danh sach van 918 the Nguoi/Bo sung tin. step3/the: ?category=unit_match -> 'Danh sach the 0 the', 'Khong co the khop bo loc'. Khong khung nao hien ten toa hay so can lech; cung khong co ten that cua nguon. Expected (the hien ten toa + so can lech) KHONG dat.
  network_observed: n-a (driver)
  ghi chú: DB có thẻ S09 (s09-can-lech 104, s09-toa-db 3, s09-du-an 36, loại entity_match đang chờ), nhưng kho đóng băng V7 ẩn mọi thẻ entity_match đang chờ. Frame: E12-step1.png, E12-step2.png, E12-step3.png, E12-the.png; thô ở E12-network.txt.

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-03T05:44:30Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-03T05:44:30Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-03T05:44:30Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-03T05:44:30Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-03T05:44:30Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-03T05:44:30Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-03T05:44:30Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đo được trên baseline đều red (có phân biệt). E1 đến E12 không đo được trên baseline vì là eval mới (xem dưới).

Baseline khong do
- node --test --test-concurrency=1 pipeline/scripts/danh-ba-s09-can.itest.mjs: bo qua baseline: tep pipeline/scripts/danh-ba-s09-can.itest.mjs co o cay dang kiem nhung chua co o merge-base 040ac57c1ea98f0545498da24a60ec85cb3536e1 — eval moi, chay tren code cu khong phan biet gi
- node pipeline/scripts/danh-ba-s09-can-that.mjs --tran-phut 40: bo qua baseline: tep pipeline/scripts/danh-ba-s09-can-that.mjs co o cay dang kiem nhung chua co o merge-base 040ac57c1ea98f0545498da24a60ec85cb3536e1 — eval moi, chay tren code cu khong phan biet gi
- node --test pipeline/lib/s09-can-cao-tang.test.mjs: bo qua baseline: tep pipeline/lib/s09-can-cao-tang.test.mjs co o cay dang kiem nhung chua co o merge-base 040ac57c1ea98f0545498da24a60ec85cb3536e1 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval đều chạy một lần (xác định), không eval nào có pass_rate lẫn.

## Iterations

Round 1: BLOCKED — E13 chạy quá 30 phút (trần của công cụ), khai long_running để chạy nền ở round sau.
Round 2: E12 failed — thẻ ghép căn S09 (entity_match đang chờ) bị kho đóng băng V7 ẩn khỏi /ops/review nên giao diện không hiện thẻ nào. Returned to implementation.
