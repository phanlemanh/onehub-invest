---
schema_version: 2
feature_slug: luot-chay-tren-ops
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 1953ddb35a0aa2d692a03384a16a9657d924def7
human_signoff:
---

# Evidence Report: luot-chay-tren-ops

lệnh eval chạy với môi trường của phiên chấm — kho chưa khai feature_loop.eval_blank_env

Máy chấm: Mac mini, khoá s4, 24/12 từ 15:00 tới 15:52 giờ Việt Nam, trên commit 1953ddb35a0aa2d692a03384a16a9657d924def7 (đã có main dd32358ba). E10 chạy 15:49:19–15:49:33, đọc sổ lượt chạy của DB máy thu nạp lần cuối 2026-12-24T08:49:20.046Z: 3 nguồn có lượt (S03, S05, S06), 7 tác vụ khớp câu đếm riêng, tên không nhận ra 0, 431846 dòng đọc trong 1137, 1128, 1157 ms.

Hai việc khác trên cùng máy trong lúc chấm, đã đối chiếu giờ: 15:06 trạng thái nguồn S16 trong DB máy thu đổi sang «tạm dừng», và một máy chủ phát triển của Ops mở ở cổng 3456 từ khoảng 15:04. Chỉ bộ test app (15:01–15:28) và E11 chạy trong khoảng ấy, cả hai đạt; mọi phép đo có tính thời gian chạy sau 15:45.

Trước vòng này, lúc 14:45, chạy thử E10 có một lần đọc 2081 ms, vượt trần 2000 ms, khi một bộ test của hàng khác còn chạy trên máy và một lượt nạp S03 bắt đầu. Đo xen kẽ sáu cặp trên cùng bản chép: mã vòng 2 mất 1134–1533 ms, mã vòng 3 mất 1164–1695 ms. Khi bộ test kia đã xong, chạy lại bảy lần đều đạt, ba lần trùng lượt nạp S03 mất 1086–1237 ms. Trần giữ nguyên.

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
| E9 | AC-8 | script | PASS |
| E10 | AC-9 | script | PASS |
| E11 | AC-2 | ui-check | PASS |
| E12 | AC-3 | script | PASS |
| E13 | AC-4 | script | PASS |
| E14 | AC-5 | script | PASS |

## Evidence

Giờ ở các dòng verified_at lấy từ dấu giờ trong mã lượt chấm r3-l19-1-20261224080043 (đọc là giờ UTC); không ghi được giờ riêng của từng lệnh.

- eval: E1
  run_id: minted-luot-chay-tren-ops-E1-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/luot-chay-tren-ops/probes/app.sh
  verified_at: 2026-12-24T08:00:43Z
  output: |
    ℹ duration_ms 2204.046334
    __EXIT=0

- eval: E2
  run_id: minted-luot-chay-tren-ops-E2-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/luot-chay-tren-ops/probes/app.sh
  verified_at: 2026-12-24T08:00:43Z
  output: |
    ℹ duration_ms 1590.582291
    __EXIT=0

- eval: E3
  run_id: minted-luot-chay-tren-ops-E3-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/luot-chay-tren-ops/probes/thuan.sh
  verified_at: 2026-12-24T08:00:43Z
  output: |
    ℹ duration_ms 1231.798334
    __EXIT=0

- eval: E4
  run_id: minted-luot-chay-tren-ops-E4-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/luot-chay-tren-ops/probes/thuan.sh
  verified_at: 2026-12-24T08:00:43Z
  output: |
    ℹ duration_ms 669.942167
    __EXIT=0

- eval: E5
  run_id: minted-luot-chay-tren-ops-E5-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/luot-chay-tren-ops/probes/app.sh
  verified_at: 2026-12-24T08:00:43Z
  output: |
    ℹ duration_ms 2321.784583
    __EXIT=0

- eval: E6
  run_id: minted-luot-chay-tren-ops-E6-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/luot-chay-tren-ops/probes/thuan.sh
  verified_at: 2026-12-24T08:00:43Z
  output: |
    ℹ duration_ms 555.902333
    __EXIT=0

- eval: E7
  run_id: minted-luot-chay-tren-ops-E7-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/luot-chay-tren-ops/probes/app.sh
  verified_at: 2026-12-24T08:00:43Z
  output: |
    ℹ duration_ms 7736.002791
    __EXIT=0

- eval: E8
  run_id: minted-luot-chay-tren-ops-E8-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/luot-chay-tren-ops/probes/app.sh
  verified_at: 2026-12-24T08:00:43Z
  output: |
    ℹ duration_ms 1718.200667
    __EXIT=0

- eval: E9
  run_id: minted-luot-chay-tren-ops-E9-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/luot-chay-tren-ops/probes/pham-vi.sh
  verified_at: 2026-12-24T08:00:43Z
  output: |
    pham-vi: sạch — 88 tệp đổi từ dd32358ba, không tệp nào thuộc đường lên máy chủ, migration hay API Ops
    __EXIT=0

