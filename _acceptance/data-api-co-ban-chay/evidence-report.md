---
schema_version: 2
feature_slug: data-api-co-ban-chay
verdict: PASS
failed_evals: []
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: ead6af9aa0c8a2a5617a26acc7d7d1111bbacc2d
human_signoff: Mạnh 2026-12-08
---

# Evidence Report: data-api-co-ban-chay

Ghim lại trên M5 (`repin-20261208T115731Z-50343`, ＠701a0ad88): 8 suite thoát 0, E1–E5 thoát 0, E6 và E7 không chạy theo hồ sơ. Vòng 2 trên Mac mini đỏ đúng một ca agent (`ghi-tam`) vì lỗi test có sẵn trên main, sửa ở #729; GS phán ghim lại trên M5 (xem Lệnh suite và Iterations).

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
  run_id: repin-20261208T115731Z-50343
  exit_code: 0
  verified_at: 2026-12-08T12:26:18Z

  Lượt ghim lại trên M5 (run-log `kind: repin`, ＠701a0ad88, suite 1/8 thoát 0): bản mẫu DB lượt trên M5 chưa có migration 146, nên ca `ghi-tam` xanh ở đó. Lời lý do in trong mục Re-pin («lấy main có sửa test ghi-tam») là chữ soạn trước khi GS đổi phán; lượt ghim chạy ở đầu nhánh, KHÔNG lấy main. Trên Mac mini ca này đỏ vì lỗi test (test lấy khu đầu theo mã, sau 146 khu ấy là market), không phải lỗi sản phẩm; bản sửa ở PR #729 (sửa ca ghi-tam khu cấp phường). Số trên main `b60a472c4`: fail 1/15 (dưới). Lượt ghim trước đó cùng sha (`repin-20261208T113053Z-32866`) dừng vì vượt trần 26′, không lệnh nào đỏ — dòng `repin-do` ở run-log.

  Vòng 2 (lượt chấm `wf_dbb2d951-49c`, ＠dcebbbd19, run_id minted-data-api-co-ban-chay-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2): thoát 1. Ghi chú: 432 test, 430 qua, 1 đỏ, 1 bỏ qua. Ca đỏ: tests/ghi-tam.test.ts, «E8 AC-8 loại hình ghi tạm không làm căn lên B3; lô đạt thì lên; bậc tin không đổi», lỗi khẳng định «AC-8 lô đạt mà căn không lên B3» (tests/ghi-tam.test.ts:379). Lệnh không gắn eval nào của hợp đồng này.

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
- Ghim lại trên M5 (GS đổi phán sang lối 1 rồi «ghim ngay ở sha hiện tại»): `repin-20261208T113053Z-32866` vượt trần 26′ (không lệnh đỏ); `repin-20261208T115731Z-50343` xanh trọn, 28,8′. Verdict PASS theo lượt này.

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

### Re-pin lần 1 — 2026-12-08, do lấy main có sửa test ghi-tam (ca agent đỏ sẵn trên main ở vòng 2); GS phán lối 1
run_id: repin-20261208T115731Z-50343
sha: 701a0ad88754c09e5ba6e9ab2a82f25d2d3a1b48 · suites: 8 lệnh exit 0 · evals: 5/5 eval máy đạt kỳ vọng · không chạy theo hồ sơ: E6, E7 · AC không có chốt máy: AC-6, AC-7

### Re-pin lần 2 — 2026-12-08, do lấy main trước chữ ký
run_id: repin-20261208T151751Z-37085
sha: ead6af9aa0c8a2a5617a26acc7d7d1111bbacc2d · suites: 9 lệnh exit 0 · evals: 5/5 eval máy đạt kỳ vọng · không chạy theo hồ sơ: E6, E7 · AC không có chốt máy: AC-6, AC-7
