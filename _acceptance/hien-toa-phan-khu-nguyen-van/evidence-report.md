---
schema_version: 2
feature_slug: hien-toa-phan-khu-nguyen-van
verdict: BLOCKED
failed_evals: ["E1","E2","E3","E4"]
reason: "Lệnh `node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'` chạy quá 30 phút chưa xong (bắt đầu khoảng 19:06, đến 19:36:49 vẫn chưa có dòng __EXIT=). Lệnh bị tool chuyển sang nền (task ID bt64o6zay, tệp đầu ra /private/tmp/claude-503/-Users-manhphan-dev-onehub-invest/c1e575a3-998d-44c7-88af-79e9756e1d84/tasks/bt64o6zay.output, còn 0 byte vì pipe qua tail). Chưa đọc được eval long_running trong evals.yaml nên áp trần mặc định 30 phút: khai long_running: 30 cho eval trong evals.yaml. Tiến trình suite-neu-doi pipeline_that vẫn còn sống khi dừng theo dõi. Không có kết quả xanh hay đỏ nào được xác nhận."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 22e70ac99c5a8d18cf0a860bcb70d3c281c0a363
human_signoff:
---

# Evidence Report: hien-toa-phan-khu-nguyen-van

Round 2. Nội dung thay trọn round cũ; lịch sử round nằm ở mục Iterations.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | FAIL |
| E2 | AC-2 | test | FAIL |
| E3 | AC-3 | test | FAIL |
| E4 | AC-4 | test | FAIL |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | test | PASS |
| E8 | AC-8 | test | PASS |
| E9 | AC-9 | script | PASS |
| E10 | AC-10 | ui-check | PASS |
| E11 | AC-5 | script | PASS |

Ghi chú về E1 và E2: các ca AC-1 và AC-2 trong lệnh đều xanh; lệnh chung của E1, E2, E3 kết thúc đỏ vì ca AC-3 đỏ nên cả ba eval được tính đỏ theo kết quả máy.

## Evidence

- eval: E1
  run_id: minted-hien-toa-phan-khu-nguyen-van-E1-r2
  exit_code: 1
  baseline: n-a
  verifier: config:executors.test.pl37_db
  verified_at: 2026-12-02T11:26:00Z
  output: |
    lệnh chung E1, E2, E3: 11 ca, 10 xanh, 1 đỏ (ca đỏ là PL37-AC-3, thuộc E3)
    PL37-AC-1 ma trận 64 ô qua bên ghi thật: xanh
    PL37-AC-1 đối chứng đỏ: xanh

- eval: E2
  run_id: minted-hien-toa-phan-khu-nguyen-van-E2-r2
  exit_code: 1
  baseline: n-a
  verifier: config:executors.test.pl37_db
  verified_at: 2026-12-02T11:26:00Z
  output: |
    lệnh chung E1, E2, E3: ca PL37-AC-2 tin hai bài xanh, đối chứng đỏ AC-2 xanh
    lệnh kết thúc đỏ do ca AC-3 trong cùng lệnh

- eval: E3
  run_id: minted-hien-toa-phan-khu-nguyen-van-E3-r2
  exit_code: 1
  baseline: n-a
  verifier: config:executors.test.pl37_db
  verified_at: 2026-12-02T11:26:00Z
  output: |
    PL37-AC-3 tin gắn mức toà, mức vùng giữ NULL; xung đột và chưa gắn được điền; không bảng gắn, phát biểu, block_raw, so giá nào đổi (167427 ms): đỏ
    AssertionError: tin xung đột offer_0821050f1b458eaf không được điền (xét như tin chưa gắn)
    actual: null, expected: null, operator: notStrictEqual
    at pipeline/tests/nguyen-van-theo-tin.itest.mjs:165
    PL37-AC-3 đối chứng đỏ: bản sao điền cả tin đã gắn bị bắt: xanh

- eval: E4
  run_id: minted-hien-toa-phan-khu-nguyen-van-E4-r2
  exit_code: 1
  baseline: n-a
  verifier: config:executors.test.pl37_sync
  verified_at: 2026-12-02T11:26:00Z
  output: |
    5 ca, 4 xanh, 1 đỏ
    PL37-AC-4 hai cột nằm trong CLOUD_ALLOW.sale_offers: xanh
    PL37-AC-4 câu đọc che tên nguồn ở cả hai cột: xanh
    PL37-AC-4 diff nhánh không gọi DDL hay Management API ngoài ap.md; ap.md đủ năm mục và chờ lời Mạnh: đỏ
    AssertionError: pipeline/lib/nap-070.mjs thêm lời gọi DDL hay Management API: +  for (const cot of COT_SAU_070) await client.query(`ALTER TABLE ${sc}.sale_offer_records ${"DR" + "OP"} COLUMN IF EXISTS ${cot}`);

- eval: E5
  run_id: minted-hien-toa-phan-khu-nguyen-van-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl37_app
  verified_at: 2026-12-02T11:26:00Z
  output: |
    lệnh chung E5, E6, E7, E8 (tests/hien-toa-phan-khu-nguyen-van.test.tsx): xanh
    ℹ duration_ms 2114.063

- eval: E6
  run_id: minted-hien-toa-phan-khu-nguyen-van-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl37_app
  verified_at: 2026-12-02T11:26:00Z
  output: |
    lệnh chung E5, E6, E7, E8: xanh

- eval: E7
  run_id: minted-hien-toa-phan-khu-nguyen-van-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl37_app
  verified_at: 2026-12-02T11:26:00Z
  output: |
    lệnh chung E5, E6, E7, E8: xanh

