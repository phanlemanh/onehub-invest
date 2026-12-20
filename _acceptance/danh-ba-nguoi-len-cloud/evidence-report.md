---
schema_version: 2
feature_slug: danh-ba-nguoi-len-cloud
verdict: BLOCKED
failed_evals: []
reason: "Lệnh `node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'` chạy quá 30 phút chưa xong (eval khai long_running: 30 trong evals.yaml). Lệnh được chuyển nền (ID bc0pg0ecr), KHÔNG phải bị công cụ giết. Tệp đầu ra /private/tmp/claude-503/-Users-manhphan-dev-onehub-invest--claude-worktrees-ng5-danh-ba-nguoi-len-cloud/71af59a2-d85b-47eb-8826-5d983e3a7e51/tasks/bc0pg0ecr.output vẫn rỗng (0 byte) ở lần kiểm cuối, chưa có dòng kết thúc. Không có kết quả đạt/hỏng. Không chạy lại lần thứ hai."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 7da3f29c28cb344678f1fe916a590d1667639988
human_signoff:
---

# Evidence Report: danh-ba-nguoi-len-cloud

lệnh eval chạy với môi trường của phiên chấm — kho chưa khai feature_loop.eval_blank_env

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-2 | test | PASS |
| E10 | AC-6 | ui-check | PASS |
| E11 | AC-6 | script | PASS |

không chạy theo hồ sơ: E9

Tổng verdict là BLOCKED vì lệnh suite `pipeline_that` chưa ra kết quả (xem `reason`). Bốn lệnh suite khác không gắn eval nào thất bại (agent, app_ui, pipeline_a, pipeline_b) — ghi ở mục lệnh suite bên dưới, cần người xem trước khi ký.

## Evidence

- eval: E1
  run_id: minted-danh-ba-nguoi-len-cloud-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ng5_view
  verified_at: 2026-12-20T18:03:13Z
  output: |
    bash db/db-thu.sh oneinvest_suite_ng5v --chay node --test --test-concurrency=1 pipeline/tests/danh-ba-nguoi-len-cloud.itest.mjs
    duration_ms 5160.476666

- eval: E2
  run_id: minted-danh-ba-nguoi-len-cloud-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ng5_sync
  verified_at: 2026-12-20T18:03:13Z
  output: |
    bash db/db-thu.sh oneinvest_suite_ng5s --chay node --test --test-concurrency=1 pipeline/sync-cloud-danh-ba-nguoi.test.mjs
    duration_ms 3668.159834

- eval: E3
  run_id: minted-danh-ba-nguoi-len-cloud-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ng5_sync
  verified_at: 2026-12-20T18:03:13Z
  output: |
    cùng lệnh với E2 (pipeline/sync-cloud-danh-ba-nguoi.test.mjs), phủ AC-3
    duration_ms 3668.159834

- eval: E4
  run_id: minted-danh-ba-nguoi-len-cloud-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ng5_sync
  verified_at: 2026-12-20T18:03:13Z
  output: |
    cùng lệnh với E2 (pipeline/sync-cloud-danh-ba-nguoi.test.mjs), phủ AC-4
    duration_ms 3668.159834

- eval: E5
  run_id: minted-danh-ba-nguoi-len-cloud-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ng5_ddl
  verified_at: 2026-12-20T18:03:13Z
  output: |
    bash db/db-thu.sh oneinvest_suite_ng5d --chay node --test --test-concurrency=1 pipeline/tests/danh-ba-nguoi-ddl.itest.mjs
    duration_ms 222.409875

- eval: E6
  run_id: minted-danh-ba-nguoi-len-cloud-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ng5_app
  verified_at: 2026-12-20T18:03:13Z
  output: |
    cd app && bash ../db/db-thu.sh oneinvest_suite_ng5a --chay node --import tsx --test --test-concurrency=1 tests/danh-ba-nguoi-len-cloud.test.tsx
    duration_ms 3330.83175