- eval: E10
  run_id: minted-luot-chay-tren-ops-E10-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/luot-chay-tren-ops/probes/ban-chep.sh
  verified_at: 2026-12-24T08:00:43Z
  output: |
    ban-chep: 431846 dòng, ba lần đọc 1137, 1128, 1157 ms, trần 2000 ms
    __EXIT=0

- eval: E11
  run_id: 20261224080043
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.ui_check
  verified_at: 2026-12-24T08:00:43Z
  screenshot: evidence/E11-step1.png
  observed: |
    Đã mở cả 6 frame bằng Read.

    step1 (1280 sáng): trang Ops «Thu thập» có vùng «Lượt chạy 7 ngày». Tab: Tất cả 25, Có lượt hỏng 1, Dừng giữa chừng 1, Không hỏng không dừng 4, Không có lượt 0, Chưa đo 20. Hàng đầu là «Nạp 15 phút» (S03 · Cộng đồng). Dải 7 ô có ô vàng thứ 5 và ô đỏ thứ 6 (23/12, hôm qua). Cột lượt hỏng ghi «1 hỏng», «1 dừng giữa chừng», «12:01 · 23/12, hỏng ở bước 2/6 «Chuyển bài thành tin»».

    step2 (đã bấm tab «Có lượt hỏng», rồi bấm tên tác vụ): ngăn bên phải «Nạp 15 phút», 39 lượt, 6 bước. Lượt 12:01 · 23/12 có nhãn «Hỏng», «Ở bước 2/6 «Chuyển bài thành tin», mã thoát 1». Lượt 22/12 «Dừng giữa chừng, sau bước 1/6». Nền sau mờ, còn một hàng trong tab đã lọc.

    step3 (375 tối): nền tối, chữ sáng đọc được. Thấy tên tác vụ «Nạp 15 phút», «Nạp đêm»... cùng đủ 7 ô ngày, ô đỏ ở vị trí 23/12. Các cột sau bị cắt và cuộn trong bảng, trang không tràn ngang.

    step4 (375 tối, ngăn mở): ngăn «Nạp 15 phút» chiếm trọn bề ngang. Thấy lượt «Hỏng» 23/12 với bước 2/6 và mã thoát 1, chữ đọc được. Cột «Thời lượng» nằm ngoài khung, phải cuộn trong bảng.

    step5 (sau hong-so, tải lại, 1280 sáng): vùng «Lượt chạy 7 ngày» chỉ còn hộp lỗi đỏ «Không đọc được sổ lượt chạy» có nút «Thử lại». Các vùng khác của trang vẫn hiện.

    step6 (sau lanh-so, bấm «Thử lại»): vùng có lại bảng với 25 tác vụ, hàng hỏng đứng đầu, giống step1.
  network_observed: clean
  output: |
    man.sh xoa: «đã dọn», __EXIT=0, cổng 3465 không còn ai nghe.
    Ghi chú: git status sau khi dọn có app/tests/.cgt-71129/ chưa theo dõi. Các bước của eval này không tạo nó theo như người chấm biết; để nguyên.
    Frame đã lưu trong _acceptance/luot-chay-tren-ops/evidence/: E11-step1.png đến E11-step6.png, E11-network.txt.

- eval: E12
  run_id: minted-luot-chay-tren-ops-E12-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/luot-chay-tren-ops/probes/app.sh
  verified_at: 2026-12-24T08:00:43Z
  output: |
    ℹ duration_ms 1667.462125
    __EXIT=0

- eval: E13
  run_id: minted-luot-chay-tren-ops-E13-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/luot-chay-tren-ops/probes/app.sh
  verified_at: 2026-12-24T08:00:43Z
  output: |
    ℹ duration_ms 1499.398333
    __EXIT=0

- eval: E14
  run_id: minted-luot-chay-tren-ops-E14-r3
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/luot-chay-tren-ops/probes/luong-dev.sh
  verified_at: 2026-12-24T08:00:43Z
  output: |
    man: đã dọn
    __EXIT=0

### Lệnh suite (hồi quy)

Hai lệnh agent và pipeline_that được suite-neu-doi bỏ qua vì vùng của chúng không đổi; mã thoát 0 của hai lệnh ấy không có nghĩa là bộ test đã chạy.

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-luot-chay-tren-ops-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r3
  exit_code: 0
  verified_at: 2026-12-24T08:00:43Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-luot-chay-tren-ops-SUITE-lint-r3
  exit_code: 0
  verified_at: 2026-12-24T08:00:43Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-luot-chay-tren-ops-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r3
  exit_code: 0
  verified_at: 2026-12-24T08:00:43Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-luot-chay-tren-ops-SUITE-test_a-r3
  exit_code: 0
  verified_at: 2026-12-24T08:00:43Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-luot-chay-tren-ops-SUITE-test_b-r3
  exit_code: 0
  verified_at: 2026-12-24T08:00:43Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: r3-l19-1-20261224080043
  exit_code: 0
  verified_at: 2026-12-24T08:00:43Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-luot-chay-tren-ops-SUITE-test_lint_rules-r3
  exit_code: 0
  verified_at: 2026-12-24T08:00:43Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-luot-chay-tren-ops-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r3
  exit_code: 0
  verified_at: 2026-12-24T08:00:43Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-luot-chay-tren-ops-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r3
  exit_code: 0
  verified_at: 2026-12-24T08:00:43Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — không eval nào được ghi nhận xanh ở cả HEAD lẫn baseline. Baseline của mọi eval đều không đo (n-a), nên khả năng phân biệt của các eval chưa được chứng minh bằng A/B.

