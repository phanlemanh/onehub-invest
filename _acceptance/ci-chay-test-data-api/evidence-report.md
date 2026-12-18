---
schema_version: 2
feature_slug: ci-chay-test-data-api
verdict: PASS
failed_evals: []
reason: "8/8 eval đạt (E6 đếm ca thật theo lời Mạnh 05/12), 8/8 suite xanh; mã f62b9726 trùng 2db7d7db ngoài _acceptance và LO-TRINH"
verified_by: M5.PB23 (phiên chấm trên máy M5, bộ chạy tuần tự hạng 2) + soát mã ngữ cảnh mới (tác tử riêng, chỉ đọc)
enforcement_mode: strict
bypass_used: false
verified_commit: 5c8b22ee4eeb4060651c95cdff63d61f86849fff
human_signoff: Mạnh 2026-12-06
---

# Evidence — ci-chay-test-data-api (HT61), vòng 1 (S4-r1)

Chấm trên M5, 2026-12-05 12:28Z–15:28Z. Lượt nặng (E1, E3, E4, E5 và 8 suite) chạy ở
`2db7d7db68ce1473138065a9faa537b56cfd8ee4`. `verified_commit` là `f62b9726faef57950483bcc18ff32eb72004b695`: diff hai sha chỉ
có `_acceptance/ci-chay-test-data-api/{probes/do-runner.mjs, evals.yaml, contract.md, decisions.jsonl}` và `LO-TRINH.html`
(t1_skip), nên mọi lệnh đo mã, CI hay data-api cho cùng kết quả. E2, E6, E7, E8 chạy lại ở `f62b9726`.

**PASS.** E6 vòng đầu ở `2db7d7db` thoát 1 («pass 59 ≠ 58»): nhật ký job data-api có thêm dòng `✔ test/anh-kho-rieng.test.ts`
— node báo chính tệp thành một test khi bộ lọc bỏ cả bốn ca PB4 của tệp. Đối chiếu tên ca: CI thiếu đúng bảy ca dữ liệu và
không có ca lạ. GS giữ E6 chưa kết luận; Mạnh chốt (05/12, sổ dòng 25): «E6 đếm 58 ca thật = số ca qua trừ dòng tên tệp không
có ca con (test/anh-kho-rieng.test.ts), đến HT62 thì bỏ». Probe sửa ở `f62b9726` thoát 0.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | script | PASS |

## Evidence

- eval: E1
  run_id: m5-ht61-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht61_npm_test
  verified_at: 2026-12-05T12:38:29Z
  output: |
    bash db/db-thu.sh oneinvest_suite_dapi_ht61 --chay sh -c 'cd data-api && npm test' (2db7d7db, DB thử chép bản máy thu)
    ℹ tests 65 · ℹ pass 65 · ℹ fail 0; có ✔ cho PB4-AC-1..4, DRL-PB6, PB20-AC-1, PB20-AC-2; 629 s

- eval: E2
  run_id: m5-ht61-E2-r1b
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ci_test_static
  verified_at: 2026-12-05T15:28:20Z
  output: |
    node scripts/check-ci-test.mjs (f62b9726) → check-ci-test: PASS
    ok năm job · trigger · service-pg · db-thu (POSTGRES_DB = DATABASE_URL job data-api, oneinvest_suite_*) · timeout-data-api 25
    · data-api: typecheck … · test: …npm test; các dòng «ok chiều đỏ: …» đều có

- eval: E3
  run_id: m5-ht61-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht61_local
  verified_at: 2026-12-05T12:40:21Z
  output: |
    node scripts/ci-test-local.mjs --job data-api (2db7d7db)
    ok   job data-api: exit 0 · 109s · test 59/59 · bỏ qua 7
    ok   job data-api: tập ca bỏ qua khớp scripts/ci-bo-qua.json (7 ca)
    (59 = 58 ca thật + dòng tệp test/anh-kho-rieng.test.ts, xem E6)

- eval: E4
  run_id: m5-ht61-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht61_cay
  verified_at: 2026-12-05T12:46:18Z
  output: |
    node scripts/ci-test-local.mjs --cay-test data-api (2db7d7db)
    ok   đối chứng không cấy: job data-api exit 0 · test 59/59
    ok   bản cấy: job data-api đỏ@test (typecheck qua) · fail 1
    ok   bản cấy: nhật ký gọi tên ca đỏ «PB3-AC-1b NODE_ENV viết hoa hay có khoảng trắng vẫn đóng»

- eval: E5
  run_id: m5-ht61-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht61_khong_gay
  verified_at: 2026-12-05T13:12:39Z
  output: |
    node --test --test-concurrency=1 scripts/ci-test-module.test.mjs scripts/ci-test-local.test.mjs (2db7d7db)
    ℹ tests 17 · ℹ pass 17 · ℹ fail 0 (cùng số với lượt Mac mini của P1 10:55Z)

