---
schema_version: 2
feature_slug: phieu-doc-lap-theo-gia-tri
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: af477b3cb578b2599f6b43aec42dd4eb4b52fecc
human_signoff: Mạnh 2026-11-29
---

# Evidence Report: phieu-doc-lap-theo-gia-tri

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-phieu-doc-lap-theo-gia-tri-E1-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/phieu-doc-lap-theo-gia-tri/probes/cham.sh
  verified_at: 2026-11-29T10:46:44Z
  output: |
    đỏ đúng AC-1 «bỏ vế giá trị» (NB13-AC-1): NB13-AC-1 nhãn «- Gợi ý: S10»: mã toà ở bối cảnh lọt qua

- eval: E2
  run_id: minted-phieu-doc-lap-theo-gia-tri-E2-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/phieu-doc-lap-theo-gia-tri/probes/cham.sh
  verified_at: 2026-11-29T10:46:44Z
  output: |
    đỏ đúng AC-2 «bỏ vế giá trị» (NB13-AC-2): NB13-AC-2 dòng «- Loại: apartment»: loại hình ở bối cảnh lọt qua

- eval: E3
  run_id: minted-phieu-doc-lap-theo-gia-tri-E3-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/phieu-doc-lap-theo-gia-tri/probes/cham.sh
  verified_at: 2026-11-29T10:46:44Z
  output: |
    đỏ đúng AC-3 «soi cả lời nhắc (không bỏ chữ tin)» (NB13-AC-3): NB13-AC-3 ô toà không bối cảnh: chữ tin bị tính là rò

- eval: E4
  run_id: minted-phieu-doc-lap-theo-gia-tri-E4-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/phieu-doc-lap-theo-gia-tri/probes/cham.sh
  verified_at: 2026-11-29T10:46:44Z
  output: |
    đỏ đúng AC-4 «bỏ NFC lời nhắc» (NB13-AC-4): NB13-AC-4 «Chung Cư» dạng NFD lọt qua

- eval: E5
  run_id: minted-phieu-doc-lap-theo-gia-tri-E5-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/phieu-doc-lap-theo-gia-tri/probes/cham.sh
  verified_at: 2026-11-29T10:46:44Z
  output: |
    đỏ đúng AC-5 «coi không tách được là độc lập» (NB13-AC-5): NB13-AC-5 không tách được chữ tin mà tính là độc lập

- eval: E6
  run_id: minted-phieu-doc-lap-theo-gia-tri-E6-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/phieu-doc-lap-theo-gia-tri/probes/cham.sh
  verified_at: 2026-11-29T10:46:44Z
  output: |
    đỏ đúng AC-6 «run.ts bỏ cụm luật khỏi đáp án» (NB13-AC-6): NB13-AC-6 cấy cụm luật: đề xuất

- eval: E7
  run_id: minted-phieu-doc-lap-theo-gia-tri-E7-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/phieu-doc-lap-theo-gia-tri/probes/cham.sh
  verified_at: 2026-11-29T10:46:44Z
  output: |
    đỏ đúng AC-7 «xoá một nhãn khỏi danh sách nhãn của mã» (NB13-AC-5): NB13-AC-5 nhãn cũ «Mã tòa phát hiện» lọt qua

- eval: E8
  run_id: minted-phieu-doc-lap-theo-gia-tri-E8-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/phieu-doc-lap-theo-gia-tri/probes/phu-ca.sh
  verified_at: 2026-11-29T10:46:44Z
  output: |
    PHU CA OK

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-phieu-doc-lap-theo-gia-tri-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 0
  verified_at: 2026-11-29T10:46:44Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-phieu-doc-lap-theo-gia-tri-SUITE-lint-r3
  exit_code: 0
  verified_at: 2026-11-29T10:46:44Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-phieu-doc-lap-theo-gia-tri-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r3
  exit_code: 0
  verified_at: 2026-11-29T10:46:44Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-phieu-doc-lap-theo-gia-tri-SUITE-test_a-r3
  exit_code: 0
  verified_at: 2026-11-29T10:46:44Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-phieu-doc-lap-theo-gia-tri-SUITE-test_b-r3
  exit_code: 0
  verified_at: 2026-11-29T10:46:44Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-phieu-doc-lap-theo-gia-tri-SUITE-test_that-r3
  exit_code: 0
  verified_at: 2026-11-29T10:46:44Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-phieu-doc-lap-theo-gia-tri-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-11-29T10:46:44Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-phieu-doc-lap-theo-gia-tri-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2026-11-29T10:46:44Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — moi eval feature deu red tren baseline (co phan biet)

