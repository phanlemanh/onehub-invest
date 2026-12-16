---
schema_version: 2
feature_slug: danh-ba-len-cloud
verdict: BLOCKED
failed_evals: []
reason: "bash pipeline/scripts/danh-ba-cloud-db.sh dung (eval E11): vuot thoi luong khai (long_running) — lenh cho tra __QUA_HAN, chua co dong __EXIT=. Cach go: chay lai voi tool timeout dai hon, khong phai loi code."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: d7b1be4e482cfc809f4b5058b4bbb3a0109e8f5f
human_signoff:
---

# Evidence Report: danh-ba-len-cloud

Round 3. Nội dung thay trọn round cũ; lịch sử round nằm ở mục Iterations.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-1 | test | PASS |
| E3 | AC-2 | test | PASS |
| E4 | AC-3 | test | PASS |
| E5 | AC-4 | test | PASS |
| E6 | AC-5 | test | PASS |
| E7 | AC-7 | test | PASS |
| E8 | AC-8 | test | PASS |
| E9 | AC-8 | test | PASS |
| E10 | AC-9 | test | PASS |
| E11 | AC-6 | test | BLOCKED |
| E12 | AC-10 | test | PASS |
| E13 | AC-10 | judgment | PASS (đề xuất của hội đồng, chờ người) |
| E14 | AC-2 | test | PASS |
| E15 | AC-11 | test | PASS |
| E16 | AC-12 | test | PASS |
| E17 | AC-3 | test | PASS |
| E18 | AC-8 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-danh-ba-len-cloud-E1-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dn4_view
  verified_at: 2026-12-16T08:41:45Z
  output: |
    ℹ duration_ms 2738905.15425
    __EXIT=0

- eval: E8
  run_id: minted-danh-ba-len-cloud-E8-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dn4_view
  verified_at: 2026-12-16T08:41:45Z
  output: |
    ℹ duration_ms 2738905.15425
    __EXIT=0

- eval: E2
  run_id: minted-danh-ba-len-cloud-E2-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dn4_dem
  verified_at: 2026-12-16T08:41:45Z
  output: |
    registry_buildings.building_name: 1
    __EXIT=0

- eval: E14
  run_id: minted-danh-ba-len-cloud-E14-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dn4_dem
  verified_at: 2026-12-16T08:41:45Z
  output: |
    registry_buildings.building_name: 1
    __EXIT=0

- eval: E3
  run_id: oneinvest_suite_dn4s_48272
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dn4_sync
  verified_at: 2026-12-16T08:41:45Z
  output: |
    ℹ duration_ms 1511132.772416
    __EXIT=0

- eval: E4
  run_id: oneinvest_suite_dn4s_48272
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dn4_sync
  verified_at: 2026-12-16T08:41:45Z
  output: |
    ℹ duration_ms 1511132.772416
    __EXIT=0

- eval: E9
  run_id: oneinvest_suite_dn4s_48272
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dn4_sync
  verified_at: 2026-12-16T08:41:45Z
  output: |
    ℹ duration_ms 1511132.772416
    __EXIT=0

- eval: E5
  run_id: minted-danh-ba-len-cloud-E5-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dn4_ddl
  verified_at: 2026-12-16T08:41:45Z
  output: |
    ℹ duration_ms 39728.054834
    __EXIT=0

- eval: E6
  run_id: minted-danh-ba-len-cloud-E6-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dn4_api
  verified_at: 2026-12-16T08:41:45Z
  output: |
    ℹ duration_ms 1582354.522625
    __EXIT=0

- eval: E7
  run_id: minted-danh-ba-len-cloud-E7-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dn4_api
  verified_at: 2026-12-16T08:41:45Z
  output: |
    ℹ duration_ms 1582354.522625
    __EXIT=0

- eval: E10
  run_id: minted-danh-ba-len-cloud-E10-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dn4_api
  verified_at: 2026-12-16T08:41:45Z
  output: |
    ℹ duration_ms 1582354.522625
    __EXIT=0

