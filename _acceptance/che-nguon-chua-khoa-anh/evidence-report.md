---
schema_version: 2
feature_slug: che-nguon-chua-khoa-anh
verdict: BLOCKED
failed_evals: []
reason: |
  Bốn lệnh không cho ra kết quả đạt hay trượt của logic. Ba lệnh dừng khi nạp module vì thiếu gói 'sharp' trong worktree cham1-ac2 (ERR_MODULE_NOT_FOUND, node_modules của worktree chưa đủ): lệnh E1/E2/E4/E5/E6 (pipeline/tests/che-chua-khoa-anh.test.mjs), lệnh E3 (anh-cong-khai.itest.mjs qua db-thu.sh) và lệnh E8 (che-chua-khoa-anh-do.mjs). Đây là lỗi môi trường, không phải kết quả của việc che chừa khoá ảnh; cần cài hoặc nối node_modules rồi chạy lại. Lệnh thứ tư là suite pipeline_that, đã chuyển sang nền sau 600 giây và chưa có mã thoát thật; cần chờ thêm hoặc khai long_running cho eval trong evals.yaml.
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 719731191e9a4d705d7af277b9997894ea3e9b57
human_signoff:
---

# Evidence Report: che-nguon-chua-khoa-anh

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | BLOCKED |
| E2 | AC-2 | test | BLOCKED |
| E3 | AC-3 | test | BLOCKED |
| E4 | AC-4 | test | BLOCKED |
| E5 | AC-5 | test | BLOCKED |
| E6 | AC-6 | test | BLOCKED |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | script | BLOCKED |
| E9 | AC-9 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-che-nguon-chua-khoa-anh-E1-r1
  status: BLOCKED (không chạy được test, thiếu gói 'sharp' trong worktree)
  baseline: n-a
  verifier: config:executors.test.ac2_thuan
  verified_at: 2026-12-11T04:54:01Z
  output: |
    Cannot find package 'sharp' imported from pipeline/lib/anh-cong-khai.mjs (ERR_MODULE_NOT_FOUND)
    tests 1, pass 0 — không test nào thi hành

- eval: E2
  run_id: minted-che-nguon-chua-khoa-anh-E2-r1
  status: BLOCKED (cùng lệnh với E1, cùng nguyên nhân thiếu 'sharp')
  baseline: n-a
  verifier: config:executors.test.ac2_thuan
  verified_at: 2026-12-11T04:54:01Z
  output: |
    Cannot find package 'sharp' imported from pipeline/lib/anh-cong-khai.mjs (ERR_MODULE_NOT_FOUND)

- eval: E3
  run_id: minted-che-nguon-chua-khoa-anh-E3-r1
  status: BLOCKED (test dừng khi nạp module, thiếu 'sharp'; lỗi môi trường)
  baseline: red
  verifier: config:executors.test.act_db
  verified_at: 2026-12-11T04:54:01Z
  output: |
    Cannot find package 'sharp' imported from pipeline/scripts/anh-cong-khai.itest.mjs (ERR_MODULE_NOT_FOUND)
    tests 1, pass 0 — không ca AC2-AC-3 nào thi hành

- eval: E4
  run_id: minted-che-nguon-chua-khoa-anh-E4-r1
  status: BLOCKED (cùng lệnh với E1, cùng nguyên nhân thiếu 'sharp')
  baseline: n-a
  verifier: config:executors.test.ac2_thuan
  verified_at: 2026-12-11T04:54:01Z
  output: |
    Cannot find package 'sharp' imported from pipeline/lib/anh-cong-khai.mjs (ERR_MODULE_NOT_FOUND)

- eval: E5
  run_id: minted-che-nguon-chua-khoa-anh-E5-r1
  status: BLOCKED (cùng lệnh với E1, cùng nguyên nhân thiếu 'sharp')
  baseline: n-a
  verifier: config:executors.test.ac2_thuan
  verified_at: 2026-12-11T04:54:01Z
  output: |
    Cannot find package 'sharp' imported from pipeline/lib/anh-cong-khai.mjs (ERR_MODULE_NOT_FOUND)

- eval: E6
  run_id: minted-che-nguon-chua-khoa-anh-E6-r1
  status: BLOCKED (cùng lệnh với E1, cùng nguyên nhân thiếu 'sharp')
  baseline: n-a
  verifier: config:executors.test.ac2_thuan
  verified_at: 2026-12-11T04:54:01Z
  output: |
    Cannot find package 'sharp' imported from pipeline/lib/anh-cong-khai.mjs (ERR_MODULE_NOT_FOUND)

