---
schema_version: 2
feature_slug: so-thuc-the
verdict: BLOCKED
failed_evals: ["E7b"]
reason: "Lệnh `node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'` chạy quá 30 phút chưa xong, chưa có dòng kết thúc. Lệnh được chuyển sang nền sau 600 giây (không bị công cụ giết). Không chạy lại để tránh chạy song song. Cần khai long_running: <phút> cho eval app_ui trong evals.yaml nếu cần thời gian dài hơn 30 phút (không tìm thấy khai báo trong _acceptance/so-thuc-the/evals.yaml khi kiểm). Ngoài ra E7b đỏ thật: một ca của pipeline_a hỏng (xem Evidence)."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 500b85798432d9e7cd8fee5c60c12fd9dad140d3
human_signoff:
---

# Evidence Report: so-thuc-the

Round 1. Tóm tắt: 11 eval máy xanh, E7b đỏ (một ca của nửa pipeline_a), E9 là phán đoán chờ người, và lệnh suite `app_ui` bị chặn vì chạy quá 30 phút. Các suite `agent`, `pipeline_that` và ca DC-AC-1 đỏ nhưng không gắn eval nào (xem mục Lệnh suite).

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E5b | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | script | PASS |
| E7b | AC-7 | test | FAIL |
| E8 | AC-8 | script | PASS |
| E8b | AC-8 | script | PASS |
| E9 | AC-9 | judgment | PROPOSED-PASS (chờ người) |
| E10 | AC-10 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-so-thuc-the-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.so_thuc_the
  verified_at: 2026-12-16T02:55:48Z
  output: |
    so-thuc-the: 12 thực thể có định nghĩa máy đọc · 19 quan hệ (2 chỉ kiểm tới bảng) · 0 lệch

- eval: E2
  run_id: minted-so-thuc-the-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.so_thuc_the_test
  verified_at: 2026-12-16T02:55:48Z
  output: |
    ℹ duration_ms 6021.576625
    (chung một lượt chạy kiem.test.mjs với E3, E4, E5, E6)

- eval: E3
  run_id: minted-so-thuc-the-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.so_thuc_the_test
  verified_at: 2026-12-16T02:55:48Z
  output: |
    ℹ duration_ms 6021.576625
    (chung một lượt chạy kiem.test.mjs với E2, E4, E5, E6)

- eval: E4
  run_id: minted-so-thuc-the-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.so_thuc_the_test
  verified_at: 2026-12-16T02:55:48Z
  output: |
    ℹ duration_ms 6021.576625
    (chung một lượt chạy kiem.test.mjs với E2, E3, E5, E6)

- eval: E5
  run_id: minted-so-thuc-the-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.so_thuc_the_test
  verified_at: 2026-12-16T02:55:48Z
  output: |
    ℹ duration_ms 6021.576625
    (chung một lượt chạy kiem.test.mjs với E2, E3, E4, E6)

- eval: E5b
  run_id: minted-so-thuc-the-E5b-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.so_thuc_the_tinh
  verified_at: 2026-12-16T02:55:48Z
  output: |
    so-thuc-the: 12 thực thể có định nghĩa máy đọc · 19 quan hệ (2 chỉ kiểm tới bảng) · 0 lệch · chưa kiểm DB

- eval: E6
  run_id: minted-so-thuc-the-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.so_thuc_the_test
  verified_at: 2026-12-16T02:55:48Z
  output: |
    ℹ duration_ms 6021.576625
    (chung một lượt chạy kiem.test.mjs với E2, E3, E4, E5)

- eval: E7
  run_id: minted-so-thuc-the-E7-r1
  exit_code: 0
  baseline: green
  verifier: config:executors.script.so_thuc_the_chia_nua
  verified_at: 2026-12-16T02:55:48Z
  output: |
    ℹ duration_ms 48.363709

