---
schema_version: 2
feature_slug: s03-chu-in-dam-unicode-doc-nham-thue
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 5fd9c21cf28a1d876dd4e5dfac0ed948ba829c31
human_signoff: Mạnh 2026-11-30
---

# Evidence Report: s03-chu-in-dam-unicode-doc-nham-thue

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | test | PASS |
| E9 | AC-8 | test | PASS |
| E10 | AC-8 | test | PASS |
| E11 | AC-8 | test | PASS |
| E12 | AC-9 | test | PASS |

## Analyst

none — mọi eval feature đều red trên baseline (có phân biệt) là điều không đo được cho phần lớn eval mới; không eval nào được đo là green-on-both. E8 và E10 red trên baseline (có phân biệt).

Baseline khong do
- node --test pipeline/scripts/s03-chu-in-dam-unicode.test.mjs: bo qua baseline: tep pipeline/scripts/s03-chu-in-dam-unicode.test.mjs co o cay dang kiem nhung chua co o merge-base c308f12764eaff845cc58caacd950e64a7c25790 — eval moi, chay tren code cu khong phan biet gi
- set -o pipefail; cd pipeline && bash ../db/db-thu.sh oneinvest_suite_pl46 --chay node --test --test-name-pattern 'PL46-AC-5' scripts/s03-chu-in-dam-unicode.itest.mjs 2>&1 | awk '{print > "/dev/stderr"} /^ℹ pass /{p=$3} /^ℹ fail /{f=$3} /^ℹ skipped /{s=$3} END{exit !(p>=1 && f==0 && s==0)}': bo qua baseline: tep pipeline/scripts/s03-chu-in-dam-unicode.itest.mjs co o cay dang kiem nhung chua co o merge-base c308f12764eaff845cc58caacd950e64a7c25790 — eval moi, chay tren code cu khong phan biet gi
- cd pipeline && node --test scripts/do-chu-in-dam.test.mjs && bash ../db/db-thu.sh oneinvest_suite_pl46_that --chay node scripts/do-chu-in-dam.mjs --kiem: bo qua baseline: tep pipeline/scripts/do-chu-in-dam.test.mjs co o cay dang kiem nhung chua co o merge-base c308f12764eaff845cc58caacd950e64a7c25790 — eval moi, chay tren code cu khong phan biet gi
- node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a': baseline vuot tran 180 giay/lenh — da dung ca cay tien trinh; BLOCKED ha tang, khong phai ket qua cua code cu
- node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that': baseline vuot tran 180 giay/lenh — da dung ca cay tien trinh; BLOCKED ha tang, khong phai ket qua cua code cu
- node --test --test-name-pattern 'PL46-AC-9' pipeline/scripts/s03-chu-in-dam-unicode.test.mjs: bo qua baseline: tep pipeline/scripts/s03-chu-in-dam-unicode.test.mjs co o cay dang kiem nhung chua co o merge-base c308f12764eaff845cc58caacd950e64a7c25790 — eval moi, chay tren code cu khong phan biet gi

## Evidence

- eval: E1
  run_id: minted-s03-chu-in-dam-unicode-doc-nham-thue-E1-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl46_unit
  verified_at: 2026-11-30T12:13:32Z
  output: |
    ℹ duration_ms 180.403208

- eval: E2
  run_id: minted-s03-chu-in-dam-unicode-doc-nham-thue-E2-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl46_unit
  verified_at: 2026-11-30T12:13:32Z
  output: |
    ℹ duration_ms 180.403208

- eval: E3
  run_id: minted-s03-chu-in-dam-unicode-doc-nham-thue-E3-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl46_unit
  verified_at: 2026-11-30T12:13:32Z
  output: |
    ℹ duration_ms 180.403208

- eval: E4
  run_id: minted-s03-chu-in-dam-unicode-doc-nham-thue-E4-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl46_unit
  verified_at: 2026-11-30T12:13:32Z
  output: |
    ℹ duration_ms 180.403208

- eval: E5
  run_id: minted-s03-chu-in-dam-unicode-doc-nham-thue-E5-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl46_ac5
  verified_at: 2026-11-30T12:13:32Z
  output: |
    ℹ duration_ms 56807.871833

- eval: E6
  run_id: minted-s03-chu-in-dam-unicode-doc-nham-thue-E6-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl46_unit
  verified_at: 2026-11-30T12:13:32Z
  output: |
    ℹ duration_ms 180.403208

- eval: E7
  run_id: minted-s03-chu-in-dam-unicode-doc-nham-thue-E7-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pl46_do_that
  verified_at: 2026-11-30T12:13:32Z
  output: |
    KẾT: đạt

- eval: E8
  run_id: minted-s03-chu-in-dam-unicode-doc-nham-thue-E8-r3
  exit_code: 0
  baseline: red
  verifier: config:executors.test.pl46_hoi_quy
  verified_at: 2026-11-30T12:13:32Z
  output: |
    ℹ duration_ms 572524.87775

