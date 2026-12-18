---
schema_version: 2
feature_slug: danh-sach-moi-gioi
verdict: REJECT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 284acece9f5d5e9a71f73b504b4bc5320916098f
human_signoff:
---

# Evidence Report: danh-sach-moi-gioi

Round 3. Mọi eval gắn AC đều chạy xong. Lệnh suite hồi quy app_ui không gắn eval nào và thoát mã 1, nên verdict tổng là REJECT với failed_evals rỗng (xem mục Lệnh suite).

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
| E9 | AC-9 | script | PASS |
| E10 | AC-9 | ui-check | PASS |
| E11 | AC-9 | script | PASS |
| E12 | AC-9 | script | PASS |
| E13 | AC-7 | test | PASS |
| E14 | AC-3 | script | PASS (đạt có giới hạn, mã thoát 4 đã khai trước) |

## Evidence

- eval: E1
  run_id: minted-danh-sach-moi-gioi-E1-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ds_moi_gioi
  verified_at: 2026-12-18T15:31:45Z
  output: |
    cd app && bash ../db/db-thu.sh oneinvest_suite_dsm --chay node --import tsx --test --test-concurrency=1 tests/danh-sach-moi-gioi.test.tsx tests/danh-sach-moi-gioi-sheet.test.tsx
    ℹ duration_ms 6297.742

- eval: E2
  run_id: minted-danh-sach-moi-gioi-E2-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ds_moi_gioi
  verified_at: 2026-12-18T15:31:45Z
  output: |
    cùng lệnh với E1 (một lần chạy phủ E1 đến E8)
    ℹ duration_ms 6297.742

- eval: E3
  run_id: minted-danh-sach-moi-gioi-E3-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ds_moi_gioi
  verified_at: 2026-12-18T15:31:45Z
  output: |
    cùng lệnh với E1
    ℹ duration_ms 6297.742

- eval: E4
  run_id: minted-danh-sach-moi-gioi-E4-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ds_moi_gioi
  verified_at: 2026-12-18T15:31:45Z
  output: |
    cùng lệnh với E1
    ℹ duration_ms 6297.742

- eval: E5
  run_id: minted-danh-sach-moi-gioi-E5-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ds_moi_gioi
  verified_at: 2026-12-18T15:31:45Z
  output: |
    cùng lệnh với E1
    ℹ duration_ms 6297.742

- eval: E6
  run_id: minted-danh-sach-moi-gioi-E6-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ds_moi_gioi
  verified_at: 2026-12-18T15:31:45Z
  output: |
    cùng lệnh với E1
    ℹ duration_ms 6297.742

- eval: E7
  run_id: minted-danh-sach-moi-gioi-E7-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ds_moi_gioi
  verified_at: 2026-12-18T15:31:45Z
  output: |
    cùng lệnh với E1
    ℹ duration_ms 6297.742

- eval: E8
  run_id: minted-danh-sach-moi-gioi-E8-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ds_moi_gioi
  verified_at: 2026-12-18T15:31:45Z
  output: |
    cùng lệnh với E1
    ℹ duration_ms 6297.742

- eval: E9
  run_id: minted-danh-sach-moi-gioi-E9-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.dsm_e9
  verified_at: 2026-12-18T15:31:45Z
  output: |
    cd app && bash ../db/db-thu.sh oneinvest_suite_dsme9 --chay node --import tsx tests/danh-sach-moi-gioi-that.ts --chi-e9
    DSM-AC-9 đạt

- eval: E10
  run_id: e10-dsm-20261218
  exit_code: 0
  baseline: n-a
  verifier: config:executors.ui-check
  verified_at: 2026-12-18T15:31:45Z
  screenshot: evidence/E10-step1.png
  observed: |
    Bản chạy dev server Turbopack cổng 3456 trên DB thử oneinvest_e10_dsm (chép từ DB máy thu, NG1 as_of 2026-12-13). Step1 (1280 sáng, không lọc): hàng số 7.486 / 6.413 / 6.402 / 374 / 710, đếm độc lập --chi-dem sau khi chụp ra {7486, 6413, 6402, 374, 710}, lệch 0; xếp theo điểm tiềm năng, sidebar đã che email.
    Step2 lọc phường vn-hcmc-tan-son-nhi và số xác minh: hàng số 683 / 610 / 648 / 2 / 33 khớp độc lập, nhãn «Xếp theo điểm theo khu», mỗi hàng có nhãn «số xác minh», điểm giảm dần. Step3: sheet «Dương Đăng Phúc» đúng người đầu, có «Số hoạt động» và «Mở hồ sơ», không có ngày sinh, giới tính, mã Zalo; lỗi bố cục nhỏ: nhãn «Số điện thoại» chồng lên số và chip «có thể là môi giới · suy luận» bị cắt mép trái.
    Step4 số suy ra: hàng số giữ nguyên, nhãn tím «số suy ra». Step5 nền tối đọc rõ. Step6 (390) xếp dọc, scrollWidth = clientWidth = 390. Step7 (viewer): hàng số vẫn đủ năm ô, không có lọc liên hệ, cột điểm, nhãn mức liên hệ; tên và số chính hiện «Ẩn với vai Người xem».
  network_observed: n-a (driver)

