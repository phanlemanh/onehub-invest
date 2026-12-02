---
schema_version: 2
feature_slug: gia-tot-cap-toa
verdict: PASS
failed_evals: []
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 476368999de2a4b4fad307ffa9c40918a2c2f699
human_signoff: Mạnh 2026-12-02
---

# Evidence Report: gia-tot-cap-toa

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
| E10 | AC-10 | ui-check | PASS |
| E11 | AC-8 | test | PASS |

## Evidence

- eval: E1
  run_id: minted-gia-tot-cap-toa-E1-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cg11_db
  verified_at: 2026-12-02T07:32:39Z
  output: |
    cmd: cd pipeline && bash ../db/db-thu.sh oneinvest_suite_cg11 --chay node --test --test-concurrency=1 scripts/gia-tot-toa.test.mjs tests/so-moc-s03.itest.mjs
    ℹ duration_ms 171913.728708

- eval: E2
  run_id: minted-gia-tot-cap-toa-E2-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cg11_db
  verified_at: 2026-12-02T07:32:39Z
  output: |
    cùng lệnh với E1 (gia-tot-toa.test.mjs, so-moc-s03.itest.mjs)
    ℹ duration_ms 171913.728708

- eval: E3
  run_id: minted-gia-tot-cap-toa-E3-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cg11_db
  verified_at: 2026-12-02T07:32:39Z
  output: |
    cùng lệnh với E1 (gia-tot-toa.test.mjs, so-moc-s03.itest.mjs)
    ℹ duration_ms 171913.728708

- eval: E4
  run_id: minted-gia-tot-cap-toa-E4-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cg11_db
  verified_at: 2026-12-02T07:32:39Z
  output: |
    cùng lệnh với E1 (gia-tot-toa.test.mjs, so-moc-s03.itest.mjs)
    ℹ duration_ms 171913.728708

- eval: E5
  run_id: minted-gia-tot-cap-toa-E5-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cg11_db
  verified_at: 2026-12-02T07:32:39Z
  output: |
    cùng lệnh với E1 (gia-tot-toa.test.mjs, so-moc-s03.itest.mjs)
    ℹ duration_ms 171913.728708

- eval: E6
  run_id: minted-gia-tot-cap-toa-E6-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cg11_doc
  verified_at: 2026-12-02T07:32:39Z
  output: |
    cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_cg11_doc --chay node --import tsx --test --test-concurrency=1 tests/gia-tot-toa-doc.test.tsx
    ℹ duration_ms 42064.615167

- eval: E7
  run_id: minted-gia-tot-cap-toa-E7-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cg11_doc
  verified_at: 2026-12-02T07:32:39Z
  output: |
    cùng lệnh với E6 (gia-tot-toa-doc.test.tsx)
    ℹ duration_ms 42064.615167

- eval: E8
  run_id: minted-gia-tot-cap-toa-E8-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cg11_ranh
  verified_at: 2026-12-02T07:32:39Z
  output: |
    cmd: gia-tot-toa-ranh-gioi.mjs --doi-chung && --base origin/main && gia-tot-du-an.test.mjs && gia-tot-du-an-doc.test.tsx
    ℹ duration_ms 30786.01175

- eval: E9
  run_id: minted-gia-tot-cap-toa-E9-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.script.cg11_do
  verified_at: 2026-12-02T07:32:39Z
  output: |
    cmd: bash pipeline/scripts/gia-tot-toa-db.sh do
    đối chứng hỏng: đỏ đúng (lech > 0)

- eval: E10
  run_id: minted-gia-tot-cap-toa-E10-r2
  exit_code: 0
  baseline: n-a
  verifier: config:executors.design.ui_check
  verified_at: 2026-12-02T07:32:39Z
  screenshot: evidence/E10-step1.png
  observed: |
    Đã mở bằng Read cả 10 khung. Sáng/tối đọc được, CSS thật. Email đăng nhập và SĐT bị che bằng khối đen. Ảnh thumbnail đã thay bằng ô xám.
    step1 (sáng): tiêu đề «Căn giá tốt · Toà PR6 · Vinhomes Ocean Park 1», nhãn «Hạng cấp toà», mỗi căn một dòng, tab «Tất cả 163» (đúng bằng 163 dòng cap=toa có hạng của toà này trong offer_price_rank_toa).
    step2 (sáng, floor=11-20): còn 3 căn, hiện «157 căn ẩn vì chưa rõ tầng» (160 − 3... khớp 163−6 căn có tầng; 3 căn trong dải), có nút «Bỏ lọc tầng».
    step3 (tối): trang căn của tin nhãn gia-tot cấp toà, khối «Hạng cấp toà»: «So với 29 căn cùng toà PR6 (Vinhomes Ocean Park 1), cùng loại (căn hộ), cùng 0PN», nhãn «Giá tốt», n=29 khớp bảng. Ghi chú ngoài E10: cùng trang có thẻ «Đã rời danh sách – thấp hơn trung vị 3.7%, dưới ngưỡng 5%» của đường cấp dự án, trông mâu thuẫn với «Giá tốt».
    step4 (tối): khối «Hạng cấp phân khu»: «Toà chưa đủ 10 căn — so với 15 căn cùng phân khu The Pavilion», nhãn «Giá tốt», nút lên phân khu; n=15 khớp bảng.
    step5 (sáng, building=khong-co-toa): trạng thái trống «Không tìm thấy toà», nút «Bỏ lọc toà».
    step6 (tối, toà S2.01 Vinhomes Grand Park, 0 dòng cap=toa): «Toà chưa đủ căn để xếp hạng» kèm nút «Xem phân khu The Rainbow» và «Xem dự án Vinhomes Grand Park».
    step7 (sáng, floor=60-70): «Không căn nào biết tầng trong dải 60-70», «157 căn ẩn vì chưa rõ tầng», nút «Bỏ lọc tầng».
    step8 (sáng, floor=abc): cảnh báo «Dải tầng không hợp lệ … Danh sách đang không lọc tầng», danh sách đầy đủ 163 dòng.
    step9 (tối, subzone=48): «Hạng cấp phân khu», tiêu đề «Phân khu The Rainbow · Vinhomes Grand Park», tab «Tất cả 252» (khớp 252 dòng cap=phan_khu của phân khu 48), mỗi căn một dòng.
    step10 (sáng): «Hạng cấp toà chưa có — Toà và phân khu chưa đủ 10 căn — xem hạng cấp dự án» (ly_do=toa-pk-duoi-10).
  network_observed: n-a (driver)

