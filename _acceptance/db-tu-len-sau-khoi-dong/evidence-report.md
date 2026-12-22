---
schema_version: 2
feature_slug: db-tu-len-sau-khoi-dong
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 21da760f4b331ce23e985857350b239ceaa91482
human_signoff: Mạnh 2026-12-22
---

# Evidence Report: db-tu-len-sau-khoi-dong

Round 3. Nội dung thay trọn round cũ; lịch sử round nằm ở mục Iterations.

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E8 | AC-5 | script | PASS |
| E9 | AC-2 | test | PASS |
| E7 | AC-6 | judgment | PASS |

không chạy theo hồ sơ: E5, E6

## Analyst

none — không eval nào đạt ở cả HEAD lẫn đường nền (danh sách eval không-phân-biệt rỗng). E1, E2, E3, E4, E8 không đo được trên đường nền (lý do ở dưới). E9 ghi baseline đỏ, nhưng theo lời khai trong evals.yaml đây là eval hạ tầng, không chấm lời tiêu chí nào.

### Baseline khong do

- bash _acceptance/db-tu-len-sau-khoi-dong/rang/thu-may-ao.sh dau-vet: bo qua baseline: tep _acceptance/db-tu-len-sau-khoi-dong/rang/thu-may-ao.sh co o cay dang kiem nhung chua co o merge-base 376fa51c9bf23ff9946ded3d0da4d4f5a4474b00 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/db-tu-len-sau-khoi-dong/rang/thu-may-ao.sh khong-cham-nham: bo qua baseline: tep _acceptance/db-tu-len-sau-khoi-dong/rang/thu-may-ao.sh co o cay dang kiem nhung chua co o merge-base 376fa51c9bf23ff9946ded3d0da4d4f5a4474b00 — eval moi, chay tren code cu khong phan biet gi
- node --test --test-name-pattern '^HT73-AC-[23] ' scripts/colima-tu-len/chay.test.mjs: bo qua baseline: tep scripts/colima-tu-len/chay.test.mjs co o cay dang kiem nhung chua co o merge-base 376fa51c9bf23ff9946ded3d0da4d4f5a4474b00 — eval moi, chay tren code cu khong phan biet gi
- node --test --test-name-pattern '^HT73-AC-[45] ' scripts/colima-tu-len/cai.test.mjs: bo qua baseline: tep scripts/colima-tu-len/cai.test.mjs co o cay dang kiem nhung chua co o merge-base 376fa51c9bf23ff9946ded3d0da4d4f5a4474b00 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/db-tu-len-sau-khoi-dong/rang/thu-may-ao.sh dien-tap: bo qua baseline: tep _acceptance/db-tu-len-sau-khoi-dong/rang/thu-may-ao.sh co o cay dang kiem nhung chua co o merge-base 376fa51c9bf23ff9946ded3d0da4d4f5a4474b00 — eval moi, chay tren code cu khong phan biet gi

## Evidence

- eval: E1
  run_id: r3-l1-1-20261221214711
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/db-tu-len-sau-khoi-dong/rang/thu-may-ao.sh
  verified_at: 2026-12-21T21:47:11Z
  output: |
    colima version 0.10.3 · limactl version 2.2.0 · macOS 27.0.1
    ĐẠT  máy ảo thật, context Docker, ~/.ssh/config, LaunchAgents không đổi
    ĐẠT  20 container sống lâu của M5 không bị khởi động lại
    ĐẠT  không sót gì của máy ảo thử
    KẾT: ĐẠT
    may-phu-xuat-xu: M5 phu

- eval: E2
  run_id: bk9pdj2f1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/db-tu-len-sau-khoi-dong/rang/thu-may-ao.sh
  verified_at: 2026-12-21T21:47:11Z
  output: |
    ĐẠT  đủ dòng, cùng băm
    ĐẠT  chiều đỏ của bộ so: xoá một dòng thì báo LỆCH (99999 2151ac31ae5063…)
    ĐẠT  tiến trình lạ còn sống
    ĐẠT  không sót gì của máy ảo thử
    KẾT: ĐẠT
    may-phu-xuat-xu: M5 phu

