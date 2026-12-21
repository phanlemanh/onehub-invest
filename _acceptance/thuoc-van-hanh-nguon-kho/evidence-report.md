---
schema_version: 2
feature_slug: thuoc-van-hanh-nguon-kho
verdict: PENDING-JUDGMENT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 4952a91b267d57c2701072563c7db5d531cd332e
human_signoff:
---

# Evidence Report: thuoc-van-hanh-nguon-kho

lệnh eval chạy với môi trường của phiên chấm — kho chưa khai feature_loop.eval_blank_env

còn 4 mục trong hợp đồng chưa định đoạt — người quyết ở Cổng Bằng chứng

Round 4. Mọi eval máy đều PASS; verdict PENDING-JUDGMENT vì còn mục ngoài hợp đồng cần người quyết ở Cổng 2 (xem review-findings.md).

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
  run_id: minted-thuoc-van-hanh-nguon-kho-E1-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh
  verified_at: 2026-12-21T06:39:38Z
  output: |
    cmd: bash _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh NK2-AC-1
    may-phu-xuat-xu: M5-4 phu-4

- eval: E2
  run_id: minted-thuoc-van-hanh-nguon-kho-E2-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh
  verified_at: 2026-12-21T06:39:38Z
  output: |
    cmd: bash _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh NK2-AC-2
    may-phu-xuat-xu: M5-4 phu-4

- eval: E3
  run_id: minted-thuoc-van-hanh-nguon-kho-E3-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/unit.sh
  verified_at: 2026-12-21T06:39:38Z
  output: |
    cmd: bash _acceptance/thuoc-van-hanh-nguon-kho/probes/unit.sh NK2-AC-3
    duration_ms 69.094625

- eval: E4
  run_id: minted-thuoc-van-hanh-nguon-kho-E4-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh
  verified_at: 2026-12-21T06:39:38Z
  output: |
    cmd: bash _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh NK2-AC-3
    may-phu-xuat-xu: M5-4 phu-4

- eval: E5
  run_id: minted-thuoc-van-hanh-nguon-kho-E5-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/unit.sh
  verified_at: 2026-12-21T06:39:38Z
  output: |
    cmd: bash _acceptance/thuoc-van-hanh-nguon-kho/probes/unit.sh NK2-AC-4
    duration_ms 60.666167

- eval: E6
  run_id: minted-thuoc-van-hanh-nguon-kho-E6-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh
  verified_at: 2026-12-21T06:39:38Z
  output: |
    cmd: bash _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh NK2-AC-4
    may-phu-xuat-xu: M5-4 phu-4

- eval: E7
  run_id: minted-thuoc-van-hanh-nguon-kho-E7-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh
  verified_at: 2026-12-21T06:39:38Z
  output: |
    cmd: bash _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh NK2-AC-5
    may-phu-xuat-xu: M5-4 phu-4

- eval: E8
  run_id: minted-thuoc-van-hanh-nguon-kho-E8-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/pham-vi.sh
  verified_at: 2026-12-21T06:39:38Z
  output: |
    cmd: bash _acceptance/thuoc-van-hanh-nguon-kho/probes/pham-vi.sh
    pham-vi: sạch — 57 tệp đổi từ 2d8328f73, không tệp nào thuộc đường cloud hay migration

- eval: E9
  run_id: minted-thuoc-van-hanh-nguon-kho-E9-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh
  verified_at: 2026-12-21T06:39:38Z
  output: |
    cmd: bash _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh NK2-AC-6
    may-phu-xuat-xu: M5-4 phu-4

- eval: E10
  run_id: minted-thuoc-van-hanh-nguon-kho-E10-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/app.sh
  verified_at: 2026-12-21T06:39:38Z
  output: |
    cmd: bash _acceptance/thuoc-van-hanh-nguon-kho/probes/app.sh NK2-AC-7
    may-phu-xuat-xu: M5-4 phu-4

