---
schema_version: 2
feature_slug: danh-ba-len-cloud
verdict: BLOCKED
failed_evals: ["E6","E7","E10"]
reason: "Vòng 1 chưa chạy trọn bộ đo. Sáu lệnh vượt trần 30 phút chưa có dòng kết thúc hoặc dừng ở thiếu điều kiện môi trường, nên không khai được PASS hay FAIL cho E1, E8, E2, E14, E11, E15, E16 và suite pipeline_that. (1) dn4v (E1, E8): node --test chạy hơn 30 phút chưa xong, PID 91451 chưa rõ có treo không. (2) danh-ba-cloud-db.sh dem (E2, E14): chạy hơn 30 phút, tệp đầu ra rỗng. (3) danh-ba-cloud-db.sh dung (E11): chạy hơn 30 phút, evals.yaml không khai long_running cho E11 nên áp trần mặc định. (4) dn4p (E15, E16): dừng ở setup vì DB thử oneinvest_suite_dn4p thiếu public.registry_building_names (cần áp migration 173 trước), đây là thiếu môi trường chứ không phải kết quả của mã. (5) suite pipeline_that chạy hơn 30 phút chưa xong. Cách xử lý: khai long_running cho các eval chạy lâu hoặc chạy lại với tool timeout dài hơn, áp migration 173 lên DB thử dn4p, rồi chạy lại. Ba eval E6, E7, E10 chạy xong và đỏ ở mức dữ liệu thử, nằm ở failed_evals."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: a833fb0a49af84fbefb1a23fc552174d2351777e
human_signoff:
---

# Evidence Report: danh-ba-len-cloud

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | BLOCKED |
| E2 | AC-1 | test | BLOCKED |
| E3 | AC-2 | test | PASS |
| E4 | AC-3 | test | PASS |
| E5 | AC-4 | test | PASS |
| E6 | AC-5 | test | FAIL |
| E7 | AC-7 | test | FAIL |
| E8 | AC-8 | test | BLOCKED |
| E9 | AC-8 | test | PASS |
| E10 | AC-9 | test | FAIL |
| E11 | AC-6 | test | BLOCKED |
| E12 | AC-10 | test | PASS |
| E13 | AC-10 | judgment | PASS (đề xuất, chờ người) |
| E14 | AC-2 | test | BLOCKED |
| E15 | AC-11 | test | BLOCKED |
| E16 | AC-12 | test | BLOCKED |

## Evidence

- eval: E1
  run_id: beyi6pd8v
  exit_code: n/a (lệnh chưa kết thúc, quá trần 30 phút)
  baseline: n-a
  verifier: config:executors.test.dn4_view
  verified_at: 2026-12-16T04:21:29Z
  output: |
    Chưa có dòng kết thúc. Tiến trình node --test pipeline/tests/danh-ba-len-cloud.itest.mjs (PID 91451) còn sống sau khoảng 30 phút, tệp đầu ra rỗng. Không có kết quả để khai. BLOCKED.

- eval: E8
  run_id: beyi6pd8v
  exit_code: n/a (cùng lệnh với E1, chưa kết thúc)
  baseline: n-a
  verifier: config:executors.test.dn4_view
  verified_at: 2026-12-16T04:21:29Z
  output: |
    Dùng chung lệnh với E1 nên cùng trạng thái: chưa kết thúc, không khai PASS hay FAIL. BLOCKED.

- eval: E2
  run_id: minted-danh-ba-len-cloud-E2-r1
  exit_code: n/a (lệnh chưa kết thúc, quá trần 30 phút)
  baseline: n-a
  verifier: config:executors.test.dn4_dem
  verified_at: 2026-12-16T04:21:29Z
  output: |
    bash pipeline/scripts/danh-ba-cloud-db.sh dem chạy hơn 30 phút, tệp đầu ra 0 byte, chưa có dòng kết thúc. Còn tiến trình con db/db-thu.sh oneinvest_suite_dn4c đang chạy. Các verifier khác cùng dùng container DB nên có thể tranh chấp. BLOCKED.