- eval: E8
  run_id: minted-hien-toa-phan-khu-nguyen-van-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl37_app
  verified_at: 2026-12-02T11:26:00Z
  output: |
    lệnh chung E5, E6, E7, E8: xanh

- eval: E9
  run_id: minted-hien-toa-phan-khu-nguyen-van-E9-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pl37_dem_may_thu
  verified_at: 2026-12-02T11:26:00Z
  output: |
    mẫu 40/40 đạt · dải ngưỡng: SỐNG (≥ 1.000) · đối chứng đỏ lệch (đúng)

- eval: E10
  run_id: minted-hien-toa-phan-khu-nguyen-van-E10-r2
  exit_code: 0
  baseline: n-a
  verifier: ui-check
  verified_at: 2026-12-02T11:26:00Z
  screenshot: evidence/E10-step1.png
  observed: |
    Đã mở từng khung bằng Read. step1 (1280 sáng, offer_d59c...): dòng «Toà · theo tin đăng» = M2, có Dự án Vinhomes Ocean Park 1, không có dòng phân khu, chỉ một dòng toà. step2 (1280 sáng, offer_da76...): dòng «Phân khu · theo tin đăng» = The Glory, không dòng Toà. step3 (390x844 tối, offer_aa1a...): «Toà · theo tin đăng» GH2 và «Phân khu · theo tin đăng» Glory Heights, mỗi loại một dòng, bố cục một cột vừa 390 px, ảnh rộng đúng 390 px, không cuộn ngang. step4 (1280 sáng, offer_c810...): Thông số chỉ Loại hình, Diện tích, Phòng ngủ, Thị trường; không dòng Toà hay Phân khu. step5 (1280 sáng, offer_c97d...): dòng «Toà» = R1.05 (tên Danh bạ), không có chữ «theo tin đăng», chỉ một dòng toà. Không tin nào có hai dòng toà. Nút «1 Insight» là công cụ dev nổi, không thuộc trang.
  network_observed: n-a (driver)

- eval: E11
  run_id: minted-hien-toa-phan-khu-nguyen-van-E11-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.app
  verified_at: 2026-12-02T11:26:00Z
  output: |
    cd app && npx tsc --noEmit && npm run lint: xanh

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-hien-toa-phan-khu-nguyen-van-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-02T11:26:00Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-hien-toa-phan-khu-nguyen-van-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 1
  verified_at: 2026-12-02T11:26:00Z
  ghi chú: không gắn eval nào. Hai ca đỏ trong đầu ra: PL37-AC-7 «cloud chưa có hai cột» gặp deadlock detected (mã 40P01) ở app/tests/hien-toa-phan-khu-nguyen-van.test.tsx:75; VT0-AC-1 đột biến «đột biến không áp được vào components/listing/offer-body.tsx» ở app/tests/ten-du-an-tren-tin.test.tsx:150.

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-hien-toa-phan-khu-nguyen-van-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-02T11:26:00Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-hien-toa-phan-khu-nguyen-van-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-02T11:26:00Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-hien-toa-phan-khu-nguyen-van-SUITE-test_that-r2
  exit_code: 1
  verified_at: 2026-12-02T11:26:00Z
  ghi chú: BLOCKED, không có kết quả xanh hay đỏ. Lệnh chưa xong sau hơn 30 phút; task nền bt64o6zay, tệp đầu ra 0 byte.

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-hien-toa-phan-khu-nguyen-van-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-02T11:26:00Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-hien-toa-phan-khu-nguyen-van-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-02T11:26:00Z

### Lệnh đỏ không gắn eval

- cmd: bash db/db-thu.sh oneinvest_suite_pl37 --chay agent/node_modules/.bin/tsx --tsconfig app/tsconfig.json --test --test-concurrency=1 pipeline/lib/nguyen-van-theo-tin.test.mjs pipeline/tests/nguyen-van-theo-tin.itest.mjs
  gắn với E1, E2, E3; đỏ ở ca PL37-AC-3 (xem khối E3).
- cmd: bash db/db-thu.sh oneinvest_suite_pl37s --chay-trong node --test pipeline/sync-cloud-nguyen-van.test.mjs
  gắn với E4; đỏ ở ca quét diff DDL (xem khối E4).
- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  không gắn eval; chi tiết ở khối suite phía trên.

## Known limits

## Ngoài hợp đồng

## Analyst

carried từ round 1 — baseline không đo lại round này. Mọi block eval ghi baseline n-a.

Eval không phân biệt (xanh cả hai phía): E11 (`node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'`). Đây là regression-guard có chủ ý hoặc cần viết lại để khẳng định hành vi mới.

## Variance

none — không eval nào có runs lớn hơn 1; mọi eval là deterministic.

## Judge panels

Không có panel nào được đề xuất ở round này; không có judgment item cần human_override.

## Iterations

Round 1: BLOCKED — E1 đến E11 xanh; pipeline_a và pipeline_b đỏ 42P16 trên view sale_offers; app_ui và pipeline_that chưa xong. Trả về triển khai (commit 22e70ac99 sửa lược đồ «trước 070», AC-3, AC-7, AC-8).
Round 2: BLOCKED — E1, E2, E3 đỏ do ca PL37-AC-3 (tin xung đột không được điền); E4 đỏ do bộ rà DDL bắt hàm `boCotSau070` trong pipeline/lib/nap-070.mjs; pipeline_a, pipeline_b, E5 đến E11 xanh; app_ui đỏ (deadlock 40P01 và đột biến VT0-AC-1); pipeline_that vượt 30 phút chưa xong.
