---
schema_version: 2
feature_slug: ops-gan-can-s03-doc-offer-unit
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 7bc79022c1d0e2b89a7837153e3e4680dcbae494
human_signoff:
---

# Evidence Report: ops-gan-can-s03-doc-offer-unit

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | PASS |
| E2 | AC-2 | script | PASS |
| E3 | AC-3 | script | PASS |
| E4 | AC-4 | script | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | script | PASS |
| E7 | AC-7 | ui-check | PASS |
| E8 | AC-6 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-ops-gan-can-s03-doc-offer-unit-E1-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ops-gan-can-s03-doc-offer-unit/probes/moc.sh
  verified_at: 2026-11-28T20:09:39Z
  output: |
    moc.sh ON26-AC-1: đạt 4/4 ca, hỏng 0, mã lệnh 0

- eval: E2
  run_id: minted-ops-gan-can-s03-doc-offer-unit-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ops-gan-can-s03-doc-offer-unit/probes/moc.sh
  verified_at: 2026-11-28T20:09:39Z
  output: |
    moc.sh ON26-AC-2: đạt 3/3 ca, hỏng 0, mã lệnh 0

- eval: E3
  run_id: minted-ops-gan-can-s03-doc-offer-unit-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ops-gan-can-s03-doc-offer-unit/probes/moc.sh
  verified_at: 2026-11-28T20:09:39Z
  output: |
    moc.sh ON26-AC-3: đạt 1/1 ca, hỏng 0, mã lệnh 0

- eval: E4
  run_id: minted-ops-gan-can-s03-doc-offer-unit-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ops-gan-can-s03-doc-offer-unit/probes/moc.sh
  verified_at: 2026-11-28T20:09:39Z
  output: |
    moc.sh ON26-AC-4: đạt 2/2 ca, hỏng 0, mã lệnh 0

- eval: E5
  run_id: minted-ops-gan-can-s03-doc-offer-unit-E5-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ops-gan-can-s03-doc-offer-unit/probes/app-moc.sh
  verified_at: 2026-11-28T20:09:39Z
  output: |
    app-moc.sh ON26-AC-5: đạt 5/5 ca, hỏng 0, mã lệnh 0

- eval: E6
  run_id: minted-ops-gan-can-s03-doc-offer-unit-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/ops-gan-can-s03-doc-offer-unit/probes/may-thu.sh
  verified_at: 2026-11-28T20:09:39Z
  output: |
    uniqueIdPending S03 all = 347 (trước sửa 408)

- eval: E7
  run_id: minted-ops-gan-can-s03-doc-offer-unit-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: scripts/ui-capture.sh
  verified_at: 2026-11-28T20:09:39Z
  screenshot: evidence/E7-step1.png
  observed: |
    E7-step1.png: thanh bên Vận hành, email thay bằng khối đen. Thẻ «Số mốc S03 theo ngày» có đúng sáu ô: Có dự án 9.452 (+7 so với hôm trước), Khớp toà 3.372 (+3.372, nhãn Đứng yên 2 ngày), Khớp trục 639 (6,4% tin đang rao, dòng phụ «Chưa có số hôm trước», một chấm ở 29/11), Gắn căn 62 (0,6%, «Chưa có số hôm trước», một chấm ở 29/11), Có hạng cấp dự án 7.902, Có hạng cấp toà 0. Đầu «Đường ống» 79.096 bài, cột «Gắn căn 0,1%» có nút Gắn căn 21. Khớp Expected.
    E7-step2.png: Sankey đầy đủ, 2 nguồn → Bài nhận 79.096 → Bài cần đọc 62.207 → Đọc được 50.494 → Tin rao mới 18.905 → Gắn căn 0,1%; nhánh xanh lục «Gắn căn» 21 đi ra từ Tin rao mới, cạnh Định vị 2.590, Gom cụm 3.716, Chưa định vị 12.578. Chú giải có «Gắn căn». Số khác 0.
    E7-step3.png: bảng «Chất lượng từng chặng» hai hàng S03 · Cộng đồng, S06 · Rao vặt công khai (cột Gắn căn nằm ngoài khung phải), bên dưới biểu đồ «Chặng theo ngày» có ô Gắn căn 21 (0,1%) và donut Loại giao dịch 18.905.
    E7-step4.png: bảng cuộn ngang tới cột «Gắn căn»: hàng S03 = 21, 1%, 79 chờ khớp; hàng S06 = 0, 0%, 3.594 chờ khớp; cạnh Định vị (cấp dự án) 1.442 và 1.169. Khớp Expected (S03 khác 0).
    Không có NaN hay dấu +/− ở hai ô mới. Không có email hiển thị.
  network_observed: clean

