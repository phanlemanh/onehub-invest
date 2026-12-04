---
schema_version: 2
feature_slug: s06-duoi-toi-invest-trong-nhip
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 7bc942d5c7f257209e2fa2053e2f707263fa8b9a
human_signoff: Mạnh 2026-12-04
---

# Evidence Report: s06-duoi-toi-invest-trong-nhip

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
| E9 | AC-9 | script | PASS |
| E11 | AC-10 | script | PASS |
| E12 | AC-9 | test | PASS |

không chạy theo hồ sơ: E10

## Evidence

- eval: E1
  run_id: minted-s06-duoi-toi-invest-trong-nhip-E1-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pl38_nho
  verified_at: 2026-12-04T04:56:35Z
  output: |
    lệnh: bash db/db-thu.sh oneinvest_suite_pl38 --chay-trong node --test --test-concurrency=1 pipeline/tests/transform-chotot-phan-moi.itest.mjs
    ℹ duration_ms 22859.300083

- eval: E2
  run_id: minted-s06-duoi-toi-invest-trong-nhip-E2-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pl38_nho
  verified_at: 2026-12-04T04:56:35Z
  output: |
    lệnh: bash db/db-thu.sh oneinvest_suite_pl38 --chay-trong node --test --test-concurrency=1 pipeline/tests/transform-chotot-phan-moi.itest.mjs
    ℹ duration_ms 22859.300083

- eval: E3
  run_id: minted-s06-duoi-toi-invest-trong-nhip-E3-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pl38_nho
  verified_at: 2026-12-04T04:56:35Z
  output: |
    lệnh: bash db/db-thu.sh oneinvest_suite_pl38 --chay-trong node --test --test-concurrency=1 pipeline/tests/transform-chotot-phan-moi.itest.mjs
    ℹ duration_ms 22859.300083

- eval: E4
  run_id: minted-s06-duoi-toi-invest-trong-nhip-E4-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pl38_nho
  verified_at: 2026-12-04T04:56:35Z
  output: |
    lệnh: bash db/db-thu.sh oneinvest_suite_pl38 --chay-trong node --test --test-concurrency=1 pipeline/tests/transform-chotot-phan-moi.itest.mjs
    ℹ duration_ms 22859.300083

- eval: E5
  run_id: minted-s06-duoi-toi-invest-trong-nhip-E5-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pl38_nho
  verified_at: 2026-12-04T04:56:35Z
  output: |
    lệnh: bash db/db-thu.sh oneinvest_suite_pl38 --chay-trong node --test --test-concurrency=1 pipeline/tests/transform-chotot-phan-moi.itest.mjs
    ℹ duration_ms 22859.300083

- eval: E6
  run_id: minted-s06-duoi-toi-invest-trong-nhip-E6-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pl38_tien_trinh
  verified_at: 2026-12-04T04:56:35Z
  output: |
    lệnh: bash db/db-thu.sh oneinvest_suite_pl38k --chay-trong node --test --test-concurrency=1 pipeline/tests/transform-chotot-khoa.itest.mjs
    ℹ duration_ms 60772.869792

- eval: E7
  run_id: minted-s06-duoi-toi-invest-trong-nhip-E7-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pl38_tien_trinh
  verified_at: 2026-12-04T04:56:35Z
  output: |
    lệnh: bash db/db-thu.sh oneinvest_suite_pl38k --chay-trong node --test --test-concurrency=1 pipeline/tests/transform-chotot-khoa.itest.mjs
    ℹ duration_ms 60772.869792

- eval: E8
  run_id: minted-s06-duoi-toi-invest-trong-nhip-E8-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pl38_that
  verified_at: 2026-12-04T04:56:35Z
  output: |
    lệnh: bash pipeline/scripts/pl38-that.sh
    đạt: so với lượt đầy đủ (377 s): 390 tin, 0 lệch

- eval: E9
  run_id: minted-s06-duoi-toi-invest-trong-nhip-E9-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pl38_day_du
  verified_at: 2026-12-04T04:56:35Z
  output: |
    lệnh: bash db/db-thu.sh oneinvest_suite_pl38d --chay-trong node --test --test-concurrency=1 pipeline/tests/transform-chotot-day-du.itest.mjs pipeline/scripts/gan-sdt-s06.test.mjs
    ℹ duration_ms 11623.371542

- eval: E11
  run_id: minted-s06-duoi-toi-invest-trong-nhip-E11-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pl38_do_test
  verified_at: 2026-12-04T04:56:35Z
  output: |
    lệnh: bash db/db-thu.sh oneinvest_suite_pl38o --chay-trong node --test --test-concurrency=1 pipeline/tests/do-s06-cho-thanh-tin.itest.mjs
    ℹ duration_ms 17281.259291

