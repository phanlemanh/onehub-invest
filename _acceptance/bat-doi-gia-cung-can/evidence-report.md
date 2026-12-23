---
schema_version: 2
feature_slug: bat-doi-gia-cung-can
verdict: BLOCKED
failed_evals: []
reason: "bash _acceptance/bat-doi-gia-cung-can/probes/ba-loi.sh (E3, E15): vuot thoi luong khai 30 phut — chua co dong __EXIT= (lenh ba-loi.sh bi dung boi bo cho khi het han; dong __EXIT=143 trong nhat ky la do lenh cho ghi sau khi dung tien trinh, khong phai ket qua that cua probe)"
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 1085e2813250e240b574271ec276742c4aab0b29
human_signoff:
---

# Evidence Report: bat-doi-gia-cung-can

lệnh eval chạy với môi trường của phiên chấm — kho chưa khai feature_loop.eval_blank_env

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | script | BLOCKED |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | test | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | test | PASS |
| E8 | AC-7 | script | PASS |
| E9 | AC-8 | script | PASS |
| E10 | AC-8 | test | PASS |
| E11 | AC-9 | script | PASS |
| E12 | AC-10 | test | PASS |
| E13 | AC-10 | script | PASS |
| E14 | AC-10 | script | PASS |
| E15 | AC-5 | script | BLOCKED |

`verified_at` ở mọi khối là mốc gọi lượt chấm (`invokedAt` trong s4-args.json), không phải giờ riêng của từng lệnh.

## Evidence

- eval: E1
  run_id: minted-bat-doi-gia-cung-can-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bat-doi-gia-cung-can/probes/gia-m2.sh
  verified_at: 2026-12-23T15:13:46Z
  output: |
    19882 → 19882 tin · cùng tập bài 19882 · khác gia_m2 4 · khác dt 4 · giá/m² đổi vì có thêm diện tích 4 · trống vì quá trần 0 · dòng price_change 229 → 229 (có khoá bài 0 → 0)
    đạt: 0 tin quá 1 tỷ/m²
    chiều đỏ «mã PR 842»: ĐỎ: khác gia_m2 mà cùng diện tích 234 tin
    XANH: gia-m2
    may-phu-xuat-xu: M5-4 phu-4

- eval: E2
  run_id: minted-bat-doi-gia-cung-can-E2-r1
  exit_code: 0
  baseline: red
  verifier: không có nguồn
  verified_at: 2026-12-23T15:13:46Z
  output: |
    ℹ duration_ms 93.034583

- eval: E3
  run_id: minted-bat-doi-gia-cung-can-E3-r1
  cannot_run: true
  baseline: n-a
  verifier: _acceptance/bat-doi-gia-cung-can/probes/ba-loi.sh
  verified_at: 2026-12-23T15:13:46Z
  output: |
    may-phu: chạy ở OMRE-MANHPL-M5.local:/Users/manhphan/dev/worktrees-4.noindex/may-phu-onehub-invest
    may-phu: dừng lượt trên máy phụ — đóng kết nối, chờ máy phụ dừng cây và hạ lane
    may-phu: dừng lượt trên M5-4 CHƯA xác minh — máy phụ không gửi báo cáo dừng (ssh thoát 255)
    (quá thời lượng khai 30 phút; không có kết quả thật của probe)

- eval: E4
  run_id: r1-l4-1-20261223151346
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bat-doi-gia-cung-can/probes/bat-tat-lui.sh
  verified_at: 2026-12-23T15:13:46Z
  output: |
    -- tắt so chưa từng bật
    21698 → 21698 tin · cùng tập bài 21698 · khác pn 3 · dòng price_change 230 → 230 (có khoá bài 0 → 0)
    -- bật lại so lần bật đầu
    21459 → 21459 tin · cùng tập bài 21459 · dòng price_change 451 → 451 (có khoá bài 221 → 221)
    đạt: dòng 059 1330841 nguyên id và mọi cột
    chiều đỏ «tắt bằng mã PR 842»: ĐỎ: khác goc 20169 tin
    XANH: bat-tat-lui
    may-phu-xuat-xu: M5-4 phu-4

- eval: E5
  run_id: minted-bat-doi-gia-cung-can-E5-r1
  exit_code: 0
  baseline: red
  verifier: không có nguồn
  verified_at: 2026-12-23T15:13:46Z
  output: |
    ℹ duration_ms 122.728334

- eval: E6
  run_id: r1-l4-1-20261223151346
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bat-doi-gia-cung-can/probes/bat-tat-lui.sh
  verified_at: 2026-12-23T15:13:46Z
  output: |
    -- lùi 176, áp lại, nạp so trước khi lùi
    21459 → 21459 tin · cùng tập bài 21459 · dòng price_change 451 → 451 (có khoá bài 221 → 221)
    đạt
    chiều đỏ «lùi 176, áp lại, nạp bằng mã PR 842»: ĐỎ: khác tập dòng price_change 450 → 671 (mất 0, thêm 221)
    XANH: bat-tat-lui

