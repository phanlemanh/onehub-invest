---
schema_version: 2
feature_slug: thuoc-tt1-theo-chu-giu-cho
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: c82ef209588fa228b37568eae56777ff1e65586b
human_signoff: Mạnh 2026-12-23
---

# Evidence Report: thuoc-tt1-theo-chu-giu-cho

lệnh eval chạy với môi trường của phiên chấm — kho chưa khai feature_loop.eval_blank_env

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | script | PASS |

## Evidence

- eval: E1
  run_id: minted-thuoc-tt1-theo-chu-giu-cho-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-tt1-theo-chu-giu-cho/rang/chay.sh
  verified_at: 2026-12-23T04:37:06Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E2
  run_id: minted-thuoc-tt1-theo-chu-giu-cho-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-tt1-theo-chu-giu-cho/rang/chay.sh
  verified_at: 2026-12-23T04:37:06Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E3
  run_id: minted-thuoc-tt1-theo-chu-giu-cho-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-tt1-theo-chu-giu-cho/rang/chay.sh
  verified_at: 2026-12-23T04:37:06Z
  output: |
    ℹ duration_ms 146.156791

    __EXIT=0

- eval: E4
  run_id: minted-thuoc-tt1-theo-chu-giu-cho-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-tt1-theo-chu-giu-cho/rang/chay.sh
  verified_at: 2026-12-23T04:37:06Z
  output: |
    may-phu-xuat-xu: M5 phu

    __EXIT=0

- eval: E5
  run_id: minted-thuoc-tt1-theo-chu-giu-cho-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-tt1-theo-chu-giu-cho/rang/chay.sh
  verified_at: 2026-12-23T04:37:06Z
  output: |
    ℹ duration_ms 386.267625

    __EXIT=0

- eval: E6
  run_id: minted-thuoc-tt1-theo-chu-giu-cho-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/thuoc-tt1-theo-chu-giu-cho/rang/chay.sh
  verified_at: 2026-12-23T04:37:06Z
  output: |
    ℹ duration_ms 354.232792

    __EXIT=0

- eval: E7
  run_id: minted-thuoc-tt1-theo-chu-giu-cho-E7-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.script.tt1_e9
  verified_at: 2026-12-23T04:37:06Z
  output: |
    E9 ĐẠT

    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-thuoc-tt1-theo-chu-giu-cho-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-23T04:37:06Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-thuoc-tt1-theo-chu-giu-cho-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-23T04:37:06Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-thuoc-tt1-theo-chu-giu-cho-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-23T04:37:06Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-thuoc-tt1-theo-chu-giu-cho-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-23T04:37:06Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-thuoc-tt1-theo-chu-giu-cho-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-23T04:37:06Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-thuoc-tt1-theo-chu-giu-cho-SUITE-test_that-r2
  exit_code: 0
  verified_at: 2026-12-23T04:37:06Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-thuoc-tt1-theo-chu-giu-cho-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-23T04:37:06Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-thuoc-tt1-theo-chu-giu-cho-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-23T04:37:06Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-thuoc-tt1-theo-chu-giu-cho-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2026-12-23T04:37:06Z

## Known limits

- E4 dựng lại môi trường của job trên máy chấm, không phải lượt GitHub thật. Điều kiện gộp của hợp đồng: đọc nhật ký lượt CI của PR, đủ tên từng ca DB của thước và 0 ca bỏ qua ở tệp này.
- E5 đo «không nối DB» bằng cách đếm mọi kết nối mạng của tiến trình con, thay cho cổng 5433 giả ghi trong chữ của eval (sổ quyết định d-20261223T004826Z-10).
- Ca canh AC-6 chỉ bắt tệp gọi thoát tiến trình, không bắt tệp bọc ca trong `if` rồi im lặng khi thiếu DB.
- Phần đuôi nhật ký của các eval không in tên từng ca; của E7 chỉ có dòng «E9 ĐẠT», không có bảng số theo nguồn × ngày, nên báo cáo này không xác nhận lại con số ở mục «Đường đo».
- Phần đuôi nhật ký của các lệnh suite không cho biết từng lệnh đã chạy bộ test hay tự bỏ qua vì không đổi.
- Ca E2 của thước vòng phút (BT22) không nằm trong các lệnh chấm vòng này. Sổ quyết định d-20261223T043329Z-12 ghi phần chiếu của 460 đã trả về như ở main; báo cáo này không chạy ca ấy để xác nhận.
- `verified_at` chỉ ghi ngày: kết quả máy chuyển xuống không kèm giờ chạy.

