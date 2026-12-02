---
schema_version: 2
feature_slug: dien-tich-suy-ra-toa-truc
verdict: REJECT
failed_evals: ["E1","E2","E4","E5","E7","E8","E3","E6"]
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 32e0cc7644f8dcbdd90e635706b109a6fdd1e273
human_signoff:
---

# Evidence Report: dien-tich-suy-ra-toa-truc

Round 2. Hồ sơ này thay trọn round cũ; lịch sử các round nằm ở mục Iterations.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | REJECT |
| E2 | AC-2 | script | REJECT |
| E3 | AC-3 | script | REJECT |
| E4 | AC-4 | script | REJECT |
| E5 | AC-5 | script | REJECT |
| E6 | AC-6 | script | REJECT |
| E7 | AC-7 | script | REJECT |
| E8 | AC-8 | script | REJECT |
| E9 | AC-9 | script | PASS |
| E10 | AC-3 | test | PASS |

Tám eval E1, E2, E4, E5, E7, E8 (cùng một lệnh gc2_test) và E3, E6 (cùng một lệnh gc2_that) đỏ ở round này. Ghi chú theo lệnh:

- Lệnh gc2_test thoát 1. Hai ca đỏ nêu tên trong đuôi log: GC2-AC-7/danh-muc (đọc `rule_id` của một giá trị undefined, tức không có thẻ nào được chèn) và GC2-AC-8/luot-nap (nhận về đối tượng số đếm `{chen: 0, rut: 0, theo_muc: {phan_khu: 1, toa: 5, truc: 0}}` ở chỗ test chờ null sau khi cấy lỗi). Cả sáu eval chung lệnh nên cùng bị tính đỏ.
- Lệnh gc2_that thoát 1. Trên bản chép DB máy thu, phép băm báo lệch ở nhóm sale_offers.area_m2/price_perm2 và nhóm sale_offer_records (trừ field_provenance) ở bước khong-doi; ở bước thu-nguoc, loại rent_lt mức toà đạt 92/116 (79,3 %), dưới ngưỡng 80 %.
- Lệnh suite app_ui (`cd app && npm test`) thoát 1 và không gắn eval nào: ca DC-AC-1 (600 chạy trung vị 52,9 giây, vượt trần 45) và ca SD-AC-6 (quá hạn 180 giây). Được ghi nhận, không tính vào failed_evals.

## Evidence

- eval: E1
  run_id: minted-dien-tich-suy-ra-toa-truc-E1-r2
  exit_code: 1
  baseline: n-a
  verifier: config:executors.script.gc2_test
  verified_at: 2026-12-02T07:29:26Z
  output: |
    lệnh: bash db/db-thu.sh oneinvest_suite_gc2 --chay-trong node --test --test-concurrency=1 pipeline/tests/dien-tich-suy-ra.itest.mjs
    ✖ GC2-AC-7/danh-muc: TypeError: Cannot read properties of undefined (reading 'rule_id')
    ✖ GC2-AC-8/luot-nap: AssertionError, thực nhận {chen: 0, rut: 0, theo_muc: {phan_khu: 1, toa: 5, truc: 0}}, chờ null

- eval: E2
  run_id: minted-dien-tich-suy-ra-toa-truc-E2-r2
  exit_code: 1
  baseline: n-a
  verifier: config:executors.script.gc2_test
  verified_at: 2026-12-02T07:29:26Z
  output: |
    chung lệnh với E1; hai ca đỏ nêu tên ở E1 (GC2-AC-7, GC2-AC-8) làm lệnh thoát khác 0

- eval: E3
  run_id: minted-dien-tich-suy-ra-toa-truc-E3-r2
  exit_code: 1
  baseline: n-a
  verifier: config:executors.script.gc2_that
  verified_at: 2026-12-02T07:29:26Z
  output: |
    dien-tich-suy-ra: chèn 26648, rút 0 (0); dải sống theo mức: trục 2, toà 4951, phân khu 21695
    dien-tich-suy-ra-db: băm trước/sau bằng nhau (5 nhóm)
      LỆCH: sale_offers.area_m2,price_perm2
      LỆCH: sale_offer_records (trừ field_provenance)
    dien-tich-suy-ra-db: chiều đỏ --thu-pha đỏ đúng (area_m2 lệch)

- eval: E4
  run_id: minted-dien-tich-suy-ra-toa-truc-E4-r2
  exit_code: 1
  baseline: n-a
  verifier: config:executors.script.gc2_test
  verified_at: 2026-12-02T07:29:26Z
  output: |
    chung lệnh với E1; hai ca đỏ nêu tên ở E1 làm lệnh thoát khác 0

- eval: E5
  run_id: minted-dien-tich-suy-ra-toa-truc-E5-r2
  exit_code: 1
  baseline: n-a
  verifier: config:executors.script.gc2_test
  verified_at: 2026-12-02T07:29:26Z
  output: |
    chung lệnh với E1; hai ca đỏ nêu tên ở E1 làm lệnh thoát khác 0

