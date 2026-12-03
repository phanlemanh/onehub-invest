---
schema_version: 2
feature_slug: hien-toa-phan-khu-nguyen-van
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 7880c7737c62f367c9e6a04e46dd3f95346338d7
human_signoff: Mạnh 2026-12-03
---

# Evidence Report: hien-toa-phan-khu-nguyen-van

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
  run_id: minted-hien-toa-phan-khu-nguyen-van-E1-r5
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl37_db
  verified_at: 2026-12-03T02:47:01Z
  output: |
    Lệnh: bash db/db-thu.sh oneinvest_suite_pl37 --chay agent/node_modules/.bin/tsx --tsconfig app/tsconfig.json --test --test-concurrency=1 pipeline/lib/nguyen-van-theo-tin.test.mjs pipeline/tests/nguyen-van-theo-tin.itest.mjs
    runs: 1, passes: 1
    ℹ duration_ms 188541.499167

- eval: E2
  run_id: minted-hien-toa-phan-khu-nguyen-van-E2-r5
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl37_db
  verified_at: 2026-12-03T02:47:01Z
  output: |
    Cùng lệnh với E1 (một lượt chạy phủ E1, E2, E3).
    runs: 1, passes: 1
    ℹ duration_ms 188541.499167

- eval: E3
  run_id: minted-hien-toa-phan-khu-nguyen-van-E3-r5
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl37_db
  verified_at: 2026-12-03T02:47:01Z
  output: |
    Cùng lệnh với E1 (một lượt chạy phủ E1, E2, E3).
    runs: 1, passes: 1
    ℹ duration_ms 188541.499167

- eval: E4
  run_id: minted-hien-toa-phan-khu-nguyen-van-E4-r5
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl37_sync
  verified_at: 2026-12-03T02:47:01Z
  output: |
    Lệnh: bash db/db-thu.sh oneinvest_suite_pl37s --chay-trong node --test pipeline/sync-cloud-nguyen-van.test.mjs
    runs: 1, passes: 1
    ℹ duration_ms 260.998833

- eval: E5
  run_id: minted-hien-toa-phan-khu-nguyen-van-E5-r5
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl37_app
  verified_at: 2026-12-03T02:47:01Z
  output: |
    Lệnh: cd app && bash ../db/db-thu.sh oneinvest_suite_pl37a --chay node --import tsx --test --test-concurrency=1 tests/hien-toa-phan-khu-nguyen-van.test.tsx
    runs: 1, passes: 1 (một lượt chạy phủ E5, E6, E7, E8)
    ℹ duration_ms 2099.759375

- eval: E6
  run_id: minted-hien-toa-phan-khu-nguyen-van-E6-r5
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl37_app
  verified_at: 2026-12-03T02:47:01Z
  output: |
    Cùng lệnh với E5.
    ℹ duration_ms 2099.759375

- eval: E7
  run_id: minted-hien-toa-phan-khu-nguyen-van-E7-r5
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl37_app
  verified_at: 2026-12-03T02:47:01Z
  output: |
    Cùng lệnh với E5.
    ℹ duration_ms 2099.759375

- eval: E8
  run_id: minted-hien-toa-phan-khu-nguyen-van-E8-r5
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl37_app
  verified_at: 2026-12-03T02:47:01Z
  output: |
    Cùng lệnh với E5.
    ℹ duration_ms 2099.759375

- eval: E9
  run_id: minted-hien-toa-phan-khu-nguyen-van-E9-r5
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pl37_dem_may_thu
  verified_at: 2026-12-03T02:47:01Z
  output: |
    Lệnh: cd app && node --import tsx ../_acceptance/hien-toa-phan-khu-nguyen-van/probes/do-may-thu.mts
    mẫu 40/40 đạt · dải ngưỡng: ITERATE (500–999) · đối chứng đỏ lệch (đúng)

- eval: E10
  run_id: minted-hien-toa-phan-khu-nguyen-van-E10-r5
  exit_code: 0
  baseline: n-a
  verifier: scripts/ui-capture.sh
  verified_at: 2026-12-03T02:47:01Z
  screenshot: evidence/E10-step1.png
  observed: |
    Đã mở từng ảnh bằng Read. Step1 (1280 sáng, offer_4d296e11): Thông số có đúng một dòng «Toà · theo tin đăng» = S1, không dòng Phân khu; Dự án Vinhomes Smart City, Phường Tây Mỗ. Step2 (offer_073cef06): đúng một dòng «Phân khu · theo tin đăng» = Sapphire 3, không dòng Toà. Step3 (390 tối, offer_403d09e1): hai dòng riêng «Toà · theo tin đăng» = L311 và «Phân khu · theo tin đăng» = Lumiere Orient Pearl, mỗi cái một lần, không dòng toà thứ hai; bố cục một cột, không tràn ngang; huy hiệu cam «1 Insight» của lớp phủ dev Next đè lên dòng Dự án (không thuộc app). Step4 (offer_c810e9fb): bảng Thông số chỉ Loại hình, Diện tích, Phòng ngủ, Thị trường; không dòng Toà, Phân khu, Dự án. Step5 (offer_324b2104): dòng «Toà» = ZR1 (tên Danh bạ, nhãn trơn), không có chữ «theo tin đăng», không dòng toà thứ hai; kèm Dự án Vinhomes Ocean Park 1, Phường Gia Lâm.
  network_observed: n-a (driver)