- eval: E11
  run_id: minted-danh-sach-moi-gioi-E11-r3
  exit_code: 0
  baseline: red
  verifier: config:executors.design.dsm_gate
  verified_at: 2026-12-18T15:31:45Z
  output: |
    design-gate --jsdom app trên app/src/app/ops/people/page.tsx và app/src/components/ops/people/people-*.tsx
    (mã design-gate: design-gate-db0acec51f, design-gate-ea6108a0af)

- eval: E12
  run_id: minted-danh-sach-moi-gioi-E12-r3
  exit_code: 0
  baseline: green
  verifier: config:executors.design.floor
  verified_at: 2026-12-18T15:31:45Z
  output: |
    design-floor-s4.mjs --root . hoàn tất, không báo hex thô mới

- eval: E14
  run_id: minted-danh-sach-moi-gioi-E14-r3
  exit_code: 4
  baseline: n-a
  verifier: config:executors.script.dsm_e14
  verified_at: 2026-12-18T15:31:45Z
  output: |
    cd app && bash ../db/db-thu.sh oneinvest_suite_dsme14 --chay node --import tsx tests/danh-sach-moi-gioi-that.ts --chi-e14
    DSM-AC-3 chỉ mục lọc dự án vượt trần — giới hạn đã biết, chờ hàng tính sẵn dự án của tin

- eval: E13
  run_id: minted-danh-sach-moi-gioi-E13-r3
  exit_code: 0
  baseline: red
  verifier: config:executors.test.danh_ba_ops
  verified_at: 2026-12-18T15:31:45Z
  output: |
    cd app && node --import tsx --test tests/danh-ba-nguoi-tren-ops.test.tsx
    ℹ duration_ms 6466.177458

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-danh-sach-moi-gioi-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 0
  verified_at: 2026-12-18T15:31:45Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-danh-sach-moi-gioi-SUITE-lint-r3
  exit_code: 0
  verified_at: 2026-12-18T15:31:45Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-danh-sach-moi-gioi-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r3
  exit_code: 1
  verified_at: 2026-12-18T15:31:45Z
  ghi chú: lệnh này không gắn eval nào và thoát mã 1; đuôi log có nhiều tệp test báo «test failed» ở dòng 1:1 (lockdown-local, login-kiem-id, luong-7-ngay-dung-so, ma-thi-truong-dai, media-canonical, muc-gan), phần còn lại của đuôi (DTD-1 đến DTD-3) xanh. Đây là lý do verdict tổng là REJECT.

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-danh-sach-moi-gioi-SUITE-test_a-r3
  exit_code: 0
  verified_at: 2026-12-18T15:31:45Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-danh-sach-moi-gioi-SUITE-test_b-r3
  exit_code: 0
  verified_at: 2026-12-18T15:31:45Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-danh-sach-moi-gioi-SUITE-test_that-r3
  exit_code: 0
  verified_at: 2026-12-18T15:31:45Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-danh-sach-moi-gioi-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-12-18T15:31:45Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-danh-sach-moi-gioi-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2026-12-18T15:31:45Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-danh-sach-moi-gioi-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r3
  exit_code: 0
  verified_at: 2026-12-18T15:31:45Z

## Known limits

- E14 (AC-3) dat-co-gioi-han: ma thoat 4 la ket qua DA KHAI TRUOC cua eval nay, khong phai mot luot truot. Lenh: cd app && bash ../db/db-thu.sh oneinvest_suite_dsme14 --chay node --import tsx tests/danh-sach-moi-gioi-that.ts --chi-e14

## Ngoài hợp đồng

## Analyst

Eval không phân biệt (xanh cả trên baseline lẫn HEAD): E12 (sàn thiết kế M1, là regression-guard có chủ ý hay cần viết lại để assert hành vi mới thì người quyết ở Cổng 2).

Lệnh không gắn eval và thoát không thành công: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test' (run_id minted-danh-sach-moi-gioi-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r3), nhiều tệp test báo «test failed» ở dòng 1:1; chưa gán được vào eval nào.

Baseline khong do
- cd app && bash ../db/db-thu.sh oneinvest_suite_dsm --chay node --import tsx --test --test-concurrency=1 tests/danh-sach-moi-gioi.test.tsx tests/danh-sach-moi-gioi-sheet.test.tsx: bo qua baseline: tep app/tests/danh-sach-moi-gioi.test.tsx co o cay dang kiem nhung chua co o merge-base f24e65c830ee4366c82280e11f72be3deda8843c — eval moi, chay tren code cu khong phan biet gi
- cd app && bash ../db/db-thu.sh oneinvest_suite_dsme9 --chay node --import tsx tests/danh-sach-moi-gioi-that.ts --chi-e9: bo qua baseline: tep app/tests/danh-sach-moi-gioi-that.ts co o cay dang kiem nhung chua co o merge-base f24e65c830ee4366c82280e11f72be3deda8843c — eval moi, chay tren code cu khong phan biet gi
- cd app && bash ../db/db-thu.sh oneinvest_suite_dsme14 --chay node --import tsx tests/danh-sach-moi-gioi-that.ts --chi-e14: bo qua baseline: tep app/tests/danh-sach-moi-gioi-that.ts co o cay dang kiem nhung chua co o merge-base f24e65c830ee4366c82280e11f72be3deda8843c — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 3: mọi eval gắn AC chạy xong; lệnh suite app_ui (không gắn eval) thoát mã 1 nên verdict REJECT; review-findings.md ghi một lỗi trong hợp đồng (AC-2, lọc contact nhận khoá Object.prototype). Lịch sử round 1 và 2 nằm trong run-log.jsonl.