- eval: E14
  run_id: minted-danh-ba-len-cloud-E14-r1
  exit_code: n/a (cùng lệnh với E2, chưa kết thúc)
  baseline: n-a
  verifier: config:executors.test.dn4_dem
  verified_at: 2026-12-16T04:21:29Z
  output: |
    Dùng chung lệnh với E2 nên cùng trạng thái: chưa kết thúc. BLOCKED.

- eval: E3
  run_id: oneinvest_suite_dn4s_88557
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dn4_sync
  verified_at: 2026-12-16T04:21:29Z
  output: |
    ℹ duration_ms 898412.460875
    __EXIT=0

- eval: E4
  run_id: oneinvest_suite_dn4s_88557
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dn4_sync
  verified_at: 2026-12-16T04:21:29Z
  output: |
    Dùng chung lệnh với E3, lệnh kết thúc sạch.
    __EXIT=0

- eval: E9
  run_id: oneinvest_suite_dn4s_88557
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dn4_sync
  verified_at: 2026-12-16T04:21:29Z
  output: |
    Dùng chung lệnh với E3, lệnh kết thúc sạch.
    __EXIT=0

- eval: E5
  run_id: minted-danh-ba-len-cloud-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dn4_ddl
  verified_at: 2026-12-16T04:21:29Z
  output: |
    ℹ duration_ms 21529.278875
    __EXIT=0

- eval: E6
  run_id: minted-danh-ba-len-cloud-E6-r1
  exit_code: 1
  baseline: n-a
  verifier: config:executors.test.dn4_api
  verified_at: 2026-12-16T04:21:29Z
  output: |
    Lệnh dn4a kết thúc đỏ. Ca "PB6-AC-6 không lọt" ở test/properties.test.ts báo lỗi khi cấy toà: dòng mới vi phạm ràng buộc buildings_upi_khop_khoa trên bảng buildings (mã 23514), dòng lỗi mang UPI bld_01PB6915300000000000000001.
    Lỗi nằm ở bước cấy fixture của bộ test PB6 cũ, tức bộ properties.test.ts không còn xanh như AC-5 đòi.

- eval: E7
  run_id: minted-danh-ba-len-cloud-E7-r1
  exit_code: 1
  baseline: n-a
  verifier: config:executors.test.dn4_api
  verified_at: 2026-12-16T04:21:29Z
  output: |
    Chung lệnh dn4a với E6, kết thúc đỏ trên cùng ràng buộc buildings_upi_khop_khoa. Không xác nhận được các ca SOURCE_CODE_NOT_ACCEPTED và /lookup trong lượt này.

- eval: E10
  run_id: minted-danh-ba-len-cloud-E10-r1
  exit_code: 1
  baseline: n-a
  verifier: config:executors.test.dn4_api
  verified_at: 2026-12-16T04:21:29Z
  output: |
    Chung lệnh dn4a với E6, kết thúc đỏ trên cùng ràng buộc buildings_upi_khop_khoa. Không xác nhận được activeListingCount trong lượt này.

- eval: E11
  run_id: minted-danh-ba-len-cloud-E11-r1
  exit_code: n/a (lệnh chưa kết thúc, quá trần 30 phút)
  baseline: n-a
  verifier: config:executors.test.dn4_dung
  verified_at: 2026-12-16T04:21:29Z
  output: |
    bash pipeline/scripts/danh-ba-cloud-db.sh dung (PID 88875) còn chạy ở mốc 31 phút, tệp đầu ra rỗng. evals.yaml không khai long_running cho E11 nên áp trần mặc định 30 phút. Không phải bị công cụ giết. BLOCKED.

- eval: E12
  run_id: oneinvest_suite_dn4o_88370
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.dn4_do
  verified_at: 2026-12-16T04:21:29Z
  output: |
    ℹ duration_ms 58343.663125
    __EXIT=0

