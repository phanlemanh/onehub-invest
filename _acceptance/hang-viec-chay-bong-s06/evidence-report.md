---
schema_version: 2
feature_slug: hang-viec-chay-bong-s06
verdict: BLOCKED
failed_evals: []
reason: "Lệnh suite `node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'`: Lenh chua xong khi verifier dung cho: da cho khoang 22 phut (tu bat-dau 1798231343, moc kiem tra cuoi ~1798232187+), chua den 180 phut khai bao, nen chua co __EXIT= va chua co __QUA_HAN. Nhat ky dung yen khoang 15 phut sau dong DP-AC-2 cuoi; tien trinh con song (pid 41687, test do-hang-ngay.test.mjs voi test-timeout=0). Khong doan PASS/FAIL. Verifier da dung polling som thay vi cho het 180 phut; can chay lai hoac cho tiep va doc __EXIT trong nhat ky. Luu y: tien trinh nen duoc chay bang nohup/setsid neu muon song sau khi phien ket thuc, vi phien nay se dong va co the giet no."
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: b772f403fdaca033424f9d44bee0604149001ea0
human_signoff:
---

# Evidence Report: hang-viec-chay-bong-s06

Vòng 1 chưa kết luận được: 13 eval của hợp đồng đều đạt, nhưng một lệnh suite chưa chạy xong và bốn lệnh suite khác đỏ (xem mục «Lệnh suite (hồi quy)»).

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

Ghi chú về giờ: giờ riêng của từng lệnh không được ghi lại. `verified_at` dưới đây là một mốc chung của vòng, đổi từ mốc kiểm cuối của lệnh dài (1798232187).

Các eval E1, E3, E5, E6, E8, E9, E11 chung một lệnh, nên đoạn output của chúng giống nhau.

- eval: E1
  run_id: minted-hang-viec-chay-bong-s06-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvb_db
  verified_at: 2026-12-25T20:01:58Z
  output: |
    ℹ duration_ms 36719.416084

    __EXIT=0

- eval: E2
  run_id: minted-hang-viec-chay-bong-s06-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvb_thuan
  verified_at: 2026-12-25T20:01:58Z
  output: |
    ℹ duration_ms 263.211209

    __EXIT=0

- eval: E3
  run_id: minted-hang-viec-chay-bong-s06-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvb_db
  verified_at: 2026-12-25T20:01:58Z
  output: |
    ℹ duration_ms 36719.416084

    __EXIT=0

