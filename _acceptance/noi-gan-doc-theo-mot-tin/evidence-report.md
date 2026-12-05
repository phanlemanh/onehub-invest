---
schema_version: 2
feature_slug: noi-gan-doc-theo-mot-tin
verdict: BLOCKED
failed_evals: ["E1","E2","E3","E12","E13"]
reason: "E6 (bash _acceptance/noi-gan-doc-theo-mot-tin/probes/may-thu.sh ca-tap) vượt thời lượng khai (long_running) — lệnh chờ trả __QUA_HAN, chưa có dòng kết thúc; cần chạy lại với timeout dài hơn của tool, không phải lỗi mã. Ngoài ra E1, E2, E3, E12 (chung một lệnh) và E13 có kết quả đỏ, xem Evidence."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 10516efa078d5f09e1c364fbe1ab78c81e58d2fa
human_signoff:
---

# Evidence Report: noi-gan-doc-theo-mot-tin

Round 1. Bảng gắn tin `offer_registry_link` chuyển từ view sang bảng làm tươi.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | FAIL |
| E2 | AC-2 | script | FAIL |
| E3 | AC-3 | script | FAIL |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | BLOCKED |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | script | PASS |
| E9 | AC-8 | script | PASS |
| E10 | AC-8 | script | PASS |
| E11 | AC-8 | test | PASS |
| E12 | AC-9 | script | FAIL |
| E13 | AC-10 | script | FAIL |
| E14 | AC-11 | script | PASS |

## Evidence

Lệnh `bash db/db-thu.sh oneinvest_suite_ng1 --chay node --test --test-concurrency=1 pipeline/tests/gan-tin-bang-tinh-san.itest.mjs` phủ bốn eval E1, E2, E3, E12. Kết quả: 8 ca, 7 đạt, 1 đỏ. Ca đỏ là NG1-AC-3/chieu-do (hàm dùng TRUNCATE thì đọc bị chặn): lỗi trùng khoá `field_assertions_live_uq` khi `capDoiDauVao` cấy lại phát biểu `S03:ng1-dong-thoi / project_node_id / e1_rule / ng1-du-an`. Ca NG1-AC-9 (tờ áp đủ năm mục; lùi về view 148 rồi áp lại) đạt. Lệnh có một mã thoát chung nên máy gán đỏ cho cả bốn eval; ca đỏ duy nhất thuộc AC-3.

- eval: E1
  run_id: minted-noi-gan-doc-theo-mot-tin-E1-r1
  exit_code: 1
  baseline: n-a
  verifier: config:executors.script.ng1_bang
  verified_at: 2026-12-05T06:48:59Z
  output: |
    8 ca, 7 đạt, 1 đỏ (NG1-AC-3/chieu-do, trùng khoá field_assertions_live_uq).
    Eval gắn chung lệnh với E2, E3, E12 nên bị gán đỏ theo lệnh.

- eval: E2
  run_id: minted-noi-gan-doc-theo-mot-tin-E2-r1
  exit_code: 1
  baseline: n-a
  verifier: config:executors.script.ng1_bang
  verified_at: 2026-12-05T06:48:59Z
  output: |
    Cùng lệnh với E1; ca đỏ duy nhất nằm ở NG1-AC-3, không ở ca NG1-AC-2.

- eval: E3
  run_id: minted-noi-gan-doc-theo-mot-tin-E3-r1
  exit_code: 1
  baseline: n-a
  verifier: config:executors.script.ng1_bang
  verified_at: 2026-12-05T06:48:59Z
  output: |
    NG1-AC-3/chieu-do đỏ: duplicate key value violates unique constraint "field_assertions_live_uq"
    tại capDoiDauVao (gan-tin-bang-tinh-san.itest.mjs:184), gọi từ dòng 209.

- eval: E4
  run_id: minted-noi-gan-doc-theo-mot-tin-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ng1_lam_tuoi
  verified_at: 2026-12-05T06:48:59Z
  output: |
    pipeline/lam-tuoi-gan-tin.test.mjs đạt (duration_ms 179430).