- eval: E6
  run_id: minted-dien-tich-suy-ra-toa-truc-E6-r2
  exit_code: 1
  baseline: n-a
  verifier: config:executors.script.gc2_that
  verified_at: 2026-12-02T07:29:26Z
  output: |
    rent_lt · phan_khu: 144/171 trúng (84.2 %), rộng trung vị 8 m²
    rent_lt · toa: 92/116 trúng (79.3 %), rộng trung vị 7.4 m²
    sale · toa: 686/774 trúng (88.6 %); sale · phan_khu: 379/436 (86.9 %)
    dien-tich-suy-ra: dưới ngưỡng — rent_lt · toa: 92/116

- eval: E7
  run_id: minted-dien-tich-suy-ra-toa-truc-E7-r2
  exit_code: 1
  baseline: n-a
  verifier: config:executors.script.gc2_test
  verified_at: 2026-12-02T07:29:26Z
  output: |
    ✖ GC2-AC-7/danh-muc: trung vị danh mục ngoài dải → một thẻ; chạy lại vẫn một; trong dải hay < 3 căn → không
    TypeError: Cannot read properties of undefined (reading 'rule_id') tại pipeline/tests/dien-tich-suy-ra.itest.mjs:259

- eval: E8
  run_id: minted-dien-tich-suy-ra-toa-truc-E8-r2
  exit_code: 1
  baseline: n-a
  verifier: config:executors.script.gc2_test
  verified_at: 2026-12-02T07:29:26Z
  output: |
    ✖ GC2-AC-8/luot-nap: bước ghi một dòng số đếm; lỗi chỉ JOB WARN, không ném, phát biểu cũ còn
    AssertionError tại pipeline/tests/dien-tich-suy-ra.itest.mjs:287, thực nhận đối tượng số đếm, chờ null

- eval: E9
  run_id: minted-dien-tich-suy-ra-toa-truc-E9-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.gc2_vocab
  verified_at: 2026-12-02T07:29:26Z
  output: |
    node --test pipeline/scripts/vocab.test.mjs xanh
    ℹ duration_ms 2059.945166

- eval: E10
  run_id: minted-dien-tich-suy-ra-toa-truc-E10-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-02T07:29:26Z
  output: |
    node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
    ℹ duration_ms 3555107.786958

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-dien-tich-suy-ra-toa-truc-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-02T07:29:26Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-dien-tich-suy-ra-toa-truc-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-02T07:29:26Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-dien-tich-suy-ra-toa-truc-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 1
  verified_at: 2026-12-02T07:29:26Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-dien-tich-suy-ra-toa-truc-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-02T07:29:26Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-dien-tich-suy-ra-toa-truc-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-02T07:29:26Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-dien-tich-suy-ra-toa-truc-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-02T07:29:26Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-dien-tich-suy-ra-toa-truc-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-02T07:29:26Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đo được baseline (E9, E10) đều red trên baseline (có phân biệt).

Baseline không đo:
- bash db/db-thu.sh oneinvest_suite_gc2 --chay-trong node --test --test-concurrency=1 pipeline/tests/dien-tich-suy-ra.itest.mjs: bo qua baseline: tep pipeline/tests/dien-tich-suy-ra.itest.mjs co o cay dang kiem nhung chua co o merge-base 90cb438278c4a0e93134cf76c4dcb8c718ed1647 — eval moi, chay tren code cu khong phan biet gi
- bash pipeline/scripts/dien-tich-suy-ra-db.sh khong-doi && bash pipeline/scripts/dien-tich-suy-ra-db.sh thu-nguoc: bo qua baseline: tep pipeline/scripts/dien-tich-suy-ra-db.sh co o cay dang kiem nhung chua co o merge-base 90cb438278c4a0e93134cf76c4dcb8c718ed1647 — eval moi, chay tren code cu khong phan biet gi

Judge panels: không có panel nào được đề xuất ở round này (không có judgment item); không có mục chờ human_override.

## Variance

none — mọi eval multi-run đều đồng đều (mọi eval chạy một lần, deterministic).

## Iterations

Round 1: E10 BLOCKED — suite pipeline_that chạy quá 30 phút nên công cụ cắt lệnh; remedy là chạy lại với trần thời gian dài hơn, không phải sửa mã.
Round 2: E1, E2, E4, E5, E7, E8 (lệnh gc2_test: ca GC2-AC-7/danh-muc và GC2-AC-8/luot-nap đỏ) và E3, E6 (lệnh gc2_that: băm lệch area_m2 sau --write, rent_lt mức toà 79,3 % dưới ngưỡng 80 %) đỏ. E9 và E10 xanh. Suite app_ui đỏ ở DC-AC-1 và SD-AC-6, không gắn eval. Trả về triển khai.
