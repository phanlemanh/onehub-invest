---
schema_version: 2
feature_slug: thuoc-van-hanh-nguon-kho
verdict: BLOCKED
failed_evals: []
reason: "Lệnh suite `node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'` chạy quá 30 phút mà chưa xong. evals.yaml không khai số phút long_running cho eval pipeline_that nên dùng mặc định 30 phút. Lệnh khởi chạy 18:04:22, hết mốc lúc 18:34:22 khi nhật ký chưa có dòng kết thúc (25 dòng; 2 test đã qua: DP-AC-2 và DO1-AC-6 trên DB). Đã dừng tiến trình do chính lượt chấm khởi động (pid 95310 và con 95586). Không kiểm được đạt hay không đạt. Cách xử lý: khai long_running cho eval này rồi chạy lại, không phải sửa mã."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: d64aac35eb42db3e338503ef92aed957b21bce86
human_signoff:
---

# Evidence Report: thuoc-van-hanh-nguon-kho

lệnh eval chạy với môi trường của phiên chấm — kho chưa khai feature_loop.eval_blank_env

Round 5. Các eval máy đều xanh. Lệnh suite pipeline_that chưa chạy xong trong mốc 30 phút nên lượt chấm bị chặn, không phải do lỗi mã.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-3 | script | PASS |
| E5 | AC-4 | test | PASS |
| E6 | AC-4 | script | PASS |
| E7 | AC-5 | script | PASS |
| E8 | AC-5 | script | PASS (mang từ vòng 4) |
| E9 | AC-6 | script | PASS |
| E10 | AC-7 | test | PASS |
| E11 | AC-8 | test | PASS |
| E12 | AC-9 | script | PASS |
| E13 | AC-7 | ui-check | PASS |

## Evidence

- eval: E1
  run_id: minted-thuoc-van-hanh-nguon-kho-E1-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh
  verified_at: 2026-12-21T10:22:09Z
  output: |
    may-phu-xuat-xu: M5 phu

- eval: E2
  run_id: minted-thuoc-van-hanh-nguon-kho-E2-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh
  verified_at: 2026-12-21T10:22:09Z
  output: |
    may-phu-xuat-xu: M5 phu

- eval: E3
  run_id: minted-thuoc-van-hanh-nguon-kho-E3-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/unit.sh
  verified_at: 2026-12-21T10:22:09Z
  output: |
    duration_ms 52.452166

- eval: E4
  run_id: minted-thuoc-van-hanh-nguon-kho-E4-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh
  verified_at: 2026-12-21T10:22:09Z
  output: |
    may-phu-xuat-xu: M5 phu

- eval: E5
  run_id: minted-thuoc-van-hanh-nguon-kho-E5-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/unit.sh
  verified_at: 2026-12-21T10:22:09Z
  output: |
    duration_ms 69.277542

- eval: E6
  run_id: minted-thuoc-van-hanh-nguon-kho-E6-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh
  verified_at: 2026-12-21T10:22:09Z
  output: |
    may-phu-xuat-xu: M5 phu

- eval: E7
  run_id: minted-thuoc-van-hanh-nguon-kho-E7-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh
  verified_at: 2026-12-21T10:22:09Z
  output: |
    may-phu-xuat-xu: M5 phu

- eval: E8
  run_id: minted-thuoc-van-hanh-nguon-kho-E8-r4
  exit_code: 0
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/pham-vi.sh
  verified_at: 2026-12-21T06:39:38Z
  carried_from_round: 4
  # carry-forward tu round 4 — delta khong cham paths cua eval

- eval: E9
  run_id: minted-thuoc-van-hanh-nguon-kho-E9-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh
  verified_at: 2026-12-21T10:22:09Z
  output: |
    may-phu-xuat-xu: M5 phu

- eval: E10
  run_id: minted-thuoc-van-hanh-nguon-kho-E10-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/app.sh
  verified_at: 2026-12-21T10:22:09Z
  output: |
    may-phu-xuat-xu: M5 phu

- eval: E11
  run_id: minted-thuoc-van-hanh-nguon-kho-E11-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/app.sh
  verified_at: 2026-12-21T10:22:09Z
  output: |
    may-phu-xuat-xu: M5 phu

- eval: E12
  run_id: minted-thuoc-van-hanh-nguon-kho-E12-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/may-thu.sh
  verified_at: 2026-12-21T10:22:09Z
  output: |
    may-phu-xuat-xu: M5 phu

