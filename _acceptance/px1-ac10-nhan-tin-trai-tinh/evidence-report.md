---
schema_version: 2
feature_slug: px1-ac10-nhan-tin-trai-tinh
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: ff56725f1756f0921acf9c1b6be057027fe3ccf3
human_signoff: Mạnh 2026-12-01
---

# Evidence Report: px1-ac10-nhan-tin-trai-tinh

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-px1-ac10-nhan-tin-trai-tinh-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/px1-ac10-nhan-tin-trai-tinh/probes/chay.sh
  verified_at: 2026-12-01T02:23:57Z
  output: |
    bash _acceptance/px1-ac10-nhan-tin-trai-tinh/probes/chay.sh (một lượt chạy chung cho E1, E2, E3)
    ℹ duration_ms 17957.130542

- eval: E2
  run_id: minted-px1-ac10-nhan-tin-trai-tinh-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/px1-ac10-nhan-tin-trai-tinh/probes/chay.sh
  verified_at: 2026-12-01T02:23:57Z
  output: |
    bash _acceptance/px1-ac10-nhan-tin-trai-tinh/probes/chay.sh (cùng lượt chạy với E1)
    ℹ duration_ms 17957.130542

- eval: E3
  run_id: minted-px1-ac10-nhan-tin-trai-tinh-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/px1-ac10-nhan-tin-trai-tinh/probes/chay.sh
  verified_at: 2026-12-01T02:23:57Z
  output: |
    bash _acceptance/px1-ac10-nhan-tin-trai-tinh/probes/chay.sh (cùng lượt chạy với E1)
    ℹ duration_ms 17957.130542

- eval: E4
  run_id: minted-px1-ac10-nhan-tin-trai-tinh-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/px1-ac10-nhan-tin-trai-tinh/probes/pham-vi.sh
  verified_at: 2026-12-01T02:23:57Z
  output: |
    PHAM-VI OK

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-px1-ac10-nhan-tin-trai-tinh-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-01T02:23:57Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-px1-ac10-nhan-tin-trai-tinh-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-01T02:23:57Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-px1-ac10-nhan-tin-trai-tinh-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-01T02:23:57Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-px1-ac10-nhan-tin-trai-tinh-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-01T02:23:57Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-px1-ac10-nhan-tin-trai-tinh-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-01T02:23:57Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-px1-ac10-nhan-tin-trai-tinh-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-01T02:23:57Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-px1-ac10-nhan-tin-trai-tinh-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-01T02:23:57Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-px1-ac10-nhan-tin-trai-tinh-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-01T02:23:57Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — không eval nào xanh trên cả nhánh lẫn baseline (baseline của E1–E4 không đo được, xem bên dưới).

Baseline khong do
- bash _acceptance/px1-ac10-nhan-tin-trai-tinh/probes/chay.sh: bo qua baseline: tep _acceptance/px1-ac10-nhan-tin-trai-tinh/probes/chay.sh co o cay dang kiem nhung chua co o merge-base f31c1b6b1361aadea254169e710d963bd4e8a025 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/px1-ac10-nhan-tin-trai-tinh/probes/pham-vi.sh: bo qua baseline: tep _acceptance/px1-ac10-nhan-tin-trai-tinh/probes/pham-vi.sh co o cay dang kiem nhung chua co o merge-base f31c1b6b1361aadea254169e710d963bd4e8a025 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval đều xác định (một lượt chạy), không có eval nhiều lượt.

## Notes

- Chấm 2 trên M5, kit acceptance-gate/feature-loop 2.37.0 (gọi tường minh, `CLAUDE_PLUGIN_ROOT` = acceptance-gate 2.37.0), workflow `wf_87959192-3a9`, đỉnh chấm `84e5e38028b3a10c89b343ef8adcdd0aeb1d5e11`. Mở lúc tải 1 phút 3.05, không lượt `pipeline_that` nào khác; tệp đổi (`pipeline/scripts/nap-dvhc-cu.test.mjs`) ngoài vùng `pipeline_that` nên suite ấy không chạy.
- Bản chép DB của M5 là 28/11 (trước DV5): trên M5 `chay.sh` in «nhãn du-an-trai-tinh 0» (lượt thử ngoài vòng tại 631ea2813: 6/6 ✔, đem so S03 2593 · 2171 so với nguồn ghi, gỡ «cột trỏ xã danh bạ 239 · G trỏ xã danh bạ 0 · nhãn du-an-trai-tinh 0 · trần gỡ thêm 133»). Theo lời GS 01/12 (decisions.jsonl d-20261201T022214Z-8) ca trên dữ liệu sau DV5 chứng bằng `evidence/chay-may-thu.txt` (N1 chạy `chay.sh` dưới s4 trên máy thu): 6/6 ✔, «nhãn du-an-trai-tinh 21 · trần gỡ thêm 143», lệch ngoài tập bị đè 0.
- Kiểm độc lập của chấm 2: bằng chứng máy thu chạy ở worktree khác tại sha `8b791a1e7` (trên nhánh `fix/px1-ac10-nhan-tin-trai-tinh`); ba tệp `pipeline/scripts/nap-dvhc-cu.test.mjs`, `pipeline/scripts/nap-dvhc-do.mjs`, `_acceptance/px1-ac10-nhan-tin-trai-tinh/probes/chay.sh` cùng blob với đỉnh chấm `84e5e3802` — bằng chứng áp đúng mã được chấm.
- Bốn finding ngoài hợp đồng (review-findings.md); đáng chú ý: PRODUCT-MAP.md và LO-TRINH.html chưa sinh lại cho hồ sơ mới — job `gate` của CI sẽ đỏ tới khi chạy `node scripts/product-map.mjs` và commit hai tệp.

## Iterations

Round 1: E1, E2, E3, E4 đều xanh, verdict PASS; không có mục judgment nên không có hội đồng chấm.

### Re-pin lần 1 — 2026-12-01, do hoá cũ do gộp main (HT32)
run_id: repin-20261201T075037Z-95857
sha: 1cab75cfe9a36ce6f154d93a43886a05b8422f87 · suites: 8 lệnh exit 0 · evals: 4/4 eval máy đạt kỳ vọng

### Re-pin lần 2 — 2026-12-01, do hoá cũ do gộp main d8cd6079d (CG7/ON26)
run_id: repin-20261201T115835Z-58942
sha: e16bd5663c9087c53919dc5365f6305ac263e25c · suites: 8 lệnh exit 0 · evals: 4/4 eval máy đạt kỳ vọng

### Re-pin lần 3 — 2026-12-09, do ghim lại sau thêm lớp gỡ tin bài ảnh GT9 vào PX1-AC-10 (fix/px1-ac10-go-tin-bai-anh, #738) sau khi lấy main có #729; lượt hai; lời GS 09/12
run_id: repin-20261209T091827Z-21629
sha: ff56725f1756f0921acf9c1b6be057027fe3ccf3 · suites: 9 lệnh exit 0 · evals: 4/4 eval máy đạt kỳ vọng