Baseline khong do:
- bash _acceptance/phieu-doc-lap-theo-gia-tri/probes/cham.sh AC-1: bo qua baseline: tep _acceptance/phieu-doc-lap-theo-gia-tri/probes/cham.sh co o cay dang kiem nhung chua co o merge-base ab58833a64214ca3008a7ed43b1db9a0a7798eab — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/phieu-doc-lap-theo-gia-tri/probes/cham.sh AC-2: bo qua baseline: tep _acceptance/phieu-doc-lap-theo-gia-tri/probes/cham.sh co o cay dang kiem nhung chua co o merge-base ab58833a64214ca3008a7ed43b1db9a0a7798eab — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/phieu-doc-lap-theo-gia-tri/probes/cham.sh AC-3: bo qua baseline: tep _acceptance/phieu-doc-lap-theo-gia-tri/probes/cham.sh co o cay dang kiem nhung chua co o merge-base ab58833a64214ca3008a7ed43b1db9a0a7798eab — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/phieu-doc-lap-theo-gia-tri/probes/cham.sh AC-4: bo qua baseline: tep _acceptance/phieu-doc-lap-theo-gia-tri/probes/cham.sh co o cay dang kiem nhung chua co o merge-base ab58833a64214ca3008a7ed43b1db9a0a7798eab — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/phieu-doc-lap-theo-gia-tri/probes/cham.sh AC-5: bo qua baseline: tep _acceptance/phieu-doc-lap-theo-gia-tri/probes/cham.sh co o cay dang kiem nhung chua co o merge-base ab58833a64214ca3008a7ed43b1db9a0a7798eab — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/phieu-doc-lap-theo-gia-tri/probes/cham.sh AC-6: bo qua baseline: tep _acceptance/phieu-doc-lap-theo-gia-tri/probes/cham.sh co o cay dang kiem nhung chua co o merge-base ab58833a64214ca3008a7ed43b1db9a0a7798eab — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/phieu-doc-lap-theo-gia-tri/probes/cham.sh AC-7: bo qua baseline: tep _acceptance/phieu-doc-lap-theo-gia-tri/probes/cham.sh co o cay dang kiem nhung chua co o merge-base ab58833a64214ca3008a7ed43b1db9a0a7798eab — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/phieu-doc-lap-theo-gia-tri/probes/phu-ca.sh: bo qua baseline: tep _acceptance/phieu-doc-lap-theo-gia-tri/probes/phu-ca.sh co o cay dang kiem nhung chua co o merge-base ab58833a64214ca3008a7ed43b1db9a0a7798eab — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1-2: khong co trong du lieu dau vao luot nay (xem run-log.jsonl).
Round 3: E1-E8 deu pass, 8 lenh suite xanh; khong eval that bai, khong muc can nguoi phan xu.

### Re-pin lần 1 — 2026-11-29, do ghim sau chữ ký Gate 2 và gộp nhánh DN1 c9a832bc7 (M5)
run_id: repin-20261129T123847Z-90527
sha: af477b3cb578b2599f6b43aec42dd4eb4b52fecc · suites: 8 lệnh exit 0 · evals: 8/8 eval máy đạt kỳ vọng · chập chờn (đỏ lần đầu, đạt khi chạy lại): suite 5/8
