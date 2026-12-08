---
schema_version: 2
feature_slug: canh-bao-day-kho-rieng-nhan
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 24dd53acc9176c99c1f414aad5a069ca6a2cc79d
human_signoff: Mạnh 2026-12-08
---

# Evidence Report: canh-bao-day-kho-rieng-nhan

Round 3. Mọi eval máy đạt; còn E6 (judgment) chờ người điền human_override ở Cổng 2.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS (carry-forward từ round 1) |
| E2 | AC-2 | test | PASS (carry-forward từ round 1) |
| E3 | AC-3 | test | PASS (carry-forward từ round 1) |
| E4 | AC-4 | test | PASS (carry-forward từ round 1) |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | judgment | PASS (human_override: Mạnh 2026-12-08 — Đạt) |
| E7 | AC-1 | test | PASS |

## Evidence

Ghi chú mốc giờ: round 3 không ghi giờ riêng cho từng lệnh; mọi `verified_at` của round 3 lấy mốc bắt đầu trong run_id của E7 (20261206184812), không phải giờ kết thúc từng lệnh.

- eval: E1
  run_id: minted-canh-bao-day-kho-rieng-nhan-E1-r1
  exit_code: 0
  verifier: config:executors.test.vh17_dich
  verified_at: 2026-12-06T11:50:37Z
  carried_from_round: 1
  note: carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E2
  run_id: minted-canh-bao-day-kho-rieng-nhan-E2-r1
  exit_code: 0
  verifier: config:executors.test.vh17_cam
  verified_at: 2026-12-06T11:50:37Z
  carried_from_round: 1
  note: carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E3
  run_id: minted-canh-bao-day-kho-rieng-nhan-E3-r1
  exit_code: 0
  verifier: config:executors.test.vh17_kiem_quyen
  verified_at: 2026-12-06T11:50:37Z
  carried_from_round: 1
  note: carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E4
  run_id: minted-canh-bao-day-kho-rieng-nhan-E4-r1
  exit_code: 0
  verifier: config:executors.test.vh17_boc
  verified_at: 2026-12-06T11:50:37Z
  carried_from_round: 1
  note: carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E5
  run_id: minted-canh-bao-day-kho-rieng-nhan-E5-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vh17_quet
  verified_at: 2026-12-06T18:48:12Z
  output: |
    lệnh: node --test --test-name-pattern 'VH17-AC-5 ' scripts/canh-bao-day/kho-nhan.test.mjs
    ℹ duration_ms 1569.358333
    __EXIT=0

- eval: E7
  run_id: r3-l2-1-20261206184812
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-06T18:48:12Z
  runs: 1
  output: |
    lệnh: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
    ℹ duration_ms 4139614.715917
    __EXIT=0

### Judgment

- eval: E6
  judged_by: judge-subagent (fresh context), ba lăng kính
  verdict: PASS
  rationale: Hồ sơ áp có đủ năm thứ (trạng thái trước, số chạy thử, lệnh áp, cách lùi, lệnh kiểm sau) và mười bước đúng thứ tự, gồm ngưỡng 35′, kiểm thu hồi token cũ rồi xoá tệp. Có câu «Khoảng hở» (lượt gửi lỗi thoát 4, cảnh báo trễ không mất). Runbook nêu đích gửi là kho nhận, token chỉ chọn kho nhận với Contents đọc-ghi, Issues và Metadata chỉ đọc; không câu nào giao token cho agent.
  required_evidence:
    - (judge không nêu bằng-chứng-thiếu)
  human_override: Mạnh 2026-12-08 — Đạt

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-canh-bao-day-kho-rieng-nhan-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 0
  verified_at: 2026-12-06T18:48:12Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-canh-bao-day-kho-rieng-nhan-SUITE-lint-r3
  exit_code: 0
  verified_at: 2026-12-06T18:48:12Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-canh-bao-day-kho-rieng-nhan-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r3
  exit_code: 0
  verified_at: 2026-12-06T18:48:12Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-canh-bao-day-kho-rieng-nhan-SUITE-test_a-r3
  exit_code: 0
  verified_at: 2026-12-06T18:48:12Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-canh-bao-day-kho-rieng-nhan-SUITE-test_b-r3
  exit_code: 0
  verified_at: 2026-12-06T18:48:12Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-canh-bao-day-kho-rieng-nhan-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-12-06T18:48:12Z
  note: lệnh xong sạch nhưng suite tự bỏ qua ui_lint_rules vì không có tệp nào đổi trong app/**, db/**, CONTEXT.md, .claude/skills/onehub-ui/**; kết quả sạch này là của nhánh bỏ qua, không phải lint-rules đã chạy và đạt.

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-canh-bao-day-kho-rieng-nhan-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2026-12-06T18:48:12Z
  note: suite tự bỏ qua portal_static vì không đổi app/**, db/**, các script kiểm cổng; 19 tệp đổi nằm ngoài vùng.

### Đề xuất hội đồng judge cho E6 (human_override để trống)

- domain-correctness: PASS — hồ sơ áp đủ năm thứ, mười bước đúng thứ tự, có «Khoảng hở», runbook nói đích gửi là kho nhận và quyền token; không câu nào giao token cho agent.
- operational-feasibility: PASS — đủ năm thứ, có ghi số kho đã chọn, diễn tập trong 35′, kiểm thu hồi tệp cũ rồi xoá tệp, kiểm quyền lần hai; khoảng hở ở bước 5.
- spec-alignment: PASS — đủ năm mục, mười bước đúng đề bài, bước 5 có «Khoảng hở», runbook nêu đích gửi và ba quyền token; cả hai tệp nói agent không tạo, đọc, in hay cầm token.

Đề xuất: PASS. Người quyết ở Cổng 2 điền human_override.

## Known limits

## Ngoài hợp đồng

## Analyst

Baseline không đo:
- node --test --test-name-pattern 'VH17-AC-5 ' scripts/canh-bao-day/kho-nhan.test.mjs: bo qua baseline: tep scripts/canh-bao-day/kho-nhan.test.mjs co o cay dang kiem nhung chua co o merge-base 06ef7490ab615ac296c51ef90808b1dcc1bc5d85 — eval moi, chay tren code cu khong phan biet gi

Eval không phân biệt (xanh cả hai phía): none — moi eval feature deu red tren baseline (co phan biet), ngoai E5 la eval moi nen baseline khong do (n-a).

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: các suite agent, app_ui, pipeline_a đỏ ở lượt đầu; E1–E4 đạt. Chuyển sang sửa.
Round 2: chấm bị BLOCKED vì suite pipeline_that quá trần 75′; thước lệch, GS phán chấm lại trên M5 với long_running 90.
Round 3: chấm trên M5 ở sha 0ed528d3c; mọi eval máy và mọi lệnh suite đạt; E1–E4 mang từ round 1; E6 chờ người.

### Re-pin lần 1 — 2026-12-08, do hoá cũ do lấy main b60a472c sau #720 (GS gộp hộ 24dd53ac); ghim ở worktree khác độ dài đường vì PS-AC-2; lời GS 08/12
run_id: repin-20261208T095209Z-98977
sha: 24dd53acc9176c99c1f414aad5a069ca6a2cc79d · suites: 9 lệnh exit 0 · evals: 6/6 eval máy đạt kỳ vọng · ngoài làn máy: E6 (E6 không khai paths) · AC không có chốt máy: AC-6
