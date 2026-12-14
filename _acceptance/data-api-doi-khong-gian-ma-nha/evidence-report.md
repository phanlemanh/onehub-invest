---
schema_version: 2
feature_slug: data-api-doi-khong-gian-ma-nha
verdict: BLOCKED
failed_evals: ["E7"]
reason: "Lệnh `node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'` chạy quá 30 phút chưa xong, chưa có dòng kết thúc __EXIT= (mặc định 30 phút vì evals.yaml không khai long_running cho eval pipeline_that). Lệnh chạy nền, công cụ không giết, tiến trình còn chạy khi dừng chờ; chưa có kết quả đạt hay hỏng để kết luận. Cần khai long_running cho pipeline_that trong evals.yaml rồi chạy lại. Ngoài ra E7 hỏng riêng: lệnh `node pipeline/scripts/doi-khong-gian-upi-thu.mjs --ban-chep-m5` thoát mã 2 với thông điệp «PB37 chạy thử: DATABASE_URL trỏ DB máy thu»."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: ec21bfb9b719c8da32d3239043b5f70f99e155d1
human_signoff:
---

# Evidence Report: data-api-doi-khong-gian-ma-nha

Round 1. Lệnh không gắn eval và hỏng: `node pipeline/scripts/doi-khong-gian-upi-thu.mjs --ban-chep-m5` (gắn E7, mã thoát 2).

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | script | FAIL |
| E8 | AC-8 | judgment | chờ người chốt (xem mục judge) |

## Evidence

- eval: E1
  run_id: minted-data-api-doi-khong-gian-ma-nha-E1-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.test.pb37_duc
  verified_at: 2026-12-14T05:52:41Z
  output: |
    cd pipeline && node --test --test-concurrency=1 lib/danh-ba-vat-the.test.mjs
    ℹ duration_ms 286.124584

- eval: E2
  run_id: minted-data-api-doi-khong-gian-ma-nha-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb37_db
  verified_at: 2026-12-14T05:52:41Z
  output: |
    bash db/db-thu.sh oneinvest_suite_pb37 --chay-trong node --test --test-concurrency=1 pipeline/tests/doi-khong-gian-upi.itest.mjs
    ℹ duration_ms 6875.166583

- eval: E3
  run_id: minted-data-api-doi-khong-gian-ma-nha-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb37_db
  verified_at: 2026-12-14T05:52:41Z
  output: |
    bash db/db-thu.sh oneinvest_suite_pb37 --chay-trong node --test --test-concurrency=1 pipeline/tests/doi-khong-gian-upi.itest.mjs
    ℹ duration_ms 6875.166583

- eval: E4
  run_id: minted-data-api-doi-khong-gian-ma-nha-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb37_api
  verified_at: 2026-12-14T05:52:41Z
  output: |
    bash db/db-thu.sh oneinvest_suite_pb37api --chay-trong sh -c 'cd data-api && node --import tsx --test ... test/properties.test.ts test/khong-gian-upi.test.ts'
    ℹ duration_ms 686.68325

- eval: E5
  run_id: minted-data-api-doi-khong-gian-ma-nha-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb36_ten
  verified_at: 2026-12-14T05:52:41Z
  output: |
    cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/ten-vnre.test.ts
    ℹ duration_ms 212.988334

- eval: E6
  run_id: minted-data-api-doi-khong-gian-ma-nha-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb37_rao
  verified_at: 2026-12-14T05:52:41Z
  output: |
    node --test --test-concurrency=1 pipeline/tests/khong-gian-upi-rao.test.mjs
    ℹ duration_ms 3735.108125

- eval: E7
  run_id: minted-data-api-doi-khong-gian-ma-nha-E7-r1
  exit_code: 2
  baseline: n-a
  verifier: config:executors.test.pb37_thu
  verified_at: 2026-12-14T05:52:41Z
  output: |
    node pipeline/scripts/doi-khong-gian-upi-thu.mjs --ban-chep-m5
    PB37 chạy thử: DATABASE_URL trỏ DB máy thu

### Judge E8 (đề xuất panel, chờ người chốt)

