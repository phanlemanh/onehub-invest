---
schema_version: 2
feature_slug: thuoc-van-hanh-nguon-kho
verdict: REJECT
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 76c3659112a284e74eb074d0ee5ea96c27e6b4f2
human_signoff:
---

# Evidence Report: thuoc-van-hanh-nguon-kho

lệnh eval chạy với môi trường của phiên chấm — kho chưa khai feature_loop.eval_blank_env

Round 3. Cả 13 eval của hợp đồng đều xanh. Verdict REJECT vì một lệnh suite hồi quy không gắn eval nào (`app_ui`, `cd app && npm test`) kết thúc đỏ do quá hạn 120 giây ở hai ca, nêu ở mục «Lệnh suite (hồi quy)».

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
  run_id: minted-thuoc-van-hanh-nguon-kho-E1-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh
  verified_at: 2026-12-20T22:16:24Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

- eval: E2
  run_id: minted-thuoc-van-hanh-nguon-kho-E2-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh
  verified_at: 2026-12-20T22:16:24Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

- eval: E3
  run_id: minted-thuoc-van-hanh-nguon-kho-E3-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/unit.sh
  verified_at: 2026-12-20T22:16:24Z
  output: |
    duration_ms 49.424541

- eval: E4
  run_id: minted-thuoc-van-hanh-nguon-kho-E4-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh
  verified_at: 2026-12-20T22:16:24Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

- eval: E5
  run_id: minted-thuoc-van-hanh-nguon-kho-E5-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/unit.sh
  verified_at: 2026-12-20T22:16:24Z
  output: |
    duration_ms 50.326084

- eval: E6
  run_id: minted-thuoc-van-hanh-nguon-kho-E6-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh
  verified_at: 2026-12-20T22:16:24Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

- eval: E7
  run_id: minted-thuoc-van-hanh-nguon-kho-E7-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh
  verified_at: 2026-12-20T22:16:24Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

- eval: E8
  run_id: minted-thuoc-van-hanh-nguon-kho-E8-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/pham-vi.sh
  verified_at: 2026-12-20T22:16:24Z
  output: |
    pham-vi: sạch — 52 tệp đổi từ a88121cd3, không tệp nào thuộc đường cloud hay migration

- eval: E9
  run_id: minted-thuoc-van-hanh-nguon-kho-E9-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/db.sh
  verified_at: 2026-12-20T22:16:24Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

- eval: E10
  run_id: minted-thuoc-van-hanh-nguon-kho-E10-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/app.sh
  verified_at: 2026-12-20T22:16:24Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

- eval: E11
  run_id: minted-thuoc-van-hanh-nguon-kho-E11-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/app.sh
  verified_at: 2026-12-20T22:16:24Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

- eval: E12
  run_id: minted-thuoc-van-hanh-nguon-kho-E12-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-van-hanh-nguon-kho/probes/may-thu.sh
  verified_at: 2026-12-20T22:16:24Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

- eval: E13
  run_id: E13-20261220221624
  exit_code: 0
  baseline: n-a
  verifier: ui-check:E13
  verified_at: 2026-12-20T22:16:24Z
  screenshot: evidence/E13-step1.png
  observed: |
    E13-step1.png (1440 sang): khoi "Nguon kho" luoi 3 cot x 4 hang = 12 the (S10, S08, S07, S09, S16, S04, S11-S15, S17). S10 nhan do "Can xu ly" kem dong ly do co rut; S08 nhan vang "Canh bao"; S07, S09, S16 "Dat"; cac nguon con lai "Khong do" kem ly do. Khop e13-doi-chieu.md tung o.
    E13-step2.png (1440 toi): cung 12 the tren nen toi, chu va nhan doc ro, so giong step1. E13-step3.png (375 sang): 12 the xep 1 cot, khong cat, khong co thanh cuon ngang; huy hieu "N" cua Next dev overlay o goc duoi (khong thuoc app).
  network_observed: n-a (driver)

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-thuoc-van-hanh-nguon-kho-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 0
  verified_at: 2026-12-20T22:16:24Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-thuoc-van-hanh-nguon-kho-SUITE-lint-r3
  exit_code: 0
  verified_at: 2026-12-20T22:16:24Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-thuoc-van-hanh-nguon-kho-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r3
  exit_code: 1
  verified_at: 2026-12-20T22:16:24Z
  output: |
    Lệnh này không gắn eval nào của hợp đồng. Hai ca quá hạn 120000ms: «SL1-AC-8 thị trường chỉ có tin cấp thị trường vẫn hiện tin, không báo đang thu thập» (tests/s03-len-cong.test.tsx) và «TL-AC-2/3/4/5 thẻ và bảng Độ phủ trên fixture» (tests/ty-le-listing-gop.test.tsx). Ca «TL-AC-6 câu chú thích của thẻ khu vực gộp» đỏ theo dây chuyền vì ca TL-AC-2/3/4/5 phải chạy trước. Ba ca DTD-1/2/3 xanh.

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-thuoc-van-hanh-nguon-kho-SUITE-test_a-r3
  exit_code: 0
  verified_at: 2026-12-20T22:16:24Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-thuoc-van-hanh-nguon-kho-SUITE-test_b-r3
  exit_code: 0
  verified_at: 2026-12-20T22:16:24Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-thuoc-van-hanh-nguon-kho-SUITE-test_that-r3
  exit_code: 0
  verified_at: 2026-12-20T22:16:24Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-thuoc-van-hanh-nguon-kho-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-12-20T22:16:24Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-thuoc-van-hanh-nguon-kho-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2026-12-20T22:16:24Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-thuoc-van-hanh-nguon-kho-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r3
  exit_code: 0
  verified_at: 2026-12-20T22:16:24Z

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round 2 — baseline khong do lai round nay. Field baseline cua tung eval ghi n-a (round nay khong do). Khong eval nao bi liet ke la khong-phan-biet. Lenh suite xanh-ca-hai-phia la regression-guard binh thuong.

## Variance

none — every multi-run eval is uniform

## Iterations

Round 3: 13 eval của hợp đồng xanh hết; lệnh suite `app_ui` (cd app && npm test) quá hạn 120 giây ở hai ca nên đỏ, không gắn eval nào. Trả về để xử lý lệnh suite này rồi chấm lại. Lịch sử round 1 và round 2 ở các báo cáo trước.