- eval: E5
  run_id: r1-l3-1-20261205064859
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ng1_may_thu
  verified_at: 2026-12-05T06:48:59Z
  output: |
    may-thu: mot-tin đạt

- eval: E6
  run_id: bm8xhddjo
  exit_code: 1
  baseline: n-a
  verifier: config:executors.script.ng1_ca_tap
  verified_at: 2026-12-05T06:48:59Z
  output: |
    may-thu: áp migration (gồm làm tươi lần đầu) trên oneinvest_suite_ng1c: 26.7 s
    Tiến trình ca tập bị dừng (Terminated) khi vượt thời lượng khai; lệnh trả __QUA_HAN, chưa có dòng kết thúc.
    Trạng thái BLOCKED, không phải kết luận về mã: cần chạy lại với timeout dài hơn.

- eval: E7
  run_id: minted-noi-gan-doc-theo-mot-tin-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ng1_khong_doi
  verified_at: 2026-12-05T06:48:59Z
  output: |
    ok   không đổi câu đọc app, 148, catchup cloud, sync-cloud

- eval: E8
  run_id: minted-noi-gan-doc-theo-mot-tin-E8-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.script.vt1_view
  verified_at: 2026-12-05T06:48:59Z
  output: |
    pipeline/tests/gan-tin-len-cloud.itest.mjs đạt (duration_ms 318510).

- eval: E9
  run_id: minted-noi-gan-doc-theo-mot-tin-E9-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.script.vt1_ddl
  verified_at: 2026-12-05T06:48:59Z
  output: |
    pipeline/tests/gan-tin-ddl.itest.mjs đạt (duration_ms 27792).

- eval: E10
  run_id: minted-noi-gan-doc-theo-mot-tin-E10-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.script.vt1_sync
  verified_at: 2026-12-05T06:48:59Z
  output: |
    pipeline/sync-cloud-gan-tin.test.mjs đạt (duration_ms 33800).

- eval: E11
  run_id: minted-noi-gan-doc-theo-mot-tin-E11-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.test.pl37_db
  verified_at: 2026-12-05T06:48:59Z
  output: |
    nguyen-van-theo-tin (unit + itest) đạt (duration_ms 344774).

- eval: E12
  run_id: minted-noi-gan-doc-theo-mot-tin-E12-r1
  exit_code: 1
  baseline: n-a
  verifier: config:executors.script.ng1_bang
  verified_at: 2026-12-05T06:48:59Z
  output: |
    Cùng lệnh với E1. Ca NG1-AC-9 (tờ áp đủ năm mục; lùi về view 148 rồi áp lại) đạt;
    eval bị gán đỏ theo mã thoát chung của lệnh vì ca NG1-AC-3 đỏ.

- eval: E13
  run_id: minted-noi-gan-doc-theo-mot-tin-E13-r1
  exit_code: 1
  baseline: n-a
  verifier: config:executors.script.ng1_test_cay_gan
  verified_at: 2026-12-05T06:48:59Z
  output: |
    test-cay-gan: 7 tệp trong diện AC-10
    FAIL pipeline/sync-cloud-tang-dan-pg.test.mjs: không gọi làm tươi bảng gắn trước khi đọc

- eval: E14
  run_id: minted-noi-gan-doc-theo-mot-tin-E14-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ng1_dung_db
  verified_at: 2026-12-05T06:48:59Z
  output: |
    dung-db: ba ca đạt

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-noi-gan-doc-theo-mot-tin-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-05T06:48:59Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-noi-gan-doc-theo-mot-tin-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-05T06:48:59Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-noi-gan-doc-theo-mot-tin-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-05T06:48:59Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-noi-gan-doc-theo-mot-tin-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-05T06:48:59Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-noi-gan-doc-theo-mot-tin-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-05T06:48:59Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-noi-gan-doc-theo-mot-tin-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-05T06:48:59Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-noi-gan-doc-theo-mot-tin-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-05T06:48:59Z

## Bàn đo trên M5