- eval: E3
  run_id: minted-db-tu-len-sau-khoi-dong-E3-r3
  exit_code: 0
  baseline: n-a
  verifier: scripts/colima-tu-len/chay.test.mjs
  verified_at: 2026-12-21T21:47:11Z
  output: |
    ℹ duration_ms 24986.390417

- eval: E4
  run_id: minted-db-tu-len-sau-khoi-dong-E4-r3
  exit_code: 0
  baseline: n-a
  verifier: scripts/colima-tu-len/cai.test.mjs
  verified_at: 2026-12-21T21:47:11Z
  output: |
    ℹ duration_ms 47505.436625

- eval: E8
  run_id: r3-l5-1-20261221214711
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/db-tu-len-sau-khoi-dong/rang/thu-may-ao.sh
  verified_at: 2026-12-21T21:47:11Z
  output: |
    ĐẠT  Postgres được tắt êm, không phải hồi phục
    ĐẠT  bảng thử còn đủ dòng, cùng băm
    ĐẠT  thoát 1, in ĐÃ LÙI hoặc CẦN NGƯỜI
    ĐẠT  không lúc nào có hai tiến trình giữ máy ảo (nhiều nhất 1)
    KẾT: ĐẠT
    may-phu-xuat-xu: M5 phu

- eval: E9
  run_id: minted-db-tu-len-sau-khoi-dong-E9-r3
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-21T21:47:11Z
  output: |
    suite-neu-doi: chạy pipeline_that — đổi docs/ops/runtime-map.md
    chay-that: vai may-phat-trien — bỏ qua 1 ca chỉ máy thu
    ℹ tests 37
    ℹ pass 37
    ℹ fail 0
    ℹ skipped 0
    may-phu-xuat-xu: M5 phu

- eval: E7
  judged_by: hội đồng ba judge (fresh context)
  verdict: PASS
  verified_at: 2026-12-21T21:47:11Z
  rationale: Cả ba judge đề xuất PASS — mục «DB local tự khởi động» của runtime-map.md có đủ sáu điều, khớp hai tệp kia, không câu nào cho agent tự khởi động lại colima. Đây là đề xuất, người chốt ở Cổng 2.
  human_override:  # chi nguoi ghi

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-db-tu-len-sau-khoi-dong-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 0
  verified_at: 2026-12-21T21:47:11Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-db-tu-len-sau-khoi-dong-SUITE-lint-r3
  exit_code: 0
  verified_at: 2026-12-21T21:47:11Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-db-tu-len-sau-khoi-dong-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r3
  exit_code: 0
  verified_at: 2026-12-21T21:47:11Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-db-tu-len-sau-khoi-dong-SUITE-test_a-r3
  exit_code: 0
  verified_at: 2026-12-21T21:47:11Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-db-tu-len-sau-khoi-dong-SUITE-test_b-r3
  exit_code: 0
  verified_at: 2026-12-21T21:47:11Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-db-tu-len-sau-khoi-dong-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-12-21T21:47:11Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-db-tu-len-sau-khoi-dong-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2026-12-21T21:47:11Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-db-tu-len-sau-khoi-dong-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r3
  exit_code: 0
  verified_at: 2026-12-21T21:47:11Z

## Judge panel (đề xuất, chưa người chốt)

Đề xuất panel cho E7: PASS. human_override để trống cho người quyết ở Cổng 2.

