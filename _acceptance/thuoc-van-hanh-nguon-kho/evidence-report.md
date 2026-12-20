---
schema_version: 2
feature_slug: thuoc-van-hanh-nguon-kho
verdict: REJECT
failed_evals: []
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: c13ff40dc51c90d9c7ca82bd4ac9a3317ba8f6d5
human_signoff:
---

# Evidence Report: thuoc-van-hanh-nguon-kho

lệnh eval chạy với môi trường của phiên chấm — kho chưa khai feature_loop.eval_blank_env

Vòng 2. Verdict REJECT vì một lệnh suite không gắn eval nào (`node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'`) chạy đỏ. Cả 13 eval của hợp đồng đều xanh. Lệnh đỏ nằm ở mục «Lệnh suite (hồi quy)» bên dưới.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-3 | script | PASS |
| E5 | AC-4 | test | PASS |
| E6 | AC-4 | script | PASS |
| E7 | AC-5 | script | PASS |
| E8 | AC-5 | script | PASS |
| E9 | AC-6 | script | PASS |
| E10 | AC-7 | test | PASS |
| E11 | AC-8 | test | PASS |
| E12 | AC-9 | script | PASS |
| E13 | AC-7 | ui-check | PASS |

## Evidence

- eval: E1
  run_id: minted-thuoc-van-hanh-nguon-kho-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh
  verified_at: 2026-12-20T17:58:33Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

- eval: E2
  run_id: minted-thuoc-van-hanh-nguon-kho-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh
  verified_at: 2026-12-20T17:58:33Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

- eval: E3
  run_id: minted-thuoc-van-hanh-nguon-kho-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/unit.sh
  verified_at: 2026-12-20T17:58:33Z
  output: |
    ℹ duration_ms 55.426125

- eval: E4
  run_id: minted-thuoc-van-hanh-nguon-kho-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh
  verified_at: 2026-12-20T17:58:33Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

- eval: E5
  run_id: minted-thuoc-van-hanh-nguon-kho-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/unit.sh
  verified_at: 2026-12-20T17:58:33Z
  output: |
    ℹ duration_ms 53.815041

- eval: E6
  run_id: minted-thuoc-van-hanh-nguon-kho-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh
  verified_at: 2026-12-20T17:58:33Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

- eval: E7
  run_id: minted-thuoc-van-hanh-nguon-kho-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh
  verified_at: 2026-12-20T17:58:33Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

- eval: E8
  run_id: minted-thuoc-van-hanh-nguon-kho-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/pham-vi.sh
  verified_at: 2026-12-20T17:58:33Z
  output: |
    pham-vi: sạch — 42 tệp đổi từ 0c74f8145, không tệp nào thuộc đường cloud hay migration

- eval: E9
  run_id: minted-thuoc-van-hanh-nguon-kho-E9-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh
  verified_at: 2026-12-20T17:58:33Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

- eval: E10
  run_id: minted-thuoc-van-hanh-nguon-kho-E10-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/app.sh
  verified_at: 2026-12-20T17:58:33Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

- eval: E11
  run_id: minted-thuoc-van-hanh-nguon-kho-E11-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/app.sh
  verified_at: 2026-12-20T17:58:33Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

- eval: E12
  run_id: minted-thuoc-van-hanh-nguon-kho-E12-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/may-thu.sh
  verified_at: 2026-12-20T17:58:33Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

- eval: E13
  run_id: minted-thuoc-van-hanh-nguon-kho-E13-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.ui-check
  verified_at: 2026-12-20T17:58:33Z
  screenshot: evidence/E13-step1.png
  observed: |
    E13-step1.png (1440 sáng, vùng Nguồn kho): tiêu đề «Nguồn kho», lưới 3 cột x 4 hàng = 12 thẻ S10,S08,S07,S09,S16,S04,S11,S12,S13,S14,S15,S17. S10 huy hiệu đỏ «Cần xử lý», 55.597 / −38.683 dòng (−41,0%) / 370.865, dòng «Đỏ lần gần nhất ít hơn lần trước 38683 dòng (−41,0%)». S08 «Cảnh báo» vàng với lý do chưa khai bảng nạp. S07 Đạt 9 / +5 / 13.073; S09 Đạt 42 / ±0 / 34.707; S16 Đạt 5.369 / +4.858 / 294.120; các thẻ còn lại «Không đo» kèm lý do. Khớp bảng e13-doi-chieu.md. E13-step2.png (1440 tối): cùng 12 thẻ, cùng số, nền tối, chữ và huy hiệu đỏ/vàng/xanh đọc rõ. E13-step3.png (375): thẻ xếp một cột, chữ gọn dòng không bị cắt, không thấy thanh cuộn ngang (khung bị cuộn tới giữa nên không thấy S10). E13-step3b.png (375, cuộn tới S10): thẻ S10 đỏ với câu lý do xuống dòng gọn, S08 vàng, S07, S09 đọc được, không cắt ngang.
  network_observed: n-a (driver)

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-thuoc-van-hanh-nguon-kho-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-20T17:58:33Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-thuoc-van-hanh-nguon-kho-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-20T17:58:33Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-thuoc-van-hanh-nguon-kho-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 1
  verified_at: 2026-12-20T17:58:33Z
  note: lệnh này không gắn eval nào của hợp đồng nên không vào failed_evals, nhưng chạy đỏ và là lý do verdict REJECT. Ca đỏ nêu trong đầu ra là ON12-AC-5 «bảng kiểm chất lượng trên DB local diễn giải đủ» (tests/ops-nhan-theo-context.test.tsx), với thông điệp «DB local cần ≥ 2 loại kiểm trong 7 ngày để phép đo có nghĩa». Các ca DTD-1, DTD-2, DTD-3 chạy sau đó đều xanh. Người xem cần phân biệt thiếu dữ liệu của DB lượt với lỗi do thay đổi này.

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-thuoc-van-hanh-nguon-kho-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-20T17:58:33Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-thuoc-van-hanh-nguon-kho-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-20T17:58:33Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-thuoc-van-hanh-nguon-kho-SUITE-test_that-r2
  exit_code: 0
  verified_at: 2026-12-20T17:58:33Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-thuoc-van-hanh-nguon-kho-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-20T17:58:33Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-thuoc-van-hanh-nguon-kho-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-20T17:58:33Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-thuoc-van-hanh-nguon-kho-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2026-12-20T17:58:33Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — moi eval feature deu red tren baseline (co phan biet)

