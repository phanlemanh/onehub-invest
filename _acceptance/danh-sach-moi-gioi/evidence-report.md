---
schema_version: 2
feature_slug: danh-sach-moi-gioi
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: cee9c56c7e2259c0a0013332b1baccfc1626cc4b
human_signoff: Mạnh 2026-12-19
---

# Evidence Report: danh-sach-moi-gioi

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | test | PASS |
| E8 | AC-8 | test | PASS |
| E9 | AC-9 | script | PASS |
| E10 | AC-9 | ui-check | PASS |
| E11 | AC-9 | script | PASS |
| E12 | AC-9 | script | PASS |
| E14 | AC-3 | script | PASS (giới hạn đã khai) |
| E13 | AC-7 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-danh-sach-moi-gioi-E1-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ds_moi_gioi
  verified_at: 2026-12-18T16:17:27Z
  output: |
    ℹ duration_ms 5352.519375

- eval: E2
  run_id: minted-danh-sach-moi-gioi-E2-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ds_moi_gioi
  verified_at: 2026-12-18T16:17:27Z
  output: |
    ℹ duration_ms 5352.519375

- eval: E3
  run_id: minted-danh-sach-moi-gioi-E3-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ds_moi_gioi
  verified_at: 2026-12-18T16:17:27Z
  output: |
    ℹ duration_ms 5352.519375

- eval: E4
  run_id: minted-danh-sach-moi-gioi-E4-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ds_moi_gioi
  verified_at: 2026-12-18T16:17:27Z
  output: |
    ℹ duration_ms 5352.519375

- eval: E5
  run_id: minted-danh-sach-moi-gioi-E5-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ds_moi_gioi
  verified_at: 2026-12-18T16:17:27Z
  output: |
    ℹ duration_ms 5352.519375

- eval: E6
  run_id: minted-danh-sach-moi-gioi-E6-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ds_moi_gioi
  verified_at: 2026-12-18T16:17:27Z
  output: |
    ℹ duration_ms 5352.519375

- eval: E7
  run_id: minted-danh-sach-moi-gioi-E7-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ds_moi_gioi
  verified_at: 2026-12-18T16:17:27Z
  output: |
    ℹ duration_ms 5352.519375

- eval: E8
  run_id: minted-danh-sach-moi-gioi-E8-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.ds_moi_gioi
  verified_at: 2026-12-18T16:17:27Z
  output: |
    ℹ duration_ms 5352.519375

- eval: E9
  run_id: minted-danh-sach-moi-gioi-E9-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.dsm_e9
  verified_at: 2026-12-18T16:17:27Z
  output: |
    DSM-AC-9 đạt

- eval: E10
  run_id: E10-danh-sach-moi-gioi-r4
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.ui_check
  verified_at: 2026-12-18T16:17:27Z
  screenshot: evidence/E10-step1.png
  observed: |
    step1: 1280 sang, khong loc. Hang so 5 o: Moi gioi 7.486, Dang hoat dong 6.413, San sang goi · so xac minh 6.402, San sang goi · so suy ra 374, Chua co so 710; bang dem doc lap 7486/6413/6402/374/710, lech 0. Bang nguoi xep theo diem. step2: loc Tan Son Nhi + So xac minh: 683/610/648/2/33 = dem doc lap; nhan «Xep theo diem theo khu»; 11+ hang dau co ten, SDT, nhan xanh «so xac minh», cot Diem kem «theo khu», giam dan. step3: sheet ben phai «Duong Dang Phuc» 1/100 (dung nguoi dau hang step2), cac o so hoat dong, ban do, bang phuong/du an, khung Lien he, nut «Mo ho so»; khung Lien he hep, chu chong nhe; khong email/ngay sinh/gioi tinh. step4: loc So suy ra: 4 nguoi, nhan tim «so suy ra» tung hang, hang so van 683/610/648/2/33. step5: giao dien toi doc ro, tuong phan tot, nhan xanh doc duoc. step6: 390 px sang, the so xep cot, khong cuon ngang (scrollWidth=clientWidth=390). step7: viewer: bo loc chi con Nguon/Khu/Du an/Muc hoat dong, khong loc lien he, khong cot Diem, ten va so hien «An voi vai Nguoi xem» (hang chi hien ma pty_), hang so 5 o van hien; thanh ben khong lo email (da che). Doi chieu expected: khop.
  network_observed: n-a (driver)

- eval: E11
  run_id: design-gate-7ea70f1cdf
  exit_code: 0
  baseline: red
  verifier: config:executors.design.dsm_gate
  verified_at: 2026-12-18T16:17:27Z
  output: |
    design-gate (a11y/slop) xanh trên /ops/people và từng tệp people-*

- eval: E12
  run_id: minted-danh-sach-moi-gioi-E12-r4
  exit_code: 0
  baseline: green
  verifier: config:executors.design.floor
  verified_at: 2026-12-18T16:17:27Z
  output: |
    design-floor-s4 không báo hex thô mới

