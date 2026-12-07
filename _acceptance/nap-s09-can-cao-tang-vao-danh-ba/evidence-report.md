---
schema_version: 2
feature_slug: nap-s09-can-cao-tang-vao-danh-ba
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 30d50fec335ecb37aa92df255e2cbfdb20881666
human_signoff: Mạnh 2026-12-04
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
| E12 | AC-6 | ui-check | PASS |
| E13 | AC-8 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-E1-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.s09_can_db
  verified_at: 2026-12-04T05:58:23Z
  output: |
    node --test --test-concurrency=1 (ten-nguon-tang, s09-can-dung, s09-can-s08-sau, danh-ba-s09-can.itest): duration_ms 38256.021417

- eval: E2
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-E2-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.s09_can_that
  verified_at: 2026-12-04T05:58:23Z
  output: |
    danh-ba-s09-can-that: ĐẠT

- eval: E3
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-E3-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.s09_can_ham
  verified_at: 2026-12-04T05:58:23Z
  output: |
    node --test pipeline/lib/s09-can-cao-tang.test.mjs: duration_ms 60.49625

- eval: E4
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-E4-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.s09_can_db
  verified_at: 2026-12-04T05:58:23Z
  output: |
    cùng lệnh với E1: duration_ms 38256.021417

- eval: E5
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-E5-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.s09_can_db
  verified_at: 2026-12-04T05:58:23Z
  output: |
    cùng lệnh với E1: duration_ms 38256.021417

- eval: E6
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-E6-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.s09_can_db
  verified_at: 2026-12-04T05:58:23Z
  output: |
    cùng lệnh với E1: duration_ms 38256.021417

- eval: E7
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-E7-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.s09_can_db
  verified_at: 2026-12-04T05:58:23Z
  output: |
    cùng lệnh với E1: duration_ms 38256.021417

- eval: E8
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-E8-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.s09_can_db
  verified_at: 2026-12-04T05:58:23Z
  output: |
    cùng lệnh với E1: duration_ms 38256.021417

- eval: E9
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-E9-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.s09_can_db
  verified_at: 2026-12-04T05:58:23Z
  output: |
    cùng lệnh với E1: duration_ms 38256.021417

- eval: E10
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-E10-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.s09_can_that
  verified_at: 2026-12-04T05:58:23Z
  output: |
    danh-ba-s09-can-that --tran-phut 40: ĐẠT (cùng lệnh với E2)

- eval: E13
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-E13-r3
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-04T05:58:23Z
  output: |
    suite-neu-doi pipeline_that (cd pipeline && npm run test:that): duration_ms 3590550.496792

- eval: E11
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-E11-r3
  exit_code: 0
  baseline: n-a
  verifier: config:dev_server.start   # tác tử chấm lái Browser pane trên bản dev của worktree da43-man (:3471, DB oneinvest_s09canui); bản tổng hợp ghi khoá executors.ui-check không có trong config — sửa nhãn lúc ký theo tiền lệ của kho, sổ d-20261204T075827Z-69
  verified_at: 2026-12-04T05:58:23Z
  screenshot: evidence/E11-tong.png
  observed: |
    E11-tong.png (/ops/registry, đăng nhập ops-test): tiêu đề «Danh bạ», ô Dự án 660, Toà 937 (863 toà có căn · 14.937 trục), ô «Căn» = 325.574 chú thích «Ở 863 toà», ô Mã nguồn chưa nối 375, ô Căn CĐT đang bán S09 1.294. E11-du-an.png (/ops/registry/469 «Vinhomes Times City», nguồn S09, bậc «Một lời khai»): Phân khu 0, Toà 23, ô «Căn» = 12.410 chú thích «424 trục», bảng toà liệt P1 442, P10 576, P11 641, P12 704 căn. Khớp Expected.
  network_observed: n-a (driver)

- eval: E12
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-E12-r3
  exit_code: 0
  baseline: n-a
  verifier: config:dev_server.start   # tác tử chấm lái Browser pane trên bản dev của worktree da43-man (:3471, DB oneinvest_s09canui); bản tổng hợp ghi khoá executors.ui-check không có trong config — sửa nhãn lúc ký theo tiền lệ của kho, sổ d-20261204T075827Z-69
  verified_at: 2026-12-04T05:58:23Z
  screenshot: evidence/E12-the.png
  observed: |
    E12-step1.png: danh sách /ops/review, 1.023 thẻ chờ, hộp Hạng mục có «Căn lệch 104» và các hàng «Căn lệch S09: toà S8.01, BS10, S1.12…» loại Căn lệch, trạng thái Chờ duyệt. Không thấy tên nguồn thật, chỉ mã S09.
    E12-step2.png: giống step1, vì tham số category=data_quality không lọc (khác mã hạng mục).
    E12-the.png (= step3): thẻ mở #216754 «Căn lệch S09: toà R1.01». Bảng Loại lệch · Số căn: «Có cùng số căn, khác tầng» 4; các loại còn lại 0; Tổng 4. Có câu «Danh bạ giữ nguyên. Nút chỉ ghi trạng thái thẻ và nhật ký». Ba nút Đã xem, Báo số sai, Để sau. Khớp Expected: thẻ hiện tên toà và số căn lệch theo loại, chỉ hiện mã S09, không hiện tên thật của nguồn.
  network_observed: n-a (driver)

