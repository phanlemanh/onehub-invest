---
schema_version: 2
feature_slug: s03-chu-in-dam-unicode-doc-nham-thue
verdict: REJECT
failed_evals: ["E8","E11"]
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 61d70be00aa5659c6cac7a43dfda578dbd4c63f0
human_signoff:
---

# Evidence Report: s03-chu-in-dam-unicode-doc-nham-thue

Round 1. Hai eval hồi quy E8 và E11 đỏ cùng một nguyên nhân: ca SLT-DC-9 trong transform-zalo-loai-tin-doi-chieu.test.mjs còn tin sống chỉ gồm bài suy loại. Mười eval còn lại xanh.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | test | FAIL |
| E9 | AC-8 | test | PASS |
| E10 | AC-8 | test | PASS |
| E11 | AC-8 | test | FAIL |
| E12 | AC-9 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-s03-chu-in-dam-unicode-doc-nham-thue-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl46_unit
  verified_at: 2026-11-30T00:58:02Z
  output: |
    cmd: node --test pipeline/scripts/s03-chu-in-dam-unicode.test.mjs
    ℹ duration_ms 200.792208

- eval: E2
  run_id: minted-s03-chu-in-dam-unicode-doc-nham-thue-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl46_unit
  verified_at: 2026-11-30T00:58:02Z
  output: |
    cùng lệnh với E1 (một lượt chạy cho E1, E2, E3, E4, E6)

- eval: E3
  run_id: minted-s03-chu-in-dam-unicode-doc-nham-thue-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl46_unit
  verified_at: 2026-11-30T00:58:02Z
  output: |
    cùng lệnh với E1

- eval: E4
  run_id: minted-s03-chu-in-dam-unicode-doc-nham-thue-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl46_unit
  verified_at: 2026-11-30T00:58:02Z
  output: |
    cùng lệnh với E1

- eval: E6
  run_id: minted-s03-chu-in-dam-unicode-doc-nham-thue-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl46_unit
  verified_at: 2026-11-30T00:58:02Z
  output: |
    cùng lệnh với E1

- eval: E5
  run_id: minted-s03-chu-in-dam-unicode-doc-nham-thue-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl46_ac5
  verified_at: 2026-11-30T00:58:02Z
  output: |
    cmd: db-thu.sh oneinvest_suite_pl46 --chay node --test --test-name-pattern 'PL46-AC-5' scripts/s03-chu-in-dam-unicode.itest.mjs
    ℹ duration_ms 58832.614416

- eval: E7
  run_id: minted-s03-chu-in-dam-unicode-doc-nham-thue-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pl46_do_that
  verified_at: 2026-11-30T00:58:02Z
  output: |
    KẾT: đạt

- eval: E8
  run_id: minted-s03-chu-in-dam-unicode-doc-nham-thue-E8-r1
  exit_code: 1
  baseline: red
  verifier: config:executors.test.pl46_hoi_quy
  verified_at: 2026-11-30T00:58:02Z
  output: |
    SLT-DC-9 chạy lại với suy loại tắt: tin chỉ gồm bài suy loại đều bị rút
    AssertionError: SLT-DC-9 còn 3 tin sống chỉ gồm bài suy loại (3 !== 0)
    ca trước đó trong cùng tệp transform-zalo-loai-tin-doi-chieu.test.mjs: actual 5, expected 0

- eval: E9
  run_id: minted-s03-chu-in-dam-unicode-doc-nham-thue-E9-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_a
  verified_at: 2026-11-30T00:58:02Z
  output: |
    ℹ duration_ms 228490.501791

- eval: E10
  run_id: minted-s03-chu-in-dam-unicode-doc-nham-thue-E10-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_b
  verified_at: 2026-11-30T00:58:02Z
  output: |
    ℹ duration_ms 121426.184458

- eval: E11
  run_id: r1-l7-1-20261130005802
  exit_code: 1
  baseline: n-a
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-11-30T00:58:02Z
  output: |
    SLT-DC-9 chạy lại với suy loại tắt: tin chỉ gồm bài suy loại đều bị rút
    AssertionError: SLT-DC-9 còn 3 tin sống chỉ gồm bài suy loại (3 !== 0)

- eval: E12
  run_id: minted-s03-chu-in-dam-unicode-doc-nham-thue-E12-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl46_nhanh
  verified_at: 2026-11-30T00:58:02Z
  output: |
    cmd: node --test --test-name-pattern 'PL46-AC-9' pipeline/scripts/s03-chu-in-dam-unicode.test.mjs
    ℹ duration_ms 111.092834

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-s03-chu-in-dam-unicode-doc-nham-thue-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-11-30T00:58:02Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-s03-chu-in-dam-unicode-doc-nham-thue-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-11-30T00:58:02Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-s03-chu-in-dam-unicode-doc-nham-thue-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-11-30T00:58:02Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-s03-chu-in-dam-unicode-doc-nham-thue-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-11-30T00:58:02Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-s03-chu-in-dam-unicode-doc-nham-thue-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-11-30T00:58:02Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature chạy được trên baseline đều red (có phân biệt): E8, E9, E10. Các eval còn lại không đo được baseline, xem bên dưới.

