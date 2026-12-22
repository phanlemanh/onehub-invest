---
schema_version: 2
feature_slug: gia-mot-dem-s01
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: b0dd232eb5180ac917043ac4a36a1cf766fa1608
human_signoff: Mạnh 2026-12-22
---

# Evidence Report: gia-mot-dem-s01

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS (mang từ vòng 1) |
| E2 | AC-2 | test | PASS (mang từ vòng 1) |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-4 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-gia-mot-dem-s01-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: pipeline/scripts/s01-gia.test.mjs
  verified_at: 2026-12-22T00:54:04Z
  carried_from_round: 1
  note: carry-forward từ round 1 — delta không chạm paths của eval
  output: |
    ℹ duration_ms 57.142708

    __EXIT=0

- eval: E2
  run_id: minted-gia-mot-dem-s01-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: pipeline/scripts/s01-gia.test.mjs
  verified_at: 2026-12-22T00:54:04Z
  carried_from_round: 1
  note: carry-forward từ round 1 — delta không chạm paths của eval
  output: |
    ℹ duration_ms 71.328834

    __EXIT=0

- eval: E3
  run_id: minted-gia-mot-dem-s01-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-22T08:24:41Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E4
  run_id: minted-gia-mot-dem-s01-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-22T08:24:41Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E5
  run_id: minted-gia-mot-dem-s01-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-22T08:24:41Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E6
  run_id: minted-gia-mot-dem-s01-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-22T08:24:41Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E7
  run_id: minted-gia-mot-dem-s01-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: db/db-thu.sh
  verified_at: 2026-12-22T08:24:41Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

- eval: E8
  run_id: minted-gia-mot-dem-s01-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-22T08:24:41Z
  output: |
    may-phu-xuat-xu: M5-2 phu-2

    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-gia-mot-dem-s01-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-22T08:24:41Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-gia-mot-dem-s01-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-22T08:24:41Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-gia-mot-dem-s01-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-22T08:24:41Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-gia-mot-dem-s01-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-22T08:24:41Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-gia-mot-dem-s01-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-22T08:24:41Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-gia-mot-dem-s01-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-22T08:24:41Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-gia-mot-dem-s01-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-22T08:24:41Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-gia-mot-dem-s01-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2026-12-22T08:24:41Z

## Known limits

## Ngoài hợp đồng

## Analyst

carried từ round 1 — baseline không đo lại round này

Eval không phân biệt (đạt trên cả nhánh lẫn baseline): none — danh sách mang sang từ round 1 là rỗng.

Baseline khong do:

- Round này không đo baseline vì evals.yaml không đổi từ lần đo ở round 1, nên mọi khối eval ghi n-a.
- Ở round 1, E1 đến E7 cũng không đo được: tệp mà lệnh trỏ tới chưa có ở merge-base nên chạy trên code cũ không phân biệt được gì. Vì vậy E1 đến E7 chưa có chứng cứ A/B. Chỉ E8 có kết quả (red ở round 1), và E8 là eval hạ tầng, không chấm tiêu chí nào.

Giới hạn của đầu ra ghi lại:

- Đuôi đầu ra của E1 đến E8 chỉ có vài dòng cuối. Các con số mà phép đo dự kiến in ra (như 24/24, 8/8, 4/4, 6/6, 5/5) không nằm trong phần ghi lại; phán đạt dựa trên mã thoát của lệnh.
- Đuôi đầu ra của các lệnh suite không cho biết bộ kiểm bên trong suite-neu-doi đã chạy hay được bỏ qua.
- E8 gọi scripts/suite-neu-doi.mjs, tệp này tự tính điểm rẽ nhánh, nên chạy lại sau khi gộp có thể xanh mà không chạy bộ kiểm nào.
- verified_at của các khối chạy ở round này là giờ khởi động lượt chấm (invokedAt trong s4-args.json); giờ kết thúc từng lệnh không được ghi. E1 và E2 giữ giờ của round 1.

## Variance

none — không eval nào chạy nhiều lần.

## Iterations

Round 1: E1 đến E8 đạt, không eval nào hỏng; có 9 phát hiện ngoài hợp đồng. Sau đó hồ sơ áp được sửa (sổ quyết định d-20261222T042439Z-29 và d-20261222T072235Z-30, dòng sau ghi đã sửa kèm Ngoài-1 tới Ngoài-4).
Round 2: một lượt chạy trước đó dừng giữa chừng, không có verdict (theo sổ quyết định). Lượt này chạy lại E3 đến E8 và các lệnh suite, mang sang E1 và E2; tất cả đạt. Có 2 phát hiện ngoài hợp đồng mới; 9 mục của round 1 được mang sang, không chấm lại.
