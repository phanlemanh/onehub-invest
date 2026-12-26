---
schema_version: 2
feature_slug: luot-ngan-hien-xong-ngay
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: e0b26d3113d535fcdb396ea29654347eaf07990c
human_signoff: Mạnh 2026-12-26
---

# Evidence Report: luot-ngan-hien-xong-ngay

Round 2: tám eval đều đạt và chín lệnh suite hồi quy đều đạt. E5 và E7 cùng các lệnh suite chạy lại ở round này. E1, E2, E3, E4, E6 và E8 mang sang từ round 1.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS (mang từ vòng 1) |
| E2 | AC-2 | test | PASS (mang từ vòng 1) |
| E3 | AC-3 | test | PASS (mang từ vòng 1) |
| E4 | AC-4 | script | PASS (mang từ vòng 1) |
| E5 | AC-4 | test | PASS |
| E6 | AC-5 | test | PASS (mang từ vòng 1) |
| E7 | AC-6 | test | PASS |
| E8 | AC-6 | ui-check | PASS (mang từ vòng 1) |

## Evidence

Nguồn của `verified_at` cho phần chạy ở round này: mốc `generated_at` của lượt chấm trong `s4-args.json`. Kết quả máy không ghi giờ kết thúc riêng cho từng lệnh. Khối mang sang giữ nguyên `run_id` và `verified_at` của round 1.

- eval: E1
  run_id: minted-luot-ngan-hien-xong-ngay-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/luot-ngan-hien-xong-ngay/rang/chay.sh
  verified_at: 2026-12-26T02:03:39Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E2
  run_id: minted-luot-ngan-hien-xong-ngay-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/luot-ngan-hien-xong-ngay/rang/chay.sh
  verified_at: 2026-12-26T02:03:39Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E3
  run_id: minted-luot-ngan-hien-xong-ngay-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/luot-ngan-hien-xong-ngay/rang/chay.sh
  verified_at: 2026-12-26T02:03:39Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E4
  run_id: minted-luot-ngan-hien-xong-ngay-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/luot-ngan-hien-xong-ngay/rang/chay.sh
  verified_at: 2026-12-26T02:03:39Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E5
  run_id: minted-luot-ngan-hien-xong-ngay-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/luot-ngan-hien-xong-ngay/rang/chay.sh
  verified_at: 2026-12-26T05:21:03Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E6
  run_id: minted-luot-ngan-hien-xong-ngay-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/luot-ngan-hien-xong-ngay/rang/chay.sh
  verified_at: 2026-12-26T02:03:39Z
  carried_from_round: 1
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E7
  run_id: minted-luot-ngan-hien-xong-ngay-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/luot-ngan-hien-xong-ngay/rang/chay.sh
  verified_at: 2026-12-26T05:21:03Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E8
  run_id: 20261226020339
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.ui_check
  verified_at: 2026-12-26T02:03:39Z
  carried_from_round: 1
  screenshot: evidence/E8-step1.png
  observed: |
    ban-chay.json: sha=8e649faa78489135bd08e1660c28d65cbd6c58cb, may=OMRE-MANHPL-M5.local, luc=2026-12-26T02:03:05.667Z, vai=ops.
    step1 (1280 sáng): trang Thu thập, khối «Lượt chạy 7 ngày». Hàng Đồng bộ máy chủ có nhãn «Xong» xanh, «09:02 · 26/12 · 0 giây», «chạy 1/11 bước», 40 lượt, «1 dừng giữa chừng» (21:52 · 25/12, sau bước 4/11). Hàng Nạp đêm «Đang chạy», «09:01 · 26/12 · —», «đã chạy 2/8 bước». Không có «có thể đã xong».
    step2 (1280 sáng): ngăn Đồng bộ máy chủ, 40 lượt, Xong 39, Dừng giữa chừng 1. Lượt đứng đầu 09:02 · 26/12 nhãn «Xong», «Chạy 1/11 bước», 0 giây. Kế đó 08:17 «Xong»; 21:52 · 25/12 «Dừng giữa chừng».
    step3 (375 tối): bảng Lượt chạy, thấy cột Tác vụ và 7 ngày, cột Lượt gần nhất mới lộ mép trái. Tên tác vụ, tab, chân bảng đọc được trên nền tối.
    step4 (375 tối): ngăn Đồng bộ máy chủ, lượt đầu 09:02 · 26/12 «Xong», «Chạy 1/11 bước»; chữ và nhãn đọc rõ.
    step5 (375 tối, đã vuốt ngang): cột Lượt gần nhất hiện; Đồng bộ máy chủ «Xong», «chạy 1/11 bước»; Nạp đêm «Đang chạy», «đã chạy 2/8 bướ» (ký tự cuối bị mép cuộn cắt). Không có «có thể đã xong».
  network_observed: n-a (driver)
  output: |
    carry-forward tu round 1 — delta khong cham paths cua eval

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-luot-ngan-hien-xong-ngay-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-26T05:21:03Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-luot-ngan-hien-xong-ngay-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-26T05:21:03Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: bkdb4agsg
  exit_code: 0
  verified_at: 2026-12-26T05:21:03Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-luot-ngan-hien-xong-ngay-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-26T05:21:03Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-luot-ngan-hien-xong-ngay-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-26T05:21:03Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: r2-l8-1-20261226052103
  exit_code: 0
  verified_at: 2026-12-26T05:21:03Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-luot-ngan-hien-xong-ngay-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-26T05:21:03Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-luot-ngan-hien-xong-ngay-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-26T05:21:03Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-luot-ngan-hien-xong-ngay-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2026-12-26T05:21:03Z

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round 1 — baseline khong do lai round nay

none — round 1 không ghi eval nào xanh trên cả nhánh lẫn baseline. Không eval nào đo được baseline (tất cả `n-a`), nên hồ sơ không chứng minh được eval nào red trên mã cũ bằng phép đo A/B.

### Baseline khong do

- E1 đến E7: round 1 bỏ qua baseline vì tệp `_acceptance/luot-ngan-hien-xong-ngay/rang/chay.sh` có ở cây đang kiểm nhưng chưa có ở merge-base 1f98ef2bb8aa506a2356f2871dea171237f6592d. Đây là eval mới, chạy trên mã cũ không phân biệt được gì.
- E8 (ui-check): mang `n-a`; kết quả máy không kèm lý do.

## Variance

none — không eval nào chạy nhiều lần, không có tín hiệu phương sai.

## Iterations

Round 1: E1–E8 đạt; lệnh suite hồi quy `app_ui` không đạt (mở tệp tạm `.vh3-mut-*` đã bị xoá) nên REJECT. Trả về bước hiện thực.
Round 2: sau commit 6b8897a6f (phép quét chữ bỏ tệp ẩn tạm), E5, E7 và chín lệnh suite chạy lại đều đạt, gồm `app_ui`. E1–E4, E6, E8 mang sang từ round 1.
