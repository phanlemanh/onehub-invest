---
schema_version: 2
feature_slug: s03-loc-gia-thue-sai
verdict: REJECT
failed_evals: [E6]
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 62308b85d6d808b71bcd24eb9dea7863b27bf59d
human_signoff:
---

# Evidence Report: s03-loc-gia-thue-sai

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | script | REJECT |
| E7 | AC-7 | test | PASS |
| E8 | AC-7 | test | PASS |
| E9 | AC-7 | test | PASS |
| E10 | AC-7 | test | PASS |

Lệnh fail không gắn eval: không có. Lệnh hỏng duy nhất là lệnh của E6, đã gắn eval E6.

## Evidence

- eval: E1
  run_id: minted-s03-loc-gia-thue-sai-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl44_unit
  verified_at: 2026-11-28T16:14:50Z
  output: |
    node --test pipeline/scripts/s03-loc-gia-thue-sai.test.mjs
    duration_ms 173.169334

- eval: E2
  run_id: minted-s03-loc-gia-thue-sai-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl44_unit
  verified_at: 2026-11-28T16:14:50Z
  output: |
    node --test pipeline/scripts/s03-loc-gia-thue-sai.test.mjs
    duration_ms 173.169334

- eval: E3
  run_id: minted-s03-loc-gia-thue-sai-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl44_unit
  verified_at: 2026-11-28T16:14:50Z
  output: |
    node --test pipeline/scripts/s03-loc-gia-thue-sai.test.mjs
    duration_ms 173.169334

- eval: E4
  run_id: minted-s03-loc-gia-thue-sai-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl44_unit
  verified_at: 2026-11-28T16:14:50Z
  output: |
    node --test pipeline/scripts/s03-loc-gia-thue-sai.test.mjs
    duration_ms 173.169334

- eval: E5
  run_id: minted-s03-loc-gia-thue-sai-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl44_ac5
  verified_at: 2026-11-28T16:14:50Z
  output: |
    db-thu.sh oneinvest_suite_pl44 --chay, ca PL44-AC-5 (pass >= 1, fail 0, skipped 0)
    duration_ms 59922.354792

- eval: E6
  run_id: minted-s03-loc-gia-thue-sai-E6-r2
  exit_code: 1
  baseline: n-a
  verifier: config:executors.script.pl44_do_that
  verified_at: 2026-11-28T16:14:50Z
  output: |
    PL44-AC-6: 8 ca của do-gia-thue-sai.test xanh (ngưỡng, chiều đỏ, thước và luật, hai ô, ô ba, tệp mẫu)
    trước (luật PL43): tin S03 10038 · tin rò 69 · tin thuê 5888 · tin thuê «giá tốt» 1177 · giá tốt thuê rò 7 · ô một 43 · ô hai 6
    sau (luật PL44): tin S03 9993 · tin rò 66 · tin thuê 5843 · tin thuê «giá tốt» 1167 · giá tốt thuê rò 7 · ô một 0 · ô hai 6
    hai lượt transform-zalo + 420: 384 giây
    ô ba (tin thuê có đơn vị tháng bị bỏ): 1
    tin đổi giá 50 (thuê 47 · bán 3) · tin rời kho 56 · tin mới 11
    tệp mẫu: .acceptance-runs/s03-loc-gia-thue-sai/mau-roi-kho.md (20 mục)
    KẾT: hỏng — ô ba: tin thuê có đơn vị tháng bị bỏ 1 > 0

- eval: E7
  run_id: minted-s03-loc-gia-thue-sai-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl44_hoi_quy
  verified_at: 2026-11-28T16:14:50Z
  output: |
    diff so với edb8a9cb9 chỉ thêm dòng (không dòng bị bỏ); tám tệp test loại tin, PL42, PL43 xanh
    duration_ms 640934.769375

- eval: E8
  run_id: minted-s03-loc-gia-thue-sai-E8-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_a
  verified_at: 2026-11-28T16:14:50Z
  output: |
    npm run test:a
    duration_ms 267966.553

- eval: E9
  run_id: minted-s03-loc-gia-thue-sai-E9-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_b
  verified_at: 2026-11-28T16:14:50Z
  output: |
    npm run test:b
    duration_ms 128117.561583

- eval: E10
  run_id: r2-l7-1-20261128161450
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-11-28T16:14:50Z
  output: |
    npm run test:that
    duration_ms 2652408.892417

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-s03-loc-gia-thue-sai-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-11-28T16:14:50Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-s03-loc-gia-thue-sai-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-11-28T16:14:50Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-s03-loc-gia-thue-sai-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-11-28T16:14:50Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-s03-loc-gia-thue-sai-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-11-28T16:14:50Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-s03-loc-gia-thue-sai-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-11-28T16:14:50Z