- eval: E14
  run_id: minted-danh-sach-moi-gioi-E14-r4
  exit_code: 4
  baseline: n-a
  verifier: config:executors.script.dsm_e14
  verified_at: 2026-12-18T16:17:27Z
  output: |
    DSM-AC-3 chỉ mục lọc dự án vượt trần — giới hạn đã biết, chờ hàng tính sẵn dự án của tin

- eval: E13
  run_id: minted-danh-sach-moi-gioi-E13-r4
  exit_code: 0
  baseline: red
  verifier: config:executors.test.danh_ba_ops
  verified_at: 2026-12-18T16:17:27Z
  output: |
    ℹ duration_ms 5725.939209

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-danh-sach-moi-gioi-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r4
  exit_code: 0
  verified_at: 2026-12-18T16:17:27Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-danh-sach-moi-gioi-SUITE-lint-r4
  exit_code: 0
  verified_at: 2026-12-18T16:17:27Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-danh-sach-moi-gioi-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r4
  exit_code: 0
  verified_at: 2026-12-18T16:17:27Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-danh-sach-moi-gioi-SUITE-test_a-r4
  exit_code: 0
  verified_at: 2026-12-18T16:17:27Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-danh-sach-moi-gioi-SUITE-test_b-r4
  exit_code: 0
  verified_at: 2026-12-18T16:17:27Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-danh-sach-moi-gioi-SUITE-test_that-r4
  exit_code: 0
  verified_at: 2026-12-18T16:17:27Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-danh-sach-moi-gioi-SUITE-test_lint_rules-r4
  exit_code: 0
  verified_at: 2026-12-18T16:17:27Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-danh-sach-moi-gioi-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r4
  exit_code: 0
  verified_at: 2026-12-18T16:17:27Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-danh-sach-moi-gioi-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r4
  exit_code: 0
  verified_at: 2026-12-18T16:17:27Z

## Known limits

- E14 (AC-3) dat-co-gioi-han: ma thoat 4 la ket qua DA KHAI TRUOC cua eval nay, khong phai mot luot truot. Lenh: cd app && bash ../db/db-thu.sh oneinvest_suite_dsme14 --chay node --import tsx tests/danh-sach-moi-gioi-that.ts --chi-e14

## Ngoài hợp đồng

## Analyst

Eval không phân biệt (xanh cả trên HEAD lẫn baseline):
- E12: sàn thiết kế M1 xanh cả hai phía; là regression-guard có chủ ý.

Baseline khong do:
- cd app && bash ../db/db-thu.sh oneinvest_suite_dsm --chay node --import tsx --test --test-concurrency=1 tests/danh-sach-moi-gioi.test.tsx tests/danh-sach-moi-gioi-sheet.test.tsx: bo qua baseline: tep app/tests/danh-sach-moi-gioi.test.tsx co o cay dang kiem nhung chua co o merge-base f24e65c830ee4366c82280e11f72be3deda8843c — eval moi, chay tren code cu khong phan biet gi
- cd app && bash ../db/db-thu.sh oneinvest_suite_dsme9 --chay node --import tsx tests/danh-sach-moi-gioi-that.ts --chi-e9: bo qua baseline: tep app/tests/danh-sach-moi-gioi-that.ts co o cay dang kiem nhung chua co o merge-base f24e65c830ee4366c82280e11f72be3deda8843c — eval moi, chay tren code cu khong phan biet gi
- cd app && bash ../db/db-thu.sh oneinvest_suite_dsme14 --chay node --import tsx tests/danh-sach-moi-gioi-that.ts --chi-e14: bo qua baseline: tep app/tests/danh-sach-moi-gioi-that.ts co o cay dang kiem nhung chua co o merge-base f24e65c830ee4366c82280e11f72be3deda8843c — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval nhiều lượt đều đồng đều (mọi eval chạy một lượt, xác định).

## Iterations

Round 1-3: lịch sử các vòng trước đã được thay bằng báo cáo này.
Round 4: toàn bộ eval đạt; E14 đạt có giới hạn đã khai (mục mục lọc dự án vượt trần, chờ hàng tính sẵn dự án của tin). Không có mục judgment, không có eval nhiều lượt.

### Re-pin lần 1 — 2026-12-19, do hoá cũ do sửa Ngoài-3 ?page= cực lớn (f7674035, Mạnh chọn Sửa ngay)
run_id: repin-20261219T001202Z-36246
sha: f767403540ada8dc9132af1cb43772da1b61da44 · suites: 9 lệnh exit 0 · evals: 13/13 eval máy đạt kỳ vọng · đạt-có-giới-hạn: E14=4 · ngoài làn máy: E10

### Re-pin lần 2 — 2026-12-19, do evals.yaml đổi paths (Treo-28) sau pin f7674035
run_id: repin-20261219T045220Z-56123
sha: cee9c56c7e2259c0a0013332b1baccfc1626cc4b · suites: 9 lệnh exit 0 · evals: 13/13 eval máy đạt kỳ vọng · đạt-có-giới-hạn: E14=4 · ngoài làn máy: E10