- eval: E9
  run_id: minted-s03-chu-in-dam-unicode-doc-nham-thue-E9-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_a
  verified_at: 2026-11-30T12:13:32Z
  output: |
    ℹ duration_ms 226097.860458

- eval: E10
  run_id: minted-s03-chu-in-dam-unicode-doc-nham-thue-E10-r3
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_b
  verified_at: 2026-11-30T12:13:32Z
  output: |
    ℹ duration_ms 121768.624917

- eval: E11
  run_id: minted-s03-chu-in-dam-unicode-doc-nham-thue-E11-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-11-30T12:13:32Z
  output: |
    ℹ duration_ms 2783850.474167

- eval: E12
  run_id: minted-s03-chu-in-dam-unicode-doc-nham-thue-E12-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl46_nhanh
  verified_at: 2026-11-30T12:13:32Z
  output: |
    ℹ duration_ms 107.918458

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-s03-chu-in-dam-unicode-doc-nham-thue-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 0
  verified_at: 2026-11-30T12:13:32Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-s03-chu-in-dam-unicode-doc-nham-thue-SUITE-lint-r3
  exit_code: 0
  verified_at: 2026-11-30T12:13:32Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-s03-chu-in-dam-unicode-doc-nham-thue-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r3
  exit_code: 0
  verified_at: 2026-11-30T12:13:32Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-s03-chu-in-dam-unicode-doc-nham-thue-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-11-30T12:13:32Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-s03-chu-in-dam-unicode-doc-nham-thue-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2026-11-30T12:13:32Z

## Known limits

## Ngoài hợp đồng

## Variance

none — mọi eval nhiều lần chạy đều đồng nhất (mọi eval chạy một lần, không flaky).

## Notes

- Vòng 3 (CUỐI). Chấm 2 trên M5, kit acceptance-gate/feature-loop 2.37.0 (gọi tường minh), workflow `wf_a412f101-d88`, đỉnh chấm `5fd9c21cf28a1d876dd4e5dfac0ed948ba829c31`, carry-anchor `a7fdd145e` (không eval nào carry; 2 finding mang sang). E11 (`pipeline_that`) và E7, E9, E10 chạy với `longRunning: 90`. Mở lúc tải 1 phút 7.28, không lượt chấm nào khác chạy `pipeline_that` trên M5; đỉnh tải 14.98 lúc 13:28Z (làn ghim lại PB17 data-api chạy song song từ 13:00Z theo lời GS — làn ấy bỏ qua các suite pipeline).
- Kết quả: 12/12 eval máy thoát 0 (E11 `pipeline_that` 2.783,9 s ≈ 46′; E8 `pl46_hoi_quy` 572,5 s; E9 `pipeline_a` 226,1 s); 5 suite còn chạy thoát 0 → PASS theo luật kit 2.37.0. **Một finding TRONG hợp đồng (AC-8, mức medium)** — kit chỉ REJECT khi finding trong hợp đồng mức high (`triageHighInContract`), nên mục này không đổi verdict mà nằm ở «Trong hợp đồng» của review-findings.md cho người quyết ở Cổng Bằng chứng: khoá `pl46_hoi_quy` chỉ đo «diff không có dòng xoá», trong khi diff thêm hai dòng (doi-chieu.test.mjs:907–908) đổi đầu vào của assert SLT-DC-7 có sẵn sang chữ NFKC.
- Chạy thử ngoài vòng trước khi mở (GS giao), cùng đỉnh `5fd9c21cf`:
  - Soát evals: mọi lệnh dài (E7, E9, E10, E11) khai `long_running: 90`; còn lại là lệnh hẹp.
  - E7 `pl46_do_that`: thoát 0, 481 s. Yêu cầu hai đường đếm: transform 322 · parser NFKC 322 (lệch 0%, cả hai > 250); ô G 0 bài, in số + căn cứ (322 bài là câu tìm, không bài nào trong 9.993 tin sống lượt trước); tin S03 sống 9.993 → 10.073 (+80); tin rò PL42 66 → 65; tin thuê «giá tốt» rò 7 → 7; tin thuê có bài bán chữ kiểu 7 → 0; ORIGAMI hỏng 1 → 0; offer_id tin bài thường đổi 1; KẾT: đạt.
  - SLT-DC-7 (ca đỏ vòng 2): `bash db/db-thu.sh oneinvest_suite_sltdc --chay node --test --test-concurrency=1 --test-name-pattern 'SLT-DC-7' pipeline/scripts/transform-zalo-loai-tin-doi-chieu.test.mjs` → 5/5 ca, thoát 0, 549 s; «nhóm ≥ 2 bài 7349 · lệch 0» (vòng 2: lệch 5).
- DB `oneinvest` trên M5 có dữ liệu S03 thật (10.476 tin S03, 271.623 dòng `stg_zalo_posts`), nên E7, E11 chạy trên bản chép từ dữ liệu đó (db-thu.sh pg_dump), không cần máy thu.

## Iterations

Round 3: toàn bộ eval và lệnh suite PASS; lịch sử các round trước nằm trong run-log.jsonl.