- eval: E7
  run_id: minted-che-nguon-chua-khoa-anh-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ac2_ranh
  verified_at: 2026-12-11T04:54:01Z
  output: |
    chiều đỏ: 4/4 cây phá đỏ đúng tên (doi-than:leakGate · ngoai-vung · ngoai-muc-ht26 · bộ ghi thứ hai)

- eval: E8
  run_id: minted-che-nguon-chua-khoa-anh-E8-r1
  status: BLOCKED (bộ đo dừng khi nạp module, thiếu 'sharp'; chưa đo được số nào)
  baseline: n-a
  verifier: config:executors.script.ac2_do
  verified_at: 2026-12-11T04:54:01Z
  output: |
    Cannot find package 'sharp' imported from pipeline/lib/anh-cong-khai.mjs (ERR_MODULE_NOT_FOUND)

- eval: E9
  run_id: minted-che-nguon-chua-khoa-anh-E9-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ac2_ranh
  verified_at: 2026-12-11T04:54:01Z
  output: |
    chiều đỏ: 4/4 cây phá đỏ đúng tên (doi-than:leakGate · ngoai-vung · ngoai-muc-ht26 · bộ ghi thứ hai)

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-che-nguon-chua-khoa-anh-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-11T04:54:01Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-che-nguon-chua-khoa-anh-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-11T04:54:01Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-che-nguon-chua-khoa-anh-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-11T04:54:01Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-che-nguon-chua-khoa-anh-SUITE-test_a-r1
  status: có test trượt, không gắn eval nào. 619 test, 597 đạt, 1 trượt, 21 bỏ qua. Test trượt là «AC-3 không còn khuôn cũ» ở pipeline/scripts/entrypoint-symlink.test.mjs (dòng 134): báo còn lối vào khuôn cũ ở pipeline/tests/che-chua-khoa-anh-ranh-gioi.mjs.
  verified_at: 2026-12-11T04:54:01Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-che-nguon-chua-khoa-anh-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-11T04:54:01Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-che-nguon-chua-khoa-anh-SUITE-test_that-r1
  status: BLOCKED (lệnh đã chuyển sang nền sau 600 giây, chưa có mã thoát thật)
  verified_at: 2026-12-11T04:54:01Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-che-nguon-chua-khoa-anh-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-11T04:54:01Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-che-nguon-chua-khoa-anh-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-11T04:54:01Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-che-nguon-chua-khoa-anh-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-11T04:54:01Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đều red trên baseline (có phân biệt)

Baseline không đo:
- node --test pipeline/tests/che-chua-khoa-anh.test.mjs: bo qua baseline: tep pipeline/tests/che-chua-khoa-anh.test.mjs co o cay dang kiem nhung chua co o merge-base d567027f046b5ece8a4b8517fe1caf413f2d25d2 — eval moi, chay tren code cu khong phan biet gi
- node pipeline/tests/che-chua-khoa-anh-ranh-gioi.mjs --base origin/main --doi-chung: bo qua baseline: tep pipeline/tests/che-chua-khoa-anh-ranh-gioi.mjs co o cay dang kiem nhung chua co o merge-base d567027f046b5ece8a4b8517fe1caf413f2d25d2 — eval moi, chay tren code cu khong phan biet gi
- docker exec -e PGPASSWORD=oneinvest one-invest-db psql -h 127.0.0.1 -U oneinvest -d oneinvest_may_thu -Atc "select json_agg(json_build_object('code',code,'real_name',real_name,'ids',coalesce(source_ids,'{}'),'match_whole',match_whole) order by code) from source_registry" | node pipeline/tests/che-chua-khoa-anh-do.mjs --n 200000: bo qua baseline: tep pipeline/tests/che-chua-khoa-anh-do.mjs co o cay dang kiem nhung chua co o merge-base d567027f046b5ece8a4b8517fe1caf413f2d25d2 — eval moi, chay tren code cu khong phan biet gi

Lệnh trượt không gắn eval: suite pipeline_a (test «AC-3 không còn khuôn cũ» ở pipeline/scripts/entrypoint-symlink.test.mjs trượt vì còn lối vào khuôn cũ ở pipeline/tests/che-chua-khoa-anh-ranh-gioi.mjs).

## Variance

none — mọi eval chạy nhiều lần đều đồng nhất

## Iterations

Round 1: BLOCKED — thiếu gói 'sharp' trong worktree cham1-ac2 chặn E1–E6 và E8, suite pipeline_that chưa có mã thoát thật; E7 và E9 đạt. Cần nối node_modules rồi chạy lại.
