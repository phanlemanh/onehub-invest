---
schema_version: 2
feature_slug: cg7-dot-bien-ngoai-src
verdict: REJECT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 3ace801a11fcb9d1d027a582cac31b2df7d70933
human_signoff:
---

# Evidence Report: cg7-dot-bien-ngoai-src

Vòng 4. Cả ba eval của hợp đồng (E1, E2, E3) đều xanh. Verdict vẫn là REJECT vì một lệnh suite hồi quy không gắn eval nào (`pipeline_a`) đỏ. Chi tiết ở khối suite và mục Iterations.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-cg7-dot-bien-ngoai-src-E1-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cg7b_khong_ghi_src
  verified_at: 2026-12-02T04:16:47Z
  output: |
    KHỚP: bản hiện tại không ghi vào app/src, app/tests; bản trước sửa bị bắt

- eval: E2
  run_id: minted-cg7-dot-bien-ngoai-src-E2-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.cg7_app
  verified_at: 2026-12-02T04:16:47Z
  output: |
    ℹ duration_ms 5752.5435

- eval: E3
  run_id: minted-cg7-dot-bien-ngoai-src-E3-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.app_ui
  verified_at: 2026-12-02T04:16:47Z
  output: |
    ℹ duration_ms 708998.164291

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-cg7-dot-bien-ngoai-src-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r4
  exit_code: 0
  verified_at: 2026-12-02T04:16:47Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-cg7-dot-bien-ngoai-src-SUITE-lint-r4
  exit_code: 0
  verified_at: 2026-12-02T04:16:47Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-cg7-dot-bien-ngoai-src-SUITE-test_a-r4
  exit_code: 1
  verified_at: 2026-12-02T04:16:47Z
  ghi chú: lệnh này không gắn eval nào. Hai ca CG9-AC-11 trong pipeline/scripts/hang-gia.test.mjs (ba job đêm có đúng một bước xep-hang-gia; DB chưa áp 104) đỏ ngay ở bước dựng DB thử. Bước `scripts/ci-db-init.mjs --migrations` do `taoDbThu` (pipeline/scripts/db-thu-dbv.mjs:43) gọi thoát với mã khác 0. Lỗi nằm ở khâu dựng DB thử, trước khi ca test chạy tới phần so sánh.

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-cg7-dot-bien-ngoai-src-SUITE-test_b-r4
  exit_code: 0
  verified_at: 2026-12-02T04:16:47Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-cg7-dot-bien-ngoai-src-SUITE-test_that-r4
  exit_code: 0
  verified_at: 2026-12-02T04:16:47Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-cg7-dot-bien-ngoai-src-SUITE-test_lint_rules-r4
  exit_code: 0
  verified_at: 2026-12-02T04:16:47Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-cg7-dot-bien-ngoai-src-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r4
  exit_code: 0
  verified_at: 2026-12-02T04:16:47Z

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round 2 — baseline khong do lai round nay

Eval không phân biệt (xanh cả trên HEAD lẫn baseline): không có.

Lệnh fail không gắn eval: `pipeline_a` (`cd pipeline && npm run test:a`). Nó đỏ ở bước dựng DB thử của hai ca CG9-AC-11, không phải ở eval của hợp đồng này. Người quyết ở Cổng 2 cần xác định đây là lỗi môi trường hay do thay đổi của nhánh.

## Variance

none — không eval nào chạy nhiều lần, không có pass_rate lẫn.

## Iterations

Round 3: S4 REJECT chỉ vì SD-AC-6 quá hạn dưới tải, dừng ở trần (theo commit 060dfafb2).
Round 4: Mạnh cho vượt trần ngày 02/12 (commit 3ace801a1). E1, E2, E3 xanh. Lệnh suite pipeline_a đỏ ở bước dựng DB thử của hai ca CG9-AC-11 và không gắn eval nào, nên verdict REJECT với failed_evals rỗng. Trả về cho khâu thực hiện.
