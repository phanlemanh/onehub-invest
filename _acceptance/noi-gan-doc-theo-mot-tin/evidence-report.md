---
schema_version: 2
feature_slug: noi-gan-doc-theo-mot-tin
verdict: REJECT
failed_evals: ["E6"]
reason: "E6 (AC-6) đỏ theo phán GS 05/12: lượt chung cuộc có dòng tiến độ, sau 18.000/178.784 lời gọi (10%) mất 566 s, ước tổng khoảng 94 phút, quá ngưỡng dừng sớm 60 phút và trần 45 phút của AC-6, nên vòng 2 trả P3 bảng hoá registry_buildings đúng như hợp đồng. E1, E2, E3, E12 và E13 BLOCKED vì ca NG1-AC-3/chieu-do treo vô hạn: kết nối A giữ khoá TRUNCATE và chỉ COMMIT sau khi kết nối B đọc xong, còn B chờ chính khoá đó (chẩn đoán tay trên M5); không phải do thiếu long_running."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: bca581a8dcdb3261956f45c376be414a7a32515a
human_signoff:
---

# Evidence Report: noi-gan-doc-theo-mot-tin

Round 2. Nội dung thay trọn round cũ; lịch sử round nằm ở mục Iterations.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | BLOCKED |
| E2 | AC-2 | script | BLOCKED |
| E3 | AC-3 | script | BLOCKED |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | FAIL |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | script | PASS |
| E9 | AC-8 | script | PASS |
| E10 | AC-8 | script | PASS |
| E11 | AC-8 | test | PASS |
| E12 | AC-9 | script | BLOCKED |
| E13 | AC-10 | script | BLOCKED |
| E14 | AC-11 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-noi-gan-doc-theo-mot-tin-E1-r2
  verifier: config:executors.script.ng1_bang
  baseline: n-a
  status: BLOCKED, lệnh còn chạy nền quá 30 phút, chưa có mã thoát
  output: |
    (chưa có đầu ra: lệnh vẫn đang chạy nền quá 30 phút; tệp <tệp nền của lượt kit> trống khi kiểm lần cuối)

- eval: E2
  run_id: minted-noi-gan-doc-theo-mot-tin-E2-r2
  verifier: config:executors.script.ng1_bang
  baseline: n-a
  status: BLOCKED, cùng lệnh với E1
  output: |
    (chưa có đầu ra, xem E1)

- eval: E3
  run_id: minted-noi-gan-doc-theo-mot-tin-E3-r2
  verifier: config:executors.script.ng1_bang
  baseline: n-a
  status: BLOCKED, cùng lệnh với E1
  output: |
    (chưa có đầu ra, xem E1)

- eval: E4
  run_id: minted-noi-gan-doc-theo-mot-tin-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ng1_lam_tuoi
  verified_at: 2026-12-05T09:59:08Z
  output: |
    ℹ duration_ms 126548.97275
    __EXIT=0

- eval: E5
  run_id: minted-noi-gan-doc-theo-mot-tin-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ng1_may_thu
  verified_at: 2026-12-05T09:59:08Z
  output: |
    may-thu: mot-tin đạt
    __EXIT=0

- eval: E6
  run_id: tay-r2-E6c-20261205T110411Z
  exit_code: 143
  baseline: n-a
  verifier: config:executors.script.ng1_ca_tap
  verified_at: 2026-12-05T11:15:17Z
  status: FAIL, dừng sớm theo phán GS ở mốc 10% vì ước tổng quá 60 phút (chạy tay trên M5, ngoài lượt kit)
  output: |
    may-thu: nguồn chép oneinvest_may_thu (từ vai-may) → oneinvest_suite_ng1c
    may-thu: áp migration (gồm làm tươi lần đầu) trên oneinvest_suite_ng1c: 14.3 s
    may-thu ca-tap: bắt đầu 178784 tin trên oneinvest_suite_ng1c
    may-thu ca-tap tiến độ: 2000/178784 lời gọi · 48 s · p50 37.4 · p95 47.5 · max 102.6 ms · hết giờ 0
    may-thu ca-tap tiến độ: 4000/178784 lời gọi · 92 s · p50 36.3 · p95 45.4 · max 102.6 ms · hết giờ 0
    may-thu ca-tap tiến độ: 6000/178784 lời gọi · 133 s · p50 35.6 · p95 44.1 · max 102.6 ms · hết giờ 0
    may-thu ca-tap tiến độ: 8000/178784 lời gọi · 180 s · p50 35.7 · p95 46.8 · max 128.0 ms · hết giờ 0
    may-thu ca-tap tiến độ: 10000/178784 lời gọi · 251 s · p50 35.9 · p95 64.3 · max 128.0 ms · hết giờ 0
    may-thu ca-tap tiến độ: 12000/178784 lời gọi · 308 s · p50 35.9 · p95 63.7 · max 128.0 ms · hết giờ 0
    may-thu ca-tap tiến độ: 14000/178784 lời gọi · 364 s · p50 36.1 · p95 63.1 · max 128.0 ms · hết giờ 0
    may-thu ca-tap tiến độ: 16000/178784 lời gọi · 425 s · p50 36.1 · p95 63.7 · max 160.0 ms · hết giờ 0
    may-thu ca-tap tiến độ: 18000/178784 lời gọi · 566 s · p50 36.3 · p95 76.4 · max 576.3 ms · hết giờ 0
    may-thu ca-tap dở (nhận SIGTERM): 18140/178784 lời gọi · 580 s · p50 36.3 · p95 81.3 · max 576.3 ms · hết giờ 0

