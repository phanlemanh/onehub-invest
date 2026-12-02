---
schema_version: 2
feature_slug: dien-tich-suy-ra-toa-truc
verdict: REJECT
failed_evals: ["E1","E2","E4","E5","E7","E8","E3"]
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 17dabb99e42cc3949e24e6e91cb38e79781e6d75
human_signoff:
---

# Evidence Report: dien-tich-suy-ra-toa-truc

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | FAIL |
| E2 | AC-2 | script | FAIL |
| E3 | AC-3 | script | FAIL |
| E4 | AC-4 | script | FAIL |
| E5 | AC-5 | script | FAIL |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | script | FAIL |
| E8 | AC-8 | script | FAIL |
| E9 | AC-9 | script | PASS |
| E10 | AC-3 | test | PASS |

Ghi chú: E1, E2, E4, E5, E7, E8 cùng một lệnh `bash db/db-thu.sh oneinvest_suite_gc2 --chay-trong node --test --test-concurrency=1 pipeline/tests/dien-tich-suy-ra.itest.mjs`; lệnh thoát khác 0 nên cả sáu eval đỏ theo lệnh. Đuôi kết quả chỉ nêu hai ca đỏ cụ thể là GC2-AC-1/muc-va-dai và GC2-AC-7/danh-muc; bốn eval còn lại đỏ vì chung lệnh, chưa có dòng đuôi riêng.

## Evidence

- eval: E1
  run_id: minted-dien-tich-suy-ra-toa-truc-E1-r3
  exit_code: 1
  baseline: n-a
  verifier: config:executors.script.gc2_test
  verified_at: 2026-12-02T11:22:37Z
  output: |
    GC2-AC-1/muc-va-dai: đỏ — lỗi bind: câu chiều đỏ truyền 1 tham số, câu 430 đòi 2
    (itest dòng 127). Assert âm tính của chiều đỏ không chạy tới.

- eval: E2
  run_id: minted-dien-tich-suy-ra-toa-truc-E2-r3
  exit_code: 1
  baseline: n-a
  verifier: config:executors.script.gc2_test
  verified_at: 2026-12-02T11:22:37Z
  output: |
    Cùng lệnh gc2_test với E1; lệnh thoát khác 0. Đuôi không nêu ca GC2-AC-2 cụ thể.

- eval: E3
  run_id: minted-dien-tich-suy-ra-toa-truc-E3-r3
  exit_code: 1
  baseline: n-a
  verifier: config:executors.script.gc2_khong_doi
  verified_at: 2026-12-02T11:22:37Z
  output: |
    dien-tich-suy-ra: ô bị chặn (dưới ngưỡng 80 %): rent_lt:toa 92/116
    dien-tich-suy-ra-db: 2380 tin có dải; băm trước/sau bằng nhau (5 nhóm, thước dựng lại hai lần)
    [chiều đỏ, cố ý] LỆCH: project_area_band / sale_offers.area_m2,price_perm2 / sale_offer_records
    dien-tich-suy-ra-db: chiều đỏ --thu-pha KHÔNG đỏ — phép băm không phân biệt được area_m2 bị đổi

- eval: E4
  run_id: minted-dien-tich-suy-ra-toa-truc-E4-r3
  exit_code: 1
  baseline: n-a
  verifier: config:executors.script.gc2_test
  verified_at: 2026-12-02T11:22:37Z
  output: |
    Cùng lệnh gc2_test với E1; lệnh thoát khác 0. Đuôi không nêu ca GC2-AC-4 cụ thể.

- eval: E5
  run_id: minted-dien-tich-suy-ra-toa-truc-E5-r3
  exit_code: 1
  baseline: n-a
  verifier: config:executors.script.gc2_test
  verified_at: 2026-12-02T11:22:37Z
  output: |
    Cùng lệnh gc2_test với E1; lệnh thoát khác 0. Đuôi không nêu ca GC2-AC-5 cụ thể.

- eval: E6
  run_id: minted-dien-tich-suy-ra-toa-truc-E6-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.gc2_thu_nguoc
  verified_at: 2026-12-02T11:22:37Z
  output: |
    dien-tich-suy-ra-db: chiều đỏ đỏ đúng (ghi không chặn → ô dưới ngưỡng bị nêu)