- eval: E13
  run_id: 20261221102209
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.ui_check
  verified_at: 2026-12-21T10:22:09Z
  screenshot: evidence/E13-step1.png
  observed: |
    E13-step1.png (1440 px sáng): khối «Nguồn kho» có 12 thẻ xếp lưới 3 cột. Thẻ đỏ S10 hiện nhãn «Cần xử lý», lần thu 2026-12-14 09:56, 55.597 dòng nạp, −38.683 dòng (−41,0%), tổng 370.865, kèm nhãn «Đỏ» và câu lý do «lần gần nhất ít hơn lần trước 38.683 dòng (−41,0%)». Thẻ vàng S08 hiện «Cảnh báo» và «chưa khai bảng nạp trong sổ nguồn». S07 (9 / 13.073), S09 (42 / 34.707), S16 (5.369 / 294.120) hiện «Đạt». S04, S11, S12, S13, S14, S15, S17 hiện «Không đo» kèm lý do theo trạng thái mã nguồn. Chữ đọc rõ, không bị cắt. Các số khớp e13-doi-chieu.md.
    E13-step2.png (1440 px tối): cùng 12 thẻ, cùng số liệu. Nền tối, chữ sáng, nhãn đỏ, vàng, xanh vẫn phân biệt được, đọc được.
    E13-step3.png (375 px sáng): một cột, đủ 12 thẻ từ S10 đến S17. Thẻ đỏ S10 và thẻ vàng S08 có câu lý do, câu xuống dòng gọn. Giá trị dài như «2026-12-14 09:56 (GMT+7)» xuống dòng trong thẻ, không bị cắt hay tràn. Không có thanh cuộn ngang.
  network_observed: n-a (driver)

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-thuoc-van-hanh-nguon-kho-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r5
  exit_code: 0
  verified_at: 2026-12-21T10:22:09Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-thuoc-van-hanh-nguon-kho-SUITE-lint-r5
  exit_code: 0
  verified_at: 2026-12-21T10:22:09Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-thuoc-van-hanh-nguon-kho-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r5
  exit_code: 0
  verified_at: 2026-12-21T10:22:09Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-thuoc-van-hanh-nguon-kho-SUITE-test_a-r5
  exit_code: 0
  verified_at: 2026-12-21T10:22:09Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-thuoc-van-hanh-nguon-kho-SUITE-test_b-r5
  exit_code: 0
  verified_at: 2026-12-21T10:22:09Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: r5-l17-1-20261221102209
  trạng thái: CHƯA XONG trong mốc 30 phút (BLOCKED, không phải đạt hay không đạt). Nhật ký có 25 dòng, không có dòng kết thúc; dòng cuối là DO1-AC-6 chuyển bậc trên DB đã qua. Tiến trình đã được dừng.
  verified_at: 2026-12-21T10:22:09Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-thuoc-van-hanh-nguon-kho-SUITE-test_lint_rules-r5
  exit_code: 0
  verified_at: 2026-12-21T10:22:09Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-thuoc-van-hanh-nguon-kho-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r5
  exit_code: 0
  verified_at: 2026-12-21T10:22:09Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-thuoc-van-hanh-nguon-kho-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r5
  exit_code: 0
  verified_at: 2026-12-21T10:22:09Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đều không có baseline để so (eval mới), nên không có eval nào bị xếp là không phân biệt.

Baseline khong do:
- bash _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh NK2-AC-1: bo qua baseline: tep _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh co o cay dang kiem nhung chua co o merge-base 9b7f744026098022e17cccffd4243b8a5c52ac5e — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh NK2-AC-2: bo qua baseline: tep _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh co o cay dang kiem nhung chua co o merge-base 9b7f744026098022e17cccffd4243b8a5c52ac5e — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-van-hanh-nguon-kho/probes/unit.sh NK2-AC-3: bo qua baseline: tep _acceptance/thuoc-van-hanh-nguon-kho/probes/unit.sh co o cay dang kiem nhung chua co o merge-base 9b7f744026098022e17cccffd4243b8a5c52ac5e — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh NK2-AC-3: bo qua baseline: tep _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh co o cay dang kiem nhung chua co o merge-base 9b7f744026098022e17cccffd4243b8a5c52ac5e — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-van-hanh-nguon-kho/probes/unit.sh NK2-AC-4: bo qua baseline: tep _acceptance/thuoc-van-hanh-nguon-kho/probes/unit.sh co o cay dang kiem nhung chua co o merge-base 9b7f744026098022e17cccffd4243b8a5c52ac5e — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh NK2-AC-4: bo qua baseline: tep _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh co o cay dang kiem nhung chua co o merge-base 9b7f744026098022e17cccffd4243b8a5c52ac5e — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh NK2-AC-5: bo qua baseline: tep _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh co o cay dang kiem nhung chua co o merge-base 9b7f744026098022e17cccffd4243b8a5c52ac5e — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh NK2-AC-6: bo qua baseline: tep _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh co o cay dang kiem nhung chua co o merge-base 9b7f744026098022e17cccffd4243b8a5c52ac5e — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-van-hanh-nguon-kho/probes/app.sh NK2-AC-7: bo qua baseline: tep _acceptance/thuoc-van-hanh-nguon-kho/probes/app.sh co o cay dang kiem nhung chua co o merge-base 9b7f744026098022e17cccffd4243b8a5c52ac5e — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-van-hanh-nguon-kho/probes/app.sh NK2-AC-8: bo qua baseline: tep _acceptance/thuoc-van-hanh-nguon-kho/probes/app.sh co o cay dang kiem nhung chua co o merge-base 9b7f744026098022e17cccffd4243b8a5c52ac5e — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-van-hanh-nguon-kho/probes/may-thu.sh: bo qua baseline: tep _acceptance/thuoc-van-hanh-nguon-kho/probes/may-thu.sh co o cay dang kiem nhung chua co o merge-base 9b7f744026098022e17cccffd4243b8a5c52ac5e — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval chạy một lần, không có eval nhiều lần chạy.

## Iterations

Round 5: E1–E7, E9–E13 và các lệnh suite (trừ pipeline_that) đều xanh; E8 mang từ round 4 vì thay đổi không chạm paths của eval. Lệnh suite pipeline_that chạy quá 30 phút chưa xong (eval không khai long_running), nên verdict BLOCKED. Cần khai số phút long_running cho eval này rồi chạy lại. Lịch sử các round trước nằm trong run-log.jsonl.