- eval: E8
  run_id: minted-ops-gan-can-s03-doc-offer-unit-E8-r1
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-11-28T20:09:39Z
  output: |
    node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
    ℹ duration_ms 3073737.807084

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-ops-gan-can-s03-doc-offer-unit-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-11-28T20:09:39Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-ops-gan-can-s03-doc-offer-unit-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-11-28T20:09:39Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-ops-gan-can-s03-doc-offer-unit-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 0
  verified_at: 2026-11-28T20:09:39Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-ops-gan-can-s03-doc-offer-unit-SUITE-test_a-r1
  exit_code: 0
  verified_at: 2026-11-28T20:09:39Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-ops-gan-can-s03-doc-offer-unit-SUITE-test_b-r1
  exit_code: 0
  verified_at: 2026-11-28T20:09:39Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-ops-gan-can-s03-doc-offer-unit-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-11-28T20:09:39Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-ops-gan-can-s03-doc-offer-unit-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-11-28T20:09:39Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — moi eval feature deu red tren baseline (co phan biet) la khong dung cho E1–E7: chung khong do duoc baseline (n-a, eval moi); chi E8 la red tren baseline. Khong eval nao xanh ca hai phia.

### Baseline khong do

- bash _acceptance/ops-gan-can-s03-doc-offer-unit/probes/moc.sh ON26-AC-1: bo qua baseline: tep _acceptance/ops-gan-can-s03-doc-offer-unit/probes/moc.sh co o cay dang kiem nhung chua co o merge-base 3f44d8778e57245e5c6e54e7a94062309536c04f — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/ops-gan-can-s03-doc-offer-unit/probes/moc.sh ON26-AC-2: bo qua baseline: tep _acceptance/ops-gan-can-s03-doc-offer-unit/probes/moc.sh co o cay dang kiem nhung chua co o merge-base 3f44d8778e57245e5c6e54e7a94062309536c04f — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/ops-gan-can-s03-doc-offer-unit/probes/moc.sh ON26-AC-3: bo qua baseline: tep _acceptance/ops-gan-can-s03-doc-offer-unit/probes/moc.sh co o cay dang kiem nhung chua co o merge-base 3f44d8778e57245e5c6e54e7a94062309536c04f — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/ops-gan-can-s03-doc-offer-unit/probes/moc.sh ON26-AC-4: bo qua baseline: tep _acceptance/ops-gan-can-s03-doc-offer-unit/probes/moc.sh co o cay dang kiem nhung chua co o merge-base 3f44d8778e57245e5c6e54e7a94062309536c04f — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/ops-gan-can-s03-doc-offer-unit/probes/app-moc.sh: bo qua baseline: tep _acceptance/ops-gan-can-s03-doc-offer-unit/probes/app-moc.sh co o cay dang kiem nhung chua co o merge-base 3f44d8778e57245e5c6e54e7a94062309536c04f — eval moi, chay tren code cu khong phan biet gi
- bash _acceptance/ops-gan-can-s03-doc-offer-unit/probes/may-thu.sh: bo qua baseline: tep _acceptance/ops-gan-can-s03-doc-offer-unit/probes/may-thu.sh co o cay dang kiem nhung chua co o merge-base 3f44d8778e57245e5c6e54e7a94062309536c04f — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: E1–E8 deu dat, khong eval nao hong. Khong co muc cho nguoi phan xu (khong judgment item, khong phuong sai).