- Chấm trên M5 ở mã 10516efa078d5f09e1c364fbe1ab78c81e58d2fa, lượt kit `wf_fa5c6637-580` (vòng 1), mở 06:49Z ngày 05/12, tải lúc mở 6,5 / 8,7 / 11,6, không có app_ui khác; diffBase là điểm tách khỏi main 1d0c61b07.
- E5, E6 chạy trên bản chép dùng một lần của oneinvest_may_thu (nguồn chọn theo vai máy), bản chép tự xoá sau lượt.
- E6 chạy song song với E5 và các lệnh khác của lượt kit trên máy tải cao; tiến trình bị dừng ở trần long_running 50 phút mà chưa in số đo nào, nên không kết luận được AC-6. Cần chạy E6 riêng khi máy yên.
- Suite pipeline_that không nằm trong lượt kit: chạy tay riêng (trần 150 phút, tải 1 phút dưới 9, tối đa hai pipeline_that trên máy), kết quả ghi bổ sung vào vòng 1.

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đo được baseline (E8, E9, E10, E11) đều red trên baseline (có phân biệt).

Baseline không đo:
- bash db/db-thu.sh oneinvest_suite_ng1 --chay node --test --test-concurrency=1 pipeline/tests/gan-tin-bang-tinh-san.itest.mjs: bo qua baseline: tep pipeline/tests/gan-tin-bang-tinh-san.itest.mjs co o cay dang kiem nhung chua co o merge-base 1d0c61b074e2e92ca8aed86ea7e1a4af8da50177 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_ng1l --chay node --test --test-concurrency=1 pipeline/lam-tuoi-gan-tin.test.mjs: bo qua baseline: tep pipeline/lam-tuoi-gan-tin.test.mjs co o cay dang kiem nhung chua co o merge-base 1d0c61b074e2e92ca8aed86ea7e1a4af8da50177 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/noi-gan-doc-theo-mot-tin/probes/may-thu.sh mot-tin: bo qua baseline: tep _acceptance/noi-gan-doc-theo-mot-tin/probes/may-thu.sh co o cay dang kiem nhung chua co o merge-base 1d0c61b074e2e92ca8aed86ea7e1a4af8da50177 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/noi-gan-doc-theo-mot-tin/probes/may-thu.sh ca-tap: bo qua baseline: tep _acceptance/noi-gan-doc-theo-mot-tin/probes/may-thu.sh co o cay dang kiem nhung chua co o merge-base 1d0c61b074e2e92ca8aed86ea7e1a4af8da50177 — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/noi-gan-doc-theo-mot-tin/probes/khong-doi.mjs: bo qua baseline: tep _acceptance/noi-gan-doc-theo-mot-tin/probes/khong-doi.mjs co o cay dang kiem nhung chua co o merge-base 1d0c61b074e2e92ca8aed86ea7e1a4af8da50177 — eval moi, chay tren code cu khong phan biet gi
- bash db/db-thu.sh oneinvest_suite_ng1g --chay node _acceptance/noi-gan-doc-theo-mot-tin/probes/test-cay-gan.mjs: bo qua baseline: tep _acceptance/noi-gan-doc-theo-mot-tin/probes/test-cay-gan.mjs co o cay dang kiem nhung chua co o merge-base 1d0c61b074e2e92ca8aed86ea7e1a4af8da50177 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/noi-gan-doc-theo-mot-tin/probes/dung-db.sh: bo qua baseline: tep _acceptance/noi-gan-doc-theo-mot-tin/probes/dung-db.sh co o cay dang kiem nhung chua co o merge-base 1d0c61b074e2e92ca8aed86ea7e1a4af8da50177 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval đều chạy một lần (deterministic), không có pass_rate hỗn hợp.

## Iterations

Round 1: E1, E2, E3, E12 đỏ chung một lệnh (ca NG1-AC-3/chieu-do trùng khoá field_assertions_live_uq khi cấy đầu vào); E13 đỏ vì pipeline/sync-cloud-tang-dan-pg.test.mjs lọt diện AC-10 mà không gọi làm tươi; E6 BLOCKED vì vượt thời lượng khai, cần chạy lại với timeout dài hơn. Trả về triển khai.
