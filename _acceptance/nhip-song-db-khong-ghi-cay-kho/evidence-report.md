---
schema_version: 2
feature_slug: nhip-song-db-khong-ghi-cay-kho
verdict: REJECT
failed_evals: [E3]
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: e3c0fc147c487c8e321681bd4729776c6c3e2658
human_signoff:
---

# Evidence Report: nhip-song-db-khong-ghi-cay-kho

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | REJECT |

## Evidence

- eval: E1
  run_id: r1-l1-1-20261220153140
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-20T15:31:40Z
  output: |
    ĐẠT AC-1

- eval: E2
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-20T15:31:40Z
  output: |
    ĐẠT AC-2

- eval: E3
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-E3-r1
  exit_code: 1
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-20T15:31:40Z
  output: |
    Ca trong scripts/nhip-song-db.test.mjs (dòng 191) đỏ ở deepStrictEqual: aiCalls nhóm S03 và S05 lệch n 1006 so với 1007 (dữ liệu DB lượt đổi giữa hai lần đọc khi hai lệnh chạy chồng).
    lượt 10: nhip 0 [1797784536505–1797784558307] · bt1 0 [1797784536505–1797784551342] · giao nhau 1
    8 / 10 xanh
    LỆCH AC-3: 8 / 10 xanh

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-20T15:31:40Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-20T15:31:40Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 1
  verified_at: 2026-12-20T15:31:40Z
  ghi chú: lệnh không gắn eval nào. Tóm tắt máy in 1612 ca, 1586 đạt, 0 đỏ, 1 bị huỷ, 25 bỏ qua; ca huỷ là SL1-AC-8 (tests/s03-len-cong.test.tsx) do quá 120000ms. Báo cáo ghi lại, không quy vào AC của hồ sơ này.

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-20T15:31:40Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-20T15:31:40Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-20T15:31:40Z
  ghi chú: suite-neu-doi báo bỏ qua pipeline_that vì không đổi tệp thuộc vùng của nó; mã 0 này là của bước bỏ qua, không phải bằng chứng test đã chạy.

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-20T15:31:40Z
  ghi chú: suite bị bỏ qua vì không có tệp đổi trong app/**, db/**, CONTEXT.md hay .claude/skills/onehub-ui/** (5 tệp đổi ngoài vùng); mã 0 là của bước bỏ qua, không phải bằng chứng test lint-rules đã đạt.

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-20T15:31:40Z
  ghi chú: suite-neu-doi báo bỏ qua portal_static (5 tệp đổi ngoài vùng); mã 0 là của bước bỏ qua.

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-nhip-song-db-khong-ghi-cay-kho-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-20T15:31:40Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — không eval nào của hồ sơ này đo được trên baseline (cả ba đều n-a), nên chưa có eval nào bị xác định là không phân biệt.

Baseline không đo:
- bash db/db-thu.sh oneinvest_suite_ht68 --chay bash _acceptance/nhip-song-db-khong-ghi-cay-kho/rang/khong-ghi-cay.sh: bo qua baseline: tep _acceptance/nhip-song-db-khong-ghi-cay-kho/rang/khong-ghi-cay.sh co o cay dang kiem nhung chua co o merge-base 94f2948783a0ba747c49ccac12808437ea566b38 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_ht68 --chay bash _acceptance/nhip-song-db-khong-ghi-cay-kho/rang/doi-chung.sh: bo qua baseline: tep _acceptance/nhip-song-db-khong-ghi-cay-kho/rang/doi-chung.sh co o cay dang kiem nhung chua co o merge-base 94f2948783a0ba747c49ccac12808437ea566b38 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_ht68 --chay bash _acceptance/nhip-song-db-khong-ghi-cay-kho/rang/song-song.sh 10: bo qua baseline: tep _acceptance/nhip-song-db-khong-ghi-cay-kho/rang/song-song.sh co o cay dang kiem nhung chua co o merge-base 94f2948783a0ba747c49ccac12808437ea566b38 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval chạy một lần (tất định), không có eval nhiều lượt.

## Iterations

Round 1: E3 failed — 8 trên 10 lượt chạy chồng xanh; ở lượt đỏ, ca của scripts/nhip-song-db.test.mjs lệch số đếm aiCalls (S03, S05 lệch 1006 so với 1007) khi chạy cùng lúc với ca.sh. Cần quay lại phần thực thi.