- eval: E7b
  run_id: minted-so-thuc-the-E7b-r1
  exit_code: 1
  baseline: n-a
  verifier: config:executors.suite.pipeline_a
  verified_at: 2026-12-16T02:55:48Z
  output: |
    ℹ tests 716 · suites 47 · pass 693 · fail 1 · skipped 22
    ✖ test at scripts/entrypoint-symlink.test.mjs:134:1 — AC-3 không còn khuôn cũ
      Actual: ['AC-3 còn lối vào khuôn cũ: pipeline/so-thuc-the/kiem-khoi-to-chuc.mjs']
      Expected: []
    Nguyên nhân gần: bộ kiểm lối vào-symlink của kho báo tệp kiem-khoi-to-chuc.mjs còn dùng khuôn canh cũ (so process.argv[1] với import.meta.url). Khớp với finding t5 trong review-findings.md.

- eval: E8
  run_id: minted-so-thuc-the-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.so_thuc_the_context
  verified_at: 2026-12-16T02:55:48Z
  output: |
    kiem-khoi-to-chuc: CONTEXT.md chỉ thêm khối «Tổ chức» (4 dòng thêm, 0 dòng xoá)

- eval: E8b
  run_id: minted-so-thuc-the-E8b-r1
  exit_code: 0
  baseline: green
  verifier: config:executors.script.so_thuc_the_vocab
  verified_at: 2026-12-16T02:55:48Z
  output: |
    ℹ duration_ms 2164.994083

- eval: E10
  run_id: minted-so-thuc-the-E10-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.so_thuc_the_pham_vi
  verified_at: 2026-12-16T02:55:48Z
  output: |
    kiem-khoi-to-chuc: 27 tệp đổi đều trong phạm vi, 0 migration, 0 tệp kiểu hay mã sinh

### Phán đoán (đề xuất, chờ người)

- eval: E9
  judged_by: hội đồng ba góc nhìn (fresh context) — chỉ là đề xuất, chưa có người chốt
  proposal: PASS
  panel:
    - domain-correctness: PASS — Định nghĩa «toà» khớp L4 của bảng luật và ADR-0016 §2/§4 (một công trình; nhà nguyên căn thấp tầng là một toà, UPI không SubId, không trục; khu, dãy, lô không phải toà). Các thực thể còn lại cũng khớp. Lệch nhẹ duy nhất ở mục «tổ chức»: định nghĩa viết «trên toà, phân khu, dự án», trong khi ADR-0016 chỉ nêu `Building.BuilderName`.
    - operational-feasibility: PASS — Toà, tin (Property), căn (UPI SubId), phân khu và dự án (ComplexName, SubdivisionName theo L11), người (Member), ảnh (Media), tổ chức (BuilderName, chưa có khoá riêng) và phát biểu (FieldAssertion) đều khớp ADR-0013 và ADR-0016; không thấy mâu thuẫn.
    - spec-alignment: PASS — Định nghĩa của toà khớp L4 và ADR-0016 §2; phân khu và dự án con khớp L2, ADR-0013 §2 và L11; căn, tin, phát biểu, người, tổ chức, ảnh khớp ADR-0013 và ADR-0016. Không mâu thuẫn với ba tài liệu căn cứ.
  human_override:  # chi nguoi ghi

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-so-thuc-the-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 1
  verified_at: 2026-12-16T02:55:48Z
  note: đỏ, không gắn eval nào. Mẫu lỗi thấy được — ca SL1-AC-12 báo «MOC-069: không có hàm resolve_offer_fields(text[])» (tests/s03-len-cong.test.ts), nghĩa là DB lượt thiếu một hàm mà bộ test agent cần.

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-so-thuc-the-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-16T02:55:48Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: bztg3iw3f
  exit_code: không có (bị chặn — chạy quá 30 phút, chưa có dòng kết thúc, file đầu ra 0 byte)
  verified_at: 2026-12-16T02:55:48Z
  note: không có kết quả đạt hay hỏng nào; xem reason ở frontmatter.

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-so-thuc-the-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-16T02:55:48Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-so-thuc-the-SUITE-test_that-r1
  exit_code: 1
  verified_at: 2026-12-16T02:55:48Z
  note: đỏ, không gắn eval nào. Mẫu lỗi thấy được — ca SLT-DC-10 (transform-zalo-loai-tin-doi-chieu.test.mjs) báo bảng public.sale_offers không tồn tại khi đổi tên thành sale_offer_records trên DB lượt.

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-so-thuc-the-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-16T02:55:48Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-so-thuc-the-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-16T02:55:48Z
  note: bộ chạy tự bỏ qua vì không đổi tệp thuộc vùng cổng (14 tệp đổi ngoài vùng).

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-so-thuc-the-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 1
  verified_at: 2026-12-16T02:55:48Z
  note: đỏ, không gắn eval nào. Ca DC-AC-1 «thời gian thật» báo bảng stg_zalo_posts không tồn tại trên DB lượt.