- eval: E6
  run_id: m5-ht61-E6-r1b
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht61_runner
  verified_at: 2026-12-05T13:38:55Z
  output: |
    node _acceptance/ci-chay-test-data-api/probes/do-runner.mjs --sha 2db7d7db… (probe ở f62b9726; lượt CI của sha mã trùng)
    lượt 47520281409 (push ci-probe/ht61-2db7d7db, 12:33:22Z): completed · success
    data-api 2′14″ · pipeline 16′57″ · app 6′24″ · scripts 7′02″ · agent 4′41″
    ℹ tests 59 · ℹ pass 59 · ℹ fail 0 · ℹ skipped 0
    dòng tên tệp không có ca con (trừ khỏi pass): test/anh-kho-rieng.test.ts · ca thật 58
    chiều đỏ: bỏ ca «PB3-AC-1 …» → ĐỎ (ca thật 57 ≠ 58)
    helper: ci-can-du-lieu: data-api — bỏ qua 7 ca
    KHÔNG VƯỢT: job data-api 2′14″ (134 s) so ngưỡng 690 s · KHỚP
    Lượt đầu (m5-ht61-E6-r1a, 2db7d7db, probe cũ) thoát 1 «pass 59 ≠ 58» — xem đầu báo cáo.

- eval: E7
  run_id: m5-ht61-E7-r1b
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht61_pham_vi
  verified_at: 2026-12-05T15:28:12Z
  output: |
    node _acceptance/ci-chay-test-data-api/probes/pham-vi.mjs (f62b9726)
    bảo vệ nhánh main — check bắt buộc: gate, ui-lint
    KHỚP: tệp đổi trong ranh giới AC-7, bảo vệ nhánh main không đổi

- eval: E8
  run_id: m5-ht61-E8-r1b
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht61_bo_qua
  verified_at: 2026-12-05T15:28:15Z
  output: |
    node --test scripts/ci-bo-qua-data-api.test.mjs (f62b9726) → ℹ tests 2 · ℹ pass 2 · ℹ fail 0

## Suites

Mỗi suite bọc bằng `node scripts/suite-neu-doi.mjs <khoá> -- '<lệnh>'`, chạy ở `2db7d7db`. Log thô giữ trên M5.

| Suite | Thoát | Đạt · đỏ · bỏ qua | Giây |
|---|---|---|---|
| agent | 0 | 431 · 0 · 1 | 428 |
| app | 0 | tsc + lint 0 lỗi | 24 |
| pipeline_a | 0 | 483 · 0 · 21 | 701 |
| pipeline_b | 0 | 984 · 0 · 2 | 128 |
| ui_lint_rules | 0 | bỏ qua (không đổi vùng) | 1 |
| portal_static | 0 | bỏ qua (không đổi vùng) | 1 |
| pipeline_that | 0 | 37 · 0 · 0 | 3541 |
| app_ui | 0 | 1454 · 0 · 14 | 777 |

Suite app_ui chạy với DB lượt `localhost:5433/oneinvest_suite_ht61_mt`, chép từ `localhost:5433/oneinvest_may_thu` bằng
pg_dump, áp 152/153/155/159/160, VACUUM ANALYZE (GS 05/12 09:00Z, ca ON12-AC-5). Không ghi vào DB gốc; DB lượt đã xoá.

## Soát mã

Tác tử ngữ cảnh mới soát diff `merge-base(origin/main)..2db7d7db`: 0 mục đủ để REJECT; một mục vừa (thước E2 không kiểm
bước dựng DB và thứ tự), bốn mục thấp — xem `review-findings.md`.

## Known limits

- E6 đọc lượt CI của `2db7d7db` (mã trùng `f62b9726`), không phải lượt của chính HEAD: PR #701 xung đột main nên
  pull_request không chạy cho `f62b9726`.
- Số «ca thật» của E6 trừ dòng tên tệp test/anh-kho-rieng.test.ts theo lời Mạnh 05/12; bỏ ở HT62.

## Ngoài hợp đồng

- Xem `review-findings.md` mục «Ngoài hợp đồng».

### Re-pin lần 1 — 2026-12-09, do ghim lại sau khi lấy main 812ff8b9 (GS 09/12: #729 HT63 sửa ca agent ghi-tam đã gộp, kèm #735 PB4 và #737 thước E4b); thêm dòng sổ E2b của tin-rao-tren-invest; ghim trên M5, bản mẫu DB lượt có migration 146
run_id: repin-20261209T091438Z-50318
sha: 5c8b22ee4eeb4060651c95cdff63d61f86849fff · suites: 9 lệnh exit 0 · evals: 8/8 eval máy đạt kỳ vọng
