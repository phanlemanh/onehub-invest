---
schema_version: 2
feature_slug: nap-s09-can-cao-tang-vao-danh-ba
verdict: BLOCKED
failed_evals: []
reason: |
  Hai việc chặn, không phải lỗi mã đã xác nhận:
  1. Lệnh `node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'` chạy quá 30 phút chưa xong (chưa có dòng mã thoát). Lệnh được chuyển sang nền (task bpgdvibi3, output ở /private/tmp/claude-503/-Users-manhphan-dev-onehub-invest/28c0580f-402a-4908-9ad8-852c5beab8d0/tasks/bpgdvibi3.output, tệp còn rỗng vì lệnh gom output vào tệp tạm). Tiến trình suite-neu-doi / npm run test:that vẫn còn sống (4 dòng ps khớp). Không tìm thấy khai long_running cho pipeline_that trong _acceptance/nap-s09-can-cao-tang-vao-danh-ba/evals.yaml nên áp mặc định 30 phút. Không kill tiến trình, không chạy lại.
  2. ui-check:E12 — không có DB thử nào chứa thẻ ghép toà S09 để mở. E10 (danh-ba-s09-can-that --dem) chỉ đếm chỉ-đọc, không dựng gì vào DB; bước dựng (dien-tap.sh, chạy nặng khoảng 300 nghìn căn, cần khoá s4) chưa chạy ở DB nào. Trên oneinvest_s09ui (bản chép gần nhất): 0 thẻ item_id 's09-can-lech:%', 0 căn mot_loi_khai, bảng danh_ba_moc chưa có (migration 144 chưa áp). Chỉ có 40 thẻ S09 loại khác (36 du-an-gan-giong, 3 toa-trung-ten-trong-du-an, 1 the-luat-du-an). Không tạo được evidence/E12-the.png.
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 4bb9481de0b2d3e457a6c7656e28b3cf68089f5d
human_signoff:
---

# Evidence Report: nap-s09-can-cao-tang-vao-danh-ba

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
| E12 | AC-6 | ui-check | BLOCKED |

## Evidence

- eval: E1
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.s09_can_db
  verified_at: 2026-12-01T08:12:08Z
  output: |
    node --test --test-concurrency=1 pipeline/scripts/danh-ba-s09-can.itest.mjs
    duration_ms 33297.578084

- eval: E4
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.s09_can_db
  verified_at: 2026-12-01T08:12:08Z
  output: |
    node --test --test-concurrency=1 pipeline/scripts/danh-ba-s09-can.itest.mjs
    duration_ms 33297.578084

- eval: E5
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.s09_can_db
  verified_at: 2026-12-01T08:12:08Z
  output: |
    node --test --test-concurrency=1 pipeline/scripts/danh-ba-s09-can.itest.mjs
    duration_ms 33297.578084

- eval: E6
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.s09_can_db
  verified_at: 2026-12-01T08:12:08Z
  output: |
    node --test --test-concurrency=1 pipeline/scripts/danh-ba-s09-can.itest.mjs
    duration_ms 33297.578084

- eval: E7
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.s09_can_db
  verified_at: 2026-12-01T08:12:08Z
  output: |
    node --test --test-concurrency=1 pipeline/scripts/danh-ba-s09-can.itest.mjs
    duration_ms 33297.578084

- eval: E8
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.s09_can_db
  verified_at: 2026-12-01T08:12:08Z
  output: |
    node --test --test-concurrency=1 pipeline/scripts/danh-ba-s09-can.itest.mjs
    duration_ms 33297.578084

- eval: E9
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-E9-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.s09_can_db
  verified_at: 2026-12-01T08:12:08Z
  output: |
    node --test --test-concurrency=1 pipeline/scripts/danh-ba-s09-can.itest.mjs
    duration_ms 33297.578084

- eval: E2
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.s09_can_that
  verified_at: 2026-12-01T08:12:08Z
  output: |
    node pipeline/scripts/danh-ba-s09-can-that.mjs --tran-phut 40
    danh-ba-s09-can-that: ĐẠT

- eval: E10
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-E10-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.s09_can_that
  verified_at: 2026-12-01T08:12:08Z
  output: |
    node pipeline/scripts/danh-ba-s09-can-that.mjs --tran-phut 40
    danh-ba-s09-can-that: ĐẠT

- eval: E3
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s09_can_ham
  verified_at: 2026-12-01T08:12:08Z
  output: |
    node --test pipeline/lib/s09-can-cao-tang.test.mjs
    duration_ms 76.047167

- eval: E11
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-E11-r1
  exit_code: 0
  baseline: n-a
  verifier: scripts/ui-capture.sh
  verified_at: 2026-12-01T08:12:08Z
  screenshot: evidence/E11-tong.png
  observed: |
    E11-tong.png (trang /ops/registry, đã đăng nhập ops thử, hiện không có CSS vì chạy webpack): ô «Căn» = 325.574, «Ở 863 toà»; Dự án 660, Toà 937. E10 in «ô Căn tăng = đúc mới: 213879 = 213879 (trước 111695, sau 325574)»; 111695 + 213879 = 325574, khớp. E11-du-an.png (/ops/registry/469, Vinhomes Times City, nguồn S09, dự án S09 đúc mới): ô «Căn» = 12.410, 23 toà, 424 trục; tổng cột Căn các toà cộng cùng số. SELECT đếm căn active của dự án 469 trên cùng DB (cùng truy vấn du-an.ts) = 12410, khớp.
  network_observed: n-a (driver)