- eval: E15
  run_id: minted-danh-ba-len-cloud-E15-r1
  exit_code: n/a (không đến được bước kiểm)
  baseline: n-a
  verifier: config:executors.test.dn4_du_an
  verified_at: 2026-12-16T04:21:29Z
  output: |
    test/projects.test.ts dừng ở setup: "dungDbBanChieu: public.registry_building_names không có — áp migration 173 trước". DB thử oneinvest_suite_dn4p thiếu điều kiện môi trường, không phải kết quả của mã. BLOCKED.

- eval: E16
  run_id: minted-danh-ba-len-cloud-E16-r1
  exit_code: n/a (cùng lệnh với E15, không đến được bước kiểm)
  baseline: n-a
  verifier: config:executors.test.dn4_du_an
  verified_at: 2026-12-16T04:21:29Z
  output: |
    Dùng chung lệnh với E15, cùng nguyên nhân thiếu migration 173 trên DB thử. BLOCKED.

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-danh-ba-len-cloud-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-16T04:21:29Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-danh-ba-len-cloud-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-16T04:21:29Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-danh-ba-len-cloud-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 1
  verified_at: 2026-12-16T04:21:29Z
  note: đỏ ở tests/tin-rao-cong-khai.test.tsx (ca E4c), lỗi quan hệ registry_aliases không tồn tại trên DB lượt khi chạy sync-cloud.mjs. Lệnh này không gắn eval nào.

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-danh-ba-len-cloud-SUITE-test_a-r1
  exit_code: 1
  verified_at: 2026-12-16T04:21:29Z
  note: đỏ ở chia-nua.test.mjs (tệp scripts/do-danh-ba-cloud.test.mjs chưa xếp vào test-nua.json) và entrypoint-symlink.test.mjs (AC-3 còn lối vào khuôn cũ cho ba tệp dem-danh-ba-cloud.mjs, do-danh-ba-cloud.mjs, so-route-danh-ba.mjs). Lệnh này không gắn eval nào.

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-danh-ba-len-cloud-SUITE-test_b-r1
  exit_code: 1
  verified_at: 2026-12-16T04:21:29Z
  note: đỏ ở sync-cloud.test.mjs (ca cloud thiếu bảng sellers, CG9-AC-8, HT10-AC-6/bien); hai ca cuối đo log và mã lỗi của syncOnce. Lệnh này không gắn eval nào.

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-danh-ba-len-cloud-SUITE-test_that-r1
  exit_code: n/a (lệnh chưa kết thúc, quá trần 30 phút)
  verified_at: 2026-12-16T04:21:29Z
  note: tiến trình pid 21110 còn chạy, tệp đầu ra rỗng. BLOCKED, không có kết quả.

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-danh-ba-len-cloud-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-16T04:21:29Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-danh-ba-len-cloud-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-16T04:21:29Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-danh-ba-len-cloud-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-16T04:21:29Z

### Lệnh đỏ không gắn eval

Ba lệnh suite đỏ không gắn eval nào: app_ui, pipeline_a, pipeline_b (chi tiết ở các khối suite phía trên). Một lệnh suite chưa kết thúc: pipeline_that. Lệnh dn4a gắn E6, E7, E10 cũng kết thúc đỏ (xem các khối eval).

## Judgment

- eval: E13
  judged_by: judge panel (ba lăng kính, fresh context)
  proposal: PASS
  votes:
    - domain-correctness: PASS — Ba việc cần lời riêng (DDL cloud ở bước 2, lượt sync đầu ở bước 5, deploy data-api ở bước 6) đều có đủ năm thứ: lệnh áp, số chạy thử, sao lưu trước, cách lùi, lệnh kiểm sau. Cách lùi bước 2 là DROP TABLE đúng bốn bảng mà tệp DDL tạo. Lệch nhỏ: chỉ mục registry_buildings_region_idx trên bảng cũ không được gỡ khi lùi, nhưng vô hại và không phải bảng.
    - operational-feasibility: PASS — Ba việc cần lời riêng đều có đủ năm thứ trong ap.md. Cách lùi bước 2 là DROP TABLE đúng bốn bảng mà tệp DDL tạo, và ap.md nói đúng rằng registry_buildings có từ trước nên không xoá. Chỉ mục registry_buildings_region_idx không có lệnh bỏ, nhưng vô hại.
    - spec-alignment: PASS — Mỗi việc trong ap.md có đủ năm mục. Cách lùi bước 2 là DROP TABLE IF EXISTS đúng bốn bảng mà tệp DDL tạo và ghi rõ không xoá registry_buildings, khớp với DDL. Chi tiết nhỏ: chỉ mục registry_buildings_region_idx không bị lùi, nhưng nằm ngoài câu hỏi về các bảng.
  human_override:  # chi nguoi ghi

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đều red trên baseline (có phân biệt) hoặc chưa đo được trên baseline; không eval nào xanh ở cả hai phía.

