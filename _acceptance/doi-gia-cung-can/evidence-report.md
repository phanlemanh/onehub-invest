---
schema_version: 2
feature_slug: doi-gia-cung-can
verdict: REJECT
failed_evals: [E1, E8, E9]
reason:
verified_by: fresh-context verification subagent
enforcement_mode: strict
bypass_used: false
verified_commit: 870745351e16dcf5d02478c37be1ad6fd48dad73
human_signoff:
---

# Evidence Report: doi-gia-cung-can

lệnh eval chạy với môi trường của phiên chấm — kho chưa khai feature_loop.eval_blank_env

| Eval | Criterion | Executor | Verdict |
|---|---|---|---|
| E1 | AC-1 | script | FAIL |
| E2 | AC-2 | test | PASS |
| E3 | AC-3 | test | PASS |
| E4 | AC-4 | test | PASS |
| E5 | AC-5 | script | PASS |
| E6 | AC-6 | test | PASS |
| E7 | AC-7 | script | PASS |
| E8 | AC-8 | script | FAIL |
| E9 | AC-9 | script | FAIL |
| E10 | AC-10 | test | PASS |
| E11 | AC-9 | test | PASS |

## Evidence

- eval: E1
  run_id: r1-l1-1-20261220154815
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/doi-gia-cung-can/probes/cong-tac.sh
  verified_at: 2026-12-20T15:48:15Z
  output: |
    transform oneinvest_gt6_ct_73686: 408s
    probe thoát với mã 1 ở bước công tắc; dung-cay không báo lần chạy hợp lệ
    may-phu-xuat-xu: M5 phu

- eval: E2
  run_id: minted-doi-gia-cung-can-E2-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/doi-gia-cung-can/probes/ham-gom.sh
  verified_at: 2026-12-20T15:48:15Z
  output: |
    XANH: ham-gom

- eval: E3
  run_id: minted-doi-gia-cung-can-E3-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/doi-gia-cung-can/probes/ham-gom.sh
  verified_at: 2026-12-20T15:48:15Z
  output: |
    XANH: ham-gom

- eval: E4
  run_id: minted-doi-gia-cung-can-E4-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/doi-gia-cung-can/probes/lich-su-gia.sh
  verified_at: 2026-12-20T15:48:15Z
  output: |
    XANH: lich-su-gia

- eval: E5
  run_id: r1-l4-1-20261220154815
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/doi-gia-cung-can/probes/lich-su-db.sh
  verified_at: 2026-12-20T15:48:15Z
  output: |
    may-phu-xuat-xu: M5 phu

- eval: E6
  run_id: minted-doi-gia-cung-can-E6-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/doi-gia-cung-can/probes/lich-su-gia.sh
  verified_at: 2026-12-20T15:48:15Z
  output: |
    XANH: lich-su-gia

- eval: E7
  run_id: minted-doi-gia-cung-can-E7-r1
  exit_code: 0
  baseline: n-a
  verifier: _acceptance/doi-gia-cung-can/probes/duong-noi.sh
  verified_at: 2026-12-20T15:48:15Z
  output: |
    may-phu-xuat-xu: M5 phu

- eval: E8
  run_id: r1-l6-1-20261220154815
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/doi-gia-cung-can/probes/chi-so.sh
  verified_at: 2026-12-20T15:48:15Z
  output: |
    tin S03 đang sống 21471 · cặp chỉ khác giá 242 (đủ trường 16 · thiếu phân khu 78 · thiếu số phòng hay diện tích 148)
    ĐỎ: số nền cặp chỉ khác giá 242 ngoài khoảng 100–200 của hợp đồng AC-8
    GT6 bật: 0 cặp chỉ khác giá · 0 tin gộp mất diện tích · tin sống 20758
    ĐỎ: chi-so