- eval: E11
  run_id: minted-thuoc-van-hanh-nguon-kho-E11-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/app.sh
  verified_at: 2026-12-21T06:39:38Z
  output: |
    cmd: bash _acceptance/thuoc-van-hanh-nguon-kho/probes/app.sh NK2-AC-8
    may-phu-xuat-xu: M5-4 phu-4

- eval: E12
  run_id: minted-thuoc-van-hanh-nguon-kho-E12-r4
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/may-thu.sh
  verified_at: 2026-12-21T06:39:38Z
  output: |
    cmd: bash _acceptance/thuoc-van-hanh-nguon-kho/probes/may-thu.sh
    may-phu-xuat-xu: M5-4 phu-4

- eval: E13
  run_id: minted-thuoc-van-hanh-nguon-kho-E13-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.ui-check
  verified_at: 2026-12-21T06:39:38Z
  screenshot: evidence/E13-step1.png
  observed: |
    E13-step1.png (1440 sáng): khối «Nguồn kho», lưới 3 cột × 4 hàng = 12 thẻ. S10 huy hiệu đỏ «Cần xử lý», 55.597 dòng nạp, −38.683 dòng (−41,0%), tổng 370.865, kèm dòng đỏ «Đỏ — lần gần nhất ít hơn lần trước 38.683 dòng (−41,0%)». S08 vàng «Cảnh báo» với «chưa khai bảng nạp trong sổ nguồn». S07 Đạt 9 / 13.073; S09 Đạt 42 / 34.707; S16 Đạt 5.369 / 294.120. S04, S11–S15, S17 «Không đo» kèm lý do «mã nguồn đang …». Khớp từng ô với e13-doi-chieu.md.
    E13-step2.png (1440 tối): cùng bố cục và số, nền tối, chữ sáng, huy hiệu đỏ/vàng/xanh vẫn đọc rõ, không mất chữ.
    E13-step3.png (375 sáng): một cột, 12 thẻ xếp dọc từ S10 đến S17, số và huy hiệu giữ nguyên; ngày giờ và biến động xuống dòng gọn trong thẻ, không bị cắt hay tràn ngang. Chấm tròn «N» ở góc là chỉ báo dev của Next.js, không thuộc app.
  network_observed: n-a (driver)

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-thuoc-van-hanh-nguon-kho-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r4
  exit_code: 0
  verified_at: 2026-12-21T06:39:38Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-thuoc-van-hanh-nguon-kho-SUITE-lint-r4
  exit_code: 0
  verified_at: 2026-12-21T06:39:38Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-thuoc-van-hanh-nguon-kho-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r4
  exit_code: 0
  verified_at: 2026-12-21T06:39:38Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-thuoc-van-hanh-nguon-kho-SUITE-test_a-r4
  exit_code: 0
  verified_at: 2026-12-21T06:39:38Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-thuoc-van-hanh-nguon-kho-SUITE-test_b-r4
  exit_code: 0
  verified_at: 2026-12-21T06:39:38Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-thuoc-van-hanh-nguon-kho-SUITE-test_that-r4
  exit_code: 0
  verified_at: 2026-12-21T06:39:38Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-thuoc-van-hanh-nguon-kho-SUITE-test_lint_rules-r4
  exit_code: 0
  verified_at: 2026-12-21T06:39:38Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-thuoc-van-hanh-nguon-kho-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r4
  exit_code: 0
  verified_at: 2026-12-21T06:39:38Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-thuoc-van-hanh-nguon-kho-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r4
  exit_code: 0
  verified_at: 2026-12-21T06:39:38Z

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round 2 — baseline khong do lai round nay. Baseline khong do: evals.yaml khong doi tu lan baseline cuoi (round 2), nen moi eval ghi baseline n-a.

Eval không-phân-biệt: không có.

## Variance

none — every multi-run eval is uniform (mọi eval chạy một lần, xác định, không có phương sai).

## Iterations

Round 1 đến round 3: lịch sử nằm ở các round trước, không chép lại ở đây.
Round 4: mọi eval máy (E1–E13) và các lệnh suite đều PASS; còn các mục ngoài hợp đồng chờ người quyết ở Cổng 2, nên verdict PENDING-JUDGMENT.

