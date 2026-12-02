---
schema_version: 2
feature_slug: hien-toa-phan-khu-nguyen-van
verdict: REJECT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: cc80683c16841bb6c13b75d95fd36bdb9db69cb1
human_signoff:
---

# Evidence Report: hien-toa-phan-khu-nguyen-van

Round 4. Mọi eval của feature (E1–E11) đều xanh, nhưng một lệnh suite hồi quy không gắn eval (app_ui, `cd app && npm test`) đỏ do deadlock Postgres, nên kết luận chung là REJECT.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | test | PASS |
| E8 | AC-8 | test | PASS |
| E9 | AC-9 | script | PASS |
| E10 | AC-10 | ui-check | PASS |
| E11 | AC-5 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-hien-toa-phan-khu-nguyen-van-E1-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl37_db
  verified_at: 2026-12-02T16:50:34Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_pl37 --chay agent/node_modules/.bin/tsx --tsconfig app/tsconfig.json --test --test-concurrency=1 pipeline/lib/nguyen-van-theo-tin.test.mjs pipeline/tests/nguyen-van-theo-tin.itest.mjs
    ℹ duration_ms 203208.368084

- eval: E2
  run_id: minted-hien-toa-phan-khu-nguyen-van-E2-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl37_db
  verified_at: 2026-12-02T16:50:34Z
  output: |
    cùng lệnh với E1 (một lần chạy phủ E1, E2, E3)
    ℹ duration_ms 203208.368084

- eval: E3
  run_id: minted-hien-toa-phan-khu-nguyen-van-E3-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl37_db
  verified_at: 2026-12-02T16:50:34Z
  output: |
    cùng lệnh với E1 (một lần chạy phủ E1, E2, E3)
    ℹ duration_ms 203208.368084

- eval: E4
  run_id: minted-hien-toa-phan-khu-nguyen-van-E4-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl37_sync
  verified_at: 2026-12-02T16:50:34Z
  output: |
    cmd: bash db/db-thu.sh oneinvest_suite_pl37s --chay-trong node --test pipeline/sync-cloud-nguyen-van.test.mjs
    ℹ duration_ms 248.586084

- eval: E5
  run_id: minted-hien-toa-phan-khu-nguyen-van-E5-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl37_app
  verified_at: 2026-12-02T16:50:34Z
  output: |
    cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_pl37a --chay node --import tsx --test --test-concurrency=1 tests/hien-toa-phan-khu-nguyen-van.test.tsx
    ℹ duration_ms 1106.294333

- eval: E6
  run_id: minted-hien-toa-phan-khu-nguyen-van-E6-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl37_app
  verified_at: 2026-12-02T16:50:34Z
  output: |
    cùng lệnh với E5 (một lần chạy phủ E5–E8)
    ℹ duration_ms 1106.294333

- eval: E7
  run_id: minted-hien-toa-phan-khu-nguyen-van-E7-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl37_app
  verified_at: 2026-12-02T16:50:34Z
  output: |
    cùng lệnh với E5 (một lần chạy phủ E5–E8)
    ℹ duration_ms 1106.294333

- eval: E8
  run_id: minted-hien-toa-phan-khu-nguyen-van-E8-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl37_app
  verified_at: 2026-12-02T16:50:34Z
  output: |
    cùng lệnh với E5 (một lần chạy phủ E5–E8)
    ℹ duration_ms 1106.294333

- eval: E9
  run_id: minted-hien-toa-phan-khu-nguyen-van-E9-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pl37_dem_may_thu
  verified_at: 2026-12-02T16:50:34Z
  output: |
    cmd: cd app && node --import tsx ../_acceptance/hien-toa-phan-khu-nguyen-van/probes/do-may-thu.mts
    mẫu 40/40 đạt · dải ngưỡng: ITERATE (500–999) · đối chứng đỏ lệch (đúng)

- eval: E10
  run_id: minted-hien-toa-phan-khu-nguyen-van-E10-r4
  exit_code: 0
  baseline: n-a
  verifier: scripts/ui-capture.sh
  verified_at: 2026-12-02T16:50:34Z
  screenshot: evidence/E10-step1.png
  observed: |
    step1 (1280 sáng): Thông số có «Toà · theo tin đăng: S1», rồi Dự án Vinhomes Smart City, Phường Tây Mỗ. Chỉ một dòng toà, không có dòng Phân khu. Khớp.
    step2 (1280 sáng): có «Phân khu · theo tin đăng: Sapphire 3», không có dòng Toà. Khớp.
    step3 (390 tối): một cột, có «Toà · theo tin đăng: L311» và «Phân khu · theo tin đăng: Lumiere Orient Pearl», mỗi dòng một lần, không cuộn ngang (scrollWidth 390 = clientWidth 390). Khớp.
    step4 (1280 sáng): chỉ Loại hình, Diện tích, Phòng ngủ, Thị trường; không có dòng Toà, Phân khu, Dự án. Khớp.
    step5 (1280 sáng): có «Toà: ZR1» (tên Danh bạ), không chữ «theo tin đăng», không dòng toà thứ hai. Khớp.
  network_observed: n-a (driver)