- eval: E18
  run_id: minted-danh-ba-len-cloud-E18-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dn4_api
  verified_at: 2026-12-16T08:41:45Z
  output: |
    ℹ duration_ms 1582354.522625
    __EXIT=0

- eval: E11
  run_id: minted-danh-ba-len-cloud-E11-r3
  baseline: n-a
  verifier: config:executors.test.dn4_dung
  verified_at: 2026-12-16T08:41:45Z
  status: BLOCKED — lệnh chạy quá thời lượng khai (long_running), kết quả trả về dấu __QUA_HAN, chưa có dòng kết thúc __EXIT=; không phải lỗi mã.
  output: |
    so-route-danh-ba: mẫu 55 toà (L4 trong mẫu: 5), 210 căn, 36 dự án, 100 lời tra căn
    so-route-danh-ba: lệch được phép — đổi nút vùng 228, toà L4 37, city null → tên phường 95; lệch chặn 0
    __QUA_HAN

- eval: E12
  run_id: minted-danh-ba-len-cloud-E12-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dn4_do
  verified_at: 2026-12-16T08:41:45Z
  output: |
    ℹ duration_ms 86919.127416
    __EXIT=0

- eval: E15
  run_id: minted-danh-ba-len-cloud-E15-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dn4_du_an
  verified_at: 2026-12-16T08:41:45Z
  output: |
    ℹ duration_ms 1035950.99175
    __EXIT=0

- eval: E16
  run_id: minted-danh-ba-len-cloud-E16-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dn4_du_an
  verified_at: 2026-12-16T08:41:45Z
  output: |
    ℹ duration_ms 1035950.99175
    __EXIT=0

- eval: E17
  run_id: minted-danh-ba-len-cloud-E17-r3
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-16T08:41:45Z
  output: |
    __EXIT=0

### Judgment

- eval: E13
  judged_by: judge-subagent (fresh context), đề xuất PASS
  verdict: PASS
  rationale: Ba việc cần lời riêng (bước 2 DDL cloud, bước 5 lượt sync đầu, bước 6 deploy data-api) đều có đủ năm mục; cách lùi bước 2 nêu đúng bốn bảng DDL tạo và chỉ mục registry_buildings_region_idx.
  panel (đề xuất, mỗi lens một phiếu):
  - domain-correctness: PASS — Ba việc cần lời riêng có đủ năm mục: lệnh áp, số chạy thử, sao lưu trước, cách lùi, lệnh kiểm sau. Cách lùi bước 2 là DROP TABLE đúng bốn bảng registry_building_names, registry_units, registry_code_hashes, registry_building_listing_counts, và gỡ chỉ mục registry_buildings_region_idx là chỉ mục duy nhất tệp DDL thêm vào bảng có sẵn. Các chỉ mục còn lại, REVOKE và COMMENT đi theo bốn bảng khi xoá.
  - operational-feasibility: PASS — Ba việc (DDL cloud ở Bước 2, lượt sync đầu ở Bước 5, deploy data-api ở Bước 6) trong ap.md có đủ năm thứ. Cách lùi Bước 2 DROP bốn bảng và DROP INDEX registry_buildings_region_idx, đúng bằng những gì tệp DDL tạo, gồm cả chỉ mục thêm vào registry_buildings; ap.md giữ bảng registry_buildings có sẵn.
  - spec-alignment: PASS — Ba việc đều có đủ năm mục. Cách lùi bước 2 DROP đúng bốn bảng DDL tạo và gỡ chỉ mục registry_buildings_region_idx, đối tượng duy nhất DDL thêm vào bảng có sẵn; chỉ mục và comment trên bốn bảng mới tự mất theo bảng.
  human_override:  # chi nguoi ghi

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-danh-ba-len-cloud-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 0
  verified_at: 2026-12-16T08:41:45Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-danh-ba-len-cloud-SUITE-lint-r3
  exit_code: 0
  verified_at: 2026-12-16T08:41:45Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-danh-ba-len-cloud-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r3
  exit_code: 0
  verified_at: 2026-12-16T08:41:45Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-danh-ba-len-cloud-SUITE-test_a-r3
  exit_code: 0
  verified_at: 2026-12-16T08:41:45Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-danh-ba-len-cloud-SUITE-test_b-r3
  exit_code: 0
  verified_at: 2026-12-16T08:41:45Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-danh-ba-len-cloud-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-12-16T08:41:45Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-danh-ba-len-cloud-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2026-12-16T08:41:45Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-danh-ba-len-cloud-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r3
  exit_code: 0
  verified_at: 2026-12-16T08:41:45Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đo được baseline đều red trên baseline (có phân biệt). Lệnh suite xanh cả hai phía là regression-guard bình thường, không liệt kê.