- eval: E7
  run_id: minted-bat-doi-gia-cung-can-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: không có nguồn
  verified_at: 2026-12-23T15:13:46Z
  output: |
    ℹ duration_ms 424.337083

- eval: E8
  run_id: minted-bat-doi-gia-cung-can-E8-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bat-doi-gia-cung-can/probes/lenh-bat.sh
  verified_at: 2026-12-23T15:13:46Z
  output: |
    hồ sơ GT17 mới duyệt phạm vi: thoát 3, +0 dòng, thiếu ho-so-chua-ky
    hai tầng đang tắt: thoát 3, +0 dòng, thiếu gt5-chua-bat
    lượt nạp đang chạy: thoát 3, +0 dòng, thiếu dang-nap
    đủ điều kiện, hai tầng: thoát 0, +1 dòng, thiếu -
    chưa có 176: thoát 3, +0 dòng, thiếu chua-ap-176
    đổi giá đang bật mà bật hai tầng: thoát 3, +0 dòng, thiếu doi-gia-dang-bat
    XANH: lenh-bat
    may-phu-xuat-xu: M5-4 phu-4

- eval: E9
  run_id: minted-bat-doi-gia-cung-can-E9-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bat-doi-gia-cung-can/probes/khong-lui.sh
  verified_at: 2026-12-23T15:13:46Z
  output: |
    đạt: số nền 370 lớn hơn 0
    đạt: 0 cặp chỉ khác giá · 0 tin gộp mất diện tích
    so sánh: 21459 tin → 21459 tin · offer_id lệch (bài, giá, lịch sử) 0
    chiều đỏ «chèn một dòng trùng (tin, bài)»: ĐỎ: số dòng price_change khác số lần giá đổi, offer_id: offer_65fd8ebb6b4f5d75
    XANH: khong-lui
    may-phu-xuat-xu: M5-4 phu-4

- eval: E10
  run_id: r1-l9-1-20261223151346
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-23T15:13:46Z
  output: |
    suite-neu-doi: chạy pipeline_that — đổi pipeline/cong-tac-gom-tin.mjs (+5 tệp trong vùng)
    ℹ tests 37
    ℹ pass 37
    ℹ fail 0
    ℹ skipped 0
    may-phu-xuat-xu: M5-4 phu-4

- eval: E11
  run_id: minted-bat-doi-gia-cung-can-E11-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bat-doi-gia-cung-can/probes/hai-chang.sh
  verified_at: 2026-12-23T15:13:46Z
  output: |
    -- tắt hai tầng từ chặng một, so lúc chưa bật: 17377 → 17377 tin · cùng tập bài 17377 · khác khu 4 · khác du_an 4 · Căn giá tốt 649 → 649
    -- tắt đổi giá so chặng một: 21698 → 21698 tin · cùng tập bài 21698 · khác pn 3 · Căn giá tốt 687 → 686
    -- tắt thẳng hai tầng khi đổi giá còn bật: 17377 → 17377 tin · cùng tập bài 17377 · khác khu 4 · khác pn 2 · khác du_an 4 · Căn giá tốt 649 → 649
    đạt: mọi offer_id cũ còn sống, rời kho, hoặc nghỉ với superseded_by trỏ tin sống
    chiều đỏ «đổi giá một tin ở bản sao»: ĐỎ: khác gia 1 tin: offer_000028ab13040c2b
    XANH: hai-chang
    may-phu-xuat-xu: M5-4 phu-4

- eval: E12
  run_id: minted-bat-doi-gia-cung-can-E12-r1
  exit_code: 0
  baseline: n-a
  verifier: không có nguồn
  verified_at: 2026-12-23T15:13:46Z
  output: |
    ℹ duration_ms 81.31775

- eval: E13
  run_id: minted-bat-doi-gia-cung-can-E13-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/bat-doi-gia-cung-can/probes/bai-anh.sh
  verified_at: 2026-12-23T15:13:46Z
  output: |
    bài ảnh trong tin 13873 · bộ ảnh 1815 · tin ảnh 1816 · bộ cùng nhãn ở hai tin 0 (tin dư 0) · bộ ở hai tin vì nhãn khác 1 · tin mang hai bộ 0 · người đăng 198, không tra được từ tin 0
    chiều đỏ «dời một bài sang tin khác»: ĐỎ: 1 tin mang hai bộ ảnh (mong 0)
    chiều đỏ «mã PR 842»: ĐỎ: 1269 bộ ảnh cùng nhãn nằm ở hai tin trở lên, dư 12057 tin (mong 0)
    XANH: bai-anh
    may-phu-xuat-xu: M5-4 phu-4