Baseline khong do:
- bash _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh NK2-AC-1: bo qua baseline: tep _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh co o cay dang kiem nhung chua co o merge-base 0c74f8145d0783348a5c0074c9c76415f351ead9 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh NK2-AC-2: bo qua baseline: tep _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh co o cay dang kiem nhung chua co o merge-base 0c74f8145d0783348a5c0074c9c76415f351ead9 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-van-hanh-nguon-kho/probes/unit.sh NK2-AC-3: bo qua baseline: tep _acceptance/thuoc-van-hanh-nguon-kho/probes/unit.sh co o cay dang kiem nhung chua co o merge-base 0c74f8145d0783348a5c0074c9c76415f351ead9 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh NK2-AC-3: bo qua baseline: tep _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh co o cay dang kiem nhung chua co o merge-base 0c74f8145d0783348a5c0074c9c76415f351ead9 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-van-hanh-nguon-kho/probes/unit.sh NK2-AC-4: bo qua baseline: tep _acceptance/thuoc-van-hanh-nguon-kho/probes/unit.sh co o cay dang kiem nhung chua co o merge-base 0c74f8145d0783348a5c0074c9c76415f351ead9 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh NK2-AC-4: bo qua baseline: tep _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh co o cay dang kiem nhung chua co o merge-base 0c74f8145d0783348a5c0074c9c76415f351ead9 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh NK2-AC-5: bo qua baseline: tep _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh co o cay dang kiem nhung chua co o merge-base 0c74f8145d0783348a5c0074c9c76415f351ead9 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-van-hanh-nguon-kho/probes/pham-vi.sh: bo qua baseline: tep _acceptance/thuoc-van-hanh-nguon-kho/probes/pham-vi.sh co o cay dang kiem nhung chua co o merge-base 0c74f8145d0783348a5c0074c9c76415f351ead9 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh NK2-AC-6: bo qua baseline: tep _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh co o cay dang kiem nhung chua co o merge-base 0c74f8145d0783348a5c0074c9c76415f351ead9 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-van-hanh-nguon-kho/probes/app.sh NK2-AC-7: bo qua baseline: tep _acceptance/thuoc-van-hanh-nguon-kho/probes/app.sh co o cay dang kiem nhung chua co o merge-base 0c74f8145d0783348a5c0074c9c76415f351ead9 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-van-hanh-nguon-kho/probes/app.sh NK2-AC-8: bo qua baseline: tep _acceptance/thuoc-van-hanh-nguon-kho/probes/app.sh co o cay dang kiem nhung chua co o merge-base 0c74f8145d0783348a5c0074c9c76415f351ead9 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-van-hanh-nguon-kho/probes/may-thu.sh: bo qua baseline: tep _acceptance/thuoc-van-hanh-nguon-kho/probes/may-thu.sh co o cay dang kiem nhung chua co o merge-base 0c74f8145d0783348a5c0074c9c76415f351ead9 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: BLOCKED — lượt chấm đầu bị chặn (ghi ở commit 395680ac1). Trả về cho khâu cài đặt, sau đó sửa ở b7fda8627 và c13ff40dc.
Round 2: 13 eval xanh; lệnh suite `app_ui` (không gắn eval) chạy đỏ ở ca ON12-AC-5 nên verdict REJECT. Trả về khâu cài đặt để xác định ca này là do DB lượt thiếu dữ liệu hay do thay đổi.
