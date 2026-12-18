---
schema_version: 2
feature_slug: danh-sach-moi-gioi
verdict: REJECT
failed_evals: [E9, E14]
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 570a0109f2109c90fb157256a106459a4bf7fb78
human_signoff:
---

# Evidence Report: danh-sach-moi-gioi

Round 1. Hai eval E9 và E14 đỏ trên bản chép DB máy thu: câu lọc thị trường và lọc phường cùng dự án vượt trần 1.000 ms. Một lệnh suite (app_ui) cũng đỏ, không gắn eval nào.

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
| E9 | AC-9 | script | FAIL |
| E10 | AC-9 | ui-check | PASS |
| E11 | AC-9 | script | PASS |
| E12 | AC-9 | script | PASS |
| E13 | AC-7 | test | PASS |
| E14 | AC-3 | script | FAIL |

## Evidence

- eval: E1
  run_id: minted-danh-sach-moi-gioi-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ds_moi_gioi
  verified_at: 2026-12-18T12:51:41Z
  output: |
    Lệnh: cd app && bash ../db/db-thu.sh oneinvest_suite_dsm --chay node --import tsx --test --test-concurrency=1 tests/danh-sach-moi-gioi.test.tsx tests/danh-sach-moi-gioi-sheet.test.tsx
    ℹ duration_ms 5445.915

- eval: E2
  run_id: minted-danh-sach-moi-gioi-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ds_moi_gioi
  verified_at: 2026-12-18T12:51:41Z
  output: |
    Cùng lệnh với E1 (hai tệp test, một lượt chạy).
    ℹ duration_ms 5445.915

- eval: E3
  run_id: minted-danh-sach-moi-gioi-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ds_moi_gioi
  verified_at: 2026-12-18T12:51:41Z
  output: |
    Cùng lệnh với E1 (hai tệp test, một lượt chạy).
    ℹ duration_ms 5445.915

- eval: E4
  run_id: minted-danh-sach-moi-gioi-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ds_moi_gioi
  verified_at: 2026-12-18T12:51:41Z
  output: |
    Cùng lệnh với E1 (hai tệp test, một lượt chạy).
    ℹ duration_ms 5445.915

- eval: E5
  run_id: minted-danh-sach-moi-gioi-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ds_moi_gioi
  verified_at: 2026-12-18T12:51:41Z
  output: |
    Cùng lệnh với E1 (hai tệp test, một lượt chạy).
    ℹ duration_ms 5445.915

- eval: E6
  run_id: minted-danh-sach-moi-gioi-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ds_moi_gioi
  verified_at: 2026-12-18T12:51:41Z
  output: |
    Cùng lệnh với E1 (hai tệp test, một lượt chạy).
    ℹ duration_ms 5445.915

- eval: E7
  run_id: minted-danh-sach-moi-gioi-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ds_moi_gioi
  verified_at: 2026-12-18T12:51:41Z
  output: |
    Cùng lệnh với E1 (hai tệp test, một lượt chạy).
    ℹ duration_ms 5445.915

- eval: E8
  run_id: minted-danh-sach-moi-gioi-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ds_moi_gioi
  verified_at: 2026-12-18T12:51:41Z
  output: |
    Cùng lệnh với E1 (hai tệp test, một lượt chạy).
    ℹ duration_ms 5445.915

- eval: E9
  run_id: minted-danh-sach-moi-gioi-E9-r1
  exit_code: 1
  baseline: n-a
  verifier: config:executors.script.dsm_that
  verified_at: 2026-12-18T12:51:41Z
  output: |
    Lệnh: cd app && bash ../db/db-thu.sh oneinvest_suite_dsmt --chay node --import tsx tests/danh-sach-moi-gioi-that.ts
    Các phần (a) đến (f) của E9 đều khớp đếm độc lập, lệch 0:
    (a) năm ô không lọc · trang {"moiGioi":7486,"dangHoatDong":6413,"xacMinh":6402,"suyRa":374,"chuaCoSo":710} · độc lập cùng số
    (b) Sẵn sàng gọi · số xác minh 6402 · mốc gốc 5 · số suy ra 374
    (c) trang 1 mặc định 100 người · người 0 tin 0
    (d) phường vn-hcmc-tan-son-nhi · tập trang 1288 · độc lập 1288 · sót 0 · thừa 0
    (f) thứ tự 100 người đầu lọc phường: khớp 100/100 vị trí
    (e) hồ sơ người đầu mức xác minh: lỗi dựng 0 · vùng lỗi 0
    Lệnh thoát đỏ vì phần E14 chạy cùng lệnh: DSM-AC-3 câu lọc chậm — báo GS

- eval: E14
  run_id: minted-danh-sach-moi-gioi-E14-r1
  exit_code: 1
  baseline: n-a
  verifier: config:executors.script.dsm_that
  verified_at: 2026-12-18T12:51:41Z
  output: |
    (E14) bản chép: parties 62622 · sale_offer_records 210230 · DB máy thu: không có --goc-url
    (1) lọc phường: trung vị 237 ms (268, 237, 228)
    (2) lọc thị trường: trung vị 875 ms (633, 896, 875) · DSM-AC-3 vượt 500 ms — mở hàng tính sẵn người × khu (Known limits)
    (3) lọc phường cùng dự án: trung vị 788 ms (788, 820, 757) · vượt 500 ms
    (4) hàng số không lọc: 17 ms · hàng số lọc phường: 608 ms · vượt 500 ms
    (5) mục lọc khu: 633 ms · mục lọc dự án: 1694 ms (1897, 1694, 1682) · vượt 500 ms và vượt trần 1.000 ms
    (6) xếp điểm × tỉ lệ lọc phường trang 2: 285 ms · lọc thị trường trang 2: 966 ms · vượt 500 ms
    DSM-AC-3 câu lọc chậm — báo GS
    Câu (5) lọc dự án 1694 ms vượt trần 1.000 ms của hợp đồng nên E14 đỏ.