Baseline khong do

- bash _acceptance/luot-chay-tren-ops/probes/app.sh LCO-AC-1: bo qua baseline: tep _acceptance/luot-chay-tren-ops/probes/app.sh co o cay dang kiem nhung chua co o merge-base dd32358badeaaac9d1b76280fbc38298bd56d022 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/luot-chay-tren-ops/probes/app.sh LCO-AC-2: bo qua baseline: tep _acceptance/luot-chay-tren-ops/probes/app.sh co o cay dang kiem nhung chua co o merge-base dd32358badeaaac9d1b76280fbc38298bd56d022 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/luot-chay-tren-ops/probes/thuan.sh LCO-AC-3: bo qua baseline: tep _acceptance/luot-chay-tren-ops/probes/thuan.sh co o cay dang kiem nhung chua co o merge-base dd32358badeaaac9d1b76280fbc38298bd56d022 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/luot-chay-tren-ops/probes/thuan.sh LCO-AC-4: bo qua baseline: tep _acceptance/luot-chay-tren-ops/probes/thuan.sh co o cay dang kiem nhung chua co o merge-base dd32358badeaaac9d1b76280fbc38298bd56d022 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/luot-chay-tren-ops/probes/app.sh LCO-AC-5: bo qua baseline: tep _acceptance/luot-chay-tren-ops/probes/app.sh co o cay dang kiem nhung chua co o merge-base dd32358badeaaac9d1b76280fbc38298bd56d022 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/luot-chay-tren-ops/probes/thuan.sh LCO-AC-6: bo qua baseline: tep _acceptance/luot-chay-tren-ops/probes/thuan.sh co o cay dang kiem nhung chua co o merge-base dd32358badeaaac9d1b76280fbc38298bd56d022 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/luot-chay-tren-ops/probes/app.sh LCO-AC-7: bo qua baseline: tep _acceptance/luot-chay-tren-ops/probes/app.sh co o cay dang kiem nhung chua co o merge-base dd32358badeaaac9d1b76280fbc38298bd56d022 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/luot-chay-tren-ops/probes/app.sh LCO-AC-8: bo qua baseline: tep _acceptance/luot-chay-tren-ops/probes/app.sh co o cay dang kiem nhung chua co o merge-base dd32358badeaaac9d1b76280fbc38298bd56d022 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/luot-chay-tren-ops/probes/pham-vi.sh: bo qua baseline: tep _acceptance/luot-chay-tren-ops/probes/pham-vi.sh co o cay dang kiem nhung chua co o merge-base dd32358badeaaac9d1b76280fbc38298bd56d022 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/luot-chay-tren-ops/probes/ban-chep.sh: bo qua baseline: tep _acceptance/luot-chay-tren-ops/probes/ban-chep.sh co o cay dang kiem nhung chua co o merge-base dd32358badeaaac9d1b76280fbc38298bd56d022 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/luot-chay-tren-ops/probes/app.sh LCO-AC-3: bo qua baseline: tep _acceptance/luot-chay-tren-ops/probes/app.sh co o cay dang kiem nhung chua co o merge-base dd32358badeaaac9d1b76280fbc38298bd56d022 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/luot-chay-tren-ops/probes/app.sh LCO-AC-4: bo qua baseline: tep _acceptance/luot-chay-tren-ops/probes/app.sh co o cay dang kiem nhung chua co o merge-base dd32358badeaaac9d1b76280fbc38298bd56d022 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/luot-chay-tren-ops/probes/luong-dev.sh: bo qua baseline: tep _acceptance/luot-chay-tren-ops/probes/luong-dev.sh co o cay dang kiem nhung chua co o merge-base dd32358badeaaac9d1b76280fbc38298bd56d022 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: mọi eval máy đạt, không eval nào hỏng; verdict PENDING-JUDGMENT. Review có một finding trong hợp đồng (AC-5, bước chưa khai mất số thứ tự) và các finding ngoài hợp đồng; quay lại sửa và siết phép đo.
Round 2: mọi eval máy đạt, không eval nào hỏng; verdict PENDING-JUDGMENT. Review còn một finding trong hợp đồng (AC-5, tên thô của sổ xuống trình duyệt ở chế độ dev) và các finding ngoài hợp đồng; quay lại sửa và thêm E14.
Round 3: mọi eval máy đạt, gồm E14; verdict PASS. Review không còn finding trong hợp đồng; các finding ngoài hợp đồng nằm ở review-findings.md.