Ghi chú phiên chấm M5 (sau lượt, không đổi verdict của kit): vòng 2 trên 62308b85d6d808b71bcd24eb9dea7863b27bf59d bằng kit 2.37.0; soát 62308b85d-20261128T231413 chỉ đỏ QV-AC-5. Kit REJECT vì E6 đỏ thật (không phải hạ tầng): thước trên bản chép 08:58Z ra ô một 43 → 0, ô hai 6 → 6, nhưng ô ba mới «tin thuê có đơn vị tháng bị bỏ» = 1 > 0 → «KẾT: hỏng». Các eval khác PASS, gồm E5 itest AC-5 và E7 hồi quy PL43 chạy lại trong vòng, E10 pipeline_that trong vòng (long_running 90, bỏ qua có tên ON22-AC-10, HT33). Không chạy lại E6 riêng: thước xác định, cùng bản chép. Kit báo runLogWriteFailed — run-log do phiên chấm ghi.

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đều red trên baseline (có phân biệt)

Baseline không đo:
- node --test pipeline/scripts/s03-loc-gia-thue-sai.test.mjs: bỏ qua baseline: tệp pipeline/scripts/s03-loc-gia-thue-sai.test.mjs có ở cây đang kiểm nhưng chưa có ở merge-base 0dcc9780a902b46e5872ac1ad7549c2ead08a5e8 — eval mới, chạy trên code cũ không phân biệt gì
- set -o pipefail; cd pipeline && bash ../db/db-thu.sh oneinvest_suite_pl44 --chay node --test --test-name-pattern 'PL44-AC-5' scripts/s03-loc-gia-thue-sai.itest.mjs 2>&1 | awk '{print > "/dev/stderr"} /^ℹ pass /{p=$3} /^ℹ fail /{f=$3} /^ℹ skipped /{s=$3} END{exit !(p>=1 && f==0 && s==0)}': bỏ qua baseline: tệp pipeline/scripts/s03-loc-gia-thue-sai.itest.mjs có ở cây đang kiểm nhưng chưa có ở merge-base 0dcc9780a902b46e5872ac1ad7549c2ead08a5e8 — eval mới, chạy trên code cũ không phân biệt gì
- cd pipeline && node --test scripts/do-gia-thue-sai.test.mjs && bash ../db/db-thu.sh oneinvest_suite_pl44_that --chay node scripts/do-gia-thue-sai.mjs --kiem: bỏ qua baseline: tệp pipeline/scripts/do-gia-thue-sai.test.mjs có ở cây đang kiểm nhưng chưa có ở merge-base 0dcc9780a902b46e5872ac1ad7549c2ead08a5e8 — eval mới, chạy trên code cũ không phân biệt gì
- git diff edb8a9cb9d97afd7c13b9c65cb96d673a1e61dee -- pipeline/scripts/transform-zalo-loai-tin.test.mjs pipeline/scripts/transform-zalo-loai-tin-doi-chieu.test.mjs pipeline/scripts/yeu-cau-khong-thanh-tin-thue.test.mjs pipeline/scripts/s03-thu-lai-tin-roi-oan.test.mjs pipeline/scripts/gia-ty-chan-dong.test.mjs pipeline/scripts/gia-ty-sau-khoang-trang.test.mjs pipeline/scripts/va-doc-tin.test.mjs pipeline/scripts/cam-mau-s03.test.mjs | grep -q "^-[^-]" && exit 1; node --test pipeline/scripts/transform-zalo-loai-tin.test.mjs pipeline/scripts/transform-zalo-loai-tin-doi-chieu.test.mjs pipeline/scripts/yeu-cau-khong-thanh-tin-thue.test.mjs pipeline/scripts/s03-thu-lai-tin-roi-oan.test.mjs pipeline/scripts/gia-ty-chan-dong.test.mjs pipeline/scripts/gia-ty-sau-khoang-trang.test.mjs pipeline/scripts/va-doc-tin.test.mjs pipeline/scripts/cam-mau-s03.test.mjs: bỏ qua baseline: tệp pipeline/scripts/s03-thu-lai-tin-roi-oan.test.mjs có ở cây đang kiểm nhưng chưa có ở merge-base 0dcc9780a902b46e5872ac1ad7549c2ead08a5e8 — eval mới, chạy trên code cũ không phân biệt gì
- node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that': baseline vượt trần 180 giây/lệnh — đã dừng cả cây tiến trình; BLOCKED hạ tầng, không phải kết quả của code cũ

Judge panels: không có eval judgment trong hợp đồng này, không có panel nào để đề xuất.

## Variance

none — mọi eval nhiều lần chạy đều đồng nhất (mọi eval chạy một lần, xác định)

## Iterations

Round 1: lịch sử vòng này không có trong dữ liệu truyền cho vòng 2 (không chép lại).
Round 2: E6 hỏng — ô ba của thước đo thật: có 1 tin thuê mang đơn vị tháng sống ở lượt PL43 nhưng rời kho ở lượt PL44, vượt ngưỡng 0. Các eval E1–E5, E7–E10 xanh. Trả về triển khai.
