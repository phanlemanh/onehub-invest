---
schema_version: 2
feature_slug: che-nguon-chua-khoa-anh
verdict: PASS
failed_evals: []
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 05b29027da6448116d04dc6feec03a608e595f70
human_signoff: Mạnh 2026-12-11
---

# Evidence Report: che-nguon-chua-khoa-anh

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | script | PASS |
| E9 | AC-9 | script | PASS |
| E10 | AC-5 | test | PASS |
| E11 | AC-5 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-che-nguon-chua-khoa-anh-E1-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ac2_thuan
  verified_at: 2026-12-11T09:16:40Z
  output: |
    cmd: node --test pipeline/tests/che-chua-khoa-anh.test.mjs
    ℹ duration_ms 132.493958

- eval: E2
  run_id: minted-che-nguon-chua-khoa-anh-E2-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ac2_thuan
  verified_at: 2026-12-11T09:16:40Z
  output: |
    cmd: node --test pipeline/tests/che-chua-khoa-anh.test.mjs
    ℹ duration_ms 132.493958

- eval: E4
  run_id: minted-che-nguon-chua-khoa-anh-E4-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ac2_thuan
  verified_at: 2026-12-11T09:16:40Z
  output: |
    cmd: node --test pipeline/tests/che-chua-khoa-anh.test.mjs
    ℹ duration_ms 132.493958

- eval: E5
  run_id: minted-che-nguon-chua-khoa-anh-E5-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ac2_thuan
  verified_at: 2026-12-11T09:16:40Z
  output: |
    cmd: node --test pipeline/tests/che-chua-khoa-anh.test.mjs
    ℹ duration_ms 132.493958

- eval: E6
  run_id: minted-che-nguon-chua-khoa-anh-E6-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ac2_thuan
  verified_at: 2026-12-11T09:16:40Z
  output: |
    cmd: node --test pipeline/tests/che-chua-khoa-anh.test.mjs
    ℹ duration_ms 132.493958

- eval: E3
  run_id: minted-che-nguon-chua-khoa-anh-E3-r3
  exit_code: 0
  baseline: red
  verifier: config:executors.test.act_db
  verified_at: 2026-12-11T09:16:40Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_act --chay node --test --test-concurrency=1 pipeline/scripts/anh-cong-khai.itest.mjs
    ℹ duration_ms 6676.44875

- eval: E7
  run_id: minted-che-nguon-chua-khoa-anh-E7-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ac2_ranh
  verified_at: 2026-12-11T09:16:40Z
  output: |
    cmd: node pipeline/tests/che-chua-khoa-anh-ranh-gioi.mjs --base origin/main --doi-chung
    chiều đỏ: 4/4 cây phá đỏ đúng tên (doi-than:leakGate · ngoai-vung · ngoai-muc-ht26 · bộ ghi thứ hai)

- eval: E9
  run_id: minted-che-nguon-chua-khoa-anh-E9-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ac2_ranh
  verified_at: 2026-12-11T09:16:40Z
  output: |
    cmd: node pipeline/tests/che-chua-khoa-anh-ranh-gioi.mjs --base origin/main --doi-chung
    chiều đỏ: 4/4 cây phá đỏ đúng tên (doi-than:leakGate · ngoai-vung · ngoai-muc-ht26 · bộ ghi thứ hai)

- eval: E8
  run_id: minted-che-nguon-chua-khoa-anh-E8-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ac2_do
  verified_at: 2026-12-11T09:16:40Z
  output: |
    cmd: psql source_registry | node pipeline/tests/che-chua-khoa-anh-do.mjs --n 200000
    chiều đỏ resource_record_key: 1/1

- eval: E10
  run_id: r3-l5-1-20261211091640
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_a
  verified_at: 2026-12-11T09:16:40Z
  output: |
    cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
    ℹ duration_ms 567160.51825

- eval: E11
  run_id: minted-che-nguon-chua-khoa-anh-E11-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-11T09:16:40Z
  output: |
    cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
    ℹ duration_ms 3313518.055042

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-che-nguon-chua-khoa-anh-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 0
  verified_at: 2026-12-11T09:16:40Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-che-nguon-chua-khoa-anh-SUITE-lint-r3
  exit_code: 0
  verified_at: 2026-12-11T09:16:40Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-che-nguon-chua-khoa-anh-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r3
  exit_code: 0
  verified_at: 2026-12-11T09:16:40Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-che-nguon-chua-khoa-anh-SUITE-test_b-r3
  exit_code: 0
  verified_at: 2026-12-11T09:16:40Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-che-nguon-chua-khoa-anh-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-12-11T09:16:40Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-che-nguon-chua-khoa-anh-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2026-12-11T09:16:40Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-che-nguon-chua-khoa-anh-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r3
  exit_code: 0
  verified_at: 2026-12-11T09:16:40Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — moi eval feature deu red tren baseline (co phan biet)

Baseline khong do:
- node --test pipeline/tests/che-chua-khoa-anh.test.mjs: bo qua baseline: tep pipeline/tests/che-chua-khoa-anh.test.mjs co o cay dang kiem nhung chua co o merge-base d567027f046b5ece8a4b8517fe1caf413f2d25d2 — eval moi, chay tren code cu khong phan biet gi
- node pipeline/tests/che-chua-khoa-anh-ranh-gioi.mjs --base origin/main --doi-chung: bo qua baseline: tep pipeline/tests/che-chua-khoa-anh-ranh-gioi.mjs co o cay dang kiem nhung chua co o merge-base d567027f046b5ece8a4b8517fe1caf413f2d25d2 — eval moi, chay tren code cu khong phan biet gi
- docker exec -e PGPASSWORD=oneinvest one-invest-db psql -h 127.0.0.1 -U oneinvest -d oneinvest_may_thu -Atc "select json_agg(json_build_object('code',code,'real_name',real_name,'ids',coalesce(source_ids,'{}'),'match_whole',match_whole) order by code) from source_registry" | node pipeline/tests/che-chua-khoa-anh-do.mjs --n 200000: bo qua baseline: tep pipeline/tests/che-chua-khoa-anh-do.mjs co o cay dang kiem nhung chua co o merge-base d567027f046b5ece8a4b8517fe1caf413f2d25d2 — eval moi, chay tren code cu khong phan biet gi
- node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a': baseline vuot tran 180 giay/lenh — da dung ca cay tien trinh; BLOCKED ha tang, khong phai ket qua cua code cu
- node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that': baseline vuot tran 180 giay/lenh — da dung ca cay tien trinh; BLOCKED ha tang, khong phai ket qua cua code cu

## Variance

none — every multi-run eval is uniform

## Iterations

Round 3: moi eval E1–E11 xanh, cac lenh suite xanh; khong eval nao hong. Lich su round 1 va 2 khong duoc truyen xuong cho lan viet nay.

### Re-pin lần 1 — 2026-12-11, do làn máy trước chữ ký sau khi lấy main (đầu nhánh 05b29027, CI merge ref xanh); trần = vòng 3 85′ + 25 %
run_id: repin-20261211T134903Z-33200
sha: 05b29027da6448116d04dc6feec03a608e595f70 · suites: 9 lệnh exit 0 · evals: 11/11 eval máy đạt kỳ vọng