Baseline không đo:
- bash db/db-thu.sh oneinvest_suite_dn4v --chay node --test --test-concurrency=1 pipeline/tests/danh-ba-len-cloud.itest.mjs: bo qua baseline: tep pipeline/tests/danh-ba-len-cloud.itest.mjs co o cay dang kiem nhung chua co o merge-base f0b26e96b1419b7209b98207f449e0f9c4d792c1 — eval moi, chay tren code cu khong phan biet gi
- bash pipeline/scripts/danh-ba-cloud-db.sh dem: bo qua baseline: tep pipeline/scripts/danh-ba-cloud-db.sh co o cay dang kiem nhung chua co o merge-base f0b26e96b1419b7209b98207f449e0f9c4d792c1 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_dn4s --chay node --test --test-concurrency=1 pipeline/sync-cloud-danh-ba.test.mjs: bo qua baseline: tep pipeline/sync-cloud-danh-ba.test.mjs co o cay dang kiem nhung chua co o merge-base f0b26e96b1419b7209b98207f449e0f9c4d792c1 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_dn4d --chay node --test --test-concurrency=1 pipeline/tests/danh-ba-len-cloud-ddl.itest.mjs: bo qua baseline: tep pipeline/tests/danh-ba-len-cloud-ddl.itest.mjs co o cay dang kiem nhung chua co o merge-base f0b26e96b1419b7209b98207f449e0f9c4d792c1 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_dn4a --chay sh -c 'node pipeline/scripts/ap-danh-ba-cloud-db.mjs && cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/properties-ban-chieu.test.ts test/properties.test.ts test/dong-ba-route.test.ts test/ban-mau-tra-can.test.ts': bo qua baseline: tep pipeline/scripts/ap-danh-ba-cloud-db.mjs co o cay dang kiem nhung chua co o merge-base f0b26e96b1419b7209b98207f449e0f9c4d792c1 — eval moi, chay tren code cu khong phan biet gi
- bash pipeline/scripts/danh-ba-cloud-db.sh dung: bo qua baseline: tep pipeline/scripts/danh-ba-cloud-db.sh co o cay dang kiem nhung chua co o merge-base f0b26e96b1419b7209b98207f449e0f9c4d792c1 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_dn4o --chay node --test --test-concurrency=1 pipeline/scripts/do-danh-ba-cloud.test.mjs: bo qua baseline: tep pipeline/scripts/do-danh-ba-cloud.test.mjs co o cay dang kiem nhung chua co o merge-base f0b26e96b1419b7209b98207f449e0f9c4d792c1 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_dn4p --chay sh -c 'node pipeline/scripts/ap-danh-ba-cloud-db.mjs && cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/projects.test.ts': bo qua baseline: tep pipeline/scripts/ap-danh-ba-cloud-db.mjs co o cay dang kiem nhung chua co o merge-base f0b26e96b1419b7209b98207f449e0f9c4d792c1 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval chạy nhiều lần đều đồng đều (mọi eval chạy một lần, deterministic).

## Iterations

Round 1: lịch sử không chép lại ở bản này; xem bản round trước (có lượt sửa vòng 1, commit 28744c8f3).
Round 2: lịch sử không chép lại ở bản này; xem bản round trước.
Round 3: E11 BLOCKED — lệnh dung vượt thời lượng khai, chưa có dòng kết thúc; không eval nào fail. Cần chạy lại E11 với tool timeout dài hơn.