Baseline khong do:
- bash db/db-thu.sh oneinvest_suite_dn4v --chay node --test --test-concurrency=1 pipeline/tests/danh-ba-len-cloud.itest.mjs: bo qua baseline: tep pipeline/tests/danh-ba-len-cloud.itest.mjs co o cay dang kiem nhung chua co o merge-base f0b26e96b1419b7209b98207f449e0f9c4d792c1 — eval moi, chay tren code cu khong phan biet gi
- bash pipeline/scripts/danh-ba-cloud-db.sh dem: bo qua baseline: tep pipeline/scripts/danh-ba-cloud-db.sh co o cay dang kiem nhung chua co o merge-base f0b26e96b1419b7209b98207f449e0f9c4d792c1 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_dn4s --chay node --test --test-concurrency=1 pipeline/sync-cloud-danh-ba.test.mjs: bo qua baseline: tep pipeline/sync-cloud-danh-ba.test.mjs co o cay dang kiem nhung chua co o merge-base f0b26e96b1419b7209b98207f449e0f9c4d792c1 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_dn4d --chay node --test --test-concurrency=1 pipeline/tests/danh-ba-len-cloud-ddl.itest.mjs: bo qua baseline: tep pipeline/tests/danh-ba-len-cloud-ddl.itest.mjs co o cay dang kiem nhung chua co o merge-base f0b26e96b1419b7209b98207f449e0f9c4d792c1 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_dn4a --chay sh -c 'cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/properties-ban-chieu.test.ts test/properties.test.ts test/dong-ba-route.test.ts': bo qua baseline: tep data-api/test/properties-ban-chieu.test.ts co o cay dang kiem nhung chua co o merge-base f0b26e96b1419b7209b98207f449e0f9c4d792c1 — eval moi, chay tren code cu khong phan biet gi
- bash pipeline/scripts/danh-ba-cloud-db.sh dung: bo qua baseline: tep pipeline/scripts/danh-ba-cloud-db.sh co o cay dang kiem nhung chua co o merge-base f0b26e96b1419b7209b98207f449e0f9c4d792c1 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_dn4o --chay node --test --test-concurrency=1 pipeline/scripts/do-danh-ba-cloud.test.mjs: bo qua baseline: tep pipeline/scripts/do-danh-ba-cloud.test.mjs co o cay dang kiem nhung chua co o merge-base f0b26e96b1419b7209b98207f449e0f9c4d792c1 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_dn4p --chay sh -c 'cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/projects.test.ts': bo qua baseline: tep data-api/test/projects.test.ts co o cay dang kiem nhung chua co o merge-base f0b26e96b1419b7209b98207f449e0f9c4d792c1 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval chạy một lần (deterministic), không có eval nhiều lượt.

## Iterations

Round 1: E6, E7, E10 đỏ do bước cấy fixture của bộ test PB6 cũ vi phạm ràng buộc buildings_upi_khop_khoa; E1, E8, E2, E14, E11, E15, E16 và suite pipeline_that chưa có kết quả (quá trần 30 phút hoặc thiếu migration 173 trên DB thử dn4p). Verdict BLOCKED, cần chạy lại sau khi khai long_running và áp migration cho DB thử.