- eval: E8
  judged_by: panel đề xuất ba lens (domain-correctness, operational-feasibility, spec-alignment)
  proposal: PASS
  votes:
    - domain-correctness: PASS — Hồ sơ ap-may-thu.md có đủ năm thứ. Bước áp gồm migration 172 và một lượt cloud-sync.sh, áp từ origin/main sau gộp, trong khung 22:15–23:55 ngoài chạy đêm. Bảng số chạy thử khớp probes/chay-thu.json (938, 77 775, 5 377, ba view 7 253, 30 745 và 938, 363 bảng, 11 702 525 dòng, 3.9 s và 3.4 s). Mục 3 có lệnh pg_dump và \copy, nơi lưu, băm SHA256SUMS và cloud-truoc.json. lui.sql đảo đúng từng câu của 172, tắt rồi bật lại hai trigger, dựng lại hai CHECK cũ. Mục 5 đếm tiền tố cũ bằng 0 và ghi rõ bước ghi cloud cần lời riêng của Mạnh. Hai điểm chưa chặt nhưng không làm thiếu thứ nào, chữ gốc CHECK của 088/082 ngoài danh sách input nên không đối chiếu được, và mục 3 không có lệnh ghi số dòng ba view máy thu trước áp để mục 5 so «bằng trước».
    - operational-feasibility: PASS — ap-may-thu.md có đủ năm thứ và có ghi lời riêng của Mạnh cho bước ghi cloud. Lệnh áp gồm migration 172 và một lượt sync-cloud, áp từ origin/main sau gộp, trong khung 22:15–23:55. Bảng số chạy thử khớp từng ô với probes/chay-thu.json. Mục 3 nêu lệnh sao lưu, nơi lưu, băm vào SHA256SUMS. lui.sql đảo đúng ba UPDATE của 172, dựng lại hai CHECK cũ, cloud lùi bằng một lượt sync. Mục 5 đếm tiền tố cũ bằng 0 trên máy thu và hai bảng cloud, so số dòng với cloud-truoc.json.
    - spec-alignment: PASS — Hồ sơ có đủ năm thứ. Migration 172 lấy từ origin/main sau gộp, áp trong khung 22:15–23:55 ngoài job đêm, kèm một lượt cloud-sync, nên lời áp máy thu cũng là lời ghi cloud. Bảng số chạy thử khớp từng ô với probes/chay-thu.json. Mục 3 có lệnh sao lưu, nơi lưu, ghi băm vào SHA256SUMS, kèm số đếm cloud trước. lui.sql đảo đúng ba câu UPDATE của 172, giữ cùng điều kiện field, tắt và bật lại hai rào chỉ-thêm, dựng lại hai CHECK cũ. Không đối chiếu được chữ của hai CHECK cũ với 082 và 088 vì hai tệp ngoài danh sách input; tin cờ check_cu_tro_lai=true trong chay-thu.json.
  human_override:  # chi nguoi ghi

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-data-api-doi-khong-gian-ma-nha-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-14T05:52:41Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-data-api-doi-khong-gian-ma-nha-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-14T05:52:41Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-data-api-doi-khong-gian-ma-nha-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-14T05:52:41Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-data-api-doi-khong-gian-ma-nha-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-14T05:52:41Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-data-api-doi-khong-gian-ma-nha-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-14T05:52:41Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-data-api-doi-khong-gian-ma-nha-SUITE-test_that-r1
  exit_code: không có (lệnh chưa xong sau 31 phút 22 giây, chưa có dòng kết thúc __EXIT=; không bị công cụ giết)
  verified_at: 2026-12-14T05:52:41Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-data-api-doi-khong-gian-ma-nha-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-14T05:52:41Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-data-api-doi-khong-gian-ma-nha-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-14T05:52:41Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-data-api-doi-khong-gian-ma-nha-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-14T05:52:41Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đều red trên baseline hoặc không đo được (xem dưới); không eval nào pass cả hai phía.

Baseline không đo:
- bash db/db-thu.sh oneinvest_suite_pb37 --chay-trong node --test --test-concurrency=1 pipeline/tests/doi-khong-gian-upi.itest.mjs: bo qua baseline: tep pipeline/tests/doi-khong-gian-upi.itest.mjs co o cay dang kiem nhung chua co o merge-base ca870d716cf60bbbbdfc4554fc06033f65648e27 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_pb37api --chay-trong sh -c 'cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/properties.test.ts test/khong-gian-upi.test.ts': bo qua baseline: tep data-api/test/khong-gian-upi.test.ts co o cay dang kiem nhung chua co o merge-base ca870d716cf60bbbbdfc4554fc06033f65648e27 — eval moi, chay tren code cu khong phan biet gi
- cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/ten-vnre.test.ts: bo qua baseline: tep data-api/test/ten-vnre.test.ts co o cay dang kiem nhung chua co o merge-base ca870d716cf60bbbbdfc4554fc06033f65648e27 — eval moi, chay tren code cu khong phan biet gi
- node --test --test-concurrency=1 pipeline/tests/khong-gian-upi-rao.test.mjs: bo qua baseline: tep pipeline/tests/khong-gian-upi-rao.test.mjs co o cay dang kiem nhung chua co o merge-base ca870d716cf60bbbbdfc4554fc06033f65648e27 — eval moi, chay tren code cu khong phan biet gi
- node pipeline/scripts/doi-khong-gian-upi-thu.mjs --ban-chep-m5: bo qua baseline: tep pipeline/scripts/doi-khong-gian-upi-thu.mjs co o cay dang kiem nhung chua co o merge-base ca870d716cf60bbbbdfc4554fc06033f65648e27 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval nhiều lần chạy đều đồng nhất (mọi eval chạy một lần, tất định).

## Iterations

Round 1: E7 hỏng (script từ chối chạy vì DATABASE_URL trỏ DB máy thu); lệnh suite pipeline_that chưa xong sau 31 phút, cần khai long_running trong evals.yaml rồi chạy lại. Verdict BLOCKED.

