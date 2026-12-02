---
schema_version: 2
feature_slug: ops-khach-api
verdict: REJECT
failed_evals: []
reason:
verified_by: script cham-tuan-tu.mjs chạy lệnh trên M5; phiên M5.MSA đọc kết quả và viết báo cáo; không hội đồng
enforcement_mode: strict
bypass_used: false
verified_commit: d39acac0fcb34426dee0fca63a61906451824bc2
human_signoff:
---

# Evidence Report: ops-khach-api

Vòng 1, trên M5, 2026-12-02T13:46:52.736Z → 2026-12-02T17:10:10.295Z (giờ trong ket-qua.json). `verified_at` = giờ bắt đầu + thời lượng do script đo.
Báo cáo viết lúc 2026-12-02T17:17:36Z (đồng hồ máy). Người viết báo cáo cũng là người viết mã. Phần soát mã do một tác tử con đọc.
Lúc chấm, hợp đồng còn ở `approved`, chưa chuyển `implemented` như quy trình đòi.

11/13 lệnh mã 0. Suite `app_ui` đỏ 11/1357 ca: bảy ca PB16 (DB bản chép không có bảng 141), ON12-AC-1 hai ca (tệp mới chưa kê), QV-AC-8b (test ghim 15 hành động, nay 23 vì hàng này thêm 8), VT-AC-8 (hai route mới chưa khai trong bảng kiểm kê). Eval E9d (`pb16_pha`) không xong: quá trần 120′ ở ô xoay-hai-giao-dich; bảy ô mới có kết quả ba ô. E8 (ui-check) chưa chạy.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | test | PASS |
| E8 | AC-8 | ui-check | không chạy ở lượt này |
| E9 | AC-9 | test | PASS |
| E9b | AC-9 | script | PASS |
| E9c | AC-9 | test | PASS |
| E9d | AC-9 | script | KHÔNG XONG (quá trần 120′) |

## Evidence

- eval: E1
  run_id: m5-pb16-r1-20261202T134652Z-09
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb16
  verified_at: 2026-12-02T15:09:57Z
  output: |
    EVAL:pb16: mã 0 sau 8.6 s; nhật ký 09-executors_test_pb16.log

- eval: E2
  run_id: m5-pb16-r1-20261202T134652Z-09
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb16
  verified_at: 2026-12-02T15:09:57Z
  output: |
    EVAL:pb16: mã 0 sau 8.6 s; nhật ký 09-executors_test_pb16.log

- eval: E3
  run_id: m5-pb16-r1-20261202T134652Z-09
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb16
  verified_at: 2026-12-02T15:09:57Z
  output: |
    EVAL:pb16: mã 0 sau 8.6 s; nhật ký 09-executors_test_pb16.log

- eval: E4
  run_id: m5-pb16-r1-20261202T134652Z-09
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb16
  verified_at: 2026-12-02T15:09:57Z
  output: |
    EVAL:pb16: mã 0 sau 8.6 s; nhật ký 09-executors_test_pb16.log

- eval: E5
  run_id: m5-pb16-r1-20261202T134652Z-09
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb16
  verified_at: 2026-12-02T15:09:57Z
  output: |
    EVAL:pb16: mã 0 sau 8.6 s; nhật ký 09-executors_test_pb16.log

- eval: E6
  run_id: m5-pb16-r1-20261202T134652Z-09
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb16
  verified_at: 2026-12-02T15:09:57Z
  output: |
    EVAL:pb16: mã 0 sau 8.6 s; nhật ký 09-executors_test_pb16.log

- eval: E7
  run_id: m5-pb16-r1-20261202T134652Z-09
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb16
  verified_at: 2026-12-02T15:09:57Z
  output: |
    EVAL:pb16: mã 0 sau 8.6 s; nhật ký 09-executors_test_pb16.log

- eval: E9
  run_id: m5-pb16-r1-20261202T134652Z-10
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ui_lint_rules
  verified_at: 2026-12-02T15:09:57Z
  output: |
    EVAL:ui_lint_rules: mã 0 sau 0.3 s; nhật ký 10-executors_test_ui_lint_rules.log

- eval: E9b
  run_id: m5-pb16-r1-20261202T134652Z-11
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb16_be_mat
  verified_at: 2026-12-02T15:09:57Z
  output: |
    EVAL:pb16_be_mat: mã 0 sau 0.1 s; nhật ký 11-executors_script_pb16_be_mat.log

- eval: E9c
  run_id: m5-pb16-r1-20261202T134652Z-12
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.app
  verified_at: 2026-12-02T15:10:10Z
  output: |
    EVAL:app: mã 0 sau 12.5 s; nhật ký 12-executors_test_app.log

- eval: E9d
  run_id: m5-pb16-r1-20261202T134652Z-13
  exit_code: 143
  baseline: n-a
  verifier: config:executors.script.pb16_pha
  verified_at: 2026-12-02T17:10:10Z
  output: |
    EVAL:pb16_pha: mã 143 sau 7200.1 s; nhật ký 13-executors_script_pb16_pha.log

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: m5-pb16-r1-20261202T134652Z-01
  exit_code: 0
  verified_at: 2026-12-02T13:53:13Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: m5-pb16-r1-20261202T134652Z-02
  exit_code: 0
  verified_at: 2026-12-02T13:53:37Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: m5-pb16-r1-20261202T134652Z-03
  exit_code: 1
  verified_at: 2026-12-02T14:03:43Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: m5-pb16-r1-20261202T134652Z-04
  exit_code: 0
  verified_at: 2026-12-02T14:11:20Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: m5-pb16-r1-20261202T134652Z-05
  exit_code: 0
  verified_at: 2026-12-02T14:13:45Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: m5-pb16-r1-20261202T134652Z-06
  exit_code: 0
  verified_at: 2026-12-02T15:09:47Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: m5-pb16-r1-20261202T134652Z-07
  exit_code: 0
  verified_at: 2026-12-02T15:09:48Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: m5-pb16-r1-20261202T134652Z-08
  exit_code: 0
  verified_at: 2026-12-02T15:09:48Z

## Known limits

- E9d không có kết quả; E8 chưa chạy, chưa có ảnh màn.
- Nguyên nhân treo (mẫu cấy tự khoá) suy từ đọc mã, chưa chứng bằng chạy.
- AC-3 hàng đọc chỉ gọi hàm `coQuyen`, không đi qua cổng của trang (medium, tác tử soát).

## Ngoài hợp đồng

- (low) Mã khách sai khuôn hay hạn mức quá lớn ra 500; hộp «Thêm khách» không xoá form; hộp «Khoá mới» đóng được bằng Esc.

## Analyst

Baseline không đo ở lượt này.

## Variance

none — không eval nhiều lượt.

## Iterations

Round 1: REJECT. Suite app_ui đỏ 11 ca, pha không xong.
