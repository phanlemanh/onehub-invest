---
schema_version: 2
feature_slug: data-api-co-ban-chay
verdict: REJECT
failed_evals: []
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: dcebbbd1976c78e49912cdbf202bbbb01708bc56
human_signoff:
---

# Evidence Report: data-api-co-ban-chay

Vòng 2. Năm eval máy đều xanh. Verdict REJECT (máy) vì một lệnh suite hồi quy đỏ; ca đỏ ấy đỏ y hệt trên main — tập ca trượt bằng main, GS phán lập Cổng 2, chờ Mạnh phê ở mục Treo. Lệnh đỏ và không gắn eval nào: `node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'` (xem mục Lệnh suite).

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |

không chạy theo hồ sơ: E6, E7

## Evidence

- eval: E1
  run_id: minted-data-api-co-ban-chay-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.dapi_vercel
  verified_at: 2026-12-08T11:04:13Z
  output: |
    kiem-vercel-build: đủ 8 ô (goc, goc-phuc-vu, do-phien-ban, do-cau-hinh, do-mo, do-runtime, do-framework, do-loi-vao)

- eval: E2
  run_id: minted-data-api-co-ban-chay-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.dapi_vercel
  verified_at: 2026-12-08T11:04:13Z
  output: |
    kiem-vercel-build: đủ 8 ô (goc, goc-phuc-vu, do-phien-ban, do-cau-hinh, do-mo, do-runtime, do-framework, do-loi-vao)

- eval: E3
  run_id: minted-data-api-co-ban-chay-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.dapi_vercel
  verified_at: 2026-12-08T11:04:13Z
  output: |
    kiem-vercel-build: đủ 8 ô (goc, goc-phuc-vu, do-phien-ban, do-cau-hinh, do-mo, do-runtime, do-framework, do-loi-vao)

- eval: E4
  run_id: minted-data-api-co-ban-chay-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.dapi_vercel
  verified_at: 2026-12-08T11:04:13Z
  output: |
    kiem-vercel-build: đủ 8 ô (goc, goc-phuc-vu, do-phien-ban, do-cau-hinh, do-mo, do-runtime, do-framework, do-loi-vao)

- eval: E5
  run_id: minted-data-api-co-ban-chay-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.dapi_cbc_pham_vi
  verified_at: 2026-12-08T11:04:13Z
  output: |
    pham-vi: đủ 9 ô

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-data-api-co-ban-chay-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 1
  verified_at: 2026-12-08T11:04:13Z

  Ghi chú: 432 test, 430 qua, 1 đỏ, 1 bỏ qua. Ca đỏ: tests/ghi-tam.test.ts, «E8 AC-8 loại hình ghi tạm không làm căn lên B3; lô đạt thì lên; bậc tin không đổi», lỗi khẳng định «AC-8 lô đạt mà căn không lên B3» (tests/ghi-tam.test.ts:379). Lệnh không gắn eval nào của hợp đồng này.

  Tập ca trượt bằng main (GS phán lối b, 2026-12-08; chờ Mạnh phê ở mục Treo): đúng một ca, `tests/ghi-tam.test.ts` «E8 AC-8 loại hình ghi tạm không làm căn lên B3; lô đạt thì lên; bậc tin không đổi». Ca này đỏ y hệt trên main `b60a472c4`. Lệnh chạy ở checkout chính (main), dưới khoá s4, 2026-12-08 giữa 11:24:26Z và 11:26:13Z (hai mốc `date -u` trước lệnh và lúc nhả s4): `cd agent && bash ../db/db-thu.sh oneinvest_suite_agent_m --chay node --import tsx --test --test-concurrency=1 tests/ghi-tam.test.ts` → «ℹ pass 14 · ℹ fail 1», cùng lỗi «AC-8 lô đạt mà căn không lên B3». Chạy lại riêng tệp trên nhánh cũng đỏ đúng ca ấy. Nhánh không chạm `agent/`, `db/` hay `pipeline/` (diff chỉ gồm `data-api/`, `_acceptance/`, `docs/`). Nghi gốc: migration 146 (`bac_b1_chi_khu_cap_phuong`) vừa áp lên DB máy thu lúc 10:44Z; GS giao N1 chẩn đoán riêng, hàng này không sửa. Mọi ca khác của suite agent (430) xanh.

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-data-api-co-ban-chay-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-08T11:04:13Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-data-api-co-ban-chay-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-08T11:04:13Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-data-api-co-ban-chay-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-08T11:04:13Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-data-api-co-ban-chay-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-08T11:04:13Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-data-api-co-ban-chay-SUITE-test_that-r2
  exit_code: 0
  verified_at: 2026-12-08T11:04:13Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-data-api-co-ban-chay-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-08T11:04:13Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-data-api-co-ban-chay-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-08T11:04:13Z

## Iterations

- Vòng 1 (`wf_2c97e219-78c`, ＠1c2753976): không tính vòng — hạ tầng. Worktree chấm thiếu `node_modules` của app, agent, pipeline nên ba suite chết lúc nạp gói; E1–E5 xanh. Đã nối `node_modules` về checkout chính, không sửa mã.
- Vòng 2 (`wf_dbb2d951-49c`, ＠dcebbbd19): không tính vòng — lỗi sẵn trên main. E1–E5 xanh, mọi suite xanh trừ một ca agent `ghi-tam` đỏ y hệt trên main `b60a472c4` (xem Lệnh suite). GS phán lối b 2026-12-08: lập Cổng 2 trên vòng này, không chờ main; Mạnh phê ở mục Treo.

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round 1 — baseline khong do lai round nay

none — không có eval nào được đánh dấu không-phân-biệt.

## Variance

none — mọi eval chạy một lần, kết quả đồng nhất.

## Iterations

Round 1: đã chạy ở vòng trước, kết quả xem lịch sử run-log.
Round 2: năm eval máy E1–E5 xanh; lệnh suite agent đỏ ở tests/ghi-tam.test.ts (E8 AC-8), không gắn eval nào. Trả về triển khai. Giờ xác minh ghi ở mức ngày, máy không ghi được giờ chính xác.
