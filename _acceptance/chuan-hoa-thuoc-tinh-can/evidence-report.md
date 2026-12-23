---
schema_version: 2
feature_slug: chuan-hoa-thuoc-tinh-can
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 99535ee4005d35b09e8c514ecd7142045a889138
human_signoff: Mạnh 2026-12-23
---

# Evidence Report: chuan-hoa-thuoc-tinh-can

Vòng 2. Mười eval máy và chín lệnh suite đều xanh. Lượt đầu của vòng 2 dừng ở BLOCKED vì lệnh suite `pipeline_that` chưa chạy xong. Lượt chạy lại đã có kết quả của lệnh đó: 37 ca đạt trên M5, thời lượng khoảng 109 phút. Trong lệnh này một ca chỉ chạy được trên máy thu đã bị bỏ qua (ON22-AC-10, thuộc `pipeline/scripts/ops-facts-so-tong-hop.test.mjs`).

Phần soát mã không ghi lỗi nào trong hợp đồng. Có 18 mục ngoài hợp đồng chờ người định tuyến ở `review-findings.md`; một số mục trùng nội dung với nhau.

`verified_at` là mốc khởi làn lệnh dài của lượt chạy lại, đọc từ tên tệp nhật ký `r2-l9-1-20261222145702.log` và `r2-l16-1-20261222145702.log`. Đây không phải giờ kết thúc của từng lệnh.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | test | PASS |
| E8 | AC-7 | script | PASS |
| E9 | AC-8 | script | PASS |
| E10 | AC-9 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-chuan-hoa-thuoc-tinh-can-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chuan-hoa-thuoc-tinh-can/probes/thuan.sh
  verified_at: 2026-12-22T14:57:02Z
  output: |
    ℹ duration_ms 41.775083

    __EXIT=0

- eval: E2
  run_id: minted-chuan-hoa-thuoc-tinh-can-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chuan-hoa-thuoc-tinh-can/probes/thuan.sh
  verified_at: 2026-12-22T14:57:02Z
  output: |
    ℹ duration_ms 47.127917

    __EXIT=0

- eval: E3
  run_id: minted-chuan-hoa-thuoc-tinh-can-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chuan-hoa-thuoc-tinh-can/probes/thuan.sh
  verified_at: 2026-12-22T14:57:02Z
  output: |
    ℹ duration_ms 46.747792

    __EXIT=0

- eval: E4
  run_id: minted-chuan-hoa-thuoc-tinh-can-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chuan-hoa-thuoc-tinh-can/probes/db.sh
  verified_at: 2026-12-22T14:57:02Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E5
  run_id: minted-chuan-hoa-thuoc-tinh-can-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chuan-hoa-thuoc-tinh-can/probes/db.sh
  verified_at: 2026-12-22T14:57:02Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E6
  run_id: minted-chuan-hoa-thuoc-tinh-can-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chuan-hoa-thuoc-tinh-can/probes/db.sh
  verified_at: 2026-12-22T14:57:02Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E7
  run_id: minted-chuan-hoa-thuoc-tinh-can-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chuan-hoa-thuoc-tinh-can/probes/app.sh
  verified_at: 2026-12-22T14:57:02Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E8
  run_id: minted-chuan-hoa-thuoc-tinh-can-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chuan-hoa-thuoc-tinh-can/probes/pham-vi.sh
  verified_at: 2026-12-22T14:57:02Z
  output: |
    ℹ duration_ms 923.638333

    __EXIT=0

- eval: E9
  run_id: minted-chuan-hoa-thuoc-tinh-can-E9-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chuan-hoa-thuoc-tinh-can/probes/may-thu.sh
  verified_at: 2026-12-22T14:57:02Z
  output: |
    ok tổng 723 ô, sàn 650
    ok băm 424046 ô S16 có số không đổi sau khi ghi
    ok bản chiếu lên cloud sau --ghi: 0 dòng lệch
    ok chiều đỏ: bỏ lớp lọc thì 607 căn của bản chiếu mang số bù (4.7 s)
    ok --ghi lần hai: thêm 0, rút 0
    ok sau --rut băm view bằng trước khi ghi
    may-thu: đạt · 723 ô bù · 7 ô chờ căn
    may-phu-xuat-xu: M5 phu
    __EXIT=0

