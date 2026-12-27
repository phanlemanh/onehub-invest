---
schema_version: 2
feature_slug: hang-viec-chay-bong-s06
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 9d314578aaa5e4d56b5fe4a82b88ef66c62c1eaf
human_signoff: Mạnh 2026-12-26
---

# Evidence Report: hang-viec-chay-bong-s06

còn 4 mục trong hợp đồng chưa định đoạt — người quyết ở Cổng Bằng chứng


Vòng 3: 13 eval của hợp đồng và 9 lệnh suite đều đạt, chờ người quyết ở Cổng Bằng chứng. Máy đạt hết chưa có nghĩa là hết lỗi. Bốn mục trong hợp đồng gồm: ba mục cùng một kẽ hở của AC-9 (rào của migration 185 vẫn cho thêm bước vào quyết định cũ, và ca thử không có ô đó), một mục của AC-1 (danh sách hơn nửa vùng luôn rỗng thì mọi lượt chờ 60 phút). Sổ quyết định đã ghi hai việc này là giới hạn (dòng d-20261225T234522Z-39 và d-20261226T012907Z-45), chưa phải lời nhận của Mạnh. Đọc `review-findings.md` trước khi ký.

Sổ quyết định (dòng d-20261226T013332Z-46) còn ghi: ba lượt soát phần đổi trước lượt chấm này chưa lượt nào kết luận sạch, và nếu lượt 3 xếp một mục vào lỗi trong hợp đồng thì dừng, trình Mạnh, không có lượt 4. Dòng ấy nêu ba giới hạn để Mạnh quyết: danh sách hơn nửa luôn rỗng thì máy chờ 60 phút mà báo cáo không đỏ; hai lượt chồng nhau có thể đếm thừa một; thu tay bị chặn trước mốc đo rồi lượt lịch cũng bị chặn thì lượt lịch ra ngoài lịch thay vì nạp hỏng.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-7 | test | PASS |
| E9 | AC-8 | test | PASS |
| E10 | AC-8 | test | PASS |
| E11 | AC-9 | test | PASS |
| E12 | AC-9 | script | PASS |
| E13 | AC-8 | script | PASS |

## Evidence

Ghi chú về giờ: giờ riêng của từng lệnh không được ghi lại. `verified_at` dưới đây là một mốc chung của vòng, lấy từ dấu giờ trong tên nhật ký lệnh dài của vòng 3 (`r3-l13-1-20261226014822`), tức lúc làn lệnh bắt đầu, không phải lúc từng lệnh xong.

Các eval E1, E3, E5, E6, E8, E9, E11 chung một lệnh, nên đoạn output của chúng giống nhau.

- eval: E1
  run_id: minted-hang-viec-chay-bong-s06-E1-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvb_db
  verified_at: 2026-12-26T01:48:22Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E2
  run_id: minted-hang-viec-chay-bong-s06-E2-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvb_thuan
  verified_at: 2026-12-26T01:48:22Z
  output: |
    ℹ duration_ms 702.024209

    __EXIT=0

