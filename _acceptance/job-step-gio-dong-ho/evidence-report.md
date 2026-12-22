---
schema_version: 2
feature_slug: job-step-gio-dong-ho
verdict: PASS
failed_evals: []
reason: "Vòng 2 ở 93b21228. Lượt kit wf_55a1d1d4-750: E1, E4, E6, E10 chạy lại xanh, E2, E3, E5, E7, E8, E9 mang từ vòng 1, 8 lệnh suite xanh; pipeline_that tách khỏi lượt kit vì luôn vượt mốc chờ 30′ và chạy riêng trên M5 (LL.ZC29 đồng ý; nohup + setsid, trần 90′) ở a18cbc60 — chỉ khác 93b21228 ở tệp _acceptance, mã không đổi — thoát 0, 37/37 ca qua, 3895 s (run_id tay-r2-THAT-20261217T155224Z, dòng suite-tay trong run-log). Không phát hiện trong hợp đồng; sáu mục ngoài hợp đồng đề xuất known-limits ở review-findings.md. Không nới ngưỡng nào."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 5b6610027670f2aacef8de347d0dfcda0575f895
human_signoff: Mạnh 2026-12-18
---

# Evidence Report: job-step-gio-dong-ho

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-1 | test | PASS |
| E3 | AC-2 | test | PASS |
| E4 | AC-3 | test | PASS |
| E5 | AC-3 | test | PASS |
| E6 | AC-4 | test | PASS |
| E7 | AC-5 | test | PASS |
| E8 | AC-5 | test | PASS |
| E9 | AC-5 | test | PASS |
| E10 | AC-6 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-job-step-gio-dong-ho-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.jsg_doc
  verified_at: 2026-12-17T15:20:54Z
  output: |
    node --test scripts/job-step-gio-doc.test.mjs
    ℹ duration_ms 3186.606458

- eval: E2
  run_id: minted-job-step-gio-dong-ho-E2-r1
  exit_code: 0
  verifier: config:executors.test.jst_unit
  verified_at: 2026-12-17T14:10:40Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E3
  run_id: minted-job-step-gio-dong-ho-E3-r1
  exit_code: 0
  verifier: config:executors.test.jst_unit
  verified_at: 2026-12-17T14:10:40Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E4
  run_id: minted-job-step-gio-dong-ho-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.jsg_doc
  verified_at: 2026-12-17T15:20:54Z
  output: |
    node --test scripts/job-step-gio-doc.test.mjs
    ℹ duration_ms 3186.606458

- eval: E5
  run_id: minted-job-step-gio-dong-ho-E5-r1
  exit_code: 0
  verifier: config:executors.test.do_luot_dem
  verified_at: 2026-12-17T14:10:40Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E6
  run_id: minted-job-step-gio-dong-ho-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.jsg_doc
  verified_at: 2026-12-17T15:20:54Z
  output: |
    node --test scripts/job-step-gio-doc.test.mjs
    ℹ duration_ms 3186.606458

