---
schema_version: 2
feature_slug: phieu-doc-lap-theo-gia-tri
verdict: REJECT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 2e47eb222d66d983b73dd7c4b499e72ea40f4c8c
human_signoff:
---

# Evidence Report: phieu-doc-lap-theo-gia-tri

Round 1. Tám eval của hợp đồng đều xanh. Verdict REJECT vì hai lệnh suite hồi quy không gắn eval nào đỏ: `agent npm test` và `pipeline npm run test:b`. Chi tiết ở mục Lệnh suite bên dưới.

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
  run_id: minted-phieu-doc-lap-theo-gia-tri-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: bash _acceptance/phieu-doc-lap-theo-gia-tri/probes/cham.sh AC-1
  verified_at: 2026-11-29T05:51:17Z
  output: |
    đỏ đúng AC-1 «bỏ vế giá trị» (NB13-AC-1): NB13-AC-1 nhãn «- Gợi ý: S10»: mã toà ở bối cảnh lọt qua

- eval: E2
  run_id: minted-phieu-doc-lap-theo-gia-tri-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: bash _acceptance/phieu-doc-lap-theo-gia-tri/probes/cham.sh AC-2
  verified_at: 2026-11-29T05:51:17Z
  output: |
    đỏ đúng AC-2 «bỏ vế giá trị» (NB13-AC-2): NB13-AC-2 dòng «- Loại: apartment»: loại hình ở bối cảnh lọt qua

- eval: E3
  run_id: minted-phieu-doc-lap-theo-gia-tri-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: bash _acceptance/phieu-doc-lap-theo-gia-tri/probes/cham.sh AC-3
  verified_at: 2026-11-29T05:51:17Z
  output: |
    đỏ đúng AC-3 «soi cả lời nhắc (không bỏ chữ tin)» (NB13-AC-3): NB13-AC-3 ô toà không bối cảnh: chữ tin bị tính là rò

- eval: E4
  run_id: minted-phieu-doc-lap-theo-gia-tri-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: bash _acceptance/phieu-doc-lap-theo-gia-tri/probes/cham.sh AC-4
  verified_at: 2026-11-29T05:51:17Z
  output: |
    đỏ đúng AC-4 «bỏ NFC lời nhắc» (NB13-AC-4): NB13-AC-4 «Chung Cư» dạng NFD lọt qua

- eval: E5
  run_id: minted-phieu-doc-lap-theo-gia-tri-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: bash _acceptance/phieu-doc-lap-theo-gia-tri/probes/cham.sh AC-5
  verified_at: 2026-11-29T05:51:17Z
  output: |
    đỏ đúng AC-5 «coi không tách được là độc lập» (NB13-AC-5): NB13-AC-5 không tách được chữ tin mà tính là độc lập

- eval: E6
  run_id: minted-phieu-doc-lap-theo-gia-tri-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: bash _acceptance/phieu-doc-lap-theo-gia-tri/probes/cham.sh AC-6
  verified_at: 2026-11-29T05:51:17Z
  output: |
    đỏ đúng AC-6 «run.ts bỏ cụm luật khỏi đáp án» (NB13-AC-6): NB13-AC-6 cấy cụm luật: đề xuất

- eval: E7
  run_id: minted-phieu-doc-lap-theo-gia-tri-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: bash _acceptance/phieu-doc-lap-theo-gia-tri/probes/cham.sh AC-7
  verified_at: 2026-11-29T05:51:17Z
  output: |
    đỏ đúng AC-7 «xoá một nhãn khỏi danh sách nhãn của mã» (NB13-AC-5): NB13-AC-5 nhãn cũ «Mã tòa phát hiện» lọt qua

- eval: E8
  run_id: minted-phieu-doc-lap-theo-gia-tri-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: node --import ./agent/node_modules/tsx/dist/esm/index.mjs _acceptance/phieu-doc-lap-theo-gia-tri/probes/phu-ca.mts
  verified_at: 2026-11-29T05:51:17Z
  output: |
    PHU CA OK

### Lệnh suite (hồi quy)