### Lệnh suite (hồi quy)

- cmd: export DBV_PG_SERVER=postgres://oneinvest:oneinvest@127.0.0.1:5433; node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 0
  verified_at: 2026-12-04T05:58:23Z

- cmd: export DBV_PG_SERVER=postgres://oneinvest:oneinvest@127.0.0.1:5433; node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-SUITE-lint-r3
  exit_code: 0
  verified_at: 2026-12-04T05:58:23Z

- cmd: export DBV_PG_SERVER=postgres://oneinvest:oneinvest@127.0.0.1:5433; node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r3
  exit_code: 0
  verified_at: 2026-12-04T05:58:23Z

- cmd: export DBV_PG_SERVER=postgres://oneinvest:oneinvest@127.0.0.1:5433; node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-SUITE-test_a-r3
  exit_code: 0
  verified_at: 2026-12-04T05:58:23Z

- cmd: export DBV_PG_SERVER=postgres://oneinvest:oneinvest@127.0.0.1:5433; node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-SUITE-test_b-r3
  exit_code: 0
  verified_at: 2026-12-04T05:58:23Z

- cmd: export DBV_PG_SERVER=postgres://oneinvest:oneinvest@127.0.0.1:5433; node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-12-04T05:58:23Z

- cmd: export DBV_PG_SERVER=postgres://oneinvest:oneinvest@127.0.0.1:5433; node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-nap-s09-can-cao-tang-vao-danh-ba-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2026-12-04T05:58:23Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đều red trên baseline hoặc là eval mới (baseline không đo được); không có eval nào green ở cả hai phía.

Baseline khong do
- export DBV_PG_SERVER=postgres://oneinvest:oneinvest@127.0.0.1:5433; node --test --test-concurrency=1 pipeline/lib/ten-nguon-tang.test.mjs pipeline/lib/s09-can-dung.test.mjs pipeline/lib/s09-can-s08-sau.test.mjs pipeline/scripts/danh-ba-s09-can.itest.mjs: bo qua baseline: tep pipeline/lib/ten-nguon-tang.test.mjs co o cay dang kiem nhung chua co o merge-base be9fc94cd422d847068bc915777740f9d2fc6ab7 — eval moi, chay tren code cu khong phan biet gi
- export DBV_PG_SERVER=postgres://oneinvest:oneinvest@127.0.0.1:5433; node pipeline/scripts/danh-ba-s09-can-that.mjs --tran-phut 40: bo qua baseline: tep pipeline/scripts/danh-ba-s09-can-that.mjs co o cay dang kiem nhung chua co o merge-base be9fc94cd422d847068bc915777740f9d2fc6ab7 — eval moi, chay tren code cu khong phan biet gi
- export DBV_PG_SERVER=postgres://oneinvest:oneinvest@127.0.0.1:5433; node --test pipeline/lib/s09-can-cao-tang.test.mjs: bo qua baseline: tep pipeline/lib/s09-can-cao-tang.test.mjs co o cay dang kiem nhung chua co o merge-base be9fc94cd422d847068bc915777740f9d2fc6ab7 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval chạy một lần, xác định, không có eval nhiều lượt.

## Judge

Không có eval judgment nào trong hợp đồng này, nên không có panel giám khảo và không có mục chờ human_override.

## Iterations

Round 1: E13 bị BLOCKED vì lệnh chạy quá 30 phút; khai long_running cho lệnh suite pipeline_that rồi chạy lại.
Round 2: không có dữ liệu trong tác vụ này.
Round 3: mọi eval E1–E13 và bảy lệnh suite đều đạt; verdict PASS.

### Re-pin lần 1 — 2026-12-05, do stale do main chạm sync-cloud.mjs + components/ops (GS 06/12)
run_id: repin-20261205T193215Z-51625
sha: 30d50fec335ecb37aa92df255e2cbfdb20881666 · suites: 8 lệnh exit 0 · evals: 11/11 eval máy đạt kỳ vọng · ngoài làn máy: E11, E12 · diff chạm vật đo ngoài làn máy: E12 — chưa chứng lại, đi vòng S4 delta