- eval: E7
  run_id: r1-l5-1-20261220180313
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ng5_kho
  verified_at: 2026-12-20T18:03:13Z
  output: |
    khớp: payload sáu bảng Người = đếm thẳng; 0 tên nguồn; 0 cột cấm; tăng dần 0 → hai dòng đổi + một khoá xoá → 0

- eval: E8
  run_id: minted-danh-ba-nguoi-len-cloud-E8-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.test.ng5_ca_cu
  verified_at: 2026-12-20T18:03:13Z
  output: |
    node --test pipeline/sync-cloud.test.mjs pipeline/scripts/sync-cloud-pii.test.mjs pipeline/scripts/soat-tang-a.test.mjs
    duration_ms 66129.17475

- eval: E10
  run_id: 20261220180313
  exit_code: 0
  baseline: n-a
  verifier: scripts/ui-capture-login.mjs
  verified_at: 2026-12-20T18:03:13Z
  screenshot: evidence/E10-step1.png
  observed: |
    Step1 (ops, 1280 sáng): trang "Danh bạ người" ở chế độ đầy đủ, không có «Chỉ ở máy thu»; huy hiệu "50.892 người đang dùng", "236.455 vai Người đăng", năm ô KPI, bảng Người hiện tên, mã pty_, SĐT; email thanh bên đã che. Step2: hồ sơ pty_01M65VVSV3MH5F7PEX7RK91FCS có khối Liên hệ, tài khoản, nhãn suy luận môi giới.
    Step3 (viewer): cùng số liệu, cột Người chỉ hiện mã pty_ kèm "Ẩn với vai Người xem" ở tên và số chính, không còn ô tìm theo tên/SĐT. Step4 (viewer): hồ sơ có Tên chính, Số điện thoại, Tài khoản đều "Ẩn với vai Người xem". Không ảnh nào có ngày sinh, giới tính, mã Zalo; quét HTML hai vai hai trang: 0 khớp.
  network_observed: n-a (driver)