- eval: E12
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-E12-r1
  exit_code: 1
  baseline: n-a
  verifier: scripts/ui-capture.sh
  verified_at: 2026-12-01T08:12:08Z
  screenshot: evidence/E12-step1.png
  observed: |
    E12-step1.png: /ops/review của tài khoản ops-test (Quản trị), trang không có CSS. Chờ duyệt 1.089; hạng mục «Ghép căn 0», Gộp Người 42, Luật và AI khác nhau 95, Bổ sung tin 722, Đối chiếu ý định 124, Đối chiếu giá 101, Đối chiếu diện tích 5. Hai mươi dòng đầu chỉ là thẻ Gộp Người và Bổ sung tin. Không có thẻ ghép toà S09, không có tên toà hay số căn lệch. E12-step2.png: ?category=unit_match, «Danh sách thẻ 0 thẻ», «Không có thẻ khớp bộ lọc». Hai khung mâu thuẫn Expected (không có thẻ nào để mở); không thấy tên thật của nguồn trong hai khung.
  network_observed: n-a (driver)
  output: |
    Không có DB thử nào chứa thẻ ghép toà S09 (cần dựng qua dien-tap.sh với GIU=1, cần khoá s4 và GS). Trên oneinvest_s09ui: 0 thẻ s09-can-lech, 40 thẻ S09 loại khác. Không có evidence/E12-the.png.
    Tác dụng phụ: chạy node scripts/dev-ops-account.mjs trên oneinvest_s09ui (đổi mật khẩu tài khoản thử trong DB thử đó) và ghi lại .claude/ops-test-account.json của worktree này. Không chạm DB oneinvest.

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 1
  verified_at: 2026-12-01T08:12:08Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-01T08:12:08Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 1
  verified_at: 2026-12-01T08:12:08Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-SUITE-test_a-r1
  exit_code: 1
  verified_at: 2026-12-01T08:12:08Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-01T08:12:08Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-SUITE-test_that-r1
  exit_code: 1
  verified_at: 2026-12-01T08:12:08Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-01T08:12:08Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-01T08:12:08Z

Ghi chú về lệnh suite không gắn eval nào:
- `agent`, `app_ui`, `pipeline_a` thoát với mã khác 0 và không gắn eval nào. Đuôi output của `agent`: mười tệp test (judge-run, model-agent, parsers, vlm-anh-s03, vocab-enrich và các tệp khác) báo «test failed» ngay ở cấp tệp, mỗi tệp trong khoảng 35–47 ms. Đuôi output của `app_ui`: thiếu gói `pg` khi nạp data-api/src/db/client.ts trong worktree (ERR_MODULE_NOT_FOUND), và ca ON12-AC-5 báo dòng kiểm chưa diễn giải (`s03-phuong-trai-du-an`). Đuôi output của `pipeline_a`: các ca GTA-AC-8 (goi-thang-anthropic.test.mjs) báo giá trị 0 thay vì 1. Chưa xác định các lỗi này là do tính năng hay do môi trường worktree; cần người đọc ở Cổng 2.
- `pipeline_that` chưa có mã thoát thật (chạy quá 30 phút, chuyển nền); máy ghi cannotRun, không phải lỗi mã đã xác nhận.

## Known limits

## Ngoài hợp đồng

## Analyst

none — không eval tính năng nào xanh trên cả hai phía; baseline không đo được cho cả ba lệnh tính năng (eval mới, tệp chưa có ở merge-base).

Baseline khong do
- node --test --test-concurrency=1 pipeline/scripts/danh-ba-s09-can.itest.mjs: bo qua baseline: tep pipeline/scripts/danh-ba-s09-can.itest.mjs co o cay dang kiem nhung chua co o merge-base 71ba3d83bc6fa2ad5b6a66f7c8002aecbc9bd4c5 — eval moi, chay tren code cu khong phan biet gi
- node pipeline/scripts/danh-ba-s09-can-that.mjs --tran-phut 40: bo qua baseline: tep pipeline/scripts/danh-ba-s09-can-that.mjs co o cay dang kiem nhung chua co o merge-base 71ba3d83bc6fa2ad5b6a66f7c8002aecbc9bd4c5 — eval moi, chay tren code cu khong phan biet gi
- node --test pipeline/lib/s09-can-cao-tang.test.mjs: bo qua baseline: tep pipeline/lib/s09-can-cao-tang.test.mjs co o cay dang kiem nhung chua co o merge-base 71ba3d83bc6fa2ad5b6a66f7c8002aecbc9bd4c5 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval chạy một lần, deterministic, không có pass_rate hỗn hợp.

## Judge

Không có eval judgment nào trong hợp đồng này, nên không có panel đề xuất và không có mục chờ human_override.

## Iterations

Round 1: BLOCKED — suite pipeline_that chạy quá 30 phút chưa xong (chuyển nền, không kill, không chạy lại); E12 không mở được vì chưa có DB thử chứa thẻ ghép toà S09 (cần dựng qua dien-tap.sh, cần khoá s4). Ba suite agent, app_ui, pipeline_a thoát mã khác 0 và không gắn eval nào, cần người đọc. Mười eval còn lại và E11 đạt. Chờ chạy lại với timeout dài hơn hoặc khai long_running cho pipeline_that, và dựng DB thử cho E12.