- eval: E14
  run_id: minted-bat-doi-gia-cung-can-E14-r1
  exit_code: 0
  baseline: red
  verifier: _acceptance/khoa-gom-hai-tang/probes/ham-gom.sh
  verified_at: 2026-12-23T15:13:46Z
  output: |
    XANH: ham-gom

- eval: E15
  run_id: minted-bat-doi-gia-cung-can-E15-r1
  cannot_run: true
  baseline: n-a
  verifier: _acceptance/bat-doi-gia-cung-can/probes/ba-loi.sh
  verified_at: 2026-12-23T15:13:46Z
  output: |
    Cùng lệnh với E3: quá thời lượng khai 30 phút, bị bộ chờ dừng; không có kết quả thật của probe.

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-bat-doi-gia-cung-can-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-23T15:13:46Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-bat-doi-gia-cung-can-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-23T15:13:46Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-bat-doi-gia-cung-can-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-12-23T15:13:46Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-bat-doi-gia-cung-can-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-12-23T15:13:46Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-bat-doi-gia-cung-can-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-12-23T15:13:46Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-bat-doi-gia-cung-can-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-23T15:13:46Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: phu-4
  exit_code: 0
  verified_at: 2026-12-23T15:13:46Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-bat-doi-gia-cung-can-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-23T15:13:46Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — moi eval feature deu red tren baseline (co phan biet). Câu này chỉ tính các eval đo được baseline (E2, E5, E10, E14); các eval còn lại là n-a, lý do ở dưới.

### Baseline khong do

- bash _acceptance/bat-doi-gia-cung-can/probes/gia-m2.sh: bo qua baseline: tep _acceptance/bat-doi-gia-cung-can/probes/gia-m2.sh co o cay dang kiem nhung chua co o merge-base c0f8ac261e55cd2da4dfb006a2607ea93eebdf5e — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bat-doi-gia-cung-can/probes/ba-loi.sh: bo qua baseline: tep _acceptance/bat-doi-gia-cung-can/probes/ba-loi.sh co o cay dang kiem nhung chua co o merge-base c0f8ac261e55cd2da4dfb006a2607ea93eebdf5e — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bat-doi-gia-cung-can/probes/bat-tat-lui.sh: bo qua baseline: tep _acceptance/bat-doi-gia-cung-can/probes/bat-tat-lui.sh co o cay dang kiem nhung chua co o merge-base c0f8ac261e55cd2da4dfb006a2607ea93eebdf5e — eval moi, chay tren code cu khong phan biet gi
- cd pipeline && node --test scripts/cong-tac-gom-tin.test.mjs: bo qua baseline: tep pipeline/scripts/cong-tac-gom-tin.test.mjs co o cay dang kiem nhung chua co o merge-base c0f8ac261e55cd2da4dfb006a2607ea93eebdf5e — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bat-doi-gia-cung-can/probes/lenh-bat.sh: bo qua baseline: tep _acceptance/bat-doi-gia-cung-can/probes/lenh-bat.sh co o cay dang kiem nhung chua co o merge-base c0f8ac261e55cd2da4dfb006a2607ea93eebdf5e — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bat-doi-gia-cung-can/probes/khong-lui.sh: bo qua baseline: tep _acceptance/bat-doi-gia-cung-can/probes/khong-lui.sh co o cay dang kiem nhung chua co o merge-base c0f8ac261e55cd2da4dfb006a2607ea93eebdf5e — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bat-doi-gia-cung-can/probes/hai-chang.sh: bo qua baseline: tep _acceptance/bat-doi-gia-cung-can/probes/hai-chang.sh co o cay dang kiem nhung chua co o merge-base c0f8ac261e55cd2da4dfb006a2607ea93eebdf5e — eval moi, chay tren code cu khong phan biet gi
- cd pipeline && node --test scripts/gom-bai-anh.test.mjs: bo qua baseline: tep pipeline/scripts/gom-bai-anh.test.mjs co o cay dang kiem nhung chua co o merge-base c0f8ac261e55cd2da4dfb006a2607ea93eebdf5e — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/bat-doi-gia-cung-can/probes/bai-anh.sh: bo qua baseline: tep _acceptance/bat-doi-gia-cung-can/probes/bai-anh.sh co o cay dang kiem nhung chua co o merge-base c0f8ac261e55cd2da4dfb006a2607ea93eebdf5e — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: BLOCKED — E3 và E15 (chung lệnh ba-loi.sh) vượt thời lượng khai 30 phút nên chưa có kết quả; không eval nào trượt. Việc cần làm là khai `long_running` đủ dài cho E3, E15 rồi chấm lại. Nhật ký cũng ghi việc dừng lượt trên M5-4 chưa được xác minh, nên cần kiểm máy phụ trước khi chạy lại.

