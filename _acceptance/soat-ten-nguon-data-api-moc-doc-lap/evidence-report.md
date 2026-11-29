---
schema_version: 2
feature_slug: soat-ten-nguon-data-api-moc-doc-lap
verdict: REJECT
failed_evals: ["E3"]
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 1abd0fd4da376280e3ffb8f1d4302f37d439697e
human_signoff:
---

# Evidence Report: soat-ten-nguon-data-api-moc-doc-lap

Round 2. Nội dung thay trọn round cũ; lịch sử round nằm ở mục Iterations.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | script | FAIL |
| E4 | AC-4 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-soat-ten-nguon-data-api-moc-doc-lap-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb5_db_mau
  verified_at: 2026-11-29T14:26:45Z
  output: |
    bash scripts/data-api-ten-nguon-db.sh (chung một lượt với E2)
    ℹ duration_ms 2282.184819

- eval: E2
  run_id: minted-soat-ten-nguon-data-api-moc-doc-lap-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb5_db_mau
  verified_at: 2026-11-29T14:26:45Z
  output: |
    bash scripts/data-api-ten-nguon-db.sh (chung một lượt với E1)
    ℹ duration_ms 2282.184819

- eval: E3
  run_id: minted-soat-ten-nguon-data-api-moc-doc-lap-E3-r2
  exit_code: 1
  baseline: n-a
  verifier: config:executors.script.pb21_pha
  verified_at: 2026-11-29T14:26:45Z
  output: |
    năm ô phá đều đạt: goc, bang-la, view-la, bo-018, cu-bang-la (không ô nào bị bỏ qua)
    pha: probe để tạo phẩm trong cây nguồn
    pha: ô cay-nguon sai
    Mong đợi «pha: đủ 5 ô; cây nguồn không đổi» không xuất hiện; ô cây nguồn đỏ nên probe thoát khác 0.

- eval: E4
  run_id: minted-soat-ten-nguon-data-api-moc-doc-lap-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb21_pham_vi
  verified_at: 2026-11-29T14:26:45Z
  output: |
    pham-vi: nền 48ec70352; 19 tệp đổi, đều trong ranh giới; khoá config chỉ pb21*; PB5-AC-1..3 xanh không DB (pass 12); 19 tệp đổi 0 chuỗi tên nguồn thật; CI job scripts có PostGIS :5433, chạy scripts/*.test.mjs,

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-soat-ten-nguon-data-api-moc-doc-lap-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-11-29T14:26:45Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-soat-ten-nguon-data-api-moc-doc-lap-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-11-29T14:26:45Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-soat-ten-nguon-data-api-moc-doc-lap-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-11-29T14:26:45Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-soat-ten-nguon-data-api-moc-doc-lap-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-11-29T14:26:45Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-soat-ten-nguon-data-api-moc-doc-lap-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-11-29T14:26:45Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-soat-ten-nguon-data-api-moc-doc-lap-SUITE-test_that-r2
  exit_code: 0
  verified_at: 2026-11-29T14:26:45Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-soat-ten-nguon-data-api-moc-doc-lap-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-11-29T14:26:45Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-soat-ten-nguon-data-api-moc-doc-lap-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-11-29T14:26:45Z

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round 1 — baseline khong do lai round nay.

Eval không phân biệt: không có. Lệnh suite xanh cả hai phía là hồi quy bình thường, không liệt kê.

Lệnh fail không gắn eval: không có. Lệnh duy nhất fail là `node _acceptance/soat-ten-nguon-data-api-moc-doc-lap/probes/pha.mjs`, và nó gắn với E3.

## Variance

none — mọi eval đều chạy một lần, xác định, không có eval nhiều lượt.

## Iterations

Round 1: E4 đỏ, bị REJECT. Nguyên nhân: pham-vi.mjs quét cả tệp chưa track `s4-args-r1.json` do bộ chấm tạo ra, mà tệp này mang tên nguồn thật (S03, S01, S06). Kết quả này lấy từ ghi chú trong review-findings, chưa đo lại ở round này.
Round 2: E3 đỏ. Ô cây nguồn của pha.mjs báo «probe để tạo phẩm trong cây nguồn» vì cây đang có tạo phẩm. E4 xanh ở round này. Trả lại cho bước cài đặt.
