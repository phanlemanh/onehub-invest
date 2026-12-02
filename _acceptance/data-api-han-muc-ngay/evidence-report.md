---
schema_version: 2
feature_slug: data-api-han-muc-ngay
verdict: REJECT
failed_evals: [E6]
reason:
verified_by: script cham-tuan-tu.mjs chạy lệnh trên M5; phiên M5.MSA đọc kết quả và viết báo cáo; không hội đồng
enforcement_mode: strict
bypass_used: false
verified_commit: cc968485b52ae86fd81e067b9e851f9101c2da31
human_signoff:
---

# Evidence Report: data-api-han-muc-ngay

Vòng 1, trên M5, 2026-12-02T11:58:54.940Z → 2026-12-02T13:46:52.677Z (giờ trong ket-qua.json). `verified_at` = giờ bắt đầu + thời lượng do script đo.
Báo cáo viết lúc 2026-12-02T17:17:36Z (đồng hồ máy). Người viết báo cáo cũng là người viết mã. Phần soát mã do một tác tử con đọc.
Lúc chấm, hợp đồng còn ở `approved`, chưa chuyển `implemented` như quy trình đòi.

11/12 lệnh mã 0. E6 (`pb15_all`) đỏ 7/69 ca: PB4-AC-1..4, DRL-PB6, PB20-AC-1, PB20-AC-2. Thông điệp của cả bảy đều nêu thiếu dữ liệu («không có tin để cấy», «không có toà nào có căn», «tập rỗng»). Lệnh chạy trên cụm rỗng. Nguyên nhân CHƯA được chứng: chưa chạy lại bảy ca trên cụm có dữ liệu.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | script | FAIL |
| E6b | AC-6 | test | PASS |
| E6c | AC-6 | script | PASS |

## Evidence

- eval: E1
  run_id: m5-pb15-r1-20261202T115854Z-09
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb15
  verified_at: 2026-12-02T13:44:33Z
  output: |
    EVAL:pb15: mã 0 sau 11.6 s; nhật ký 09-executors_test_pb15.log

- eval: E2
  run_id: m5-pb15-r1-20261202T115854Z-09
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb15
  verified_at: 2026-12-02T13:44:33Z
  output: |
    EVAL:pb15: mã 0 sau 11.6 s; nhật ký 09-executors_test_pb15.log

- eval: E3
  run_id: m5-pb15-r1-20261202T115854Z-09
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb15
  verified_at: 2026-12-02T13:44:33Z
  output: |
    EVAL:pb15: mã 0 sau 11.6 s; nhật ký 09-executors_test_pb15.log

- eval: E4
  run_id: m5-pb15-r1-20261202T115854Z-09
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb15
  verified_at: 2026-12-02T13:44:33Z
  output: |
    EVAL:pb15: mã 0 sau 11.6 s; nhật ký 09-executors_test_pb15.log

- eval: E5
  run_id: m5-pb15-r1-20261202T115854Z-09
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pb15
  verified_at: 2026-12-02T13:44:33Z
  output: |
    EVAL:pb15: mã 0 sau 11.6 s; nhật ký 09-executors_test_pb15.log

- eval: E6
  run_id: m5-pb15-r1-20261202T115854Z-10
  exit_code: 1
  baseline: n-a
  verifier: config:executors.script.pb15_all
  verified_at: 2026-12-02T13:45:38Z
  output: |
    EVAL:pb15_all: mã 1 sau 64.8 s; nhật ký 10-executors_script_pb15_all.log

- eval: E6b
  run_id: m5-pb15-r1-20261202T115854Z-11
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.data_api
  verified_at: 2026-12-02T13:45:39Z
  output: |
    EVAL:data_api: mã 0 sau 0.8 s; nhật ký 11-executors_test_data_api.log

- eval: E6c
  run_id: m5-pb15-r1-20261202T115854Z-12
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.pb15_pha
  verified_at: 2026-12-02T13:46:52Z
  output: |
    EVAL:pb15_pha: mã 0 sau 73.3 s; nhật ký 12-executors_script_pb15_pha.log

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: m5-pb15-r1-20261202T115854Z-01
  exit_code: 0
  verified_at: 2026-12-02T12:08:16Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: m5-pb15-r1-20261202T115854Z-02
  exit_code: 0
  verified_at: 2026-12-02T12:10:41Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: m5-pb15-r1-20261202T115854Z-03
  exit_code: 0
  verified_at: 2026-12-02T12:21:12Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: m5-pb15-r1-20261202T115854Z-04
  exit_code: 0
  verified_at: 2026-12-02T12:27:50Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: m5-pb15-r1-20261202T115854Z-05
  exit_code: 0
  verified_at: 2026-12-02T12:30:11Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: m5-pb15-r1-20261202T115854Z-06
  exit_code: 0
  verified_at: 2026-12-02T13:37:20Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: m5-pb15-r1-20261202T115854Z-07
  exit_code: 0
  verified_at: 2026-12-02T13:44:21Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: m5-pb15-r1-20261202T115854Z-08
  exit_code: 0
  verified_at: 2026-12-02T13:44:22Z

## Known limits

- Ô `bo-khoa-khach` của pha cấy thêm `pg_sleep(0.05)`, đo đột biến mạnh hơn lời hứa của AC-3 (medium, tác tử soát).
- Nguyên nhân bảy ca đỏ chưa chứng.

## Ngoài hợp đồng

- (medium) Mỗi lời gọi giữ một kết nối pool khi chờ khoá; pool 5, không hạn chờ: một khách gọi dồn làm khách khác chờ.
- (low) CORS không khai `exposeHeaders`; lời gọi 404 và 410 bằng khoá có thoả thuận vẫn bị đếm.

## Analyst

Baseline không đo ở lượt này.

## Variance

none — không eval nhiều lượt.

## Iterations

Round 1: REJECT. E6 đỏ 7/69 ca; nguyên nhân đang chứng.