- eval: E9
  run_id: r1-l7-1-20261220154815
  exit_code: 1
  baseline: n-a
  verifier: _acceptance/doi-gia-cung-can/probes/hai-luot.sh
  verified_at: 2026-12-20T15:48:15Z
  output: |
    lượt bật 2: bảng đổi theo bài 0 dòng · 0 dòng lịch sử mới · băm giữ nguyên
    so sánh: 20758 tin → 20758 tin · lệch offer_id 0 · đạt: giống hệt đường chuẩn
    đếm độc lập: 379 tin có đổi giá · lệch số dòng 0 · lệch giá 0 · view đủ cột 3/3
    chiều đỏ xoá một dòng price_change: lỗi biến chưa gán ở hai-luot.sh dòng 32, probe thoát với mã 1

- eval: E10
  run_id: minted-doi-gia-cung-can-E10-r1
  exit_code: 0
  baseline: n-a
  verifier: không có nguồn
  verified_at: 2026-12-20T15:48:15Z
  output: |
    node --test scripts/vocab.test.mjs scripts/doi-gia-reso.test.mjs: không ca nào hỏng

- eval: E11
  run_id: r1-l9-1-20261220154815
  exit_code: 0
  baseline: red
  verifier: config:executors.suite.pipeline_that
  verified_at: 2026-12-20T15:48:15Z
  output: |
    may-phu-xuat-xu: M5 phu

### Lệnh suite (hồi quy)

- cmd: node scripts/suite-neu-doi.mjs agent -- 'cd agent && npm test'
  run_id: minted-doi-gia-cung-can-SUITE-node_scripts_suite_neu_doi_mjs_agent_cd_-r1
  exit_code: 0
  verified_at: 2026-12-20T15:48:15Z

- cmd: node scripts/suite-neu-doi.mjs app -- 'cd app && npx tsc --noEmit && npm run lint'
  run_id: minted-doi-gia-cung-can-SUITE-lint-r1
  exit_code: 0
  verified_at: 2026-12-20T15:48:15Z

- cmd: node scripts/suite-neu-doi.mjs app_ui -- 'cd app && npm test'
  run_id: minted-doi-gia-cung-can-SUITE-node_scripts_suite_neu_doi_mjs_app_ui_cd-r1
  exit_code: 1
  verified_at: 2026-12-20T15:48:15Z
  note: một ca ON12-AC-5 đỏ vì DB local thiếu dữ liệu kiểm chất lượng trong 7 ngày (đòi ít nhất 2 loại kiểm); ca này không chạm GT6

- cmd: node scripts/suite-neu-doi.mjs pipeline_a -- 'cd pipeline && npm run test:a'
  run_id: minted-doi-gia-cung-can-SUITE-test_a-r1
  exit_code: 1
  verified_at: 2026-12-20T15:48:15Z
  note: ca KD-AC-3 báo lỗi view không bỏ được cột (mã 42P16) khi nạp lại migration 070

- cmd: node scripts/suite-neu-doi.mjs pipeline_b -- 'cd pipeline && npm run test:b'
  run_id: minted-doi-gia-cung-can-SUITE-test_b-r1
  exit_code: 1
  verified_at: 2026-12-20T15:48:15Z
  note: ca SG-AC-5 báo cùng lỗi view không bỏ được cột (mã 42P16)

- cmd: node scripts/suite-neu-doi.mjs ui_lint_rules -- 'cd app && npm run test:lint-rules'
  run_id: minted-doi-gia-cung-can-SUITE-test_lint_rules-r1
  exit_code: 0
  verified_at: 2026-12-20T15:48:15Z

- cmd: node scripts/suite-neu-doi.mjs portal_static -- 'node scripts/check-portal-compliance.mjs'
  run_id: minted-doi-gia-cung-can-SUITE-node_scripts_suite_neu_doi_mjs_portal_st-r1
  exit_code: 0
  verified_at: 2026-12-20T15:48:15Z

- cmd: cd app && bash ../db/db-thu.sh oneinvest_suite_dc1 --chay node --import tsx --test --test-name-pattern="^DC-AC-1 thời gian thật" tests/dong-chay-cloud.test.tsx
  run_id: minted-doi-gia-cung-can-SUITE-bash_db_db_thu_sh_oneinvest_suite_dc1_ch-r1
  exit_code: 0
  verified_at: 2026-12-20T15:48:15Z

## Known limits

## Ngoài hợp đồng

