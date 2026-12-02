---
schema_version: 2
feature_slug: hang-gia-tren-trang-tin
verdict: BLOCKED
failed_evals: []
reason: "Lệnh E8 (cd app && node --import tsx ../_acceptance/hang-gia-tren-trang-tin/probes/do-may-thu.mts) vượt thời lượng khai (long_running): lệnh chờ trả về cờ quá hạn, chưa có dòng kết thúc __EXIT=. Hạ tầng/thời gian, không phải lỗi mã; chạy lại với thời gian chờ dài hơn."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 7348bebacae7d93b2284860c7dc14b22f484990c
human_signoff:
---

# Evidence Report: hang-gia-tren-trang-tin

Round 1. Verdict BLOCKED vì E8 chưa chạy xong trong thời lượng khai; không eval nào đỏ.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | ui-check | PASS |
| E8 | AC-8 | script | BLOCKED |
| E9 | AC-10 | script | PASS |
| E10 | AC-10 | script | PASS |
| E12 | AC-10 | script | PASS |
| E13 | AC-6 | test | PASS |

không chạy theo hồ sơ: E11

## Evidence

- eval: E1
  run_id: minted-hang-gia-tren-trang-tin-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hg1_app
  verified_at: 2026-12-02T02:13:35Z
  output: |
    ℹ duration_ms 11301.252209
    __EXIT=0

- eval: E2
  run_id: minted-hang-gia-tren-trang-tin-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hg1_app
  verified_at: 2026-12-02T02:13:35Z
  output: |
    ℹ duration_ms 11301.252209
    __EXIT=0

- eval: E3
  run_id: minted-hang-gia-tren-trang-tin-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hg1_app
  verified_at: 2026-12-02T02:13:35Z
  output: |
    ℹ duration_ms 11301.252209
    __EXIT=0

- eval: E4
  run_id: minted-hang-gia-tren-trang-tin-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hg1_app
  verified_at: 2026-12-02T02:13:35Z
  output: |
    ℹ duration_ms 11301.252209
    __EXIT=0

- eval: E5
  run_id: minted-hang-gia-tren-trang-tin-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hg1_app
  verified_at: 2026-12-02T02:13:35Z
  output: |
    ℹ duration_ms 11301.252209
    __EXIT=0

- eval: E6
  run_id: minted-hang-gia-tren-trang-tin-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hg1_app
  verified_at: 2026-12-02T02:13:35Z
  output: |
    ℹ duration_ms 11301.252209
    __EXIT=0

- eval: E7
  run_id: minted-hang-gia-tren-trang-tin-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: scripts/ui-capture.sh
  verified_at: 2026-12-02T02:13:35Z
  screenshot: evidence/E7-step1.png
  observed: |
    Step1 (1280 sáng): thẻ giá «1,5 tỷ 56,6 tr/m²», huy hiệu «Chưa xác minh», dưới là dòng xám trung tính «So với 312 căn ở Vinhomes Ocean Park 1 · thấp hơn trung vị 6,3%», đọc rõ, số không cắt, không màu cảnh báo. Step2 (1280 sáng): «5 tỷ 78,6 tr/m²» + dòng «So với 165 căn ở Tây Mỡ · cao hơn trung vị 22,7%», chữ trung tính cùng kiểu, không cắt. Step3: «7,7 tỷ 98,4 tr/m²» huy hiệu xanh «Giá tốt» cạnh «Chưa xác minh», một dòng duy nhất «So với 34 căn ở The Global City · thấp hơn trung vị 25,0%» — một khối, không dòng hạng thứ hai. Step4 (390 tối): bố cục một cột, dòng «So với 165 căn ở Tây Mỡ · cao hơn trung vị 22,7%» vừa khung, không cắt, không cuộn ngang; scrollWidth 390 = clientWidth 390. Khớp Expected.
  network_observed: n-a (driver)

- eval: E8
  run_id: minted-hang-gia-tren-trang-tin-E8-r1
  verifier: config:executors.script.hg1_dem_may_thu
  verified_at: 2026-12-02T02:13:35Z
  baseline: n-a
  output: |
    BLOCKED — lệnh vượt thời lượng khai (long_running); chỉ nhận được cờ quá hạn, chưa có dòng kết thúc. Không có kết quả để chấm.

- eval: E9
  run_id: minted-hang-gia-tren-trang-tin-E9-r1
  exit_code: 0
  baseline: green
  verifier: config:executors.suite.app
  verified_at: 2026-12-02T02:13:35Z
  output: |
    __EXIT=0

- eval: E10
  run_id: minted-hang-gia-tren-trang-tin-E10-r1
  exit_code: 0
  baseline: green
  verifier: config:executors.design.hg1_gate
  verified_at: 2026-12-02T02:13:35Z
  output: |
    design-gate-fcab2a4ece, design-gate-2e800d1653
    __EXIT=0

- eval: E12
  run_id: minted-hang-gia-tren-trang-tin-E12-r1
  exit_code: 0
  baseline: green
  verifier: config:executors.design.floor
  verified_at: 2026-12-02T02:13:35Z
  output: |
    __EXIT=0

- eval: E13
  run_id: minted-hang-gia-tren-trang-tin-E13-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.app_ui
  verified_at: 2026-12-02T02:13:35Z
  output: |
    ℹ duration_ms 846596.188125
    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-hang-gia-tren-trang-tin-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-02T02:13:35Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-hang-gia-tren-trang-tin-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-02T02:13:35Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-hang-gia-tren-trang-tin-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-02T02:13:35Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-hang-gia-tren-trang-tin-SUITE-test_that-r1
  exit_code: 0
  verified_at: 2026-12-02T02:13:35Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-hang-gia-tren-trang-tin-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-02T02:13:35Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-hang-gia-tren-trang-tin-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-02T02:13:35Z

## Known limits

## Ngoài hợp đồng

## Analyst

Eval không phân biệt (xanh trên cả HEAD lẫn baseline, chứng minh harness chứ không phải tính năng; cần viết lại để assert hành vi mới hoặc xác nhận là regression-guard có chủ ý):
- E9 (node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint')
- E10 (design-gate trên offer-deal.tsx và offer-body.tsx)
- E12 (design-floor-s4)

Baseline khong do
- cd app && bash ../db/db-thu.sh oneinvest_suite_hg1 --chay node --import tsx --test --test-concurrency=1 tests/hang-gia-tren-trang-tin.test.tsx: bo qua baseline: tep app/tests/hang-gia-tren-trang-tin.test.tsx co o cay dang kiem nhung chua co o merge-base 90cb438278c4a0e93134cf76c4dcb8c718ed1647 — eval moi, chay tren code cu khong phan biet gi
- cd app && node --import tsx ../_acceptance/hang-gia-tren-trang-tin/probes/do-may-thu.mts: bo qua baseline: tep _acceptance/hang-gia-tren-trang-tin/probes/do-may-thu.mts co o cay dang kiem nhung chua co o merge-base 90cb438278c4a0e93134cf76c4dcb8c718ed1647 — eval moi, chay tren code cu khong phan biet gi
- node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test': baseline vuot tran 180 giay/lenh — da dung ca cay tien trinh; BLOCKED ha tang, khong phai ket qua cua code cu

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: E8 BLOCKED — lệnh probe vượt thời lượng khai, chưa có kết quả; các eval còn lại xanh. Cần chạy lại E8 với thời gian chờ dài hơn.