- eval: E11
  run_id: minted-hien-toa-phan-khu-nguyen-van-E11-r4
  exit_code: 0
  baseline: green
  verifier: config:executors.suite.app
  verified_at: 2026-12-02T16:50:34Z
  output: |
    cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
    typecheck và lint xanh

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-hien-toa-phan-khu-nguyen-van-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r4
  exit_code: 0
  verified_at: 2026-12-02T16:50:34Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-hien-toa-phan-khu-nguyen-van-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r4
  exit_code: 1
  verified_at: 2026-12-02T16:50:34Z
  note: lệnh này không gắn eval nào và ĐỎ. Lỗi Postgres 40P01 (deadlock detected, deadlock.c, DeadLockReport) ở ca «PL37-AC-7 cloud chưa có hai cột: Trang tin đọc được, Thông số như VT0, không lỗi cột», tests/hien-toa-phan-khu-nguyen-van.test.tsx dòng 75. Hai tiến trình giữ khoá chéo nhau (AccessExclusiveLock và AccessShareLock trên hai bảng trong cùng DB suite). Cùng tệp test này xanh khi chạy riêng ở E5–E8 trên DB riêng, nên nghi tranh khoá khi chạy chung trong `npm test` của app. Cần người nhìn nguyên nhân gốc trước khi chấp nhận.

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-hien-toa-phan-khu-nguyen-van-SUITE-test_a-r4
  exit_code: 0
  verified_at: 2026-12-02T16:50:34Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-hien-toa-phan-khu-nguyen-van-SUITE-test_b-r4
  exit_code: 0
  verified_at: 2026-12-02T16:50:34Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-hien-toa-phan-khu-nguyen-van-SUITE-test_lint_rules-r4
  exit_code: 0
  verified_at: 2026-12-02T16:50:34Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-hien-toa-phan-khu-nguyen-van-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r4
  exit_code: 0
  verified_at: 2026-12-02T16:50:34Z

## Known limits

## Ngoài hợp đồng

## Analyst

Eval không phân biệt (xanh cả trên HEAD lẫn baseline): E11 (typecheck + lint của app) — là regression-guard có chủ ý, không đo hành vi mới.

Baseline không đo:
- bash db/db-thu.sh oneinvest_suite_pl37 --chay agent/node_modules/.bin/tsx --tsconfig app/tsconfig.json --test --test-concurrency=1 pipeline/lib/nguyen-van-theo-tin.test.mjs pipeline/tests/nguyen-van-theo-tin.itest.mjs: bo qua baseline: tep pipeline/lib/nguyen-van-theo-tin.test.mjs co o cay dang kiem nhung chua co o merge-base 640d2f66a5bdb861fbd6c976f983cb7bb28bc9a6 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_pl37s --chay-trong node --test pipeline/sync-cloud-nguyen-van.test.mjs: bo qua baseline: tep pipeline/sync-cloud-nguyen-van.test.mjs co o cay dang kiem nhung chua co o merge-base 640d2f66a5bdb861fbd6c976f983cb7bb28bc9a6 — eval moi, chay tren code cu khong phan biet gi
- cd app && bash ../db/db-thu.sh oneinvest_suite_pl37a --chay node --import tsx --test --test-concurrency=1 tests/hien-toa-phan-khu-nguyen-van.test.tsx: bo qua baseline: tep app/tests/hien-toa-phan-khu-nguyen-van.test.tsx co o cay dang kiem nhung chua co o merge-base 640d2f66a5bdb861fbd6c976f983cb7bb28bc9a6 — eval moi, chay tren code cu khong phan biet gi
- cd app && node --import tsx ../_acceptance/hien-toa-phan-khu-nguyen-van/probes/do-may-thu.mts: bo qua baseline: tep _acceptance/hien-toa-phan-khu-nguyen-van/probes/do-may-thu.mts co o cay dang kiem nhung chua co o merge-base 640d2f66a5bdb861fbd6c976f983cb7bb28bc9a6 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval chạy một lần (deterministic), không có pass_rate hỗn hợp.

## Iterations

Round 4: mọi eval E1–E11 xanh; lệnh suite app_ui (không gắn eval) đỏ do deadlock Postgres ở ca PL37-AC-7. Trả về triển khai để tách tranh khoá giữa các ca/DB suite, rồi chạy lại. Các round trước xem run-log.jsonl.

## Ghi chú người chạy lượt (vòng 4, M5)

- **pipeline_that chạy riêng ngoài Workflow** theo lời giám sát (trần 90′; kit không khai được long_running cho suite): `node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'` trên cc80683c1, 17:19:59Z → 18:12:25Z (52 phút), 37/37 ca qua, exit 0. Nhật ký: `nhat-ky/r4-pipeline-that-chay-rieng.log`. Lệnh này không nằm trong suiteCommands của Workflow vòng 4.
- **app_ui đỏ.** Tác tử chỉ giữ 40 dòng cuối nên không biết bốn ca CG19 trong Workflow; đuôi log chỉ thấy ca PL37-AC-7 đỏ với deadlock 40P01. Chạy lẻ `tests/deals-cloud-tai-cham.test.tsx` + `tests/sellers-chip.test.tsx` (db-thu oneinvest_suite_cg19x): 6/7 đỏ, toàn bộ CG19-AC-1/AC-2, lỗi «cụm không dựng từ migration của nhánh: thiếu offer_inferred_price_range» — `nhat-ky/r4-cg19-chay-le.log`. Verdict giữ REJECT như máy ghi.
- **Chạy lẻ trước khi khởi vòng** (tải ≤ 8): itest E1–E3 11/11 (170 giây), can-gia-tot-biet-can 18/18 (34 giây), E9 196 giây — lệch 0, 40/40 mẫu, dải ITERATE (+517). Nhật ký trong `nhat-ky/`.
- **E10** chạy trên `oneinvest_pl37_e10`: bản sao của bản chép máy thu, áp 159 và chạy bước điền thật; bản chép máy thu không bị ghi.
