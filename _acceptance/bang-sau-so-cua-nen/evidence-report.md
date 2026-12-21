---
schema_version: 2
feature_slug: bang-sau-so-cua-nen
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: e2d7037f4275d515978f2cc3f99cf69c73c8aa18
human_signoff:
---

# Evidence Report: bang-sau-so-cua-nen

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-3 | script | PASS |
| E5 | AC-4 | test | PASS |
| E6 | AC-5 | test | PASS |
| E7 | AC-6 | test | PASS |
| E8 | AC-7 | test | PASS |
| E9 | AC-8 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-bang-sau-so-cua-nen-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-sau-so-cua-nen/probes/ca.sh
  verified_at: 2026-12-16T03:56:47Z
  output: |
    ĐẠT BT1-AC-1: 3/3 ca xanh

- eval: E2
  run_id: r2-l2-1-20261216035647
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-sau-so-cua-nen/probes/moc-lai.sh
  verified_at: 2026-12-16T03:56:47Z
  output: |
    ĐẠT đối chứng: mục thêm không có dòng sổ thì in «LỆCH không lý do: số 4 · thêm pipeline/khong-co.mjs → app/khong-co.ts»

- eval: E3
  run_id: minted-bang-sau-so-cua-nen-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-sau-so-cua-nen/probes/ca.sh
  verified_at: 2026-12-16T03:56:47Z
  output: |
    ĐẠT BT1-AC-3: 8/8 ca xanh

- eval: E4
  run_id: r2-l4-1-20261216035647
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-sau-so-cua-nen/probes/cay-that.sh
  verified_at: 2026-12-16T03:56:47Z
  output: |
    ĐẠT số 4 giữ 20 khi cùng đường dẫn nằm trong chuỗi

- eval: E5
  run_id: minted-bang-sau-so-cua-nen-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-sau-so-cua-nen/probes/ca.sh
  verified_at: 2026-12-16T03:56:47Z
  output: |
    ĐẠT BT1-AC-4: 3/3 ca xanh

- eval: E6
  run_id: minted-bang-sau-so-cua-nen-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-sau-so-cua-nen/probes/ca.sh
  verified_at: 2026-12-16T03:56:47Z
  output: |
    ĐẠT BT1-AC-5: 2/2 ca xanh

- eval: E7
  run_id: minted-bang-sau-so-cua-nen-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-sau-so-cua-nen/probes/ca.sh
  verified_at: 2026-12-16T03:56:47Z
  output: |
    ĐẠT BT1-AC-6: 3/3 ca xanh

- eval: E8
  run_id: minted-bang-sau-so-cua-nen-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-sau-so-cua-nen/probes/ca.sh
  verified_at: 2026-12-16T03:56:47Z
  output: |
    ĐẠT BT1-AC-7: 2/2 ca xanh

- eval: E9
  run_id: minted-bang-sau-so-cua-nen-E9-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bang-sau-so-cua-nen/probes/ci-buoc.mjs
  verified_at: 2026-12-16T03:56:47Z
  output: |
    ĐẠT BT1-AC-8: 3/3 ca xanh

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'bash /private/tmp/claude-501/s/430816865433/scratchpad/s4/agent.sh'
  run_id: minted-bang-sau-so-cua-nen-SUITE-node_scripts_suite_neu_doi_mjs_agent_bas-r2
  exit_code: 0
  verified_at: 2026-12-16T03:56:47Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-bang-sau-so-cua-nen-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-16T03:56:47Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'bash /private/tmp/claude-501/s/430816865433/scratchpad/s4/app-ui.sh'
  run_id: minted-bang-sau-so-cua-nen-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_ba-r2
  exit_code: 0
  verified_at: 2026-12-16T03:56:47Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-bang-sau-so-cua-nen-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-16T03:56:47Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-bang-sau-so-cua-nen-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-16T03:56:47Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && bash ../db/db-thu.sh oneinvest_suite_pipeline_that --chay-trong node chay-that.mjs'
  run_id: minted-bang-sau-so-cua-nen-SUITE-node_scripts_suite_neu_doi_mjs_pipeline_-r2
  exit_code: 0
  verified_at: 2026-12-16T03:56:47Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-bang-sau-so-cua-nen-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-16T03:56:47Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-bang-sau-so-cua-nen-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-16T03:56:47Z