- eval: E10
  run_id: E10-ui-check
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.ui_check
  verified_at: 2026-12-18T12:51:41Z
  screenshot: evidence/E10-step1.png
  observed: |
    Step1 (1280 sáng, không lọc): tiêu đề «Danh bạ người», hàng số 5 ô: Môi giới 7.486, Đang hoạt động 6.413, Sẵn sàng gọi · số xác minh 6.402, số suy ra 374, Chưa có số 710; khớp --chi-dem lệch 0. Step2 (lọc Tân Sơn Nhì + Số xác minh): hàng số 683 / 610 / 648 / 2 / 33, huy hiệu «Xếp theo điểm theo khu», mỗi hàng nhãn «số xác minh», điểm giảm dần.
    Step3: sheet mở bên phải đúng người hàng đầu, có «Mở hồ sơ»; thẻ Liên hệ lỗi bố cục nhỏ (chữ chồng, badge bị cắt mép). Step4 số suy ra: 4 người, điểm khu giảm dần. Step5 tối đọc được. Step6 390 px không tràn ngang. Step7 viewer: không lọc liên hệ, không cột Điểm, không nhãn mức liên hệ, tên và số «Ẩn với vai Người xem», hàng số vẫn hiện. Không ảnh nào lộ email, ngày sinh, giới tính, mã Zalo.
  network_observed: n-a (driver)

- eval: E11
  run_id: design-gate-8cf3e37dd1
  exit_code: 0
  baseline: red
  verifier: config:executors.design.dsm_gate
  verified_at: 2026-12-18T12:51:41Z
  output: |
    design-gate --jsdom chạy trên app/src/app/ops/people/page.tsx và từng tệp people-*.tsx, mọi tệp xanh.

- eval: E12
  run_id: minted-danh-sach-moi-gioi-E12-r1
  exit_code: 0
  baseline: green
  verifier: config:executors.design.floor
  verified_at: 2026-12-18T12:51:41Z
  output: |
    design-floor-s4 --root . không báo hex thô mới.

- eval: E13
  run_id: minted-danh-sach-moi-gioi-E13-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.test.danh_ba_ops
  verified_at: 2026-12-18T12:51:41Z
  output: |
    Lệnh: cd app && node --import tsx --test tests/danh-ba-nguoi-tren-ops.test.tsx
    ℹ duration_ms 5414.003625

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-danh-sach-moi-gioi-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-18T12:51:41Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-danh-sach-moi-gioi-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-18T12:51:41Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-danh-sach-moi-gioi-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 1
  verified_at: 2026-12-18T12:51:41Z
  note: lệnh suite đỏ, không gắn eval nào; đuôi log cho DTD-2 và DTD-3 xanh (3 ca, 0 fail) nhưng lệnh vẫn thoát đỏ, cần soi log trọn ở evidence để tìm ca gây đỏ.

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-danh-sach-moi-gioi-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-18T12:51:41Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-danh-sach-moi-gioi-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-18T12:51:41Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-danh-sach-moi-gioi-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-18T12:51:41Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-danh-sach-moi-gioi-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-18T12:51:41Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-danh-sach-moi-gioi-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-18T12:51:41Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-danh-sach-moi-gioi-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-18T12:51:41Z

## Known limits

## Ngoài hợp đồng

## Analyst

E12 (green trên cả code cũ lẫn code mới, không phân biệt được tính năng; xác nhận là regression-guard có chủ ý hay viết lại để assert hành vi mới).

Baseline không đo:
- cd app && bash ../db/db-thu.sh oneinvest_suite_dsm --chay node --import tsx --test --test-concurrency=1 tests/danh-sach-moi-gioi.test.tsx tests/danh-sach-moi-gioi-sheet.test.tsx: bo qua baseline: tep app/tests/danh-sach-moi-gioi.test.tsx co o cay dang kiem nhung chua co o merge-base f24e65c830ee4366c82280e11f72be3deda8843c — eval moi, chay tren code cu khong phan biet gi
- cd app && bash ../db/db-thu.sh oneinvest_suite_dsmt --chay node --import tsx tests/danh-sach-moi-gioi-that.ts: bo qua baseline: tep app/tests/danh-sach-moi-gioi-that.ts co o cay dang kiem nhung chua co o merge-base f24e65c830ee4366c82280e11f72be3deda8843c — eval moi, chay tren code cu khong phan biet gi

Không có hội đồng judge nào cho vòng này (không có judgment item).

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: E9, E14 failed — câu lọc thị trường, lọc phường cùng dự án và mục lọc dự án chậm trên bản chép trọn DB máy thu (mục lọc dự án 1694 ms vượt trần 1.000 ms). Lệnh suite app_ui cũng đỏ. Returned to implementation.
