---
schema_version: 2
feature_slug: danh-ba-len-cloud
verdict: BLOCKED
failed_evals: [E6, E7, E10]
reason: "Lệnh `node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'` (E17) vượt thời lượng khai (long_running): lệnh chờ trả __QUA_HAN, chưa có dòng __EXIT. Ngoài ra ba eval E6, E7, E10 đỏ thật trên lệnh dn4_api; xem mục Evidence."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: fdb0b17f16891d1d68ebfc794a7264424e2f6d1f
human_signoff:
---

# Evidence Report: danh-ba-len-cloud

Vòng 2 (round 2). Nội dung này thay trọn báo cáo vòng trước; lịch sử vòng nằm ở mục Iterations.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-1 | test | PASS |
| E3 | AC-2 | test | PASS |
| E4 | AC-3 | test | PASS |
| E5 | AC-4 | test | PASS |
| E6 | AC-5 | test | FAIL |
| E7 | AC-7 | test | FAIL |
| E8 | AC-8 | test | PASS |
| E9 | AC-8 | test | PASS |
| E10 | AC-9 | test | FAIL |
| E11 | AC-6 | test | PASS |
| E12 | AC-10 | test | PASS |
| E13 | AC-10 | judgment | PENDING (đề xuất PASS, chờ người) |
| E14 | AC-2 | test | PASS |
| E15 | AC-11 | test | PASS |
| E16 | AC-12 | test | PASS |
| E17 | AC-3 | test | BLOCKED |

## Evidence

- eval: E1
  run_id: minted-danh-ba-len-cloud-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dn4_view
  verified_at: 2026-12-16T05:49:12Z
  output: |
    lệnh: bash db/db-thu.sh oneinvest_suite_dn4v --chay node --test --test-concurrency=1 pipeline/tests/danh-ba-len-cloud.itest.mjs
    ℹ duration_ms 2586696.725208
    __EXIT=0

- eval: E8
  run_id: minted-danh-ba-len-cloud-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dn4_view
  verified_at: 2026-12-16T05:49:12Z
  output: |
    cùng lệnh với E1 (một lượt chạy phủ cả hai eval)
    ℹ duration_ms 2586696.725208
    __EXIT=0

- eval: E2
  run_id: minted-danh-ba-len-cloud-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dn4_dem
  verified_at: 2026-12-16T05:49:12Z
  output: |
    lệnh: bash pipeline/scripts/danh-ba-cloud-db.sh dem
    registry_buildings.building_name: 1
    __EXIT=0

- eval: E14
  run_id: minted-danh-ba-len-cloud-E14-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dn4_dem
  verified_at: 2026-12-16T05:49:12Z
  output: |
    cùng lệnh với E2 (một lượt chạy phủ cả hai eval)
    registry_buildings.building_name: 1
    __EXIT=0

- eval: E3
  run_id: bdw77dned
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dn4_sync
  verified_at: 2026-12-16T05:49:12Z
  output: |
    lệnh: bash db/db-thu.sh oneinvest_suite_dn4s --chay node --test --test-concurrency=1 pipeline/sync-cloud-danh-ba.test.mjs
    __EXIT=0

- eval: E4
  run_id: bdw77dned
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dn4_sync
  verified_at: 2026-12-16T05:49:12Z
  output: |
    cùng lệnh với E3 (một lượt chạy phủ E3, E4, E9)
    __EXIT=0

- eval: E9
  run_id: bdw77dned
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dn4_sync
  verified_at: 2026-12-16T05:49:12Z
  output: |
    cùng lệnh với E3 (một lượt chạy phủ E3, E4, E9)
    __EXIT=0

- eval: E5
  run_id: minted-danh-ba-len-cloud-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dn4_ddl
  verified_at: 2026-12-16T05:49:12Z
  output: |
    lệnh: bash db/db-thu.sh oneinvest_suite_dn4d --chay node --test --test-concurrency=1 pipeline/tests/danh-ba-len-cloud-ddl.itest.mjs
    ℹ duration_ms 39347.217041
    __EXIT=0

- eval: E6
  run_id: minted-danh-ba-len-cloud-E6-r2
  exit_code: 1
  baseline: n-a
  verifier: config:executors.test.dn4_api
  verified_at: 2026-12-16T05:49:12Z
  output: |
    lệnh: bash db/db-thu.sh oneinvest_suite_dn4a --chay sh -c 'node pipeline/scripts/ap-danh-ba-cloud-db.mjs && cd data-api && node --import tsx --test ... test/properties-ban-chieu.test.ts test/properties.test.ts test/dong-ba-route.test.ts'
    ✖ PB17-AC-2 đệm không giữ danh sách rỗng
      PB17 đệm giữ danh sách rỗng: liet-ma-toa 200 - ≠ 400 SOURCE_CODE_NOT_ACCEPTED
      PB17 đệm giữ danh sách rỗng: tra-c1 200 total=0 ≠ 200 unt_01PB6705440000000000000001
    ✖ PB6-AC-6 không lộ (chạy sau cùng, soát mọi thân đã gom)
      PB6-AC-6 không thân nào có toà cấy — ca soát rỗng nghĩa
    __EXIT=1