- cmd: bash /private/tmp/claude-501/s/430816865433/scratchpad/s4/dc1.sh
  run_id: minted-bang-sau-so-cua-nen-SUITE-bash_private_tmp_claude_501_s_4308168654-r2
  exit_code: 0
  verified_at: 2026-12-16T03:56:47Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đều không đo được baseline (n-a), không có eval nào được xác nhận là xanh ở cả hai phía.

Baseline khong do:
- bash _acceptance/bang-sau-so-cua-nen/probes/ca.sh 1 3: bo qua baseline: tep _acceptance/bang-sau-so-cua-nen/probes/ca.sh co o cay dang kiem nhung chua co o merge-base f0b26e96b1419b7209b98207f449e0f9c4d792c1 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bang-sau-so-cua-nen/probes/moc-lai.sh && node _acceptance/bang-sau-so-cua-nen/probes/moc-doi-chieu.mjs: bo qua baseline: tep _acceptance/bang-sau-so-cua-nen/probes/moc-lai.sh co o cay dang kiem nhung chua co o merge-base f0b26e96b1419b7209b98207f449e0f9c4d792c1 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bang-sau-so-cua-nen/probes/ca.sh 3 8: bo qua baseline: tep _acceptance/bang-sau-so-cua-nen/probes/ca.sh co o cay dang kiem nhung chua co o merge-base f0b26e96b1419b7209b98207f449e0f9c4d792c1 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bang-sau-so-cua-nen/probes/cay-that.sh: bo qua baseline: tep _acceptance/bang-sau-so-cua-nen/probes/cay-that.sh co o cay dang kiem nhung chua co o merge-base f0b26e96b1419b7209b98207f449e0f9c4d792c1 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bang-sau-so-cua-nen/probes/ca.sh 4 3: bo qua baseline: tep _acceptance/bang-sau-so-cua-nen/probes/ca.sh co o cay dang kiem nhung chua co o merge-base f0b26e96b1419b7209b98207f449e0f9c4d792c1 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bang-sau-so-cua-nen/probes/ca.sh 5 2: bo qua baseline: tep _acceptance/bang-sau-so-cua-nen/probes/ca.sh co o cay dang kiem nhung chua co o merge-base f0b26e96b1419b7209b98207f449e0f9c4d792c1 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bang-sau-so-cua-nen/probes/ca.sh 6 3: bo qua baseline: tep _acceptance/bang-sau-so-cua-nen/probes/ca.sh co o cay dang kiem nhung chua co o merge-base f0b26e96b1419b7209b98207f449e0f9c4d792c1 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bang-sau-so-cua-nen/probes/ca.sh 7 2: bo qua baseline: tep _acceptance/bang-sau-so-cua-nen/probes/ca.sh co o cay dang kiem nhung chua co o merge-base f0b26e96b1419b7209b98207f449e0f9c4d792c1 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/bang-sau-so-cua-nen/probes/ci-buoc.mjs && node scripts/check-ci-test.mjs && bash _acceptance/bang-sau-so-cua-nen/probes/ca.sh 8 3: bo qua baseline: tep _acceptance/bang-sau-so-cua-nen/probes/ci-buoc.mjs co o cay dang kiem nhung chua co o merge-base f0b26e96b1419b7209b98207f449e0f9c4d792c1 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval đều chạy một lần và đạt; không có eval ngẫu nhiên hay chập chờn.

## Iterations

Round 2: cả chín eval và chín lệnh suite đều đạt; không có mục chờ người phán xét (các eval đều là test hoặc script, không có judgment item). Lịch sử round trước xem run-log.jsonl.

### Re-pin lần 1 — 2026-12-17, do BT1 bảng sáu số của nền thêm bước chỉ đo vào job scripts và một dòng miễn vào ma trận
run_id: repin-20261217T145150Z-48666
sha: e2d7037f4275d515978f2cc3f99cf69c73c8aa18 · suites: 9 lệnh exit 0 · evals: 9/9 eval máy đạt kỳ vọng