- eval: E4
  run_id: minted-hang-viec-chay-bong-s06-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.hvb_lich_su
  verified_at: 2026-12-25T20:01:58Z
  output: |
    HVB-AC-4 đạt: ba pha nhịp cùng số với bộ đếm riêng · {"snapshots":746,"batches":354,"runs":116,"runsByRegions":{"2":10,"3":24,"5":10,"6":72},"loadMatch":115,"loadFailed":1,"stepRuns":73,"stepMatch":73,"unclear":0,"outOfSche

    __EXIT=0

- eval: E5
  run_id: minted-hang-viec-chay-bong-s06-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvb_db
  verified_at: 2026-12-25T20:01:58Z
  output: |
    ℹ duration_ms 36719.416084

    __EXIT=0

- eval: E6
  run_id: minted-hang-viec-chay-bong-s06-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvb_db
  verified_at: 2026-12-25T20:01:58Z
  output: |
    ℹ duration_ms 36719.416084

    __EXIT=0

- eval: E7
  run_id: minted-hang-viec-chay-bong-s06-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.hvb_diff
  verified_at: 2026-12-25T20:01:58Z
  output: |
    HVB-AC-7 đạt: 40 tệp đổi, 0 tệp trong scripts/, collector/, pipeline/cron/ · bốn tệp thử BT5, BT6 nguyên · 3687 dòng thêm, 0 dòng mang tên của 6 nguồn · kho tạm đạt

    __EXIT=0

- eval: E8
  run_id: minted-hang-viec-chay-bong-s06-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvb_db
  verified_at: 2026-12-25T20:01:58Z
  output: |
    ℹ duration_ms 36719.416084

    __EXIT=0

- eval: E9
  run_id: minted-hang-viec-chay-bong-s06-E9-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvb_db
  verified_at: 2026-12-25T20:01:58Z
  output: |
    ℹ duration_ms 36719.416084

    __EXIT=0

- eval: E10
  run_id: minted-hang-viec-chay-bong-s06-E10-r1
  exit_code: 0
  baseline: green
  verifier: config:executors.test.slm_db
  verified_at: 2026-12-25T20:01:58Z
  output: |
    ℹ duration_ms 8558.977166

    __EXIT=0

- eval: E11
  run_id: minted-hang-viec-chay-bong-s06-E11-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.test.hvb_db
  verified_at: 2026-12-25T20:01:58Z
  output: |
    ℹ duration_ms 36719.416084

    __EXIT=0

- eval: E12
  run_id: minted-hang-viec-chay-bong-s06-E12-r1
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.hvb_ho_so_ap
  verified_at: 2026-12-25T20:01:58Z
  output: |
    HVB-AC-9 đạt: khối SAO-LUU, AP, BAT, KIEM, LUI chạy nguyên văn · --thu in quyết định dự kiến, không ghi · chưa bật thì bóng không chạy · lùi xong lược đồ như trước, bóng in «chưa áp 185», thoát

    __EXIT=0

- eval: E13
  run_id: minted-hang-viec-chay-bong-s06-E13-r1
  exit_code: 0
  baseline: green
  verifier: config:executors.script.slm_bt5
  verified_at: 2026-12-25T20:01:58Z
  output: |
    bộ thử BT5 (thuan): mã 0 · tests 21 fail 0 skipped 0 todo 0

    __EXIT=0

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-hang-viec-chay-bong-s06-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 1
  verified_at: 2026-12-25T20:01:58Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-hang-viec-chay-bong-s06-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-25T20:01:58Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-hang-viec-chay-bong-s06-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 1
  verified_at: 2026-12-25T20:01:58Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-hang-viec-chay-bong-s06-SUITE-test_a-r1
  exit_code: 1
  verified_at: 2026-12-25T20:01:58Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-hang-viec-chay-bong-s06-SUITE-test_b-r1
  exit_code: 1
  verified_at: 2026-12-25T20:01:58Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: minted-hang-viec-chay-bong-s06-SUITE-test_that-r1
  exit_code: n-a
  verified_at: 2026-12-25T20:01:58Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-hang-viec-chay-bong-s06-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-25T20:01:58Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-hang-viec-chay-bong-s06-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-25T20:01:58Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-hang-viec-chay-bong-s06-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-25T20:01:58Z

Lệnh suite không gắn eval nào, đỏ ở vòng này (dấu hiệu lấy từ phần cuối output; nguyên nhân chưa được xác lập):

- `agent`: các tệp thử trong `agent/tests/` hỏng ngay ở dòng 1 («test failed»); phần output còn lại không nêu lý do.
- `app_ui`: output có `ERR_MODULE_NOT_FOUND`; đoạn cuối in bốn ca đạt nhưng lệnh vẫn thoát khác không.
- `pipeline_a`: ca «AC-1 mười hai lối vào chạy qua symlink» báo `agent/scripts/enrich-revert.ts` câm; ca GTA-AC-8 báo «cua-agent: chet (tiến trình cửa thoát 1)».
- `pipeline_b`: các ca `PB41-kiem-sau` trong `do-danh-ba-cloud.test.mjs` báo «data-api thoát sớm» kèm `ERR_MODULE_NOT_FOUND`.

Khi soạn báo cáo, tìm tệp theo mẫu không thấy `tsx` trong `agent/node_modules`, cũng không thấy `tsx`, `hono`, `pg` trong `data-api/node_modules` của worktree này. Đây có thể là lý do (thiếu phụ thuộc ở cây đang kiểm), nhưng chưa được chạy lại để xác nhận.

Lệnh chưa xong: `pipeline_that` không có mã thoát. Lúc kiểm cuối, nhật ký dừng ở dòng «✔ DP-AC-2 refreshBaitGap giữ registry người bán» và tiến trình pid 41687 còn sống. Nhật ký: `/Users/manhphan/dev/onehub-invest/.claude/worktrees/bt7-hang-viec-chay-bong-s06/.acceptance-runs/hang-viec-chay-bong-s06/s4-lenh-dai/r1-l13-1-20261225200158.log`.

## Known limits

## Ngoài hợp đồng

## Analyst

Eval không phân biệt (đạt cả trên nhánh lẫn trên mốc so sánh):

- E10 (`bash db/db-thu.sh oneinvest_suite_slm --chay-trong node --test --test-concurrency=1 pipeline/scripts/so-luot-chay-moi-job.test.mjs`): lính canh hồi quy có chủ ý cho bộ thử BT6.
- E13 (`bash _acceptance/so-luot-chay-moi-job/probes/bo-thu-bt5.sh`): lính canh hồi quy có chủ ý cho bộ thử BT5.

Baseline không đo:

- bash db/db-thu.sh oneinvest_suite_hvb --chay-trong node --test --test-concurrency=1 pipeline/scripts/hang-viec-bong.test.mjs: bo qua baseline: tep pipeline/scripts/hang-viec-bong.test.mjs co o cay dang kiem nhung chua co o merge-base 073e497105ba95dc8f1e633f087dc44d630576dd — eval moi, chay tren code cu khong phan biet gi
- node --test pipeline/scripts/hang-viec-bong-thuan.test.mjs: bo qua baseline: tep pipeline/scripts/hang-viec-bong-thuan.test.mjs co o cay dang kiem nhung chua co o merge-base 073e497105ba95dc8f1e633f087dc44d630576dd — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/hang-viec-chay-bong-s06/probes/lich-su.sh: bo qua baseline: tep _acceptance/hang-viec-chay-bong-s06/probes/lich-su.sh co o cay dang kiem nhung chua co o merge-base 073e497105ba95dc8f1e633f087dc44d630576dd — eval moi, chay tren code cu khong phan biet gi
- node _acceptance/hang-viec-chay-bong-s06/probes/diff-vong.mjs: bo qua baseline: tep _acceptance/hang-viec-chay-bong-s06/probes/diff-vong.mjs co o cay dang kiem nhung chua co o merge-base 073e497105ba95dc8f1e633f087dc44d630576dd — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/hang-viec-chay-bong-s06/probes/ho-so-ap.sh: bo qua baseline: tep _acceptance/hang-viec-chay-bong-s06/probes/ho-so-ap.sh co o cay dang kiem nhung chua co o merge-base 073e497105ba95dc8f1e633f087dc44d630576dd — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval chạy một lần, không có eval ngẫu nhiên.

## Iterations

Round 1: BLOCKED — 13 eval đạt; lệnh suite `pipeline_that` chưa xong khi bên chấm dừng chờ; bốn lệnh suite `agent`, `app_ui`, `pipeline_a`, `pipeline_b` đỏ. Cần chạy lại.