- eval: E11
  run_id: minted-hien-toa-phan-khu-nguyen-van-E11-r5
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.app
  verified_at: 2026-12-03T02:47:01Z
  output: |
    Lệnh: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
    Typecheck và lint của app xanh.

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-hien-toa-phan-khu-nguyen-van-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r5
  exit_code: 0
  verified_at: 2026-12-03T02:47:01Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-hien-toa-phan-khu-nguyen-van-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r5
  exit_code: 0
  verified_at: 2026-12-03T02:47:01Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-hien-toa-phan-khu-nguyen-van-SUITE-test_a-r5
  exit_code: 0
  verified_at: 2026-12-03T02:47:01Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-hien-toa-phan-khu-nguyen-van-SUITE-test_b-r5
  exit_code: 0
  verified_at: 2026-12-03T02:47:01Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-hien-toa-phan-khu-nguyen-van-SUITE-test_lint_rules-r5
  exit_code: 0
  verified_at: 2026-12-03T02:47:01Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-hien-toa-phan-khu-nguyen-van-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r5
  exit_code: 0
  verified_at: 2026-12-03T02:47:01Z

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round 4 — baseline khong do lai round nay.

Eval khong phan biet (xanh ca tren HEAD lan baseline), giu co chu y lam regression-guard:
- E11 (node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'): typecheck và lint của app, bảo vệ hồi quy có chủ ý, không đo hành vi mới.

## Variance

none — every multi-run eval is uniform (mọi eval chạy một lượt, tất định).

## Iterations

Round 1-4: xem run-log.jsonl và các vòng trước; không chép lại ở đây.
Round 5: toàn bộ E1-E11 xanh trên cây 7880c7737c62f367c9e6a04e46dd3f95346338d7; không có judgment item, không có panel giám khảo.

## Ghi chú người chạy lượt (vòng 5, M5)

- **Lời cho vòng 5:** Mạnh «PL37: vòng 5» (gõ ở phiên M5.CG7 khoảng 23:02Z 02/12, đã ghi vào sổ ở ba86f7287). Cây mã 53ceaa92d và 7880c7737 giống nhau, chỉ khác LO-TRINH.html và PRODUCT-MAP.md; vòng này vẫn chạy trọn, không dùng lại số chạy lẻ.
- **pipeline_that chạy riêng ngoài Workflow** (trần 90′; kit không khai được long_running cho suite): `node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'` trên 7880c7737. Chạy 03:24:32Z → 04:09:55Z (45 phút), 37/37 qua, exit 0, tải lúc bắt đầu 5,1. Từ 03:29Z có lượt soát PL38 của phiên khác chạy chồng; không ca nào đỏ. Nhật ký: `nhat-ky/r5-pipeline-that-chay-rieng.log`. Lệnh này không nằm trong suiteCommands của Workflow.
- **Cảnh kẹt khoá ngoài eval:** năm tệp test app chạy `600_data_flow` (hien-toa-phan-khu-nguyen-van, ops-dong-chay, dong-chay-cloud, data-flow-bai-chi-anh, df0-dem-de-xuat). Chạy cùng lúc trên một DB thử (`ONEHUB_SUITE_CHUNG=1`, `--test-concurrency=5`), hai lượt liền 03:22–03:24Z, trước khi lượt soát PL38 bắt đầu. Mỗi lượt 56/56 qua. Nhật ký Postgres từ 03:22:12Z có 0 dòng «deadlock detected»: `nhat-ky/r5-canh-600-deadlock.log`.
- **Số E9 in đủ (03:19Z, chạy lại riêng 196 giây):** tin hiện công khai trước 1.843 · sau 2.359 (+516; lượt 02/12 ra +517 vì cửa sổ «tin hiện công khai» trôi theo giờ). Gồm toà đọc từ bài +270, phân khu +93, phần phụ thuộc bảng VT1 (tên Danh bạ) +153. Lệch 0, đối chứng dương «còn nhãn» bắt đủ, 40/40 mẫu, dải ITERATE. `nhat-ky/r5-e9-in-du.log`.
- **E10** chạy trên `oneinvest_pl37_e10`, bản sao của bản chép máy thu đã áp 159 và chạy bước điền thật; bản chép máy thu không bị ghi.
