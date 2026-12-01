---
schema_version: 2
feature_slug: ten-du-an-tren-tin
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: df17abff48c93221f81ff601e1de32ab66439935
human_signoff:
---

# Evidence Report: ten-du-an-tren-tin (round 2)

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | ui-check | PASS |
| E8 | AC-8 | script | PASS |
| E9 | AC-9 | script | PASS |
| E10 | AC-9 | script | PASS |
| E11 | AC-9 | script | PASS |
| E13 | AC-6 | test | PASS |

không chạy theo hồ sơ: E12

## Evidence

- eval: E1
  run_id: minted-ten-du-an-tren-tin-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vt0_app
  verified_at: 2026-12-01T17:56:06Z
  output: |
    ℹ duration_ms 5451.564292
    __EXIT=0

- eval: E2
  run_id: minted-ten-du-an-tren-tin-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vt0_app
  verified_at: 2026-12-01T17:56:06Z
  output: |
    ℹ duration_ms 5451.564292
    __EXIT=0

- eval: E3
  run_id: minted-ten-du-an-tren-tin-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vt0_app
  verified_at: 2026-12-01T17:56:06Z
  output: |
    ℹ duration_ms 5451.564292
    __EXIT=0

- eval: E4
  run_id: minted-ten-du-an-tren-tin-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vt0_app
  verified_at: 2026-12-01T17:56:06Z
  output: |
    ℹ duration_ms 5451.564292
    __EXIT=0

- eval: E5
  run_id: minted-ten-du-an-tren-tin-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vt0_app
  verified_at: 2026-12-01T17:56:06Z
  output: |
    ℹ duration_ms 5451.564292
    __EXIT=0

- eval: E6
  run_id: minted-ten-du-an-tren-tin-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.vt0_app
  verified_at: 2026-12-01T17:56:06Z
  output: |
    ℹ duration_ms 5451.564292
    __EXIT=0

- eval: E7
  run_id: minted-ten-du-an-tren-tin-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: config:dev_server.start   # tác tử chấm lái trình duyệt trên bản dev của worktree (:3456); bản tổng hợp ghi tên script không có trong kho — sửa nhãn theo tiền lệ CG7
  verified_at: 2026-12-01T17:56:06Z
  screenshot: evidence/E7-step1.png
  observed: |
    E7-step1.png (1280 sang): luoi the tin ban; the hang 5 cot 1 co dong vi tri hai dong «Vinhomes Ocean Park 1 · Bát Tràng, Hà Nội · Đầu cao tốc Hà Nội – Hải…» (thi truong «Hà Nội» con nguyen, duong bi cat o cuoi). Cac the co du an khong duong hien «Vinhomes Ocean Park 1 · Gia Lâm, Hà Nội». Khong thay chu «Block». E7-step2.png (390 toi): nen toi, mot cot the, dong vi tri cung nhom hien du dang; anh ra 390x6165, khong cuon ngang (scrollWidth=clientWidth=390 do bang DOM). E7-step3.png: Trang tin «Căn hộ · 48 m² · 1 PN», khung Thong so gom Loai hinh, Dien tich, Phong ngu, «Toà · theo tin đăng R1», Tang, «Dự án Vinhomes Ocean Park 1», «Phường Gia Lâm», «Thị trường Thành phố Hà Nội». E7-step4.png: Trang tin «Căn hộ · 46 m² · 1 PN», Thong so chi co Loai hinh, Dien tich, Phong ngu, «Toà · theo tin đăng PR6» va mot dong «Thị trường Thành phố Hà Nội», khong Du an/Phuong. Tat ca khop Expected.
  network_observed: n-a (driver)
  output: |
    PASS A4 Trang tin cap thi truong (HTTP 200, khong co phuong, khong co du an): Thong so chi co mot dong «Thị trường Thành phố Hà Nội» (cung «Toà · theo tin đăng PR6»).
    PASS A5 Khong con chu «Block»: grep tren HTML trang danh sach (0) va hai Trang tin (False).

