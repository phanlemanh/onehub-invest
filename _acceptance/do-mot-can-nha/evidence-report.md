---
schema_version: 2
feature_slug: do-mot-can-nha
verdict: REJECT
failed_evals: [E11]
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 06338e3c9cd237505dea4a8bd85aed018fe631ef
human_signoff:
---

# Evidence Report: do-mot-can-nha

lệnh eval chạy với môi trường của phiên chấm — kho chưa khai feature_loop.eval_blank_env

Round 2. Nội dung thay trọn round cũ; lịch sử round nằm ở mục Iterations.

Lệnh fail không gắn eval: `node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'` (suite app_ui, một ca test đỏ ở so khớp danh sách tệp) và `ui-check:E11` (lệnh của eval E11, đã tính vào E11).

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | test | PASS |
| E2 | AC-2 | test | PASS |
| E3 | AC-2 | ui-check | PASS |
| E4 | AC-3 | test | PASS |
| E5 | AC-4 | test | PASS |
| E6 | AC-4 | test | PASS |
| E7 | AC-5 | test | PASS |
| E8 | AC-6 | test | PASS |
| E9 | AC-7 | test | PASS |
| E10 | AC-8 | test | PASS |
| E11 | AC-8 | ui-check | FAIL |
| E12 | AC-9 | test | PASS |
| E13 | AC-10 | test | PASS |
| E14 | AC-11 | script | PASS |
| E15 | AC-12 | script | PASS |
| E16 | AC-4 | ui-check | PASS |

## Evidence

- eval: E1
  run_id: minted-do-mot-can-nha-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/do-mot-can-nha/rang/chay.sh
  verified_at: 2026-12-21T02:48:33Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

- eval: E2
  run_id: minted-do-mot-can-nha-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/do-mot-can-nha/rang/chay.sh
  verified_at: 2026-12-21T02:48:33Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

- eval: E3
  run_id: 20261221024833
  exit_code: 0
  baseline: n-a
  verifier: config:executors.ui-check
  verified_at: 2026-12-21T02:48:33Z
  screenshot: evidence/E3-step1.png
  observed: |
    E3-step1.png (sáng): trang "Gắn nhãn" với thẻ #1 S03, huy hiệu tím "Nháp máy · gan-can", tiêu đề "Bán căn offer_do2_017 giá tốt", ô Toà=R2 và Trục=07 điền sẵn, "Đã điền 3/3", nút "Lưu và sang bài kế". Ô Tầng bị chân dính che trong ảnh do cửa sổ thấp, DOM xác nhận Tầng=3. Không thấy ô loại tin, giá, diện tích. E3-step2.png: sau lưu, thông báo "Đã lưu nhãn", bộ đếm "Tôi đã gắn 1/8 tin của nhóm", tiến độ 1/8, đã chuyển sang thẻ #2 offer_do2_012 với nháp R1 / 02A. Khớp Expected.
  network_observed: n-a (driver)

- eval: E4
  run_id: minted-do-mot-can-nha-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/do-mot-can-nha/rang/chay.sh
  verified_at: 2026-12-21T02:48:33Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

- eval: E5
  run_id: minted-do-mot-can-nha-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/do-mot-can-nha/rang/chay.sh
  verified_at: 2026-12-21T02:48:33Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

- eval: E6
  run_id: minted-do-mot-can-nha-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/do-mot-can-nha/rang/chay.sh
  verified_at: 2026-12-21T02:48:33Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

- eval: E7
  run_id: minted-do-mot-can-nha-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/do-mot-can-nha/rang/chay.sh
  verified_at: 2026-12-21T02:48:33Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

- eval: E8
  run_id: minted-do-mot-can-nha-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/do-mot-can-nha/rang/chay.sh
  verified_at: 2026-12-21T02:48:33Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

- eval: E9
  run_id: minted-do-mot-can-nha-E9-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/do-mot-can-nha/rang/chay.sh
  verified_at: 2026-12-21T02:48:33Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

- eval: E10
  run_id: minted-do-mot-can-nha-E10-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/do-mot-can-nha/rang/chay.sh
  verified_at: 2026-12-21T02:48:33Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