- eval: E7
  run_id: minted-dien-tich-suy-ra-toa-truc-E7-r3
  exit_code: 1
  baseline: n-a
  verifier: config:executors.script.gc2_test
  verified_at: 2026-12-02T11:22:37Z
  output: |
    GC2-AC-7/danh-muc: AssertionError — không còn dải sống nào của toà T1 × 2 PN — ca không đo được thẻ
    (itest dòng 260)

- eval: E8
  run_id: minted-dien-tich-suy-ra-toa-truc-E8-r3
  exit_code: 1
  baseline: n-a
  verifier: config:executors.script.gc2_test
  verified_at: 2026-12-02T11:22:37Z
  output: |
    Cùng lệnh gc2_test với E1; lệnh thoát khác 0. Đuôi không nêu ca GC2-AC-8 cụ thể.

- eval: E9
  run_id: minted-dien-tich-suy-ra-toa-truc-E9-r3
  exit_code: 0
  baseline: red
  verifier: config:executors.script.gc2_vocab
  verified_at: 2026-12-02T11:22:37Z
  output: |
    vocab.test.mjs xanh, bản sinh khớp mappings.yaml.

- eval: E10
  run_id: minted-dien-tich-suy-ra-toa-truc-E10-r3
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-02T11:22:37Z
  output: |
    suite pipeline_that hoàn tất, không ca nào đỏ.

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-dien-tich-suy-ra-toa-truc-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 0
  verified_at: 2026-12-02T11:22:37Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-dien-tich-suy-ra-toa-truc-SUITE-lint-r3
  exit_code: 0
  verified_at: 2026-12-02T11:22:37Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-dien-tich-suy-ra-toa-truc-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r3
  exit_code: 0
  verified_at: 2026-12-02T11:22:37Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-dien-tich-suy-ra-toa-truc-SUITE-test_a-r3
  exit_code: 0
  verified_at: 2026-12-02T11:22:37Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-dien-tich-suy-ra-toa-truc-SUITE-test_b-r3
  exit_code: 0
  verified_at: 2026-12-02T11:22:37Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-dien-tich-suy-ra-toa-truc-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-12-02T11:22:37Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-dien-tich-suy-ra-toa-truc-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2026-12-02T11:22:37Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đo được baseline đều red trên baseline (có phân biệt). E1–E8 và E6 không có baseline (eval mới).

Baseline không đo
- bash db/db-thu.sh oneinvest_suite_gc2 --chay-trong node --test --test-concurrency=1 pipeline/tests/dien-tich-suy-ra.itest.mjs: bo qua baseline: tep pipeline/tests/dien-tich-suy-ra.itest.mjs co o cay dang kiem nhung chua co o merge-base 90cb438278c4a0e93134cf76c4dcb8c718ed1647 — eval moi, chay tren code cu khong phan biet gi
- bash pipeline/scripts/dien-tich-suy-ra-db.sh khong-doi: bo qua baseline: tep pipeline/scripts/dien-tich-suy-ra-db.sh co o cay dang kiem nhung chua co o merge-base 90cb438278c4a0e93134cf76c4dcb8c718ed1647 — eval moi, chay tren code cu khong phan biet gi
- bash pipeline/scripts/dien-tich-suy-ra-db.sh thu-nguoc: bo qua baseline: tep pipeline/scripts/dien-tich-suy-ra-db.sh co o cay dang kiem nhung chua co o merge-base 90cb438278c4a0e93134cf76c4dcb8c718ed1647 — eval moi, chay tren code cu khong phan biet gi

Lệnh fail không gắn riêng eval: lệnh itest gom (E1, E2, E4, E5, E7, E8) và lệnh khong-doi (E3), đã nêu ở trên.

## Variance

none — mọi eval đều chạy một lần, không có eval đa lần.

## Iterations

Round 1: E10 BLOCKED vì suite quá 30 phút; eval chỉnh lại để trỏ đúng chuỗi lệnh suite.
Round 2: dựng lại thước và băm dò bảng 121, sửa trục living_area_source (theo lịch sử commit).
Round 3: E1, E2, E4, E5, E7, E8 đỏ vì lệnh itest gom thoát khác 0 (câu chiều đỏ AC-1 thiếu tham số $2 sau khi 430 thêm ô bị chặn; AC-7 không còn dải sống để cấy thẻ); E3 đỏ vì chiều đỏ của phép băm không phân biệt được area_m2 bị đổi. Trả về implementation.
