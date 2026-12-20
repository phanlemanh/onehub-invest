---
schema_version: 2
feature_slug: can-cung-tieu-chi-gom-tin-suy-ra
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: c4db7574a24289e414831163c7db4fbf5cc2ce0e
human_signoff: Mạnh 2026-12-04
---

# Evidence Report: can-cung-tieu-chi-gom-tin-suy-ra

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-4 | script | PASS |
| E8 | AC-4 | script | PASS |
| E9 | AC-4 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-can-cung-tieu-chi-gom-tin-suy-ra-E1-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doc.sh
  verified_at: 2026-12-03T19:13:47Z
  output: |
    cmd: bash _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doc.sh AC-1
    duration_ms 9259.92225
    kết thúc thoát 0 (runs 1, passes 1)

- eval: E2
  run_id: minted-can-cung-tieu-chi-gom-tin-suy-ra-E2-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doc.sh
  verified_at: 2026-12-03T19:13:47Z
  output: |
    cmd: bash _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doc.sh AC-2
    kết thúc thoát 0 (runs 1, passes 1)

- eval: E3
  run_id: minted-can-cung-tieu-chi-gom-tin-suy-ra-E3-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doc.sh
  verified_at: 2026-12-03T19:13:47Z
  output: |
    cmd: bash _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doc.sh AC-3
    kết thúc thoát 0 (runs 1, passes 1)

- eval: E4
  run_id: minted-can-cung-tieu-chi-gom-tin-suy-ra-E4-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doc.sh
  verified_at: 2026-12-03T19:13:47Z
  output: |
    cmd: bash _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doc.sh AC-4
    duration_ms 2025.12775
    kết thúc thoát 0 (runs 1, passes 1)

- eval: E5
  run_id: minted-can-cung-tieu-chi-gom-tin-suy-ra-E5-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doc.sh
  verified_at: 2026-12-03T19:13:47Z
  output: |
    cmd: bash _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doc.sh AC-5
    duration_ms 10304.578375
    kết thúc thoát 0 (runs 1, passes 1)

- eval: E6
  run_id: xhg-ffe7b546-ef91-4f5f-923c-3bba6da61cf5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/do-may-thu.sh
  verified_at: 2026-12-03T19:13:47Z
  output: |
    cmd: bash _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/do-may-thu.sh
    nguồn chép: oneinvest_may_thu (từ vai-may); kiểm ngược suy ra 88,5% nên nhãn tắt; mốc giờ cố định 2026-12-03 19:42:39Z
    pha 1 (nhãn tắt): 8296 căn · căn suy ra 0 · đếm độc lập 0 · lệch trước hàng 0 / 0 · lệch sau hàng 0 / 0 · tập đổi giữa lượt 0 · 3904 s
    pha 2 (giả lập nhãn bật, 104 tin): 8396 căn · căn suy ra 100 · đếm độc lập 100 · lệch trước hàng 100 / 822 · lệch sau hàng 0 / 0 · tập đổi giữa lượt 0 · 3964 s
    kết thúc thoát 0 (runs 1, passes 1)

- eval: E7
  run_id: minted-can-cung-tieu-chi-gom-tin-suy-ra-E7-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doc.sh
  verified_at: 2026-12-03T19:13:47Z
  output: |
    cmd: bash _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doc.sh AC-4-ve
    duration_ms 3231.318333
    kết thúc thoát 0 (runs 1, passes 1)

- eval: E8
  run_id: design-gate-172d54cdcf
  exit_code: 0
  baseline: red
  verifier: config:executors.design.gate
  verified_at: 2026-12-03T19:13:47Z
  output: |
    cmd: design-gate.mjs --jsdom app app/src/components/ops/deal-similar.tsx
    findings: []
    kết thúc thoát 0 (runs 1, passes 1)

- eval: E9
  run_id: minted-can-cung-tieu-chi-gom-tin-suy-ra-E9-r5
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.app_ui
  verified_at: 2026-12-03T19:13:47Z
  output: |
    cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
    duration_ms 529694.267334
    kết thúc thoát 0 (runs 1, passes 1)

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-can-cung-tieu-chi-gom-tin-suy-ra-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r5
  exit_code: 0
  verified_at: 2026-12-03T19:13:47Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-can-cung-tieu-chi-gom-tin-suy-ra-SUITE-lint-r5
  exit_code: 0
  verified_at: 2026-12-03T19:13:47Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-can-cung-tieu-chi-gom-tin-suy-ra-SUITE-test_a-r5
  exit_code: 0
  verified_at: 2026-12-03T19:13:47Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-can-cung-tieu-chi-gom-tin-suy-ra-SUITE-test_b-r5
  exit_code: 0
  verified_at: 2026-12-03T19:13:47Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-can-cung-tieu-chi-gom-tin-suy-ra-SUITE-test_that-r5
  exit_code: 0
  verified_at: 2026-12-03T19:13:47Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-can-cung-tieu-chi-gom-tin-suy-ra-SUITE-test_lint_rules-r5
  exit_code: 0
  verified_at: 2026-12-03T19:13:47Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-can-cung-tieu-chi-gom-tin-suy-ra-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r5
  exit_code: 0
  verified_at: 2026-12-03T19:13:47Z

## Suite: đã chạy hay bị bỏ qua (ghi-chu-cham.md)