- eval: E8
  run_id: minted-ten-du-an-tren-tin-E8-r1
  exit_code: 0
  verifier: config:executors.script.vt0_dem_may_thu
  verified_at: 2026-12-01T17:27:13Z
  carried_from_round: 1
  # carry-forward tu round 1 — delta khong cham paths cua eval

- eval: E9
  run_id: minted-ten-du-an-tren-tin-E9-r2
  exit_code: 0
  baseline: green
  verifier: config:executors.suite.app
  verified_at: 2026-12-01T17:56:06Z
  output: |
    typecheck va lint app sach
    __EXIT=0

- eval: E10
  run_id: minted-ten-du-an-tren-tin-E10-r2
  exit_code: 0
  baseline: green
  verifier: config:executors.design.vt0_gate
  verified_at: 2026-12-01T17:56:06Z
  output: |
    design gate chay tren offer-card.tsx va offer-body.tsx
    __EXIT=0

- eval: E11
  run_id: minted-ten-du-an-tren-tin-E11-r2
  exit_code: 0
  baseline: green
  verifier: config:executors.design.floor
  verified_at: 2026-12-01T17:56:06Z
  output: |
    __EXIT=0

- eval: E13
  run_id: minted-ten-du-an-tren-tin-E13-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.app_ui
  verified_at: 2026-12-01T17:56:06Z
  output: |
    ℹ duration_ms 783410.008625
    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-ten-du-an-tren-tin-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-01T17:56:06Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-ten-du-an-tren-tin-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-01T17:56:06Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-ten-du-an-tren-tin-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-01T17:56:06Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-ten-du-an-tren-tin-SUITE-test_that-r2
  exit_code: 0
  verified_at: 2026-12-01T17:56:06Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-ten-du-an-tren-tin-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-01T17:56:06Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-ten-du-an-tren-tin-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-01T17:56:06Z

## Known limits

## Ngoài hợp đồng

## Analyst

Eval không phân biệt (xanh trên cả HEAD lẫn baseline, chứng minh harness chứ không phải tính năng):

- E9: cd app && npx tsc --noEmit && npm run lint (kiểm typecheck và lint, giữ như regression-guard có chủ ý)
- E10: design gate trên offer-card.tsx và offer-body.tsx (regression-guard có chủ ý)
- E11: design-floor-s4 (regression-guard có chủ ý)

Baseline khong do:

- cd app && bash ../db/db-thu.sh oneinvest_suite_vt0 --chay node --import tsx --test --test-concurrency=1 tests/ten-du-an-tren-tin.test.tsx: bo qua baseline: tep app/tests/ten-du-an-tren-tin.test.tsx co o cay dang kiem nhung chua co o merge-base e3c375bc752c366723d049c58f5af2adea17023a — eval moi, chay tren code cu khong phan biet gi
- node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test': baseline vuot tran 180 giay/lenh — da dung ca cay tien trinh; BLOCKED ha tang, khong phai ket qua cua code cu

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: REJECT — dòng vị trí hai dòng, test Trang tin theo nhãn mới chưa khớp. Returned to implementation (commit 8598da05b).
Round 2: PASS — E1-E7, E9-E11, E13 chạy lại và xanh; E8 carry-forward từ round 1 (delta không chạm paths của eval); E12 không chạy theo hồ sơ.

### Re-pin lần 1 — 2026-12-01, do hoá cũ do gộp main 048644679 (HT48) vào nhánh
run_id: repin-20261201T201848Z-60562
sha: df17abff48c93221f81ff601e1de32ab66439935 · suites: 8 lệnh exit 0 · evals: 11/11 eval máy đạt kỳ vọng · không chạy theo hồ sơ: E12 · ngoài làn máy: E7 · AC không có chốt máy: AC-7, AC-10