## Known limits

## Ngoài hợp đồng

## Analyst

Eval không phân biệt (xanh trên cả nhánh lẫn baseline, chứng minh harness hơn là tính năng; cần viết lại để assert hành vi mới hoặc xác nhận là regression-guard có chủ ý):
- node --test pipeline/scripts/chia-nua.test.mjs: E7
- node --test pipeline/scripts/vocab.test.mjs: E8b

Baseline không đo:
- bash db/db-thu.sh oneinvest_suite_so_thuc_the --chay-trong node pipeline/so-thuc-the/kiem.mjs: bo qua baseline: tep pipeline/so-thuc-the/kiem.mjs co o cay dang kiem nhung chua co o merge-base 143168fb4e0cf91aa01f0ede0253522d30a10fff — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_so_thuc_the --chay-trong node --test --test-concurrency=1 pipeline/so-thuc-the/kiem.test.mjs: bo qua baseline: tep pipeline/so-thuc-the/kiem.test.mjs co o cay dang kiem nhung chua co o merge-base 143168fb4e0cf91aa01f0ede0253522d30a10fff — eval moi, chay tren code cu khong phan biet gi
- node pipeline/so-thuc-the/kiem.mjs --chi-tinh: bo qua baseline: tep pipeline/so-thuc-the/kiem.mjs co o cay dang kiem nhung chua co o merge-base 143168fb4e0cf91aa01f0ede0253522d30a10fff — eval moi, chay tren code cu khong phan biet gi
- node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a': baseline vuot tran 180 giay/lenh — da dung ca cay tien trinh; BLOCKED ha tang, khong phai ket qua cua code cu
- node pipeline/so-thuc-the/kiem-khoi-to-chuc.mjs --context: bo qua baseline: tep pipeline/so-thuc-the/kiem-khoi-to-chuc.mjs co o cay dang kiem nhung chua co o merge-base 143168fb4e0cf91aa01f0ede0253522d30a10fff — eval moi, chay tren code cu khong phan biet gi
- node pipeline/so-thuc-the/kiem-khoi-to-chuc.mjs --pham-vi: bo qua baseline: tep pipeline/so-thuc-the/kiem-khoi-to-chuc.mjs co o cay dang kiem nhung chua co o merge-base 143168fb4e0cf91aa01f0ede0253522d30a10fff — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform (mọi eval chạy một lần, deterministic)

## Iterations

Round 1: E7b đỏ (ca AC-3 của entrypoint-symlink.test.mjs báo kiem-khoi-to-chuc.mjs còn lối vào khuôn cũ); lệnh suite app_ui bị chặn vì chạy quá 30 phút; các suite agent, pipeline_that và DC-AC-1 đỏ nhưng không gắn eval nào (nhiều khả năng do DB lượt thiếu bảng hay hàm). Trả về cho người quyết: sửa khuôn canh lối vào, khai long_running cho app_ui, rồi chạy lại.