- eval: E10
  run_id: minted-chuan-hoa-thuoc-tinh-can-E10-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/chuan-hoa-thuoc-tinh-can/probes/tai-lieu.sh
  verified_at: 2026-12-22T14:57:02Z
  output: |
    tai-lieu: 56 ô bảng khớp thư viện · 4 điều kiện S17 · mappings S08, S10 · ap.md đủ 5 mục

    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-chuan-hoa-thuoc-tinh-can-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-22T14:57:02Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-chuan-hoa-thuoc-tinh-can-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-22T14:57:02Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-chuan-hoa-thuoc-tinh-can-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-22T14:57:02Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-chuan-hoa-thuoc-tinh-can-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-22T14:57:02Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-chuan-hoa-thuoc-tinh-can-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-22T14:57:02Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-chuan-hoa-thuoc-tinh-can-SUITE-test_that-r2
  exit_code: 0
  verified_at: 2026-12-22T14:57:02Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-chuan-hoa-thuoc-tinh-can-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-22T14:57:02Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-chuan-hoa-thuoc-tinh-can-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-22T14:57:02Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-chuan-hoa-thuoc-tinh-can-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2026-12-22T14:57:02Z

## Known limits

- Bảng quy đổi nhãn S10 vẫn xếp Shophouse, TMDV là mặt bằng (commercial) theo quyết định 18/11. Chữ ký này không chốt lại điều đó. Lượt áp này không ghi ô loại nhà nào. Sau khi DA79 nối dự án S10, chưa chạy --ghi cho S10 tới khi đổi xong bảng quy đổi nhãn. Mạnh chốt 23/12 lúc 14:06 (ROADMAP §3 mục 81): shophouse có đất riêng là nhà phố, shop chân toà vẫn là mặt bằng; đổi mã sau khi DA12 xong. (Phiên giữ hồ sơ thêm 23/12 theo lời giám sát, sau lượt chấm; không đổi mã, không chấm lại.)

## Ngoài hợp đồng

## Analyst

carried tu round 2 — baseline khong do lai round nay

Eval không phân biệt (xanh ở cả nhánh lẫn baseline): none. Không eval nào được ghi là xanh ở cả hai phía. Baseline cũng không đo được eval nào, nên chưa chứng được các eval này đỏ trên code cũ.

### Baseline khong do

Lý do ghi ở lần đo baseline cuối: các tệp probe của E1 đến E10 (`thuan.sh`, `db.sh`, `app.sh`, `pham-vi.sh`, `may-thu.sh`, `tai-lieu.sh`) chưa có ở merge-base `619e2029c0702043d16e689b6f46f8332a2d6d20`. Đây là eval mới, chạy trên code cũ không phân biệt được gì.

## Variance

none — không eval nào chạy nhiều lần có kết quả lẫn lộn.

## Iterations

Round 1: E1 đến E10 và các lệnh suite đều xanh; REJECT do lỗi soát mã nằm trong hợp đồng (AC-7: phát biểu nguồn kho vẫn lên cloud qua bản chiếu và E8 không đo được; AC-5: rào --db-that bị bỏ qua khi chuỗi kết nối không ghi tên DB). Trả về bước làm mã.

Round 2: lượt đầu BLOCKED vì lệnh suite pipeline_that chưa chạy xong lúc ngừng chờ. Lượt chạy lại: E1 đến E10 và chín lệnh suite xanh, soát mã không ghi lỗi trong hợp đồng.


### Re-pin lần 1 — 2026-12-23, do lấy main d30cdb7f9 có migration 176, 178-180 và sync-cloud mới
run_id: repin-20261223T104946Z-90297
sha: 99535ee4005d35b09e8c514ecd7142045a889138 · suites: 9 lệnh exit 0 · evals: 10/10 eval máy đạt kỳ vọng · giữ theo phần đổi từ d206383 (paths không giao phần đổi, không chạy lại): E1←minted-chuan-hoa-thuoc-tinh-can-E1-r2, E2←minted-chuan-hoa-thuoc-tinh-can-E2-r2, E3←minted-chuan-hoa-thuoc-tinh-can-E3-r2, E4←minted-chuan-hoa-thuoc-tinh-can-E4-r2, E5←minted-chuan-hoa-thuoc-tinh-can-E5-r2, E6←minted-chuan-hoa-thuoc-tinh-can-E6-r2, E7←minted-chuan-hoa-thuoc-tinh-can-E7-r2, E9←minted-chuan-hoa-thuoc-tinh-can-E9-r2 · chạy lại theo phần đổi: E8 (vùng bị chạm: db/migrations/176_doi_gia_cung_can.sql), E10 (vùng bị chạm: _acceptance/chuan-hoa-thuoc-tinh-can/ap.md)