Mã thoát 0 ở khối trên là mã của lệnh bọc `suite-neu-doi`; bảng này mới nói suite có chạy thật không.

| Suite | Trạng thái | Số ca |
|---|---|---|
| agent | BỎ QUA: nhánh không đổi tệp trong vùng của suite | không có |
| app | chạy, đạt (tsc và lint: 0 lỗi, 5 cảnh báo) | không đếm ca |
| app_ui | chạy, đạt (cũng là E9) | 1421: 1407 đạt, 14 bỏ qua, 0 đỏ |
| pipeline_a | chạy, đạt | 495: 474 đạt, 21 bỏ qua, 0 đỏ |
| pipeline_b | chạy, đạt | 919: 917 đạt, 2 bỏ qua, 0 đỏ |
| pipeline_that | BỎ QUA: không đổi tệp trong vùng; lệnh bọc in thêm «chưa có lần xanh nào trên main» | không có |
| ui_lint_rules | chạy, đạt | 165: 165 đạt |
| portal_static | chạy, đạt | không đếm ca |

## Giờ chạy thật và cách chạy

Máy chấm: M5. Người chấm: M5.chấm-1 gọi Workflow `wf_ce956412-b4d`, 23 tác tử, 0 lỗi. Giờ lấy từ nhật ký của tác tử.
Các dòng `verified_at: 2026-12-03T19:13:47Z` là giờ dựng đề bài, không phải giờ chạy.

- Gọi 19:22:07Z, tải 4,96. Bản chấm `8c404f7df`, so với merge-base `798a7c734`.
- E1–E5, E7, E8: 19:23:18Z–19:23:42Z, chạy chung lúc với app_ui (E9): 19:23:17Z–19:32:43Z.
- Các suite còn lại chạy lần lượt: 19:32:43Z–19:41:16Z.
- E6 chạy một mình, sau mọi lệnh trên: 19:41:16Z–21:53:57Z (132 phút, trần khai 240).
- `evalsChayRieng=["E6"]` được thêm tay vào đề bài để E6 tách khỏi app_ui. Điều kiện của GS được nối vào cuối khối luật lệnh bị ngắt, chữ gốc giữ nguyên. Lệnh dài bọc `giu-nhip`.
- DB `oneinvest_cg22_do_18967` được giữ, còn nguyên sau lượt. DB thử của E6 đã tự xoá.

## Known limits

- E5: test ghim mã lỗi 25P02 chứ không phải mã gốc 42P01 (thiếu bảng). App chạy thêm một câu ngay sau lỗi, trong cùng giao dịch của ca, nên mã gốc bị che. Ca kiểm riêng rằng bảng offer_inferred_price_range vắng trong DB của ca.

## Ngoài hợp đồng

Hai mục mức thấp, đều đề xuất ghi Known limits, người quyết: xem `review-findings.md`.

## Analyst

none — mọi eval feature đã đo baseline đều red trên baseline (có phân biệt).

Baseline không đo:
- bash _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doc.sh AC-1: bo qua baseline: tep _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doc.sh co o cay dang kiem nhung chua co o merge-base 798a7c7344b9432d0799c001b77b32c7e15128cf — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doc.sh AC-2: bo qua baseline: tep _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doc.sh co o cay dang kiem nhung chua co o merge-base 798a7c7344b9432d0799c001b77b32c7e15128cf — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doc.sh AC-3: bo qua baseline: tep _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doc.sh co o cay dang kiem nhung chua co o merge-base 798a7c7344b9432d0799c001b77b32c7e15128cf — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doc.sh AC-4: bo qua baseline: tep _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doc.sh co o cay dang kiem nhung chua co o merge-base 798a7c7344b9432d0799c001b77b32c7e15128cf — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doc.sh AC-5: bo qua baseline: tep _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doc.sh co o cay dang kiem nhung chua co o merge-base 798a7c7344b9432d0799c001b77b32c7e15128cf — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/do-may-thu.sh: bo qua baseline: tep _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/do-may-thu.sh co o cay dang kiem nhung chua co o merge-base 798a7c7344b9432d0799c001b77b32c7e15128cf — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doc.sh AC-4-ve: bo qua baseline: tep _acceptance/can-cung-tieu-chi-gom-tin-suy-ra/probes/doc.sh co o cay dang kiem nhung chua co o merge-base 798a7c7344b9432d0799c001b77b32c7e15128cf — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval chạy một lần, xác định; không eval nào có pass_rate lẫn lộn.

## Iterations

Round 5: E1–E9 đều đạt, sáu suite chạy thật và đạt, hai suite bị bỏ qua (agent, pipeline_that); không eval judgment nên không có panel judge và không mục nào cần human_override.

### Re-pin lần 1 — 2026-12-04, do main đổi dq-labels.ts (1f8c6f381) sau chữ ký
run_id: repin-20261204T110335Z-39887
sha: 1752c743f1750630552906ca4075c80b55fb7151 · suites: 8 lệnh exit 0 · evals: 9/9 eval máy đạt kỳ vọng

### Re-pin lần 2 — 2026-12-20, do HT65 đổi đường kit, hai hồ sơ PR sửa evals.yaml
run_id: repin-20261220T064334Z-70489
sha: c4db7574a24289e414831163c7db4fbf5cc2ce0e · suites: 9 lệnh exit 0 · evals: 9/9 eval máy đạt kỳ vọng