- eval: E12
  run_id: minted-s06-duoi-toi-invest-trong-nhip-E12-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-04T04:56:35Z
  output: |
    lệnh: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
    ℹ duration_ms 2590453.037542

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-s06-duoi-toi-invest-trong-nhip-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r4
  exit_code: 0
  verified_at: 2026-12-04T04:56:35Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-s06-duoi-toi-invest-trong-nhip-SUITE-lint-r4
  exit_code: 0
  verified_at: 2026-12-04T04:56:35Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-s06-duoi-toi-invest-trong-nhip-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r4
  exit_code: 0
  verified_at: 2026-12-04T04:56:35Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-s06-duoi-toi-invest-trong-nhip-SUITE-test_a-r4
  exit_code: 0
  verified_at: 2026-12-04T04:56:35Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-s06-duoi-toi-invest-trong-nhip-SUITE-test_b-r4
  exit_code: 0
  verified_at: 2026-12-04T04:56:35Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-s06-duoi-toi-invest-trong-nhip-SUITE-test_lint_rules-r4
  exit_code: 0
  verified_at: 2026-12-04T04:56:35Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-s06-duoi-toi-invest-trong-nhip-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r4
  exit_code: 0
  verified_at: 2026-12-04T04:56:35Z

## Suite: đã chạy hay bị bỏ qua

Mã thoát 0 ở khối trên là mã của lệnh bọc `suite-neu-doi`; bảng này mới nói suite có chạy thật không.

| Suite | Trạng thái | Số ca |
|---|---|---|
| agent | chạy, đạt | 432: 431 đạt, 1 bỏ qua, 0 đỏ |
| app | chạy, đạt (tsc và lint: 0 lỗi, 5 cảnh báo) | không đếm ca |
| app_ui | chạy, đạt | 1400: 1386 đạt, 14 bỏ qua, 0 đỏ |
| pipeline_a | chạy, đạt | 495: 474 đạt, 21 bỏ qua, 0 đỏ |
| pipeline_b | chạy, đạt | 919: 917 đạt, 2 bỏ qua, 0 đỏ |
| pipeline_that | chạy, đạt (cũng là E12) | 37: 37 đạt, 0 đỏ; 1 tệp chỉ máy thu không nạp trên M5 |
| ui_lint_rules | BỎ QUA: nhánh không đổi tệp trong vùng của suite | không có |
| portal_static | BỎ QUA: nhánh không đổi tệp trong vùng của suite | không có |

Eval: E1–E5 chung một lệnh (21 ca, 21 đạt); E6–E7 chung một lệnh (18 ca, 18 đạt); E9 56 ca, 56 đạt; E11 48 ca, 48 đạt.
E8 trên bản chép DB máy thu ở M5: 390 tin chờ thật, một lượt 5,5 giây (trần 60), hết tin chờ, tin ngoài tập giữ nguyên trừ cột số,
so với lượt đầy đủ (377 giây): 390 tin, 0 lệch.

## Giờ chạy thật và cách chạy

Máy chấm: M5. Người chấm: M5.chấm-1 gọi Workflow `wf_32efac62-f0f`, 19 tác tử, 0 lỗi, từ 04:57Z tới khoảng 06:05Z ngày 04/12.
Các dòng `verified_at: 2026-12-04T04:56:35Z` là giờ dựng đề bài, không phải giờ chạy. Tải máy ngay trước khi gọi: 4,24.
Vòng này là vòng Mạnh cho thêm, vượt trần 3 (lời Mạnh qua GS khoảng 05:00Z ngày 04/12).
Vòng 3 (ở `4b2326894`, REJECT vì lệnh E1–E5 đỏ) không được ghi vào hồ sơ, nên bộ dựng đề tự đếm là vòng 3; số vòng được khai tay là 4.
Chạy lại trọn, không mang kết quả cũ (`--no-carry`). Mốc so sánh đặt tay là `040ac57c1` (gốc chung với origin/main), vì nhánh main trên M5 chậm.
Đề bài gửi workflow bỏ hai bản chụp cây (thuocChup, cayChup); bản đủ ở `s4-args-r4.json`.

## Known limits

Không mục nào được thêm ở vòng này.

## Ngoài hợp đồng

Hai mục, đều đề xuất ghi Known limits, người quyết: xem `review-findings.md`.
Một: dòng «khoá chép không trùng khoá có sẵn» trong E8 luôn đạt nên không đo gì (mức thấp).
Hai: bài kiểm của lệnh đo độ trễ dùng tệp thu viết tay, không sinh từ bộ ghi thật (mức vừa).

## Analyst

carried tu round 2 — baseline khong do lai round nay

none — khong co eval nao duoc xac dinh la khong-phan-biet; cac lenh suite xanh-ca-hai-phia la regression-guard binh thuong.

## Variance

none — moi eval chay mot lan, deterministic, khong co pass_rate hon hop.

## Iterations

Round 4: tat ca eval chay (E10 khong chay theo ho so) deu dat; verdict PASS. Lich su round truoc nam trong run-log.jsonl.