- eval: E7
  run_id: minted-job-step-gio-dong-ho-E7-r1
  exit_code: 0
  verifier: config:executors.test.jst_regress
  verified_at: 2026-12-17T14:10:40Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E8
  run_id: tay-r1-E8-20261217T151340Z
  exit_code: 0
  verifier: config:executors.test.ht13_chia_tran
  verified_at: 2026-12-17T15:17:00Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E9
  run_id: minted-job-step-gio-dong-ho-E9-r1
  exit_code: 0
  verifier: config:executors.test.ht13_tran
  verified_at: 2026-12-17T14:10:40Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E10
  run_id: minted-job-step-gio-dong-ho-E10-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.jsg_doc
  verified_at: 2026-12-17T15:20:54Z
  output: |
    node --test scripts/job-step-gio-doc.test.mjs
    ℹ duration_ms 3186.606458

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-job-step-gio-dong-ho-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-17T15:20:54Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-job-step-gio-dong-ho-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-17T15:20:54Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-job-step-gio-dong-ho-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-17T15:20:54Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-job-step-gio-dong-ho-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-17T15:20:54Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-job-step-gio-dong-ho-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-17T15:20:54Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-job-step-gio-dong-ho-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-17T15:20:54Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-job-step-gio-dong-ho-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-17T15:20:54Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-job-step-gio-dong-ho-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2026-12-17T15:20:54Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: tay-r2-THAT-20261217T155224Z
  exit_code: 0
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-17T16:57:19Z
  status: PASS — chạy tay trên M5 ngoài lượt kit (LL.ZC29 đồng ý, khe GS cấp cho ZC29), ở a18cbc60 (chỉ khác 93b21228 ở tệp _acceptance), nohup + setsid, trần 90′, 15:52:24Z → 16:57:19Z, 3895 s, tải trước 2.79 3.51 3.75, tải sau 1.54 2.14 2.79; suite-neu-doi chạy thật (đổi scripts/lib/job-step.sh), DB lượt oneinvest_suite_pipeline_that qua db-thu.sh. Lượt kit vòng 2 không mang lệnh này vì nó luôn vượt mốc chờ 30′ của workflow.
  output: |
    ✔ SLT-DC đối chiếu trên DB máy thu (ROLLBACK) (768919.696667ms)
    ℹ tests 37
    ℹ suites 2
    ℹ pass 37
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ duration_ms 3885855.050042

## Known limits

## Ngoài hợp đồng

## Analyst

none — moi eval feature deu red tren baseline (co phan biet)

Baseline khong do
- node --test scripts/job-step-gio-doc.test.mjs: bo qua baseline: tep scripts/job-step-gio-doc.test.mjs co o cay dang kiem nhung chua co o merge-base 1938ceffb25157e75fa97ffd79ff3ff534d557bd — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: lượt chạy máy của E8 ghi kết quả đỏ; E8 được chạy tay lại (tay-r1-E8) và xanh; các eval còn lại của round 1 xanh.
Round 2: chạy lại E1, E4, E6, E10 (jsg_doc) và các lệnh suite, tất cả xanh; E2, E3, E5, E7, E8, E9 mang từ round 1 vì delta không chạm paths của chúng. Suite pipeline_that chạy tay trên M5 ngoài kit (tay-r2-THAT-20261217T155224Z): thoát 0, 37/37 ca qua → verdict PASS.

### Re-pin lần 1 — 2026-12-21, do lấy main có HT68 (ca nhịp sống không ghi cây kho) và HT27; lượt 19/12 đỏ ở E8f vì ca nhịp sống, lượt 21/12 đỏ vì ca chép check-freshness của main
run_id: repin-20261221T185154Z-65275
sha: 5b6610027670f2aacef8de347d0dfcda0575f895 · suites: 9 lệnh exit 0 · evals: 10/10 eval máy đạt kỳ vọng · chập chờn (đỏ lần đầu, đạt khi chạy lại): s03-tran-thoi-gian-luot-nap E8c · giữ theo phần đổi từ 93b2122 (paths không giao phần đổi, không chạy lại): E1←minted-job-step-gio-dong-ho-E1-r2, E2←minted-job-step-gio-dong-ho-E2-r1, E3←minted-job-step-gio-dong-ho-E3-r1, E4←minted-job-step-gio-dong-ho-E4-r2, E5←minted-job-step-gio-dong-ho-E5-r1, E8←tay-r1-E8-20261217T151340Z, E9←minted-job-step-gio-dong-ho-E9-r1 · chạy lại theo phần đổi: E6 (vùng bị chạm: _acceptance/anh-tin-cong-khai/probes/dot-bien.mjs), E7 (vùng bị chạm: scripts/job-exit.test.mjs), E10 (vùng bị chạm: _acceptance/job-step-ghi-thoi-luong/evals.yaml)