## Analyst

none — mọi eval feature đều red trên baseline (có phân biệt) hoặc là eval mới không đo được trên baseline (xem dưới).

Baseline không đo:
- bash _acceptance/doi-gia-cung-can/probes/cong-tac.sh: bỏ qua baseline: tệp _acceptance/doi-gia-cung-can/probes/cong-tac.sh có ở cây đang kiểm nhưng chưa có ở merge-base 94f2948783a0ba747c49ccac12808437ea566b38 — eval mới, chạy trên code cũ không phân biệt gì
- bash _acceptance/doi-gia-cung-can/probes/ham-gom.sh: bỏ qua baseline: tệp _acceptance/doi-gia-cung-can/probes/ham-gom.sh có ở cây đang kiểm nhưng chưa có ở merge-base 94f2948783a0ba747c49ccac12808437ea566b38 — eval mới, chạy trên code cũ không phân biệt gì
- bash _acceptance/doi-gia-cung-can/probes/lich-su-gia.sh: bỏ qua baseline: tệp _acceptance/doi-gia-cung-can/probes/lich-su-gia.sh có ở cây đang kiểm nhưng chưa có ở merge-base 94f2948783a0ba747c49ccac12808437ea566b38 — eval mới, chạy trên code cũ không phân biệt gì
- bash _acceptance/doi-gia-cung-can/probes/lich-su-db.sh: bỏ qua baseline: tệp _acceptance/doi-gia-cung-can/probes/lich-su-db.sh có ở cây đang kiểm nhưng chưa có ở merge-base 94f2948783a0ba747c49ccac12808437ea566b38 — eval mới, chạy trên code cũ không phân biệt gì
- bash _acceptance/doi-gia-cung-can/probes/duong-noi.sh: bỏ qua baseline: tệp _acceptance/doi-gia-cung-can/probes/duong-noi.sh có ở cây đang kiểm nhưng chưa có ở merge-base 94f2948783a0ba747c49ccac12808437ea566b38 — eval mới, chạy trên code cũ không phân biệt gì
- bash _acceptance/doi-gia-cung-can/probes/chi-so.sh: bỏ qua baseline: tệp _acceptance/doi-gia-cung-can/probes/chi-so.sh có ở cây đang kiểm nhưng chưa có ở merge-base 94f2948783a0ba747c49ccac12808437ea566b38 — eval mới, chạy trên code cũ không phân biệt gì
- bash _acceptance/doi-gia-cung-can/probes/hai-luot.sh: bỏ qua baseline: tệp _acceptance/doi-gia-cung-can/probes/hai-luot.sh có ở cây đang kiểm nhưng chưa có ở merge-base 94f2948783a0ba747c49ccac12808437ea566b38 — eval mới, chạy trên code cũ không phân biệt gì
- cd pipeline && node --test scripts/vocab.test.mjs scripts/doi-gia-reso.test.mjs: bỏ qua baseline: tệp pipeline/scripts/doi-gia-reso.test.mjs có ở cây đang kiểm nhưng chưa có ở merge-base 94f2948783a0ba747c49ccac12808437ea566b38 — eval mới, chạy trên code cũ không phân biệt gì

## Variance

none — mọi eval nhiều lần chạy đều đồng nhất (mọi eval chạy một lần).

## Iterations

Round 1: E1, E8, E9 đỏ. E1 (cong-tac.sh) thoát lỗi ở bước công tắc, không có lần chạy hợp lệ. E8 (chi-so.sh): số nền cặp chỉ khác giá khi GT6 tắt là 242, ngoài khoảng 100–200 hợp đồng ghi; phần GT6 bật đạt 0. E9 (hai-luot.sh): các phép chính đạt (băm giữ nguyên, lệch 0, view đủ cột) nhưng chiều đỏ lỗi biến chưa gán ở dòng 32 nên probe thoát lỗi. Ba lệnh suite app_ui, pipeline_a, pipeline_b cũng đỏ, không gắn eval nào (lỗi DB local thiếu dữ liệu kiểm và lỗi view không bỏ được cột). Trả về cho bước hiện thực.
