---
schema_version: 2
feature_slug: phep-do-cu-theo-so-tien-moi
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 454282bd20179e570e199e7ede745bb55d304c04
human_signoff: Mạnh 2026-12-29
---

# Evidence Report: phep-do-cu-theo-so-tien-moi

còn 1 mục trong hợp đồng chưa định đoạt — người quyết ở Cổng Bằng chứng

Vòng 2: sáu eval máy và các lệnh suite đều đạt, hồ sơ chờ người quyết. Còn hai việc người ký cần xem.

- Soát đối kháng còn một mục trong hợp đồng ở AC-5, mức vừa: E5 chỉ so tên DB của test HT68, không xét lược đồ được ghi. Làn soát còn thấy sổ câu lệnh của chính bản thật có câu ghi vào lược đồ `public`. Vì thế dòng E5 đạt ở bảng dưới chưa chứng minh vế «chỉ ghi vào lược đồ tạm trong DB của lượt». Chi tiết và các mục ngoài hợp đồng ở `review-findings.md`.
- Ghi chú của hợp đồng: vế AC-5 nói về DB của E9 do máy thêm khi soát đủ 13 phép đo, chờ Mạnh phê ở Cổng Bằng chứng.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |

Giờ `verified_at` ở mọi khối lấy chung từ dấu giờ trong run_id của E2 và E3 (đọc theo UTC). Giờ riêng của từng lệnh không được ghi.

## Evidence

- eval: E1
  run_id: bjm78ncfa
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-28T12:23:59Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E2
  run_id: r2-l2-1-20261228122359
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/phep-do-cu-theo-so-tien-moi/rang/chay.sh
  verified_at: 2026-12-28T12:23:59Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E3
  run_id: r2-l3-1-20261228122359
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/phep-do-cu-theo-so-tien-moi/rang/chay.sh
  verified_at: 2026-12-28T12:23:59Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E4
  run_id: minted-phep-do-cu-theo-so-tien-moi-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/phep-do-cu-theo-so-tien-moi/rang/chay.sh
  verified_at: 2026-12-28T12:23:59Z
  output: |
    ĐẠT AC-4

    __EXIT=0

- eval: E5
  run_id: minted-phep-do-cu-theo-so-tien-moi-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/phep-do-cu-theo-so-tien-moi/rang/chay.sh
  verified_at: 2026-12-28T12:23:59Z
  output: |
    ĐẠT AC-5

    __EXIT=0

- eval: E6
  run_id: minted-phep-do-cu-theo-so-tien-moi-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/phep-do-cu-theo-so-tien-moi/rang/chay.sh
  verified_at: 2026-12-28T12:23:59Z
  output: |
    ĐẠT AC-6

    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-phep-do-cu-theo-so-tien-moi-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-28T12:23:59Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-phep-do-cu-theo-so-tien-moi-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-28T12:23:59Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-phep-do-cu-theo-so-tien-moi-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-28T12:23:59Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-phep-do-cu-theo-so-tien-moi-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-28T12:23:59Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-phep-do-cu-theo-so-tien-moi-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-28T12:23:59Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-phep-do-cu-theo-so-tien-moi-SUITE-test_that-r2
  exit_code: 0
  verified_at: 2026-12-28T12:23:59Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-phep-do-cu-theo-so-tien-moi-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-28T12:23:59Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-phep-do-cu-theo-so-tien-moi-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-28T12:23:59Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-phep-do-cu-theo-so-tien-moi-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2026-12-28T12:23:59Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — không eval nào xanh trên cả hai phía. Lưu ý: baseline không đo được cho eval nào, nên vòng này chưa có số chứng minh các eval phân biệt mã cũ với mã mới.

Baseline khong do:

- bash db/db-thu.sh oneinvest_suite_ht97 --chay bash _acceptance/phep-do-cu-theo-so-tien-moi/rang/chay.sh E1: bo qua baseline: tep _acceptance/phep-do-cu-theo-so-tien-moi/rang/chay.sh co o cay dang kiem nhung chua co o merge-base da9a729099e1cb34e5472306a1220853a12c50d9 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/phep-do-cu-theo-so-tien-moi/rang/chay.sh E2: bo qua baseline: tep _acceptance/phep-do-cu-theo-so-tien-moi/rang/chay.sh co o cay dang kiem nhung chua co o merge-base da9a729099e1cb34e5472306a1220853a12c50d9 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/phep-do-cu-theo-so-tien-moi/rang/chay.sh E3: bo qua baseline: tep _acceptance/phep-do-cu-theo-so-tien-moi/rang/chay.sh co o cay dang kiem nhung chua co o merge-base da9a729099e1cb34e5472306a1220853a12c50d9 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/phep-do-cu-theo-so-tien-moi/rang/chay.sh E4: bo qua baseline: tep _acceptance/phep-do-cu-theo-so-tien-moi/rang/chay.sh co o cay dang kiem nhung chua co o merge-base da9a729099e1cb34e5472306a1220853a12c50d9 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/phep-do-cu-theo-so-tien-moi/rang/chay.sh E5: bo qua baseline: tep _acceptance/phep-do-cu-theo-so-tien-moi/rang/chay.sh co o cay dang kiem nhung chua co o merge-base da9a729099e1cb34e5472306a1220853a12c50d9 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/phep-do-cu-theo-so-tien-moi/rang/chay.sh E6: bo qua baseline: tep _acceptance/phep-do-cu-theo-so-tien-moi/rang/chay.sh co o cay dang kiem nhung chua co o merge-base da9a729099e1cb34e5472306a1220853a12c50d9 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: không eval nào đỏ; bị trả lại vì một lỗi trong hợp đồng ở AC-5 (E5 bỏ sót `probes/migration.mjs`, tệp mặc định ghi vào DB `oneinvest`). Trả về bước làm.
Round 2: không eval nào đỏ; AC-5 đã ghi ngoại lệ cho E1 của PL29 và E5 soát đủ 13 phép đo. Còn một mục trong hợp đồng ở AC-5 (E5 không xét lược đồ của test HT68) và các mục ngoài hợp đồng; chờ người quyết.