## Ngoài hợp đồng

Năm phát hiện ngoài hợp đồng chờ người quyết ở Cổng Bằng chứng, chi tiết trong `review-findings.md`. Hai mục mức vừa: `paths` của E7, E2, E3 thiếu tệp nguồn mà phép đo đọc; E4 kiểm việc xoá DB thử mà không có đối chứng dương. Ba mục còn lại mức thấp.

## Analyst

none — moi eval feature deu red tren baseline (co phan biet)

Lưu ý khi đọc dòng trên: chỉ E7 được đo trên baseline, E1–E6 không đo. Sổ quyết định d-20261223T002723Z-5 ghi phép đo cũ của E7 đã đỏ ở mọi lượt chạy từ 08/12 vì số nền gõ tay hết hạn, nên kết quả đỏ trên baseline của E7 chưa đủ để chứng minh eval phân biệt được thay đổi của vòng này.

Baseline khong do:

- bash _acceptance/thuoc-tt1-theo-chu-giu-cho/rang/chay.sh E1: bo qua baseline: tep _acceptance/thuoc-tt1-theo-chu-giu-cho/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 284b1ff4d410889b81461d2d4be9fd07b4165617 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-tt1-theo-chu-giu-cho/rang/chay.sh E2: bo qua baseline: tep _acceptance/thuoc-tt1-theo-chu-giu-cho/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 284b1ff4d410889b81461d2d4be9fd07b4165617 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-tt1-theo-chu-giu-cho/rang/chay.sh E3: bo qua baseline: tep _acceptance/thuoc-tt1-theo-chu-giu-cho/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 284b1ff4d410889b81461d2d4be9fd07b4165617 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-tt1-theo-chu-giu-cho/rang/chay.sh E4: bo qua baseline: tep _acceptance/thuoc-tt1-theo-chu-giu-cho/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 284b1ff4d410889b81461d2d4be9fd07b4165617 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-tt1-theo-chu-giu-cho/rang/chay.sh E5: bo qua baseline: tep _acceptance/thuoc-tt1-theo-chu-giu-cho/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 284b1ff4d410889b81461d2d4be9fd07b4165617 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/thuoc-tt1-theo-chu-giu-cho/rang/chay.sh E6: bo qua baseline: tep _acceptance/thuoc-tt1-theo-chu-giu-cho/rang/chay.sh co o cay dang kiem nhung chua co o merge-base 284b1ff4d410889b81461d2d4be9fd07b4165617 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: E1–E7 đạt, các lệnh suite đạt (cây 08228ab9f). Bảy phát hiện ngoài hợp đồng. Sau đó nhánh sửa tiếp: trả phần chiếu của 460 về như ở main cho ca BT22, vá ba chỗ hở của phép đo, ghi rõ hai thước khác mốc (sổ quyết định d-20261223T043329Z-12 đến -14).
Round 2: E1–E7 đạt, các lệnh suite đạt (cây e8ea1ad01). Năm phát hiện ngoài hợp đồng chuyển người quyết.

### Re-pin lần 1 — 2026-12-23, do lấy main c0f8ac261 sau chữ ký
run_id: repin-20261223T140812Z-91923
sha: c82ef209588fa228b37568eae56777ff1e65586b · suites: 9 lệnh exit 0 · evals: 7/7 eval máy đạt kỳ vọng · giữ theo phần đổi từ e8ea1ad (paths không giao phần đổi, không chạy lại): E1←minted-thuoc-tt1-theo-chu-giu-cho-E1-r2, E2←minted-thuoc-tt1-theo-chu-giu-cho-E2-r2, E3←minted-thuoc-tt1-theo-chu-giu-cho-E3-r2, E5←minted-thuoc-tt1-theo-chu-giu-cho-E5-r2, E7←minted-thuoc-tt1-theo-chu-giu-cho-E7-r2 · chạy lại theo phần đổi: E4 (vùng bị chạm: scripts/suite-neu-doi.mjs), E6 (vùng bị chạm: scripts/canh-bao-bang-job.test.mjs)