- eval: E3
  run_id: minted-hang-viec-chay-bong-s06-E3-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvb_db
  verified_at: 2026-12-26T01:48:22Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E4
  run_id: minted-hang-viec-chay-bong-s06-E4-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.hvb_lich_su
  verified_at: 2026-12-26T01:48:22Z
  output: |
    HVB-AC-4 đạt: ba pha nhịp cùng số với bộ đếm riêng · {"snapshots":746,"batches":354,"runs":116,"runsByRegions":{"2":10,"3":24,"5":10,"6":72},"loadMatch":115,"loadFailed":1,"stepRuns":73,"stepMatch":73,"unclear":0,"outOfSche

    __EXIT=0

- eval: E5
  run_id: minted-hang-viec-chay-bong-s06-E5-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvb_db
  verified_at: 2026-12-26T01:48:22Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E6
  run_id: minted-hang-viec-chay-bong-s06-E6-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvb_db
  verified_at: 2026-12-26T01:48:22Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E7
  run_id: minted-hang-viec-chay-bong-s06-E7-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.hvb_diff
  verified_at: 2026-12-26T01:48:22Z
  output: |
    HVB-AC-7 đạt: 44 tệp đổi, 0 tệp trong scripts/, collector/, pipeline/cron/ · bốn tệp thử BT5, BT6 nguyên · 4619 dòng thêm, 0 dòng mang tên của 6 nguồn · kho tạm đạt

    __EXIT=0

- eval: E8
  run_id: minted-hang-viec-chay-bong-s06-E8-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvb_db
  verified_at: 2026-12-26T01:48:22Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E9
  run_id: minted-hang-viec-chay-bong-s06-E9-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvb_db
  verified_at: 2026-12-26T01:48:22Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E10
  run_id: minted-hang-viec-chay-bong-s06-E10-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.slm_db
  verified_at: 2026-12-26T01:48:22Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E11
  run_id: minted-hang-viec-chay-bong-s06-E11-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvb_db
  verified_at: 2026-12-26T01:48:22Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E12
  run_id: minted-hang-viec-chay-bong-s06-E12-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.hvb_ho_so_ap
  verified_at: 2026-12-26T01:48:22Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

- eval: E13
  run_id: minted-hang-viec-chay-bong-s06-E13-r3
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.slm_bt5
  verified_at: 2026-12-26T01:48:22Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-hang-viec-chay-bong-s06-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 0
  verified_at: 2026-12-26T01:48:22Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-hang-viec-chay-bong-s06-SUITE-lint-r3
  exit_code: 0
  verified_at: 2026-12-26T01:48:22Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-hang-viec-chay-bong-s06-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r3
  exit_code: 0
  verified_at: 2026-12-26T01:48:22Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-hang-viec-chay-bong-s06-SUITE-test_a-r3
  exit_code: 0
  verified_at: 2026-12-26T01:48:22Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-hang-viec-chay-bong-s06-SUITE-test_b-r3
  exit_code: 0
  verified_at: 2026-12-26T01:48:22Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: r3-l13-1-20261226014822
  exit_code: 0
  verified_at: 2026-12-26T01:48:22Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-hang-viec-chay-bong-s06-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-12-26T01:48:22Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-hang-viec-chay-bong-s06-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2026-12-26T01:48:22Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-hang-viec-chay-bong-s06-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r3
  exit_code: 0
  verified_at: 2026-12-26T01:48:22Z

Lệnh `pipeline_that` chạy trên máy phụ và tự bỏ qua một ca chỉ dành cho máy thu (ON22-AC-10, tệp `pipeline/scripts/ops-facts-so-tong-hop.test.mjs`). Nhật ký: `.acceptance-runs/hang-viec-chay-bong-s06/s4-lenh-dai/r3-l13-1-20261226014822.log`.

## Known limits

## Ngoài hợp đồng

## Analyst

carried tu round 2 — baseline khong do lai round nay

Eval không phân biệt (đạt cả trên nhánh lẫn trên mốc so sánh, theo lần đo ở vòng 2):

- E10 (`bash db/db-thu.sh oneinvest_suite_slm --chay-trong node --test --test-concurrency=1 pipeline/scripts/so-luot-chay-moi-job.test.mjs`): lính canh hồi quy có chủ ý cho bộ thử BT6.
- E13 (`bash _acceptance/so-luot-chay-moi-job/probes/bo-thu-bt5.sh`): lính canh hồi quy có chủ ý cho bộ thử BT5.

Baseline khong do:

- Vòng này không đo lại mốc so sánh vì `evals.yaml` không đổi từ lần đo ở vòng 2, nên mọi khối eval ghi n-a.
- Ở vòng 2, các lệnh của E1, E2, E3, E4, E5, E6, E7, E8, E9, E11, E12 không đo được trên mốc so sánh vì tệp lệnh chưa có ở đó (eval mới, chạy trên mã cũ không phân biệt gì).

## Variance

none — mọi eval chạy một lần, không có eval ngẫu nhiên.

## Iterations

Round 1: BLOCKED — 13 eval đạt; lệnh suite `pipeline_that` chưa xong khi bên chấm dừng chờ; bốn lệnh suite `agent`, `app_ui`, `pipeline_a`, `pipeline_b` đỏ.
Round 2: PENDING-JUDGMENT — 13 eval và 9 lệnh suite đạt trên commit 52158b844ecd2bccd6cdf3c8a6c65121939e4d72; còn mục trong hợp đồng ở AC-6 và AC-9.
Round 3: PENDING-JUDGMENT — 13 eval và 9 lệnh suite đạt trên commit 4faf4d0c1514fc203fa2847359a4e99f5aa4f0ec, sau các bản sửa AC-1, AC-2, AC-3, AC-5, AC-6 giữa hai vòng; còn 4 mục trong hợp đồng ở AC-1 và AC-9. Sổ quyết định ghi không có vòng 4, trình Mạnh.

### Re-pin lần 1 — 2026-12-26, do lấy main có BT33 lượt ngắn hiện «Xong» ngay, đổi bộ nạp sổ lượt chạy; git tắt bảo trì nền trong làn
run_id: repin-20261226T183734Z-74116
sha: 9d314578aaa5e4d56b5fe4a82b88ef66c62c1eaf · suites: 9 lệnh exit 0 · evals: 13/13 eval máy đạt kỳ vọng · giữ theo phần đổi từ 4faf4d0 (paths không giao phần đổi, không chạy lại): E1←minted-hang-viec-chay-bong-s06-E1-r3, E2←minted-hang-viec-chay-bong-s06-E2-r3, E3←minted-hang-viec-chay-bong-s06-E3-r3, E4←minted-hang-viec-chay-bong-s06-E4-r3, E6←minted-hang-viec-chay-bong-s06-E6-r3, E7←minted-hang-viec-chay-bong-s06-E7-r3, E8←minted-hang-viec-chay-bong-s06-E8-r3, E11←minted-hang-viec-chay-bong-s06-E11-r3, E12←minted-hang-viec-chay-bong-s06-E12-r3 · chạy lại theo phần đổi: E5 (vùng bị chạm: pipeline/so-luot-chay/doc.mjs), E9 (vùng bị chạm: docs/ops/canh-bao-day.md), E10 (vùng bị chạm: pipeline/scripts/so-luot-chay-moi-job.test.mjs), E13 (vùng bị chạm: pipeline/so-luot-chay/doc.mjs)