- eval: E11
  run_id: minted-do-mot-can-nha-E11-r2
  exit_code: 1
  baseline: n-a
  verifier: config:executors.ui-check
  verified_at: 2026-12-21T02:48:33Z
  screenshot: evidence/E11-step1.png
  observed: |
    Đã Read cả 4 frame. step1 (1280 sáng, tab Tổng): thẻ «Một Căn Nhà» có Alert vàng «Luật ngừng rao chưa chạy». Bảng «Tuần này so tuần trước» có cột Số đo, Tuần này, Tuần trước, Chênh. Các hàng gồm Gắn đúng Căn, Trục, Toà, Tách nhầm và Gộp nhầm, tức NĂM hàng chứ không phải bốn. Ô chưa soát hiện chip «chưa soát» kèm «Soát mẫu» (Căn, Trục tuần này), không có 0 %. Hàng Toà có 75,0% (3/4), Wilson 30,1%–95,4%; tuần trước 66,7% (2/3), Wilson 20,8%–93,9%; chênh +8,3%. Dưới đó có bảng «Độ trễ ngừng rao» cho S03, S05, S06. step2 (URL http://localhost:3458/ops/quality?lat-do=toa): tab Toà được chọn; bảng «Theo toà» có dòng toà và dòng «Chưa gắn»; bảng phụ «Theo trục» có dòng «Chưa gắn»; Alert vàng vẫn hiện. step3 (1280 tối, html.dark, chờ 1,5 giây): nền đen, chữ trắng và xám sáng, bảng, tiêu đề cột và Alert (viền vàng sẫm, chữ sáng) đều đọc được, không có chữ chìm. step4 (375 sáng): thẻ xếp dọc, bảng «Tuần này so tuần trước» cắt ở mép phải trong khung riêng (cuộn trong khung), không làm trang tràn.
  network_observed: n-a (driver)
  output: |
    Eval đỏ vì Expected ghi «bốn hàng» còn màn thực tế có NĂM hàng (Gắn đúng Căn, Trục, Toà, Tách nhầm, Gộp nhầm). Các phần còn lại đúng Expected: chip «chưa soát» kèm liên kết, Alert vàng khi cờ chua-ap, lát Toà có bảng phụ theo trục và ô «Chưa gắn», chế độ tối đọc được, 375 px scrollWidth bằng clientWidth và bảng cuộn trong khung. Không sửa code.

- eval: E12
  run_id: minted-do-mot-can-nha-E12-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/do-mot-can-nha/rang/chay.sh
  verified_at: 2026-12-21T02:48:33Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

- eval: E13
  run_id: minted-do-mot-can-nha-E13-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/do-mot-can-nha/rang/chay.sh
  verified_at: 2026-12-21T02:48:33Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

- eval: E14
  run_id: minted-do-mot-can-nha-E14-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/do-mot-can-nha/rang/chay.sh
  verified_at: 2026-12-21T02:48:33Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

- eval: E15
  run_id: minted-do-mot-can-nha-E15-r2
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/do-mot-can-nha/rang/chay.sh
  verified_at: 2026-12-21T02:48:33Z
  output: |
    may-phu-xuat-xu: M5-3 phu-3

- eval: E16
  run_id: minted-do-mot-can-nha-E16-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.ui-check
  verified_at: 2026-12-21T02:48:33Z
  screenshot: evidence/E16-step1.png
  observed: |
    E16-step1.png: drawer thẻ #1 mở trên /ops/review, tiêu đề «Cùng căn? (nghi tách)», nhãn «Nghi tách — có thể cùng căn», Tuần 2026-W52. Bản A «Cần bán gấp căn OP1 2 ngủ 64.6m2 3.57 tỷ, gọi [SĐT]», Bản B «Bán căn 2PN OP1 64,6 m² giá 3,57 tỷ LH [SĐT]», SĐT đã che. Ba nút Cùng căn (1), Khác căn (2), Không biết (3). DOM chứa mã gom:do2-. E16-step2.png: sau khi bấm Cùng căn có toast «Đã ghi #1 · Cùng căn», drawer chuyển sang thẻ #2 (1/2). E16-step2b.png (tải lại trang): Chờ duyệt giảm 3 xuống 2, thẻ #1 không còn trong hàng chờ và nằm ở «Quyết định gần đây» với lý do «Cùng căn». Khớp Expected.
  network_observed: n-a (driver)

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-do-mot-can-nha-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-21T02:48:33Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-do-mot-can-nha-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-21T02:48:33Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-do-mot-can-nha-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 1
  verified_at: 2026-12-21T02:48:33Z
  output: |
    Một ca test so khớp danh sách tệp (deepStrictEqual) đỏ: kết quả thực có thêm src/components/ops/labels/bao-da-luu.tsx so với kỳ vọng chỉ có src/components/ops/review-content.tsx. Các ca DTD-1, DTD-2, DTD-3 và SD-AC-6 trong cùng lượt đều pass.

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-do-mot-can-nha-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-21T02:48:33Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-do-mot-can-nha-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-21T02:48:33Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
  run_id: r2-l10-1-20261221024833
  exit_code: 0
  verified_at: 2026-12-21T02:48:33Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-do-mot-can-nha-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-21T02:48:33Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-do-mot-can-nha-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-21T02:48:33Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-do-mot-can-nha-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r2
  exit_code: 0
  verified_at: 2026-12-21T02:48:33Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature deu red tren baseline (co phan biet) không đo được; không eval nào xanh-cả-hai-phía được xác nhận. Cụ thể: không có eval nào được chứng minh là không phân biệt.

Baseline khong do
- bash _acceptance/do-mot-can-nha/rang/chay.sh pipeline: bo qua baseline: tep _acceptance/do-mot-can-nha/rang/chay.sh co o cay dang kiem nhung chua co o merge-base a88121cd3fe400d4c08f2b45d98ed7e09f7ea3f1 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/do-mot-can-nha/rang/chay.sh app: bo qua baseline: tep _acceptance/do-mot-can-nha/rang/chay.sh co o cay dang kiem nhung chua co o merge-base a88121cd3fe400d4c08f2b45d98ed7e09f7ea3f1 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/do-mot-can-nha/rang/chay.sh that: bo qua baseline: tep _acceptance/do-mot-can-nha/rang/chay.sh co o cay dang kiem nhung chua co o merge-base a88121cd3fe400d4c08f2b45d98ed7e09f7ea3f1 — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/do-mot-can-nha/rang/chay.sh khu-hoi: bo qua baseline: tep _acceptance/do-mot-can-nha/rang/chay.sh co o cay dang kiem nhung chua co o merge-base a88121cd3fe400d4c08f2b45d98ed7e09f7ea3f1 — eval moi, chay tren code cu khong phan biet gi

## Variance

none — mọi eval nhiều lần chạy đều đồng nhất (mọi eval chạy một lần, tất định).

## Iterations

Round 1: lịch sử round đầu được thay trọn bởi báo cáo này; lượt này không có dữ liệu cụ thể của round đó để trích.
Round 2: E11 failed — Expected ghi «bốn hàng» nhưng màn «Một Căn Nhà» có năm hàng (Gắn đúng Căn, Trục, Toà, Tách nhầm, Gộp nhầm); suite app_ui cũng đỏ ở một ca so khớp danh sách tệp. Returned to implementation.
