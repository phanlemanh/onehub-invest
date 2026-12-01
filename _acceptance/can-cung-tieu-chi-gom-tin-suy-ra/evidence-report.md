---
schema_version: 2
feature_slug: can-cung-tieu-chi-gom-tin-suy-ra
verdict: BLOCKED
failed_evals: ["E3","E4","E9"]
reason: "E6 (bash _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/do-may-thu.sh) vuot thoi luong khai (long_running) — lenh cho tra __QUA_HAN, chua co dong __EXIT="
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 6a149f26c35f56d499bf044a9614218298a4dc39
human_signoff:
---

# Evidence Report: can-cung-tieu-chi-gom-tin-suy-ra

Round 2. Nội dung thay toàn bộ round cũ; lịch sử round ở mục Iterations.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | FAIL |
| E4 | AC-4 | script | FAIL |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | BLOCKED |
| E7 | AC-4 | script | PASS |
| E8 | AC-4 | script | PASS |
| E9 | AC-4 | test | FAIL |

## Evidence

- eval: E1
  run_id: minted-can-cung-tieu-chi-gom-tin-suy-ra-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doc.sh
  verified_at: 2026-12-01T17:58:15Z
  output: |
    cmd: bash _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doc.sh AC-1
    ℹ duration_ms 16742.021833
    __EXIT=0

- eval: E2
  run_id: minted-can-cung-tieu-chi-gom-tin-suy-ra-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doc.sh
  verified_at: 2026-12-01T17:58:15Z
  output: |
    cmd: bash _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doc.sh AC-2
    ℹ duration_ms 16564.043916
    __EXIT=0

- eval: E3
  run_id: minted-can-cung-tieu-chi-gom-tin-suy-ra-E3-r2
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doc.sh
  verified_at: 2026-12-01T17:58:15Z
  output: |
    cmd: bash _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doc.sh AC-3
    ℹ pass 1
    ℹ fail 1
    ✖ CG22-AC-3 căn không có căn suy ra cùng tiêu chí giữ nguyên số và danh sách trước hàng
      error: database "oneinvest_suite_cg22_khong_dung" does not exist (code 3D000)
      tại loadOfferMedia (app/src/lib/ops/review-media.ts:158) <- hoanTat (app/src/lib/deals.ts:326) <- getCanCungTieuChi (deals.ts:603)
    Ghi chú: lỗi nằm ở việc kết nối tới DB thử không tồn tại trong ca bản trước hàng, chưa phải lệch số liệu.

- eval: E4
  run_id: minted-can-cung-tieu-chi-gom-tin-suy-ra-E4-r2
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doc.sh
  verified_at: 2026-12-01T17:58:15Z
  output: |
    cmd: bash _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doc.sh AC-4
    ✖ CG22-AC-4 dòng suy ra trong tab mang khoảng như dòng của bảng
      AssertionError: CG22-AC-4 s-b-0 không có ở tab Còn thiếu của bảng (tests/can-cung-tieu-chi-suy-ra.test.tsx:311)
    ✔ CG22-AC-4 đột biến bỏ ganKhoangSuyRa — đỏ
    ℹ tests 2, pass 1, fail 1

- eval: E5
  run_id: minted-can-cung-tieu-chi-gom-tin-suy-ra-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doc.sh
  verified_at: 2026-12-01T17:58:15Z
  output: |
    cmd: bash _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doc.sh AC-5
    ℹ duration_ms 16619.598083
    __EXIT=0

- eval: E6
  run_id: minted-can-cung-tieu-chi-gom-tin-suy-ra-E6-r2
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/do-may-thu.sh
  verified_at: 2026-12-01T17:58:15Z
  output: |
    cmd: bash _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/do-may-thu.sh
    Giả lập nhãn bật trên DB thử: gắn 101 tin bán đạt ngưỡng
    tiến trình bị Terminated khi quá hạn; lệnh trả __QUA_HAN, chưa có dòng __EXIT=
    BLOCKED: vượt thời lượng khai (long_running), không phải lỗi mã.

- eval: E7
  run_id: minted-can-cung-tieu-chi-gom-tin-suy-ra-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doc.sh
  verified_at: 2026-12-01T17:58:15Z
  output: |
    cmd: bash _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doc.sh AC-4-ve
    ℹ duration_ms 2442.092667
    __EXIT=0

- eval: E8
  run_id: design-gate-daec9ac44a
  exit_code: 0
  baseline: n-a
  verifier: scripts/design-gate.mjs
  verified_at: 2026-12-01T17:58:15Z
  output: |
    cmd: design-gate --jsdom app app/src/components/ops/deal-similar.tsx
    __EXIT=0

- eval: E9
  run_id: minted-can-cung-tieu-chi-gom-tin-suy-ra-E9-r2
  exit_code: 1
  baseline: n-a
  verifier: config:executors.suite.app_ui
  verified_at: 2026-12-01T17:58:15Z
  output: |
    cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
    ✖ CG22-AC-4 dòng suy ra trong tab mang khoảng như dòng của bảng
      AssertionError: CG22-AC-4 s-b-0 không có ở tab Còn thiếu của bảng
    ✖ CG17-AC-5 số và danh sách theo bộ lọc bán hay thuê, loại hình, vị trí; đổi tab không đổi số
      AssertionError: đột biến không áp được (tests/can-cung-tieu-chi.test.tsx:107, phaiDo)
    ℹ skipped 12

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-can-cung-tieu-chi-gom-tin-suy-ra-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-01T17:58:15Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-can-cung-tieu-chi-gom-tin-suy-ra-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-01T17:58:15Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-can-cung-tieu-chi-gom-tin-suy-ra-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-01T17:58:15Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-can-cung-tieu-chi-gom-tin-suy-ra-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-01T17:58:15Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-can-cung-tieu-chi-gom-tin-suy-ra-SUITE-test_that-r2
  exit_code: 0
  verified_at: 2026-12-01T17:58:15Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-can-cung-tieu-chi-gom-tin-suy-ra-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-01T17:58:15Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-can-cung-tieu-chi-gom-tin-suy-ra-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-01T17:58:15Z

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round 1 — baseline khong do lai round nay. Field baseline cua tung eval ghi n-a (evals.yaml khong doi tu lan baseline cuoi).

Eval không-phân-biệt (xanh cả trên HEAD lẫn baseline): không có.

Lệnh fail không gắn riêng cho eval nào khác: không có; ba lệnh fail đều gắn E3, E4, E9.

Judge panels: không có judgment item nào, không có panel nào để chấm.

## Variance

none — mọi eval chạy một lần (deterministic), không có pass_rate lẫn.

## Iterations

Round 1: BLOCKED — thiếu node_modules trong worktree, lượt chấm không chạy được (theo commit 6a149f26c).
Round 2: E3, E4, E9 không đạt (E3: DB thử oneinvest_suite_cg22_khong_dung không tồn tại; E4 và E9: s-b-0 thiếu ở tab Còn thiếu của bảng, E9 còn thêm CG17-AC-5 đột biến không áp được); E6 BLOCKED vì vượt thời lượng long_running. Trả về triển khai.