- domain-correctness: PASS — Mục runtime-map.md (dòng 373–423) có đủ sáu điều và khớp hai tệp kia. (1) Đăng nhập: dòng 397 và 417. (2) Tác vụ gỡ: dòng 389–392 (dời tệp cũ, thôi sau 60 giây DB ổn định hoặc 10 phút/5 lượt, nhật ký ở pipeline/logs/colima-tu-len.log), khớp chay.sh. (3) Gỡ tay: dòng 400–402 (soát limactl rồi dời cả ba tệp), khớp db-khong-tu-len-1712.md dòng 58–59. (4) Cấm `colima stop --force`: dòng 404, khớp tệp nghiên cứu dòng 56. (5) `colima stop` êm trước khi khởi động lại hay tắt máy: dòng 404–405. (6) Nhãn `sh.brew.colima`: dòng 387, khớp mặc định CTL_NHAN_COLIMA trong chay.sh. Không có câu nào cho agent tự khởi động lại colima. Dòng 399 và 422–423 đều ghi agent không tự làm khi chưa có lời của Mạnh.
- operational-feasibility: PASS — Mục runtime-map.md dòng 373–423 có đủ sáu điều: cần đăng nhập (397, 417); tác vụ com.oneinvest.colima-tu-len thôi sau 60 giây DB chạy liền, 10 phút hoặc 5 lượt, nhật ký ở pipeline/logs/colima-tu-len.log (389–392); gỡ tay đủ ba tệp sau khi ps không còn limactl (400–401); cấm colima stop --force (404, khớp research dòng 56); colima stop êm trước khi khởi động lại (404–405); nhãn sh.brew.colima (387, 402). Số liệu khớp chay.sh (CTL_ON_DINH=60, CTL_HAN=600, CTL_SO_LUOT=5, ba tệp pid, nhãn mặc định). Việc khởi động lại colima đều gắn với lời của Mạnh (399, 405, 422–423), không có câu nào cho agent tự làm.
- spec-alignment: PASS — Mục «DB local tự khởi động» có đủ sáu điều (dòng 397, 417 · 389-392 · 400-401 · 404 · 404-405 · 387), và chay.sh khớp. Nhãn mặc định là sh.brew.colima, hạn 600 giây, 5 lượt, chờ DB chạy liền 60 giây, dời cả ba tệp chỉ khi không còn limactl. Mọi câu về việc khởi động lại colima đều ghi cần lời của Mạnh, không có câu nào cho agent tự làm.

## Known limits

## Ngoài hợp đồng

Còn mục ngoài hợp đồng chờ người quyết ở Gate 2 (5 mục mới của round 3 và 15 mục mang từ round trước) — xem review-findings.md.

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: BLOCKED — lệnh dài pipeline_that chạy quá hạn chờ mặc định; E2 chưa đạt ở lượt đó.
Round 2: BLOCKED — lệnh pipeline_that vẫn chưa xong; review nêu lỗi trong hợp đồng ở AC-3 (hạn giờ) và AC-5 (lượt đếm dòng sau diễn tập).
Round 3: PASS — E1, E2, E3, E4, E8, E9 đạt, lệnh suite đạt; E7 đề xuất PASS chờ người chốt. E5, E6 không chạy theo hồ sơ (đo lúc áp).

### Re-pin lần 1 — 2026-12-22, do khai vùng tệp cho E9 trước chữ ký, lấy main ed59a0926
run_id: repin-20261222T063727Z-92778
sha: 21da760f4b331ce23e985857350b239ceaa91482 · suites: 9 lệnh exit 0 · evals: 6/6 eval máy đạt kỳ vọng · không chạy theo hồ sơ: E5, E6 · ngoài làn máy: E7 · diff chạm vật đo ngoài làn máy: E7 — chưa chứng lại, đi vòng S4 delta · AC không có chốt máy: AC-6 · giữ theo phần đổi từ 8fef49f (paths không giao phần đổi, không chạy lại): E1←r3-l1-1-20261221214711, E2←bk9pdj2f1, E3←minted-db-tu-len-sau-khoi-dong-E3-r3, E4←minted-db-tu-len-sau-khoi-dong-E4-r3, E8←r3-l5-1-20261221214711 · chạy lại theo phần đổi: E9 (lệnh trùng một suite chung — suite luôn chạy)
