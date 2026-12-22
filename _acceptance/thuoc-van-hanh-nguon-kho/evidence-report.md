---
schema_version: 2
feature_slug: thuoc-van-hanh-nguon-kho
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 6d0e8d053ee768cdfa7979aef8f0d3eb97e3d290
human_signoff: Mạnh 2026-12-22
---

# Evidence Report: thuoc-van-hanh-nguon-kho

lệnh eval chạy với môi trường của phiên chấm — kho chưa khai feature_loop.eval_blank_env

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
  run_id: minted-thuoc-van-hanh-nguon-kho-E1-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh
  verified_at: 2026-12-21T15:47:26Z
  output: |
    cmd: bash _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh NK2-AC-1
    may-phu-xuat-xu: M5-3 phu-3

- eval: E2
  run_id: minted-thuoc-van-hanh-nguon-kho-E2-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh
  verified_at: 2026-12-21T15:47:26Z
  output: |
    cmd: bash _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh NK2-AC-2
    may-phu-xuat-xu: M5-3 phu-3

- eval: E3
  run_id: minted-thuoc-van-hanh-nguon-kho-E3-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/unit.sh
  verified_at: 2026-12-21T15:47:26Z
  output: |
    cmd: bash _acceptance/thuoc-van-hanh-nguon-kho/probes/unit.sh NK2-AC-3
    ℹ duration_ms 94.858625

- eval: E4
  run_id: minted-thuoc-van-hanh-nguon-kho-E4-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh
  verified_at: 2026-12-21T15:47:26Z
  output: |
    cmd: bash _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh NK2-AC-3
    may-phu-xuat-xu: M5-3 phu-3

- eval: E5
  run_id: minted-thuoc-van-hanh-nguon-kho-E5-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/unit.sh
  verified_at: 2026-12-21T15:47:26Z
  output: |
    cmd: bash _acceptance/thuoc-van-hanh-nguon-kho/probes/unit.sh NK2-AC-4
    ℹ duration_ms 153.664375

- eval: E6
  run_id: minted-thuoc-van-hanh-nguon-kho-E6-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh
  verified_at: 2026-12-21T15:47:26Z
  output: |
    cmd: bash _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh NK2-AC-4
    may-phu-xuat-xu: M5-3 phu-3

- eval: E7
  run_id: minted-thuoc-van-hanh-nguon-kho-E7-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh
  verified_at: 2026-12-21T15:47:26Z
  output: |
    cmd: bash _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh NK2-AC-5
    may-phu-xuat-xu: M5-3 phu-3

- eval: E8
  run_id: minted-thuoc-van-hanh-nguon-kho-E8-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/pham-vi.sh
  verified_at: 2026-12-21T15:47:26Z
  output: |
    cmd: bash _acceptance/thuoc-van-hanh-nguon-kho/probes/pham-vi.sh
    pham-vi: sạch — 66 tệp đổi từ 376fa51c9, không tệp nào thuộc đường cloud hay migration

- eval: E9
  run_id: minted-thuoc-van-hanh-nguon-kho-E9-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh
  verified_at: 2026-12-21T15:47:26Z
  output: |
    cmd: bash _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh NK2-AC-6
    may-phu-xuat-xu: M5-3 phu-3

- eval: E10
  run_id: minted-thuoc-van-hanh-nguon-kho-E10-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/app.sh
  verified_at: 2026-12-21T15:47:26Z
  output: |
    cmd: bash _acceptance/thuoc-van-hanh-nguon-kho/probes/app.sh NK2-AC-7
    may-phu-xuat-xu: M5-3 phu-3

- eval: E11
  run_id: minted-thuoc-van-hanh-nguon-kho-E11-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/app.sh
  verified_at: 2026-12-21T15:47:26Z
  output: |
    cmd: bash _acceptance/thuoc-van-hanh-nguon-kho/probes/app.sh NK2-AC-8
    may-phu-xuat-xu: M5-3 phu-3

- eval: E12
  run_id: minted-thuoc-van-hanh-nguon-kho-E12-r5
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/may-thu.sh
  verified_at: 2026-12-21T15:47:26Z
  output: |
    cmd: bash _acceptance/thuoc-van-hanh-nguon-kho/probes/may-thu.sh
    may-phu-xuat-xu: M5-3 phu-3