- eval: E7
  run_id: minted-danh-ba-len-cloud-E7-r2
  exit_code: 1
  baseline: n-a
  verifier: config:executors.test.dn4_api
  verified_at: 2026-12-16T05:49:12Z
  output: |
    cùng lệnh với E6 (một lượt chạy phủ E6, E7, E10); lệnh đỏ, hai ca PB17-AC-2 và PB6-AC-6 trong bộ properties.test.ts như trên.
    Ghi chú người soát: ca DN4-AC-7/khong-chu-ro trong properties-ban-chieu.test.ts assert MOI_MA.length === 4 trong khi MA có 5 phần tử, xem review-findings.md.

- eval: E10
  run_id: minted-danh-ba-len-cloud-E10-r2
  exit_code: 1
  baseline: n-a
  verifier: config:executors.test.dn4_api
  verified_at: 2026-12-16T05:49:12Z
  output: |
    cùng lệnh với E6 (một lượt chạy phủ E6, E7, E10); lệnh đỏ như trên.

- eval: E11
  run_id: minted-danh-ba-len-cloud-E11-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dn4_dung
  verified_at: 2026-12-16T05:49:12Z
  output: |
    lệnh: bash pipeline/scripts/danh-ba-cloud-db.sh dung
    so-route-danh-ba: chiều đỏ --cay-lech đỏ đúng khoá
    __EXIT=0

- eval: E12
  run_id: minted-danh-ba-len-cloud-E12-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dn4_do
  verified_at: 2026-12-16T05:49:12Z
  output: |
    lệnh: bash db/db-thu.sh oneinvest_suite_dn4o --chay node --test --test-concurrency=1 pipeline/scripts/do-danh-ba-cloud.test.mjs
    ℹ duration_ms 88228.553875
    __EXIT=0

- eval: E15
  run_id: minted-danh-ba-len-cloud-E15-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dn4_du_an
  verified_at: 2026-12-16T05:49:12Z
  output: |
    lệnh: bash db/db-thu.sh oneinvest_suite_dn4p --chay sh -c 'node pipeline/scripts/ap-danh-ba-cloud-db.mjs && cd data-api && node --import tsx --test ... test/projects.test.ts'
    ℹ duration_ms 989415.429417
    __EXIT=0

- eval: E16
  run_id: minted-danh-ba-len-cloud-E16-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dn4_du_an
  verified_at: 2026-12-16T05:49:12Z
  output: |
    cùng lệnh với E15 (một lượt chạy phủ cả hai eval)
    ℹ duration_ms 989415.429417
    __EXIT=0

- eval: E17
  run_id: r2-l9-1-20261216054912
  exit_code: 1
  baseline: n-a
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-16T05:49:12Z
  output: |
    lệnh: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
    BLOCKED: vượt thời lượng khai (long_running); lệnh chờ trả __QUA_HAN, chưa có dòng __EXIT.
    [__EXIT che]143
    __QUA_HAN

### Judgment

- eval: E13
  judged_by: hội đồng judge (ba lens, fresh context)
  verdict: PASS (đề xuất)
  rationale: Ba việc cần lời riêng (bước 2 DDL cloud, bước 5 lượt sync đầu, bước 6 deploy data-api) đều có đủ năm mục. Cách lùi bước 2 là DROP TABLE đúng bốn bảng tệp DDL tạo. Khe nhỏ, ba lens cùng nêu: chỉ mục registry_buildings_region_idx trên bảng có sẵn không được bỏ khi lùi; vô hại, nên thêm một dòng DROP INDEX.
  votes:
    - domain-correctness: PASS — năm mục đủ cho ba việc; cách lùi bước 2 trùng dòng lùi trong tệp DDL; chỉ mục registry_buildings_region_idx không bị xoá khi lùi nhưng không phải bảng.
    - operational-feasibility: PASS — năm mục đủ; cách lùi DROP TABLE đúng bốn bảng registry_building_names, registry_units, registry_code_hashes, registry_building_listing_counts; nên thêm DROP INDEX vào cách lùi.
    - spec-alignment: PASS — năm mục đủ; tệp DDL không tạo registry_buildings và ap.md không xoá bảng này; chỉ mục registry_buildings_region_idx là khe nhỏ không đổi kết luận.
  human_override:  # chi nguoi ghi

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-danh-ba-len-cloud-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-16T05:49:12Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-danh-ba-len-cloud-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-16T05:49:12Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-danh-ba-len-cloud-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-16T05:49:12Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-danh-ba-len-cloud-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-16T05:49:12Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-danh-ba-len-cloud-SUITE-test_b-r2
  exit_code: 1
  verified_at: 2026-12-16T05:49:12Z
  output: |
    ℹ tests 1088 · pass 1085 · fail 1 · skipped 2
    ✖ VL-AC-5 ma trận kiểm kê: sáu tệp đọc hằng sinh, tập ngoại lệ đúng bản ghim
      cây thật còn chỗ viết tay ngoài sổ:
      pipeline/scripts/dem-danh-ba-cloud.mjs:32 · registry_status · active,merged
      pipeline/scripts/dem-danh-ba-cloud.mjs:69 · assertion_field · living_area,bedrooms,bathrooms,property_type
      pipeline/scripts/dem-danh-ba-cloud.mjs:69 · enrich_field · bedrooms,bathrooms,property_type
    Lệnh đỏ này không gắn eval nào (hồi quy của kho); nguyên nhân nằm ở tệp mới dem-danh-ba-cloud.mjs của DN4.

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-danh-ba-len-cloud-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-16T05:49:12Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-danh-ba-len-cloud-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-16T05:49:12Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-danh-ba-len-cloud-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2026-12-16T05:49:12Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đều không có baseline đo được (n-a), không eval nào xanh cả hai phía.