- eval: E7
  run_id: minted-noi-gan-doc-theo-mot-tin-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ng1_khong_doi
  verified_at: 2026-12-05T09:59:08Z
  output: |
    ok   không đổi câu đọc app, 148, catchup cloud, sync-cloud
    __EXIT=0

- eval: E8
  run_id: minted-noi-gan-doc-theo-mot-tin-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.vt1_view
  verified_at: 2026-12-05T09:59:08Z
  output: |
    ℹ duration_ms 235246.203417
    __EXIT=0

- eval: E9
  run_id: minted-noi-gan-doc-theo-mot-tin-E9-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.vt1_ddl
  verified_at: 2026-12-05T09:59:08Z
  output: |
    ℹ duration_ms 23405.6285
    __EXIT=0

- eval: E10
  run_id: minted-noi-gan-doc-theo-mot-tin-E10-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.vt1_sync
  verified_at: 2026-12-05T09:59:08Z
  output: |
    ℹ duration_ms 22950.866167
    __EXIT=0

- eval: E11
  run_id: minted-noi-gan-doc-theo-mot-tin-E11-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.pl37_db
  verified_at: 2026-12-05T09:59:08Z
  output: |
    ℹ duration_ms 248684.94
    __EXIT=0

- eval: E12
  run_id: minted-noi-gan-doc-theo-mot-tin-E12-r2
  verifier: config:executors.script.ng1_bang
  baseline: n-a
  status: BLOCKED, cùng lệnh với E1
  output: |
    (chưa có đầu ra, xem E1)

- eval: E13
  run_id: minted-noi-gan-doc-theo-mot-tin-E13-r2
  verifier: config:executors.script.ng1_test_cay_gan
  baseline: n-a
  status: BLOCKED, lệnh chạy nền quá 30 phút (task botlh4w9e), E13 chưa khai long_running
  output: |
    (chưa có: lệnh vẫn đang chạy nền sau 30 phút, chưa in dòng kết thúc; tệp <tệp nền của lượt kit>)

- eval: E14
  run_id: minted-noi-gan-doc-theo-mot-tin-E14-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ng1_dung_db
  verified_at: 2026-12-05T09:59:08Z
  output: |
    dung-db: ba ca đạt
    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-noi-gan-doc-theo-mot-tin-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-05T09:59:08Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-noi-gan-doc-theo-mot-tin-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-05T09:59:08Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-noi-gan-doc-theo-mot-tin-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-05T09:59:08Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-noi-gan-doc-theo-mot-tin-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-05T09:59:08Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-noi-gan-doc-theo-mot-tin-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-05T09:59:08Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-noi-gan-doc-theo-mot-tin-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-05T09:59:08Z

## Bàn đo trên M5

- Chấm trên M5 ở mã bca581a8dcdb3261956f45c376be414a7a32515a, lượt kit `wf_94f24231-3aa` (vòng 2, --no-carry), mở 09:59Z ngày 05/12 lúc tải khoảng 8; diffBase là điểm tách khỏi main 1d0c61b07. Lượt kit trước đó ở c30b9b20 bị dừng sau vài phút khi P3 đẩy bca581a8 (chỉ đổi probe may-thu.sh và ap.md), không để lại DB.
- Lượt kit chạy 13 eval và 6 suite nhẹ; E6, app_ui và pipeline_that tách khỏi lượt kit theo luật tải của GS (E6 phải chạy riêng lúc máy yên).
- E1, E2, E3, E12, E13: chạy tay lại lệnh ng1_bang lúc 10:32Z (tải 3,2) thì các ca AC-1, AC-2 (cả chiều đỏ) và AC-3 xanh; ca NG1-AC-3/chieu-do đứng 24 phút với kết nối A «idle in transaction» sau pg_sleep(3) và kết nối B chờ khoá relation ở SELECT count(*) FROM offer_registry_link; đã dừng tay, DB lượt tự xoá. E13 kéo chính tệp itest này vào diện (7 tệp) nên treo theo.
- E6 lượt 1 ở 49b3e9f5 (08:18Z): chạm trần 50 phút, không in số (probe cũ chưa có dòng tiến độ), tải trước 5,77 và GS đo giữa chừng 17,5; dòng eval-tay tay-r2-E6-20261205T081827Z.
- E6 lượt chung cuộc ở bca581a8 (11:04Z, GS đã giữ cửa sổ, làn DA14 đã xong): tải trước 2,86 / 3,88 / 4,58, tải sau 24,20 / 14,50 / 9,24 (việc nặng khác chen vào sau khoảng 6 phút). Ngay ở 6.000 lời gọi đầu lúc máy còn yên, ước tổng đã 66 phút; tới 10% (18.000 lời gọi, 566 s) ước 94 phút. p50 36,3 ms, p95 76,4 ms, max 576,3 ms, 0 ca hết giờ: mỗi lời gọi nhanh, nhưng tổng số tin (178.784) làm trần 45 phút không đạt.
- app_ui và pipeline_that chưa chạy ở vòng này vì vòng trả P3; chạy ở vòng sau trên DB lượt chép từ oneinvest_may_thu (GS 08:59Z).

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round 1 — baseline khong do lai round nay. Field baseline cua moi eval ghi n-a (round nay khong do).

Không có eval không-phân-biệt cần liệt kê. Các lệnh suite xanh cả hai phía là regression-guard bình thường.

## Variance

none — không eval nào chạy nhiều lần (mọi eval runs: 1, xác định).

## Iterations

Round 1: lịch sử xem hồ sơ round trước.
Round 2: E1, E2, E3, E12 và E13 bị BLOCKED vì lệnh chạy nền quá 30 phút, chưa khai long_running, chưa có mã thoát; các eval còn lại và sáu lệnh suite đạt. Cần khai long_running rồi chạy lại.