Lệnh fail không gắn eval: không có. Hai lệnh fail (E8 và E11) đều gắn eval, cùng gốc là ca SLT-DC-9 và ca liền trước trong transform-zalo-loai-tin-doi-chieu.test.mjs.

Baseline khong do
- node --test pipeline/scripts/s03-chu-in-dam-unicode.test.mjs: bo qua baseline: tep pipeline/scripts/s03-chu-in-dam-unicode.test.mjs co o cay dang kiem nhung chua co o merge-base c308f12764eaff845cc58caacd950e64a7c25790 — eval moi, chay tren code cu khong phan biet gi
- set -o pipefail; cd pipeline && bash ../db/db-thu.sh oneinvest_suite_pl46 --chay node --test --test-name-pattern 'PL46-AC-5' scripts/s03-chu-in-dam-unicode.itest.mjs 2>&1 | awk '{print > "/dev/stderr"} /^ℹ pass /{p=$3} /^ℹ fail /{f=$3} /^ℹ skipped /{s=$3} END{exit !(p>=1 && f==0 && s==0)}': bo qua baseline: tep pipeline/scripts/s03-chu-in-dam-unicode.itest.mjs co o cay dang kiem nhung chua co o merge-base c308f12764eaff845cc58caacd950e64a7c25790 — eval moi, chay tren code cu khong phan biet gi
- cd pipeline && node --test scripts/do-chu-in-dam.test.mjs && bash ../db/db-thu.sh oneinvest_suite_pl46_that --chay node scripts/do-chu-in-dam.mjs --kiem: bo qua baseline: tep pipeline/scripts/do-chu-in-dam.test.mjs co o cay dang kiem nhung chua co o merge-base c308f12764eaff845cc58caacd950e64a7c25790 — eval moi, chay tren code cu khong phan biet gi
- node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that': baseline vuot tran 180 giay/lenh — da dung ca cay tien trinh; BLOCKED ha tang, khong phai ket qua cua code cu
- node --test --test-name-pattern 'PL46-AC-9' pipeline/scripts/s03-chu-in-dam-unicode.test.mjs: bo qua baseline: tep pipeline/scripts/s03-chu-in-dam-unicode.test.mjs co o cay dang kiem nhung chua co o merge-base c308f12764eaff845cc58caacd950e64a7c25790 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval chạy một lượt (deterministic), không eval nào có pass_rate lẫn lộn.

## Judge

Không có eval judgment trong hợp đồng này, nên không có hội đồng và không có mục chờ human_override.

## Notes

- Chấm trên M5 (chấm 2), lượt S4 vòng 1, workflow wf_a1f2f101-31f, 26 tác tử. Tải cao nhất 14.15 lúc 01:59:32Z.
- Khoảng Yêu cầu của AC-7: contract.md, card-plain.json và expected E7 trong evals.yaml còn ghi 250–330; thước `pipeline/scripts/do-chu-in-dam.mjs` trên nhánh chấm theo 283–373 (NGUONG.yeuCauTu/yeuCauDen, dòng quyết định d-20261130T005413Z-16, đo 347 trên luật PL43 + PL44). Theo dặn GS, E7 chấm theo bản đang có trên nhánh (283–373) và đạt; độ lệch chữ được ghi thành phát hiện t4.
- E8 và E11 đỏ cùng ca SLT-DC-9 của `pipeline/scripts/transform-zalo-loai-tin-doi-chieu.test.mjs` (ca chạy trên DB máy thu): «SLT-DC-9 còn 3 tin sống chỉ gồm bài suy loại (3 !== 0)», ca liền trước cùng tệp «actual 5, expected 0». Baseline của E8 trên merge-base c308f1276 cũng đỏ trên M5. DB của M5 khác bản Mac mini (271.623 dòng stg_zalo_posts; hợp đồng đếm 276.219 bài thường), nên ca này có thể phụ thuộc dữ liệu máy thu; cần đo lại trên Mac mini. Không chạy lại trên M5.
- Phép phá thử Task 3 bước 3 (`repostKey` băm chữ NFKC thì AC-5 phải đỏ): người soát chứng minh đột biến không làm ca đỏ, vì bài nhánh `text:` duy nhất chỉ có «…» mà `normText` đã xoá, và offer_id theo bài chứ không theo khoá gom — phát hiện t6, severity high, trong hợp đồng (AC-5). Đây là lý do REJECT độc lập với E8/E11.

## Iterations

Round 1: E8, E11 failed — ca SLT-DC-9 (và một ca liền trước, 5 !== 0) trong transform-zalo-loai-tin-doi-chieu.test.mjs còn tin sống chỉ gồm bài suy loại sau khi đổi sang đọc NFKC; E9, E10 xanh. Returned to implementation.
