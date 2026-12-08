---
schema_version: 2
feature_slug: thu-duoi-s06-transform-khi-dung-som
verdict: REJECT
failed_evals: [E3]
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 182ca956e5a545b3fc54484704fc5d3a492f4bf1
human_signoff:
---

# Evidence Report: thu-duoi-s06-transform-khi-dung-som

Round 1.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | FAIL |

## Evidence

- eval: E1
  run_id: minted-thu-duoi-s06-transform-khi-dung-som-E1-r1
  exit_code: 0
  baseline: green
  verifier: config:executors.test.zc30_test
  verified_at: 2026-12-08T05:41:45Z
  output: |
    ℹ duration_ms 70753.737417

- eval: E2
  run_id: minted-thu-duoi-s06-transform-khi-dung-som-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.zc30_dot_bien
  verified_at: 2026-12-08T05:41:45Z
  output: |
    DOT-BIEN-ZC30 OK

- eval: E3
  run_id: minted-thu-duoi-s06-transform-khi-dung-som-E3-r1
  exit_code: 1
  baseline: n-a
  verifier: config:executors.test.zc30_pham_vi
  verified_at: 2026-12-08T05:41:45Z
  output: |
    PV-NGOAI-VUNG 202 tệp: .claude/skills/onehub-ui/routes.md, AGENTS.md, CONTEXT.md, agent/src/vocab.generated.ts, app/src/app/api/v1/ops/api-clients/route.ts, app/src/app/ops/api-clients/page.tsx, app/src/components/listing/offer-body.tsx,
    lối thoát qua thoat_som trong vòng vùng: 4, exit trần 0
    trap TERM/INT không gọi transform
    PHAM-VI-ZC30 DO (1)

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-thu-duoi-s06-transform-khi-dung-som-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 1
  verified_at: 2026-12-08T05:41:45Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-thu-duoi-s06-transform-khi-dung-som-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-08T05:41:45Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-thu-duoi-s06-transform-khi-dung-som-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 1
  verified_at: 2026-12-08T05:41:45Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-thu-duoi-s06-transform-khi-dung-som-SUITE-test_a-r1
  exit_code: 1
  verified_at: 2026-12-08T05:41:45Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-thu-duoi-s06-transform-khi-dung-som-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-08T05:41:45Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-thu-duoi-s06-transform-khi-dung-som-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-08T05:41:45Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-thu-duoi-s06-transform-khi-dung-som-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-08T05:41:45Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-thu-duoi-s06-transform-khi-dung-som-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-08T05:41:45Z

Lệnh đỏ không gắn eval (bốn lệnh, ghi để người soát): đầu dò `node _acceptance/thu-duoi-s06-transform-khi-dung-som/probes/pham-vi.mjs` (thuộc E3); ba suite `agent`, `app_ui`, `pipeline_a` đỏ. Đầu ra cho thấy suite `agent` đỏ cả loạt tệp test ngay lúc nạp; `app_ui` đỏ vì thiếu gói `hono` trong worktree; `pipeline_a` đỏ ở các ca GTA-AC-8 (số lần gọi Anthropic). Chưa có bằng chứng nối ba suite này với thay đổi của hàng; cần người soát phân biệt lỗi môi trường worktree với lỗi thật.

## Known limits

## Ngoài hợp đồng

## Analyst

Eval không phân biệt (xanh cả trên HEAD lẫn baseline):
- node --test scripts/thu-duoi-s06.test.mjs: E1

Baseline không đo:
- node _acceptance/thu-duoi-s06-transform-khi-dung-som/probes/dot-bien.mjs: bo qua baseline: tep _acceptance/thu-duoi-s06-transform-khi-dung-som/probes/dot-bien.mjs co o cay dang kiem nhung chua co o merge-base b53155a3bf4163f9a25d9ab8dd1410fa7aed1950 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/thu-duoi-s06-transform-khi-dung-som/probes/pham-vi.mjs: bo qua baseline: tep _acceptance/thu-duoi-s06-transform-khi-dung-som/probes/pham-vi.mjs co o cay dang kiem nhung chua co o merge-base b53155a3bf4163f9a25d9ab8dd1410fa7aed1950 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: E3 failed — đầu dò pham-vi.mjs so tệp đổi với gốc cố định efa86e070 bằng diff hai chấm nên đếm cả 202 tệp main đã merge vào nhánh; vế trap TERM/INT còn đọc nhầm dòng trap EXIT. Returned to implementation.

