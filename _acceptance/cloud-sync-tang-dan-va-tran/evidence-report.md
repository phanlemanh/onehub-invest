---
schema_version: 2
feature_slug: cloud-sync-tang-dan-va-tran
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 97e12585fe61facfd7873e10dd7c550848d8fc28
human_signoff: Mạnh 2026-12-04
---

# Evidence Report: cloud-sync-tang-dan-va-tran

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | script | PASS |
| E9 | AC-9 | script | PASS |
| E10 | AC-10 | script | PASS |
| E11 | AC-11 | script | PASS |
| E12 | AC-1 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-cloud-sync-tang-dan-va-tran-E1-r6
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht10_test
  verified_at: 2026-12-04T06:09:15Z
  output: |
    bash db/db-thu.sh oneinvest_suite_ht10 --chay-trong node --test --test-concurrency=1 pipeline/lib/so-bam-cloud.test.mjs pipeline/sync-cloud-tang-dan-pg.test.mjs
    ℹ duration_ms 209416.906333

- eval: E2
  run_id: minted-cloud-sync-tang-dan-va-tran-E2-r6
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht10_test
  verified_at: 2026-12-04T06:09:15Z
  output: |
    cùng lệnh với E1 (ca HT10-AC-2/*)
    ℹ duration_ms 209416.906333

- eval: E3
  run_id: minted-cloud-sync-tang-dan-va-tran-E3-r6
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht10_che
  verified_at: 2026-12-04T06:09:15Z
  output: |
    node --test pipeline/lib/che-nguoi-ban.test.mjs && node pipeline/lib/che-nguoi-ban.mjs --doi-chieu
    doi-chieu: 176874 tin; bị che tên 3, số 0; lệch tên 0, số 0; 331.7s

- eval: E4
  run_id: minted-cloud-sync-tang-dan-va-tran-E4-r6
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht10_test
  verified_at: 2026-12-04T06:09:15Z
  output: |
    cùng lệnh với E1 (ca HT10-AC-4/*)
    ℹ duration_ms 209416.906333

- eval: E5
  run_id: minted-cloud-sync-tang-dan-va-tran-E5-r6
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht10_test
  verified_at: 2026-12-04T06:09:15Z
  output: |
    cùng lệnh với E1 (ca HT10-AC-5/*)
    ℹ duration_ms 209416.906333

- eval: E6
  run_id: minted-cloud-sync-tang-dan-va-tran-E6-r6
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht10_test
  verified_at: 2026-12-04T06:09:15Z
  output: |
    cùng lệnh với E1 (ca HT10-AC-6/*)
    ℹ duration_ms 209416.906333

- eval: E7
  run_id: minted-cloud-sync-tang-dan-va-tran-E7-r6
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht10_chan
  verified_at: 2026-12-04T06:09:15Z
  output: |
    node --test pipeline/sync-cloud.test.mjs pipeline/scripts/sync-cloud-pii.test.mjs pipeline/scripts/soat-tang-a.test.mjs && ca HT10-AC-7 trong cụm thử
    ℹ duration_ms 4640.71

- eval: E8
  run_id: minted-cloud-sync-tang-dan-va-tran-E8-r6
  exit_code: 0
  baseline: red
  verifier: config:executors.script.ht10_tt1
  verified_at: 2026-12-04T06:09:15Z
  output: |
    node --test scripts/thuoc-dang-den-invest.test.mjs pipeline/sync-cloud.test.mjs
    ℹ duration_ms 483.171042

- eval: E9
  run_id: minted-cloud-sync-tang-dan-va-tran-E9-r6
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht10_nhip
  verified_at: 2026-12-04T06:09:15Z
  output: |
    node --test scripts/cloud-sync-nhip.test.mjs scripts/job-exit.test.mjs scripts/cloud-sync-do.test.mjs
    ℹ duration_ms 15214.631625

- eval: E10
  run_id: minted-cloud-sync-tang-dan-va-tran-E10-r6
  exit_code: 0
  baseline: red
  verifier: config:executors.script.ht10_kho
  verified_at: 2026-12-04T06:09:15Z
  output: |
    node pipeline/sync-cloud.mjs --kho --do-toc (DB máy thu, chỉ đọc)
    do-toc: trọn 101.6s (ngưỡng 120s) · tăng dần 26.1s (ngưỡng 60s); gửi 26888 dòng, xoá 0 khoá

- eval: E11
  run_id: minted-cloud-sync-tang-dan-va-tran-E11-r6
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.ht10_do_nhip
  verified_at: 2026-12-04T06:09:15Z
  output: |
    node --test scripts/do-nhip-cloud-sync.test.mjs
    ℹ duration_ms 245.574042

- eval: E12
  run_id: minted-cloud-sync-tang-dan-va-tran-E12-r6
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-04T06:09:15Z
  output: |
    node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
    ℹ duration_ms 2485279.253208

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-cloud-sync-tang-dan-va-tran-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r6
  exit_code: 0
  verified_at: 2026-12-04T06:09:15Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-cloud-sync-tang-dan-va-tran-SUITE-lint-r6
  exit_code: 0
  verified_at: 2026-12-04T06:09:15Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-cloud-sync-tang-dan-va-tran-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r6
  exit_code: 0
  verified_at: 2026-12-04T06:09:15Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-cloud-sync-tang-dan-va-tran-SUITE-test_a-r6
  exit_code: 0
  verified_at: 2026-12-04T06:09:15Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-cloud-sync-tang-dan-va-tran-SUITE-test_b-r6
  exit_code: 0
  verified_at: 2026-12-04T06:09:15Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-cloud-sync-tang-dan-va-tran-SUITE-test_lint_rules-r6
  exit_code: 0
  verified_at: 2026-12-04T06:09:15Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-cloud-sync-tang-dan-va-tran-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r6
  exit_code: 0
  verified_at: 2026-12-04T06:09:15Z

## Suite: đã chạy hay bị bỏ qua

Mã thoát 0 ở khối trên là mã của lệnh bọc `suite-neu-doi`; bảng này mới nói suite có chạy thật không.

| Suite | Trạng thái | Số ca |
|---|---|---|
| agent | chạy, đạt | 432: 431 đạt, 1 bỏ qua, 0 đỏ |
| app | chạy, đạt (tsc và lint: 0 lỗi, 5 cảnh báo) | không đếm ca |
| app_ui | chạy, đạt | 1389: 1377 đạt, 12 bỏ qua, 0 đỏ |
| pipeline_a | chạy, đạt | 468: 450 đạt, 18 bỏ qua, 0 đỏ |
| pipeline_b | chạy, đạt | 935: 933 đạt, 2 bỏ qua, 0 đỏ |
| pipeline_that | chạy, đạt (cũng là E12), 41 phút | 37: 37 đạt, 0 đỏ |
| ui_lint_rules | chạy, đạt | 165: 165 đạt, 0 đỏ |
| portal_static | chạy, đạt | portal-compliance: ĐẠT |

Eval: E1, E2, E4, E5, E6 chung một lệnh (19 ca, 19 đạt, 209 giây); E7 phần hồi quy 87 ca đạt, phần cụm thử HT10-AC-7 1 ca đạt;
E8 71 ca đạt; E9 89 ca đạt; E11 4 ca đạt; E3 5 ca đạt.
E3 đối chiếu trên bản chép DB máy thu ở M5 (đọc, BEGIN READ ONLY): 176.874 tin, bị che tên 3, số 0; lệch tên 0, số 0; 331,7 giây.
Hợp đồng ghi 168.590 tin: đó là số ở máy thu lúc viết hợp đồng; bản chép M5 hôm nay lớn hơn.
E10 lượt khô trên bản chép DB máy thu ở M5: trọn 101,6 giây (ngưỡng 120), tăng dần 26,1 giây (ngưỡng 60); gửi 26.888 dòng, xoá 0 khoá.

## Giờ chạy thật và cách chạy

Máy chấm: M5. Người chấm: M5.chấm-1 gọi Workflow `wf_9a74ac9b-af7`, 22 tác tử, 0 lỗi, từ 06:10Z tới khoảng 07:15Z ngày 04/12.
Các dòng `verified_at: 2026-12-04T06:09:15Z` là giờ dựng đề bài, không phải giờ chạy.
Vòng này là vòng Mạnh cho thêm, vượt trần 3 (lời Mạnh qua GS khoảng 05:00Z ngày 04/12).
Số vòng khai tay là 6 (`--round 6 --no-carry`): bằng chứng vòng 1–5 nằm trên các nhánh chấm khác (`a8cdc9774`, `77d715af8`, `1ec5f723a`,
`5e915059b`, `d49cbe96b`), không commit nào là tổ tiên của `6e772e9a1`, nên hồ sơ ở sha này chưa có run-log hay báo cáo trước đó.
Mốc so sánh: `157814a02` (gốc chung với origin/main).
E3 và E10 chạy với `DATABASE_URL` trỏ bản chép DB máy thu ở M5 (`oneinvest_may_thu`, chỉ đọc), gắn ngay trong lệnh của eval vì lượt chấm
không có biến đó; lệnh trong `_acceptance/config.yaml` không đổi. E10 dừng trước bước đọc khoá cloud; M5 không có tệp khoá cloud; không lời gọi cloud nào.
Đề bài gửi workflow bỏ hai bản chụp cây (thuocChup, cayChup); bản đủ ở `s4-args-r6.json`.

## Known limits

Không mục nào được thêm ở vòng này.

## Ngoài hợp đồng

Sáu mục, đều đề xuất ghi Known limits, người quyết: xem `review-findings.md`.
Một (vừa): lượt tăng dần không soát lại dòng đã lên cloud khi tập mã S16 đổi; có thể nằm trên cloud tới lượt trọn đối soát kế.
Hai (vừa): lượt tăng dần hỏng vì quá trần hay chặn xoá không tự rơi về lượt trọn; cloud đứng yên tới 03:00 hôm sau hoặc tới khi chạy tay.
Ba (thấp): lỗi ghi cờ sổ hỏng sau lỗi ghi sổ bị nuốt im lặng.
Bốn (vừa): ca thử che người bán dùng dòng JSON viết tay, không đi qua dòng do Postgres sinh.
Năm (vừa): ca chặn S16 chỉ khớp «SYNC FAIL [scan]», không ghim thông điệp S16.
Sáu (thấp): chiều đỏ của một ca tự trỏ ghim thông điệp quá lỏng.

## Analyst

none — moi eval feature deu red tren baseline (co phan biet)

Ghi chú: E8, E10, E12 có baseline red. Các eval còn lại có baseline n-a, lý do ở mục dưới.

Baseline khong do:
- bash db/db-thu.sh oneinvest_suite_ht10 --chay-trong node --test --test-concurrency=1 pipeline/lib/so-bam-cloud.test.mjs pipeline/sync-cloud-tang-dan-pg.test.mjs: bo qua baseline: tep pipeline/lib/so-bam-cloud.test.mjs co o cay dang kiem nhung chua co o merge-base 157814a02c00b47d5c993eb12ebaa8c2f3ae1747 — eval moi, chay tren code cu khong phan biet gi
- export DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest_may_thu; test -n "$DATABASE_URL" || { echo 'ht10_che: cần DATABASE_URL (DB máy thu hay bản chép, chỉ đọc) — không thì ca SQL bị bỏ qua'; exit 2; }; node --test pipeline/lib/che-nguoi-ban.test.mjs && node pipeline/lib/che-nguoi-ban.mjs --doi-chieu: bo qua baseline: tep pipeline/lib/che-nguoi-ban.test.mjs co o cay dang kiem nhung chua co o merge-base 157814a02c00b47d5c993eb12ebaa8c2f3ae1747 — eval moi, chay tren code cu khong phan biet gi
- node --test pipeline/sync-cloud.test.mjs pipeline/scripts/sync-cloud-pii.test.mjs pipeline/scripts/soat-tang-a.test.mjs && bash db/db-thu.sh oneinvest_suite_ht10 --chay-trong node --test --test-concurrency=1 --test-name-pattern='^HT10-AC-7' pipeline/sync-cloud-tang-dan-pg.test.mjs: bo qua baseline: tep pipeline/sync-cloud-tang-dan-pg.test.mjs co o cay dang kiem nhung chua co o merge-base 157814a02c00b47d5c993eb12ebaa8c2f3ae1747 — eval moi, chay tren code cu khong phan biet gi
- node --test scripts/cloud-sync-nhip.test.mjs scripts/job-exit.test.mjs scripts/cloud-sync-do.test.mjs: bo qua baseline: tep scripts/cloud-sync-nhip.test.mjs co o cay dang kiem nhung chua co o merge-base 157814a02c00b47d5c993eb12ebaa8c2f3ae1747 — eval moi, chay tren code cu khong phan biet gi
- node --test scripts/do-nhip-cloud-sync.test.mjs: bo qua baseline: tep scripts/do-nhip-cloud-sync.test.mjs co o cay dang kiem nhung chua co o merge-base 157814a02c00b47d5c993eb12ebaa8c2f3ae1747 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 6: tất cả 12 eval đạt, bảy lệnh suite hồi quy đạt, không eval nào đỏ trên code hiện tại. Chi tiết các vòng 1–5 nằm trong run-log.jsonl của hồ sơ.

### Re-pin lần 1 — 2026-12-05, do làn Mac mini đỏ giả DC-AC-1 hai lượt, chuyển M5 (E3/E10 đọc bản chép bỏ đi của localhost:5433/oneinvest_may_thu)
run_id: repin-20261205T010201Z-30675
sha: 97e12585fe61facfd7873e10dd7c550848d8fc28 · suites: 8 lệnh exit 0 · evals: 12/12 eval máy đạt kỳ vọng