Hai lệnh đầu không gắn eval nào và đỏ, là lý do của verdict REJECT.

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-phieu-doc-lap-theo-gia-tri-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 1
  verified_at: 2026-11-29T05:51:17Z
  ghi chú: ca `tests/enrich-luot-dem-khong-tu-ap.test.ts` «E5 AC-5 (NB10 thay tham số NB11)» đỏ. Kỳ vọng ghi tạm có lô (corroborated, applied), thực tế ra thẻ chờ duyệt (review, queued). Test NB11 cũ chưa dời theo hành vi NB13.

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-phieu-doc-lap-theo-gia-tri-SUITE-test_b-r1
  exit_code: 1
  verified_at: 2026-11-29T05:51:17Z
  ghi chú: 857 test, 854 qua, 1 đỏ, 2 bỏ qua. Ca đỏ là `scripts/vocab-lint.test.mjs` «VL-AC-5 ma trận kiểm kê». Cây thật còn hai chỗ viết tay ngoài sổ ở `agent/src/enrich/ghi-tam/doc-lap.ts:51` (assertion_field và enrich_field, giá trị block_raw,property_type).

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-phieu-doc-lap-theo-gia-tri-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-11-29T05:51:17Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-phieu-doc-lap-theo-gia-tri-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-11-29T05:51:17Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-phieu-doc-lap-theo-gia-tri-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-11-29T05:51:17Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-phieu-doc-lap-theo-gia-tri-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-11-29T05:51:17Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-phieu-doc-lap-theo-gia-tri-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-11-29T05:51:17Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-phieu-doc-lap-theo-gia-tri-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-11-29T05:51:17Z

## Known limits

## Ngoài hợp đồng

## Analyst

Không eval nào chứng minh được là phân biệt hay không phân biệt: cả tám eval đều có baseline n-a vì là eval mới, nên chưa có bằng chứng A/B. Không có eval nào được xác nhận là xanh trên cả hai phía.

Baseline khong do:
- bash _acceptance/phieu-doc-lap-theo-gia-tri/probes/cham.sh AC-1: bo qua baseline: tep _acceptance/phieu-doc-lap-theo-gia-tri/probes/cham.sh co o cay dang kiem nhung chua co o merge-base ab58833a64214ca3008a7ed43b1db9a0a7798eab — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/phieu-doc-lap-theo-gia-tri/probes/cham.sh AC-2: bo qua baseline: tep _acceptance/phieu-doc-lap-theo-gia-tri/probes/cham.sh co o cay dang kiem nhung chua co o merge-base ab58833a64214ca3008a7ed43b1db9a0a7798eab — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/phieu-doc-lap-theo-gia-tri/probes/cham.sh AC-3: bo qua baseline: tep _acceptance/phieu-doc-lap-theo-gia-tri/probes/cham.sh co o cay dang kiem nhung chua co o merge-base ab58833a64214ca3008a7ed43b1db9a0a7798eab — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/phieu-doc-lap-theo-gia-tri/probes/cham.sh AC-4: bo qua baseline: tep _acceptance/phieu-doc-lap-theo-gia-tri/probes/cham.sh co o cay dang kiem nhung chua co o merge-base ab58833a64214ca3008a7ed43b1db9a0a7798eab — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/phieu-doc-lap-theo-gia-tri/probes/cham.sh AC-5: bo qua baseline: tep _acceptance/phieu-doc-lap-theo-gia-tri/probes/cham.sh co o cay dang kiem nhung chua co o merge-base ab58833a64214ca3008a7ed43b1db9a0a7798eab — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/phieu-doc-lap-theo-gia-tri/probes/cham.sh AC-6: bo qua baseline: tep _acceptance/phieu-doc-lap-theo-gia-tri/probes/cham.sh co o cay dang kiem nhung chua co o merge-base ab58833a64214ca3008a7ed43b1db9a0a7798eab — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/phieu-doc-lap-theo-gia-tri/probes/cham.sh AC-7: bo qua baseline: tep _acceptance/phieu-doc-lap-theo-gia-tri/probes/cham.sh co o cay dang kiem nhung chua co o merge-base ab58833a64214ca3008a7ed43b1db9a0a7798eab — eval moi, chay tren code cu khong phan biet gi
- node --import ./agent/node_modules/tsx/dist/esm/index.mjs _acceptance/phieu-doc-lap-theo-gia-tri/probes/phu-ca.mts: bo qua baseline: tep _acceptance/phieu-doc-lap-theo-gia-tri/probes/phu-ca.mts co o cay dang kiem nhung chua co o merge-base ab58833a64214ca3008a7ed43b1db9a0a7798eab — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval chỉ chạy một lần và mang tính xác định, không có eval nhiều lần.

## Judge panels

Không có panel judge nào được đề xuất cho round này. Cả tám eval đều là script, không có judgment item. Ô human_override không có mục nào để điền.

## Iterations

Round 1: hợp đồng E1 đến E8 xanh. Hai lệnh suite không gắn eval đỏ: `agent npm test` (test NB11 cũ không còn khớp hành vi mới, ca «E5 AC-5 (NB10 thay tham số NB11)») và `pipeline npm run test:b` (bộ kiểm kê từ vựng VL-AC-5 thấy hai chỗ viết tay mới ở `agent/src/enrich/ghi-tam/doc-lap.ts:51`). Trả về bước triển khai.
