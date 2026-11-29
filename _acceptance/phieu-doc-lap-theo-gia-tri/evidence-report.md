---
schema_version: 2
feature_slug: phieu-doc-lap-theo-gia-tri
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 8e01e2a1543cc3fc22f05a9f2e14ca94e5a8a6e4
human_signoff:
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
  run_id: minted-phieu-doc-lap-theo-gia-tri-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/phieu-doc-lap-theo-gia-tri/probes/cham.sh
  verified_at: 2026-11-29T06:46:18Z
  output: |
    đỏ đúng AC-1 «bỏ vế giá trị» (NB13-AC-1): NB13-AC-1 nhãn «- Gợi ý: S10»: mã toà ở bối cảnh lọt qua

- eval: E2
  run_id: minted-phieu-doc-lap-theo-gia-tri-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/phieu-doc-lap-theo-gia-tri/probes/cham.sh
  verified_at: 2026-11-29T06:46:18Z
  output: |
    đỏ đúng AC-2 «bỏ vế giá trị» (NB13-AC-2): NB13-AC-2 dòng «- Loại: apartment»: loại hình ở bối cảnh lọt qua

- eval: E3
  run_id: minted-phieu-doc-lap-theo-gia-tri-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/phieu-doc-lap-theo-gia-tri/probes/cham.sh
  verified_at: 2026-11-29T06:46:18Z
  output: |
    đỏ đúng AC-3 «soi cả lời nhắc (không bỏ chữ tin)» (NB13-AC-3): NB13-AC-3 ô toà không bối cảnh: chữ tin bị tính là rò

- eval: E4
  run_id: minted-phieu-doc-lap-theo-gia-tri-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/phieu-doc-lap-theo-gia-tri/probes/cham.sh
  verified_at: 2026-11-29T06:46:18Z
  output: |
    đỏ đúng AC-4 «bỏ NFC lời nhắc» (NB13-AC-4): NB13-AC-4 «Chung Cư» dạng NFD lọt qua

- eval: E5
  run_id: minted-phieu-doc-lap-theo-gia-tri-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/phieu-doc-lap-theo-gia-tri/probes/cham.sh
  verified_at: 2026-11-29T06:46:18Z
  output: |
    đỏ đúng AC-5 «coi không tách được là độc lập» (NB13-AC-5): NB13-AC-5 không tách được chữ tin mà tính là độc lập

- eval: E6
  run_id: minted-phieu-doc-lap-theo-gia-tri-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/phieu-doc-lap-theo-gia-tri/probes/cham.sh
  verified_at: 2026-11-29T06:46:18Z
  output: |
    đỏ đúng AC-6 «run.ts bỏ cụm luật khỏi đáp án» (NB13-AC-6): NB13-AC-6 cấy cụm luật: đề xuất

- eval: E7
  run_id: minted-phieu-doc-lap-theo-gia-tri-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/phieu-doc-lap-theo-gia-tri/probes/cham.sh
  verified_at: 2026-11-29T06:46:18Z
  output: |
    đỏ đúng AC-7 «xoá một nhãn khỏi danh sách nhãn của mã» (NB13-AC-5): NB13-AC-5 nhãn cũ «Mã tòa phát hiện» lọt qua

- eval: E8
  run_id: minted-phieu-doc-lap-theo-gia-tri-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/phieu-doc-lap-theo-gia-tri/probes/phu-ca.mts
  verified_at: 2026-11-29T06:46:18Z
  output: |
    PHU CA OK

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-phieu-doc-lap-theo-gia-tri-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-11-29T06:46:18Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-phieu-doc-lap-theo-gia-tri-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-11-29T06:46:18Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-phieu-doc-lap-theo-gia-tri-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-11-29T06:46:18Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-phieu-doc-lap-theo-gia-tri-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-11-29T06:46:18Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-phieu-doc-lap-theo-gia-tri-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-11-29T06:46:18Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-phieu-doc-lap-theo-gia-tri-SUITE-test_that-r2
  exit_code: 0
  verified_at: 2026-11-29T06:46:18Z
  ghi chú: lệnh chạy xong trong một lượt, không bị công cụ giết; suite-neu-doi bỏ qua pipeline_that vì không đổi tệp pipeline/scripts/*.test.mjs nên không có bằng chứng test:that thực sự chạy, mã thoát 0 là của lệnh bọc.

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-phieu-doc-lap-theo-gia-tri-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-11-29T06:46:18Z
  ghi chú: suite-neu-doi bỏ qua vì không đổi app/**, db/**, CONTEXT.md, .claude/skills/onehub-ui/**.

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-phieu-doc-lap-theo-gia-tri-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-11-29T06:46:18Z
  ghi chú: suite-neu-doi bỏ qua vì không đổi app/**, db/**, scripts/check-portal-compliance.mjs.

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round 1 — baseline khong do lai round nay (evals.yaml khong doi tu lan baseline cuoi). Field baseline cua tung eval ghi n-a.

Eval không phân biệt: none.

Judge panels: không có panel nào được đề xuất cho round này.

## Variance

none — mọi eval chạy một lượt và đồng nhất.

## Iterations

Round 1: REJECT — 8/8 eval xanh nhưng hai suite đỏ; trả về implementation (sửa tên trường lấy từ sổ từ vựng, ca NB11 E5 và model giả EC-AC dùng lời nhắc của bộ dựng thật).
Round 2: PASS — 8/8 eval xanh, mọi suite xanh trên commit 8e01e2a15.