- eval: E13
  run_id: 20261221154726
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.ui_check
  verified_at: 2026-12-21T15:47:26Z
  screenshot: evidence/E13-step1.png
  observed: |
    Đã mở và đọc cả ba ảnh.
    - E13-step1.png (1440 px, sáng): khối «Nguồn kho» có 12 thẻ, lưới 3 cột. Thứ tự S08, S07, S09, S10, S16, S04, S11–S15, S17.
      - S08: Cảnh báo, 0 dòng, có câu lý do «Vàng · chưa khai bảng nạp trong sổ nguồn».
      - S07: Đạt, lần gần nhất 2026-12-03 14:54, nạp 9, tổng 13.073, 3 bảng.
      - S09: Đạt, 2026-12-17 00:06, nạp 42, tổng 34.707, 2 bảng.
      - S10: Đạt, 2026-12-21 09:58, nạp 115.926, tổng 600.415, 2 bảng.
      - S16: Đạt, 2026-11-28 02:47, nạp 5.369, tổng 294.120, 5 bảng.
      - S04, S11, S12, S13, S14, S15, S17: «Không đo», 0 dòng, mỗi thẻ có câu «Không đo: mã nguồn đang …».
      - Chữ đọc rõ, không bị cắt.
    - E13-step2.png (1440 px, tối, html.dark): cùng 12 thẻ, cùng số. Nền tối, huy hiệu Đạt xanh và Cảnh báo vàng đọc được, chữ tương phản tốt.
    - E13-step3.png (375 px, sáng): thẻ xếp một cột, 12 thẻ liền nhau. Chữ tự xuống dòng (giờ lần thu, «+4.858 dòng (+950,7%)»), không bị cắt. Không tràn ngang.
    Lưu ý: bản chép hiện không có thẻ đỏ nào (tối đa là vàng của S08). Điều kiện «thẻ đỏ có câu lý do» không có ca để thử; ở bản chép này thẻ vàng và các thẻ «Không đo» đều có câu lý do.
  network_observed: clean

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-thuoc-van-hanh-nguon-kho-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r5
  exit_code: 0
  verified_at: 2026-12-21T15:47:26Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-thuoc-van-hanh-nguon-kho-SUITE-lint-r5
  exit_code: 0
  verified_at: 2026-12-21T15:47:26Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-thuoc-van-hanh-nguon-kho-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r5
  exit_code: 0
  verified_at: 2026-12-21T15:47:26Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: bpr9rb3ht
  exit_code: 0
  verified_at: 2026-12-21T15:47:26Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-thuoc-van-hanh-nguon-kho-SUITE-test_b-r5
  exit_code: 0
  verified_at: 2026-12-21T15:47:26Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-thuoc-van-hanh-nguon-kho-SUITE-test_that-r5
  exit_code: 0
  verified_at: 2026-12-21T15:47:26Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-thuoc-van-hanh-nguon-kho-SUITE-test_lint_rules-r5
  exit_code: 0
  verified_at: 2026-12-21T15:47:26Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-thuoc-van-hanh-nguon-kho-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r5
  exit_code: 0
  verified_at: 2026-12-21T15:47:26Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-thuoc-van-hanh-nguon-kho-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r5
  exit_code: 0
  verified_at: 2026-12-21T15:47:26Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — moi eval feature deu red tren baseline (co phan biet)

Ghi chú trung thực: không eval nào có baseline red; cả 12 eval máy đều là n-a (xem mục dưới), nên «red trên baseline» chưa được chứng minh bằng đo, chỉ là không có eval green-on-both.

Baseline khong do
- bash _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh NK2-AC-1: bo qua baseline: tep _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh co o cay dang kiem nhung chua co o merge-base 376fa51c9bf23ff9946ded3d0da4d4f5a4474b00 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh NK2-AC-2: bo qua baseline: tep _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh co o cay dang kiem nhung chua co o merge-base 376fa51c9bf23ff9946ded3d0da4d4f5a4474b00 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-van-hanh-nguon-kho/probes/unit.sh NK2-AC-3: bo qua baseline: tep _acceptance/thuoc-van-hanh-nguon-kho/probes/unit.sh co o cay dang kiem nhung chua co o merge-base 376fa51c9bf23ff9946ded3d0da4d4f5a4474b00 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh NK2-AC-3: bo qua baseline: tep _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh co o cay dang kiem nhung chua co o merge-base 376fa51c9bf23ff9946ded3d0da4d4f5a4474b00 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-van-hanh-nguon-kho/probes/unit.sh NK2-AC-4: bo qua baseline: tep _acceptance/thuoc-van-hanh-nguon-kho/probes/unit.sh co o cay dang kiem nhung chua co o merge-base 376fa51c9bf23ff9946ded3d0da4d4f5a4474b00 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh NK2-AC-4: bo qua baseline: tep _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh co o cay dang kiem nhung chua co o merge-base 376fa51c9bf23ff9946ded3d0da4d4f5a4474b00 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh NK2-AC-5: bo qua baseline: tep _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh co o cay dang kiem nhung chua co o merge-base 376fa51c9bf23ff9946ded3d0da4d4f5a4474b00 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-van-hanh-nguon-kho/probes/pham-vi.sh: bo qua baseline: tep _acceptance/thuoc-van-hanh-nguon-kho/probes/pham-vi.sh co o cay dang kiem nhung chua co o merge-base 376fa51c9bf23ff9946ded3d0da4d4f5a4474b00 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh NK2-AC-6: bo qua baseline: tep _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh co o cay dang kiem nhung chua co o merge-base 376fa51c9bf23ff9946ded3d0da4d4f5a4474b00 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-van-hanh-nguon-kho/probes/app.sh NK2-AC-7: bo qua baseline: tep _acceptance/thuoc-van-hanh-nguon-kho/probes/app.sh co o cay dang kiem nhung chua co o merge-base 376fa51c9bf23ff9946ded3d0da4d4f5a4474b00 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-van-hanh-nguon-kho/probes/app.sh NK2-AC-8: bo qua baseline: tep _acceptance/thuoc-van-hanh-nguon-kho/probes/app.sh co o cay dang kiem nhung chua co o merge-base 376fa51c9bf23ff9946ded3d0da4d4f5a4474b00 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-van-hanh-nguon-kho/probes/may-thu.sh: bo qua baseline: tep _acceptance/thuoc-van-hanh-nguon-kho/probes/may-thu.sh co o cay dang kiem nhung chua co o merge-base 376fa51c9bf23ff9946ded3d0da4d4f5a4474b00 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1-4: xem run-log.jsonl và review-findings của các vòng trước (lịch sử vòng cũ không chép lại ở đây).
Round 5: 13 eval máy và 9 lệnh suite xanh trên cây 6d0e8d053; không eval hỏng; các lỗi ngoài hợp đồng ghi ở review-findings.md để người quyết ở Cổng 2.