- eval: E11
  run_id: minted-gia-tot-cap-toa-E11-r2
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-02T07:32:39Z
  output: |
    cmd: node scripts/suite-neu-doi.mjs pipeline_that -- 'cd pipeline && npm run test:that'
    ℹ duration_ms 3581261.919459

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-gia-tot-cap-toa-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r2
  exit_code: 0
  verified_at: 2026-12-02T07:32:39Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-gia-tot-cap-toa-SUITE-lint-r2
  exit_code: 0
  verified_at: 2026-12-02T07:32:39Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-gia-tot-cap-toa-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r2
  exit_code: 0
  verified_at: 2026-12-02T07:32:39Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-gia-tot-cap-toa-SUITE-test_a-r2
  exit_code: 0
  verified_at: 2026-12-02T07:32:39Z

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-gia-tot-cap-toa-SUITE-test_b-r2
  exit_code: 0
  verified_at: 2026-12-02T07:32:39Z

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-gia-tot-cap-toa-SUITE-test_lint_rules-r2
  exit_code: 0
  verified_at: 2026-12-02T07:32:39Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-gia-tot-cap-toa-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r2
  exit_code: 0
  verified_at: 2026-12-02T07:32:39Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — không eval nào được ghi nhận xanh ở cả hai phía; E11 đỏ trên baseline (có phân biệt), các eval còn lại không đo được baseline (xem dưới).

Baseline khong do
- cd pipeline && bash ../db/db-thu.sh oneinvest_suite_cg11 --chay node --test --test-concurrency=1 scripts/gia-tot-toa.test.mjs tests/so-moc-s03.itest.mjs: bo qua baseline: tep pipeline/scripts/gia-tot-toa.test.mjs co o cay dang kiem nhung chua co o merge-base e3c375bc752c366723d049c58f5af2adea17023a — eval moi, chay tren code cu khong phan biet gi
- cd app && bash ../db/db-thu.sh oneinvest_suite_cg11_doc --chay node --import tsx --test --test-concurrency=1 tests/gia-tot-toa-doc.test.tsx: bo qua baseline: tep app/tests/gia-tot-toa-doc.test.tsx co o cay dang kiem nhung chua co o merge-base e3c375bc752c366723d049c58f5af2adea17023a — eval moi, chay tren code cu khong phan biet gi
- node pipeline/scripts/gia-tot-toa-ranh-gioi.mjs --doi-chung && node pipeline/scripts/gia-tot-toa-ranh-gioi.mjs --base origin/main && cd pipeline && bash ../db/db-thu.sh oneinvest_suite_cg11_ranh --chay node --test --test-concurrency=1 scripts/gia-tot-du-an.test.mjs && cd ../app && bash ../db/db-thu.sh oneinvest_suite_cg11_ranh_doc --chay node --import tsx --test --test-concurrency=1 tests/gia-tot-du-an-doc.test.tsx: bo qua baseline: tep pipeline/scripts/gia-tot-toa-ranh-gioi.mjs co o cay dang kiem nhung chua co o merge-base e3c375bc752c366723d049c58f5af2adea17023a — eval moi, chay tren code cu khong phan biet gi
- bash pipeline/scripts/gia-tot-toa-db.sh do: bo qua baseline: tep pipeline/scripts/gia-tot-toa-db.sh co o cay dang kiem nhung chua co o merge-base e3c375bc752c366723d049c58f5af2adea17023a — eval moi, chay tren code cu khong phan biet gi

## Variance

none — every multi-run eval is uniform

## Iterations

Round 1: lịch sử vòng trước không được truyền vào lượt này, xem run-log.jsonl.
Round 2: toàn bộ eval E1–E11 và các lệnh suite xanh trên commit 476368999de2a4b4fad307ffa9c40918a2c2f699; verdict PASS.
