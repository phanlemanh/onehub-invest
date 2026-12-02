---
schema_version: 2
feature_slug: cg7-dot-bien-ngoai-src
verdict: REJECT
failed_evals: ["E3"]
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 0dac4dff4637deaca155803aa5e14a0d0d17021b
human_signoff:
---

# Evidence Report: cg7-dot-bien-ngoai-src

Round 3. Nội dung thay trọn round cũ; lịch sử round nằm ở mục Iterations.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | FAIL |

## Evidence

- eval: E1
  run_id: r3-l1-1-20261202005231
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cg7b_khong_ghi_src
  verified_at: 2026-12-02T00:52:31Z
  output: |
    KHỚP: bản hiện tại không ghi vào app/src, app/tests; bản trước sửa bị bắt

- eval: E2
  run_id: minted-cg7-dot-bien-ngoai-src-E2-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.cg7_app
  verified_at: 2026-12-02T00:52:31Z
  output: |
    Lệnh: cd app && bash ../db/db-thu.sh oneinvest_suite_cg7 --chay node --import tsx --test --test-concurrency=1 tests/can-gia-tot-invest.test.tsx
    ℹ duration_ms 3982.526208

- eval: E3
  run_id: minted-cg7-dot-bien-ngoai-src-E3-r3
  exit_code: 1
  baseline: n-a
  verifier: config:executors.suite.app_ui
  verified_at: 2026-12-02T00:52:31Z
  output: |
    Lệnh: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
    ℹ tests 1377, pass 1364, fail 0, cancelled 1, skipped 12
    Ca bị huỷ: tests/sellers-chip.test.tsx, «SD-AC-6 chip Căn giá tốt có số tin người bán», quá hạn 180000ms.
    Lệnh kết thúc với mã khác 0 vì ca này.

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-cg7-dot-bien-ngoai-src-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 0
  verified_at: 2026-12-02T00:52:31Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-cg7-dot-bien-ngoai-src-SUITE-lint-r3
  exit_code: 0
  verified_at: 2026-12-02T00:52:31Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-cg7-dot-bien-ngoai-src-SUITE-test_a-r3
  exit_code: 0
  verified_at: 2026-12-02T00:52:31Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-cg7-dot-bien-ngoai-src-SUITE-test_b-r3
  exit_code: 0
  verified_at: 2026-12-02T00:52:31Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-cg7-dot-bien-ngoai-src-SUITE-test_that-r3
  exit_code: 0
  verified_at: 2026-12-02T00:52:31Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-cg7-dot-bien-ngoai-src-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-12-02T00:52:31Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-cg7-dot-bien-ngoai-src-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2026-12-02T00:52:31Z

Lệnh fail không gắn eval riêng: lệnh `node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'` (mã thoát 1) gắn với E3, đã ghi ở khối E3 phía trên.

## Known limits

## Ngoài hợp đồng

## Analyst

Carried từ round 2 — baseline không đo lại round này (evals.yaml không đổi từ lần baseline cuối). Field baseline của từng eval ghi n-a.

Eval không phân biệt (xanh cả HEAD lẫn baseline): không có.

## Variance

none — mọi eval chạy một lượt, không có eval nhiều lượt.

## Iterations

Round 1 và 2: xem run-log.jsonl cùng thư mục (không chép lại ở đây).
Round 3: E3 hỏng vì ca SD-AC-6 trong tests/sellers-chip.test.tsx bị huỷ do quá 180 giây khi chạy trọn bộ app (E1 và E2 xanh). Trả về cho bước hiện thực.