- eval: E11
  run_id: minted-danh-ba-nguoi-len-cloud-E11-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.design.ng5_gate
  verified_at: 2026-12-20T18:03:13Z
  output: |
    design-gate --jsdom xanh trên từng tệp giao diện vòng chạm (app/src/app/ops/people/page.tsx, [partyKey]/page.tsx, app/src/components/ops/people/*.tsx)

### Lệnh suite (hồi quy)

Lệnh xanh:

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-danh-ba-nguoi-len-cloud-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-20T18:03:13Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-danh-ba-nguoi-len-cloud-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-20T18:03:13Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-danh-ba-nguoi-len-cloud-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-20T18:03:13Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-danh-ba-nguoi-len-cloud-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-20T18:03:13Z

Lệnh không xanh, không gắn eval nào (kết quả bằng chữ, đuôi đầu ra rút gọn ở mục Analyst):

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-danh-ba-nguoi-len-cloud-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  ket_qua: thất bại, mã thoát khác 0 (mười tệp test báo lỗi ở mức tệp: judge-run-dong-bang, judge-run, luat-trich-so-phong, model-agent, nhan-bac-s03, parsers, phieu-doc-lap, s03-len-cong, vlm-anh-s03, vocab-enrich)
  verified_at: 2026-12-20T18:03:13Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-danh-ba-nguoi-len-cloud-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  ket_qua: thất bại, mã thoát khác 0 (tin-rao-cong-khai.test.tsx E4c: cổng chống lộ báo cột ngoài danh sách cho phép party_contacts.run_id và party_roles.run_id)
  verified_at: 2026-12-20T18:03:13Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: b0y3k4g90
  ket_qua: thất bại, mã thoát khác 0 (thuoc-tinh-s06-cloud.test.mjs: diff nhánh thêm câu ALTER TABLE party_roles DISABLE TRIGGER trong do-danh-ba-nguoi-cloud.mjs; goi-thang-anthropic.test.mjs GTA-AC-8)
  verified_at: 2026-12-20T18:03:13Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-danh-ba-nguoi-len-cloud-SUITE-test_b-r1
  ket_qua: thất bại, mã thoát khác 0 (vocab-lint.test.mjs VL-AC-5: bốn chỗ alias_kind viết tay ngoài sổ; do-danh-ba-cloud.test.mjs: thiếu module khi chạy data-api)
  verified_at: 2026-12-20T18:03:13Z

Lệnh chưa ra kết quả (nguyên nhân BLOCKED):

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: bc0pg0ecr
  ket_qua: chưa xong sau khoảng 30 phút (chuyển nền, tệp đầu ra rỗng); không có kết quả đạt hay hỏng
  verified_at: 2026-12-20T18:03:13Z

## Known limits

## Ngoài hợp đồng

## Analyst

Không có eval nào khai judgment nên không có hội đồng chấm; bảng judge để trống, người quyết ở Cổng 2.

Eval không phân biệt (xanh cả trên HEAD lẫn baseline): none — mọi eval feature đo được baseline đều đỏ trên baseline (có phân biệt): E8 và E11 baseline red. E1–E7 và E10 baseline n-a (xem dưới).

Baseline khong do:
- bash db/db-thu.sh oneinvest_suite_ng5v --chay node --test --test-concurrency=1 pipeline/tests/danh-ba-nguoi-len-cloud.itest.mjs: bo qua baseline: tep pipeline/tests/danh-ba-nguoi-len-cloud.itest.mjs co o cay dang kiem nhung chua co o merge-base 94f2948783a0ba747c49ccac12808437ea566b38 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_ng5s --chay node --test --test-concurrency=1 pipeline/sync-cloud-danh-ba-nguoi.test.mjs: bo qua baseline: tep pipeline/sync-cloud-danh-ba-nguoi.test.mjs co o cay dang kiem nhung chua co o merge-base 94f2948783a0ba747c49ccac12808437ea566b38 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_ng5d --chay node --test --test-concurrency=1 pipeline/tests/danh-ba-nguoi-ddl.itest.mjs: bo qua baseline: tep pipeline/tests/danh-ba-nguoi-ddl.itest.mjs co o cay dang kiem nhung chua co o merge-base 94f2948783a0ba747c49ccac12808437ea566b38 — eval moi, chay tren code cu khong phan biet gi
- cd app && bash db/db-thu.sh oneinvest_suite_ng5a --chay node --import tsx --test --test-concurrency=1 tests/danh-ba-nguoi-len-cloud.test.tsx: bo qua baseline: tep app/tests/danh-ba-nguoi-len-cloud.test.tsx co o cay dang kiem nhung chua co o merge-base 94f2948783a0ba747c49ccac12808437ea566b38 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_ng5k --chay node pipeline/scripts/do-danh-ba-nguoi-cloud.mjs --kho: bo qua baseline: tep pipeline/scripts/do-danh-ba-nguoi-cloud.mjs co o cay dang kiem nhung chua co o merge-base 94f2948783a0ba747c49ccac12808437ea566b38 — eval moi, chay tren code cu khong phan biet gi

Ghi chú về giờ: giờ `verified_at` lấy theo mốc của lượt (run_id 20261220180313), không phải giờ riêng từng lệnh; máy không ghi giờ riêng từng lệnh.

## Variance

none — mọi eval nhiều lần chạy đều đồng nhất (mọi eval chạy một lần, không có phương sai)

## Iterations

Round 1: không eval nào hỏng; verdict BLOCKED vì lệnh suite pipeline_that chưa xong sau khoảng 30 phút (chuyển nền, không bị công cụ giết); bốn lệnh suite không gắn eval (agent, app_ui, pipeline_a, pipeline_b) thất bại và cần người xem. Chưa trả về cho giai đoạn viết mã.