Baseline khong do:
- bash db/db-thu.sh oneinvest_suite_dn4v --chay node --test --test-concurrency=1 pipeline/tests/danh-ba-len-cloud.itest.mjs: bo qua baseline: tep pipeline/tests/danh-ba-len-cloud.itest.mjs co o cay dang kiem nhung chua co o merge-base f0b26e96b1419b7209b98207f449e0f9c4d792c1 — eval moi, chay tren code cu khong phan biet gi
- bash pipeline/scripts/danh-ba-cloud-db.sh dem: bo qua baseline: tep pipeline/scripts/danh-ba-cloud-db.sh co o cay dang kiem nhung chua co o merge-base f0b26e96b1419b7209b98207f449e0f9c4d792c1 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_dn4s --chay node --test --test-concurrency=1 pipeline/sync-cloud-danh-ba.test.mjs: bo qua baseline: tep pipeline/sync-cloud-danh-ba.test.mjs co o cay dang kiem nhung chua co o merge-base f0b26e96b1419b7209b98207f449e0f9c4d792c1 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_dn4d --chay node --test --test-concurrency=1 pipeline/tests/danh-ba-len-cloud-ddl.itest.mjs: bo qua baseline: tep pipeline/tests/danh-ba-len-cloud-ddl.itest.mjs co o cay dang kiem nhung chua co o merge-base f0b26e96b1419b7209b98207f449e0f9c4d792c1 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_dn4a --chay sh -c 'node pipeline/scripts/ap-danh-ba-cloud-db.mjs && cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/properties-ban-chieu.test.ts test/properties.test.ts test/dong-ba-route.test.ts': bo qua baseline: tep pipeline/scripts/ap-danh-ba-cloud-db.mjs co o cay dang kiem nhung chua co o merge-base f0b26e96b1419b7209b98207f449e0f9c4d792c1 — eval moi, chay tren code cu khong phan biet gi
- bash pipeline/scripts/danh-ba-cloud-db.sh dung: bo qua baseline: tep pipeline/scripts/danh-ba-cloud-db.sh co o cay dang kiem nhung chua co o merge-base f0b26e96b1419b7209b98207f449e0f9c4d792c1 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_dn4o --chay node --test --test-concurrency=1 pipeline/scripts/do-danh-ba-cloud.test.mjs: bo qua baseline: tep pipeline/scripts/do-danh-ba-cloud.test.mjs co o cay dang kiem nhung chua co o merge-base f0b26e96b1419b7209b98207f449e0f9c4d792c1 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_dn4p --chay sh -c 'node pipeline/scripts/ap-danh-ba-cloud-db.mjs && cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/projects.test.ts': bo qua baseline: tep pipeline/scripts/ap-danh-ba-cloud-db.mjs co o cay dang kiem nhung chua co o merge-base f0b26e96b1419b7209b98207f449e0f9c4d792c1 — eval moi, chay tren code cu khong phan biet gi
- node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that': baseline vuot tran 180 giay/lenh — da dung ca cay tien trinh; BLOCKED ha tang, khong phai ket qua cua code cu

## Variance

none — mọi eval multi-run đều đồng nhất (không eval nào chạy nhiều lần).

## Iterations

Round 1: S4 vòng 1 BLOCKED tại a833fb0a (M5) — E17 (pipeline_that) bị tác tử chấm giết sau 30′ vì chưa khai long_running; sau đó sửa mã (28744c8f3) và thêm hồ sơ áp (fdb0b17f1).
Round 2: E6, E7, E10 đỏ trên lệnh dn4_api (hai ca PB17-AC-2 và PB6-AC-6 của properties.test.ts đỏ; ca khong-chu-ro của properties-ban-chieu.test.ts assert số mã cứng 4 trong khi có 5 phần tử); E17 BLOCKED vì vượt thời lượng khai (lệnh chờ trả __QUA_HAN, chưa có dòng __EXIT); lệnh suite pipeline_b đỏ ở ca VL-AC-5 do dem-danh-ba-cloud.mjs chưa vào sổ vocab-lint. Trả lại cho phần viết mã; E17 cần chạy lại với thời lượng tool dài hơn.
