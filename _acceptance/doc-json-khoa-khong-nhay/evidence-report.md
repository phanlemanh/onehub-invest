---
schema_version: 2
feature_slug: doc-json-khoa-khong-nhay
verdict: BLOCKED
failed_evals: []
reason: "Lệnh `node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'` chạy quá 30 phút chưa xong (eval pipeline_that khai long_running: 30 trong evals.yaml; không xác định được giá trị khai riêng nên dùng ngưỡng vàng mặc định 30 phút). Tiến trình vẫn sống lúc dừng chờ, chưa có mã thoát, không phải bị công cụ giết (killedByTool=false). Cách xử lý: chạy lại với timeout công cụ dài hơn, không phải sửa code."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 2a5159d544700db21a8a6fd8f06463b5218d86e7
human_signoff:
---

# Evidence Report: doc-json-khoa-khong-nhay

Round 2. Nội dung thay trọn round cũ; lịch sử round nằm ở mục Iterations.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-6 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-doc-json-khoa-khong-nhay-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ac6_thuan
  verified_at: 2026-12-17T10:15:10Z
  output: |
    cd agent && node --import tsx --test tests/cong-anh-ac6.test.ts
    ℹ duration_ms 1252.688292

- eval: E2
  run_id: minted-doc-json-khoa-khong-nhay-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ac6_thuan
  verified_at: 2026-12-17T10:15:10Z
  output: |
    cd agent && node --import tsx --test tests/cong-anh-ac6.test.ts
    ℹ duration_ms 1252.688292

- eval: E3
  run_id: minted-doc-json-khoa-khong-nhay-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ac6_thuan
  verified_at: 2026-12-17T10:15:10Z
  output: |
    cd agent && node --import tsx --test tests/cong-anh-ac6.test.ts
    ℹ duration_ms 1252.688292

- eval: E4
  run_id: minted-doc-json-khoa-khong-nhay-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ac6_thuan
  verified_at: 2026-12-17T10:15:10Z
  output: |
    cd agent && node --import tsx --test tests/cong-anh-ac6.test.ts
    ℹ duration_ms 1252.688292

- eval: E5
  run_id: minted-doc-json-khoa-khong-nhay-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ac6_thuan
  verified_at: 2026-12-17T10:15:10Z
  output: |
    cd agent && node --import tsx --test tests/cong-anh-ac6.test.ts
    ℹ duration_ms 1252.688292

- eval: E6
  run_id: minted-doc-json-khoa-khong-nhay-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ac5_thuan
  verified_at: 2026-12-17T10:15:10Z
  output: |
    node --test pipeline/lib/anh-cong-khai.test.mjs pipeline/lib/anh-cong-khai-khuon.test.mjs && cd agent && node --import tsx --test tests/cong-anh.test.ts tests/cong-anh-khuon.test.ts
    ℹ duration_ms 261.943166

- eval: E7
  run_id: minted-doc-json-khoa-khong-nhay-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ac6_test_cu_khong_doi
  verified_at: 2026-12-17T10:15:10Z
  output: |
    git diff --exit-code --stat 91de1e894864c9345ce58b1874d8bee204d5085b -- bốn tệp test cổng ảnh
    (không in dòng nào)

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-doc-json-khoa-khong-nhay-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-17T10:15:10Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-doc-json-khoa-khong-nhay-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-17T10:15:10Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-doc-json-khoa-khong-nhay-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-17T10:15:10Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-doc-json-khoa-khong-nhay-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-17T10:15:10Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-doc-json-khoa-khong-nhay-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-17T10:15:10Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-doc-json-khoa-khong-nhay-SUITE-test_that-r2
  trạng thái: CHƯA CÓ MÃ THOÁT — lệnh chạy quá 30 phút (ngưỡng long_running mặc định) khi dừng chờ; tiến trình còn sống, không bị công cụ giết, không chạy lại. Tệp đầu ra tạm còn trống. Đây là lý do BLOCKED.
  verified_at: 2026-12-17T10:15:10Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-doc-json-khoa-khong-nhay-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-17T10:15:10Z
  ghi chú: suite-neu-doi báo bỏ qua vì không đổi app/**, db/**, CONTEXT.md, .claude/skills/onehub-ui/** (17 tệp đổi ngoài vùng); lệnh thật không chạy.

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-doc-json-khoa-khong-nhay-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-17T10:15:10Z
  ghi chú: suite-neu-doi báo bỏ qua vì không đổi app/**, db/**, scripts/check-portal-compliance.mjs, scripts/check-ops-tier-a.mjs (+6); check-portal-compliance.mjs không được thực thi, kết quả thoát sạch là của việc bỏ qua, không phải kết quả kiểm cổng.

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-doc-json-khoa-khong-nhay-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2026-12-17T10:15:10Z

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round 1 — baseline khong do lai round nay. Field baseline cua tung eval ghi n-a.

Eval không-phân-biệt: none. Lệnh suite xanh cả hai phía là regression-guard bình thường, không liệt kê.

## Variance

none — mọi eval chạy một lần, xác định, không có pass_rate lẫn.

## Iterations

Round 1: lịch sử không được truyền vào lượt soạn này; xem run-log.jsonl và bản report round trước.
Round 2: E1–E7 xanh, mọi suite chạy được đều xanh; BLOCKED vì suite pipeline_that quá 30 phút chưa có mã thoát. Cần chạy lại pipeline_that với timeout công cụ dài hơn.
